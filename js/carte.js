// =====================================================================
// Rade Glan - Carte (US01, MAP01), fiche d'une collecte (US02), points de dépôt (QR03),
// inscription en un clic (US08), interface fluide (UX01),
// parkings proches (MAP02) et consignes de sécurité (US18)
// =====================================================================

// Centre et zoom qui cadrent la rade, de Plouzané à Plougastel-Daoulas
const CENTRE_RADE = [48.35, -4.43];
const ZOOM_RADE = 11;

const carte = L.map("carte").setView(CENTRE_RADE, ZOOM_RADE);

// ---------- Fonds de carte (US01, MAP01) ----------
// Tuiles Esri : ouverte en double-clic (file://), la page n'envoie pas de référent web ;
// les tuiles OpenStreetMap et CARTO sont alors refusées, celles d'Esri sont acceptées.
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
const ATTRIBUTION_PLAN = 'Tuiles &copy; Esri, sources : Esri, HERE, Garmin, &copy; contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const ATTRIBUTION_SATELLITE = "Imagerie &copy; Esri, Maxar, Earthstar Geographics";

const fondPlan = L.tileLayer(ESRI + "World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 18, attribution: ATTRIBUTION_PLAN
});
const fondSatellite = L.tileLayer(ESRI + "World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 18, attribution: ATTRIBUTION_SATELLITE
});
// Hybride = imagerie satellite + noms de lieux par-dessus
const fondHybride = L.layerGroup([
  L.tileLayer(ESRI + "World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 18, attribution: ATTRIBUTION_SATELLITE
  }),
  L.tileLayer(ESRI + "Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 18
  })
]);

fondPlan.addTo(carte);

// QR03 : couche des points de dépôt, affichée par défaut et masquable
const coucheBornes = L.layerGroup().addTo(carte);

// MAP01 : sélecteur de fond (le zoom + / - et la molette sont fournis par Leaflet)
// QR03 : la couche « Points de dépôt » s'y ajoute comme option à cocher
L.control.layers(
  { "Plan": fondPlan, "Satellite": fondSatellite, "Hybride": fondHybride },
  { "Points de dépôt": coucheBornes },
  { position: "topright", collapsed: false }
).addTo(carte);

// MAP01 : bouton pour se recentrer sur la rade en un clic
const BoutonRecentrer = L.Control.extend({
  options: { position: "topleft" },
  onAdd() {
    const conteneur = L.DomUtil.create("div", "leaflet-bar");
    const bouton = L.DomUtil.create("a", "bouton-recentrer", conteneur);
    bouton.href = "#";
    bouton.title = "Recentrer sur la rade";
    bouton.setAttribute("role", "button");
    bouton.setAttribute("aria-label", "Recentrer sur la rade");
    // UX01 : icône de cible dessinée en SVG
    bouton.innerHTML = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
    L.DomEvent.disableClickPropagation(conteneur);
    L.DomEvent.on(bouton, "click", (e) => {
      L.DomEvent.preventDefault(e);
      carte.flyTo(CENTRE_RADE, ZOOM_RADE, { duration: 0.6 });
    });
    return conteneur;
  }
});
new BoutonRecentrer().addTo(carte);

function formaterDate(iso) {
  return new Date(iso).toLocaleString("fr-FR", {
    weekday: "long", day: "numeric", month: "long",
    hour: "2-digit", minute: "2-digit"
  });
}

function formaterHeure(iso) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

// ---------- US02 : fiche d'une collecte ----------
const fiche = document.getElementById("fiche");

let ficheCourante = null;

function ouvrirFiche(c) {
  ficheCourante = c;
  document.getElementById("fiche-participation-message").textContent = "";
  // textContent partout : aucune donnée n'est interprétée comme du HTML
  document.getElementById("fiche-titre").textContent = c.titre;
  document.getElementById("fiche-quand").textContent =
    `${formaterDate(c.debut)}, jusqu'à ${formaterHeure(c.fin)}`;
  document.getElementById("fiche-ou").textContent = `${c.lieu}, ${c.commune}`;
  document.getElementById("fiche-materiel").textContent = c.materiel || "Non précisé";
  document.getElementById("fiche-description").textContent = c.description || "";
  afficherParticipation(c);
  afficherParkings(c);
  afficherConsignes(c);
  fiche.hidden = false;
}

// ---------- US08 : « Je participe » ----------
const boutonParticiper = document.getElementById("fiche-participer");

function afficherParticipation(c) {
  const n = Store.nombreInscrits(c.id);
  document.getElementById("fiche-inscrits").textContent =
    `${n} bénévole${n > 1 ? "s" : ""} inscrit${n > 1 ? "s" : ""}`;
  boutonParticiper.classList.remove("inscrit");
  if (!Store.compteCourant()) {
    boutonParticiper.textContent = "Se connecter pour participer";
    boutonParticiper.disabled = false;
  } else if (Store.estInscrit(c.id)) {
    boutonParticiper.textContent = "✓ Vous participez";
    boutonParticiper.classList.add("inscrit");
    boutonParticiper.disabled = true;
  } else {
    boutonParticiper.textContent = "Je participe";
    boutonParticiper.disabled = false;
  }
}

boutonParticiper.addEventListener("click", () => {
  if (!ficheCourante) return;
  if (!Store.compteCourant()) {
    ouvrirDialogue(); // compte.js : connexion ou création de compte
    return;
  }
  const message = document.getElementById("fiche-participation-message");
  try {
    Store.participer(ficheCourante.id);
    message.textContent = "C'est noté, l'organisateur sait que vous venez.";
    notifier(`Inscription confirmée : ${ficheCourante.titre}`); // UX01
  } catch (err) {
    message.textContent = err.message;
  }
  afficherParticipation(ficheCourante);
});

// Après une connexion ou une déconnexion, la fiche ouverte se met à jour
document.addEventListener("session-changee", () => {
  if (ficheCourante && !fiche.hidden) afficherParticipation(ficheCourante);
});

// ---------- MAP02 : les trois parkings les plus proches du RDV ----------
// Distance à vol d'oiseau (formule de haversine), en mètres
function distanceMetres(a, b) {
  const R = 6371000;
  const rad = (x) => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function parkingsProches(c, nombre = 3) {
  return PARKINGS
    .map((p) => ({ ...p, distance: distanceMetres(c, p) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, nombre);
}

const VITESSE_PIETON = 75; // mètres par minute, soit 4,5 km/h

function formaterDistance(m) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;
}

// Repère « P » des parkings, affiché seulement quand une fiche est ouverte
const ICONE_PARKING = L.divIcon({
  className: "icone-parking",
  html: '<span>P</span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12]
});
const coucheParkings = L.layerGroup().addTo(carte);

// Zoom satellite : on passe en vue hybride et on centre sur le parking
function voirParking(p) {
  [fondPlan, fondSatellite].forEach((fond) => { if (carte.hasLayer(fond)) carte.removeLayer(fond); });
  if (!carte.hasLayer(fondHybride)) fondHybride.addTo(carte);
  carte.flyTo([p.lat, p.lng], 18, { duration: 0.8 });
}

function lienItineraire(p) {
  // Itinéraire en voiture jusqu'au parking, calculé par OpenStreetMap
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${p.lat}%2C${p.lng}`;
}

function afficherParkings(c) {
  const liste = document.getElementById("fiche-parkings");
  coucheParkings.clearLayers();
  liste.replaceChildren(...parkingsProches(c).map((p) => {
    const li = document.createElement("li");

    const nom = document.createElement("div");
    nom.className = "parking-nom";
    nom.textContent = p.nom;

    const details = [formaterDistance(p.distance), `${Math.max(1, Math.round(p.distance / VITESSE_PIETON))} min à pied`];
    if (p.places) details.push(`${p.places} places`);
    if (p.gratuit) details.push("gratuit");
    const infos = document.createElement("div");
    infos.className = "parking-infos";
    infos.textContent = details.join(" · ");

    const actions = document.createElement("div");
    actions.className = "parking-actions";
    const voir = document.createElement("button");
    voir.type = "button";
    voir.className = "lien";
    voir.textContent = "Voir en satellite";
    voir.addEventListener("click", () => voirParking(p));
    const itineraire = document.createElement("a");
    itineraire.href = lienItineraire(p);
    itineraire.target = "_blank";
    itineraire.rel = "noopener noreferrer";
    itineraire.textContent = "Itinéraire";
    actions.append(voir, itineraire);

    li.append(nom, infos, actions);

    L.marker([p.lat, p.lng], { icon: ICONE_PARKING, title: p.nom, bubblingMouseEvents: false })
      .bindPopup(p.nom)
      .addTo(coucheParkings);
    return li;
  }));
}

// ---------- US18 : consignes de sécurité ----------
// Consignes générales, plus une consigne propre au lieu quand il y en a une
function afficherConsignes(c) {
  const consigneLieu = document.getElementById("fiche-consigne");
  consigneLieu.textContent = c.consigne || "";
  consigneLieu.hidden = !c.consigne;
  const liste = document.getElementById("fiche-consignes");
  liste.replaceChildren(...CONSIGNES_SECURITE.map((texte) => {
    const li = document.createElement("li");
    li.textContent = texte;
    return li;
  }));
}

function fermerFiche() {
  fiche.hidden = true;
  if (repereActif && repereActif.getElement()) {
    repereActif.getElement().classList.remove("actif"); // UX01
  }
  coucheParkings.clearLayers(); // MAP02 : les parkings disparaissent avec la fiche
}

document.getElementById("fiche-fermer").addEventListener("click", fermerFiche);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { fermerFiche(); basculerListe(false); }
});
carte.on("click", fermerFiche); // clic sur la carte, hors d'un point

// ---------- US01 : collectes à venir, triées par date ----------
const maintenant = new Date();
const aVenir = COLLECTES
  .filter((c) => new Date(c.debut) >= maintenant)
  .sort((a, b) => new Date(a.debut) - new Date(b.debut));

// UX01 : repère dessiné en SVG, avec le nom au survol, au lieu d'un simple rond
const ICONE_COLLECTE = L.divIcon({
  className: "icone-collecte",
  html: '<svg viewBox="0 0 36 44" width="36" height="44" aria-hidden="true">' +
        '<path d="M18 2C9.7 2 3 8.6 3 16.8 3 27.5 18 42 18 42s15-14.5 15-25.2C33 8.6 26.3 2 18 2z" fill="#1d70a2" stroke="#fff" stroke-width="2.5"/>' +
        '<path d="M11 18c2.3-2.2 4.7-2.2 7 0s4.7 2.2 7 0M11 23c2.3-2.2 4.7-2.2 7 0s4.7 2.2 7 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '</svg>',
  iconSize: [36, 44],
  iconAnchor: [18, 42],
  tooltipAnchor: [0, -40]
});

const reperesCollectes = new Map();
let repereActif = null;

// UX01 : la carte glisse jusqu'à la collecte, en laissant la place à la fiche
function allerVers(c) {
  const zoom = Math.max(carte.getZoom(), 13);
  const taille = carte.getSize();
  const decalage = window.innerWidth >= 768 ? L.point(180, 0) : L.point(0, taille.y * 0.25);
  const cible = carte.unproject(carte.project([c.lat, c.lng], zoom).add(decalage), zoom);
  carte.flyTo(cible, zoom, { duration: 0.6 });
}

function selectionner(c) {
  if (repereActif && repereActif.getElement()) repereActif.getElement().classList.remove("actif");
  repereActif = reperesCollectes.get(c.id) || null;
  if (repereActif && repereActif.getElement()) repereActif.getElement().classList.add("actif");
  allerVers(c);
  ouvrirFiche(c);
}

aVenir.forEach((c) => {
  const repere = L.marker([c.lat, c.lng], {
    icon: ICONE_COLLECTE,
    title: c.titre,
    riseOnHover: true,
    bubblingMouseEvents: false // sinon le clic remonte à la carte et ferme la fiche
  })
    .bindTooltip(`${c.titre} · ${formaterDate(c.debut)}`, { direction: "top" })
    .on("click", () => selectionner(c))
    .addTo(carte);
  reperesCollectes.set(c.id, repere);
});

// UX01 : le bandeau ouvre la liste des collectes à venir
const bandeau = document.getElementById("bandeau");
const listeAVenir = document.getElementById("liste-a-venir");

function basculerListe(ouvrir = listeAVenir.hidden) {
  listeAVenir.hidden = !ouvrir;
  bandeau.setAttribute("aria-expanded", String(ouvrir));
}

listeAVenir.replaceChildren(...aVenir.map((c) => {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "element-a-venir";
  const titre = document.createElement("strong");
  titre.textContent = c.titre;
  const detail = document.createElement("span");
  detail.textContent = `${formaterDate(c.debut)} · ${c.commune}`;
  bouton.append(titre, detail);
  bouton.addEventListener("click", () => {
    basculerListe(false);
    selectionner(c);
  });
  return bouton;
}));

bandeau.addEventListener("click", () => basculerListe());
carte.on("click", () => basculerListe(false));

// ---------- QR03 : points de dépôt sur la carte ----------
// Icône dessinée en SVG : un repère couleur sable avec une flèche de dépôt
const ICONE_BORNE = L.divIcon({
  className: "icone-borne",
  html: '<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">' +
        '<path d="M16 1C8 1 2 7 2 15c0 10 14 24 14 24s14-14 14-24C30 7 24 1 16 1z" fill="#0b2545" stroke="#e9d8a6" stroke-width="2"/>' +
        '<path d="M16 8v11m-5-5 5 5 5-5M10 23h12" stroke="#e9d8a6" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>',
  iconSize: [32, 40],
  iconAnchor: [16, 39],
  popupAnchor: [0, -34]
});

BORNES.forEach((b) => {
  const bulle = document.createElement("div");
  const titre = document.createElement("div");
  titre.className = "popup-titre";
  titre.textContent = b.nom;
  const lieu = document.createElement("div");
  lieu.textContent = `${b.lieu}, ${b.commune}`;
  const horaires = document.createElement("div");
  horaires.textContent = b.horaires;
  const aide = document.createElement("div");
  aide.style.cssText = "margin-top: 6px; font-size: 0.85em; color: #555;";
  aide.textContent = "Scannez votre QR code puis déposez vos déchets : ils sont pesés et crédités.";
  bulle.append(titre, lieu, horaires, aide);

  L.marker([b.lat, b.lng], { icon: ICONE_BORNE, title: b.nom, bubblingMouseEvents: false })
    .bindPopup(bulle)
    .addTo(coucheBornes);
});

bandeau.textContent =
  `${aVenir.length} collecte${aVenir.length > 1 ? "s" : ""} à venir`;
// UX01 : petite flèche qui indique que le bandeau s'ouvre
bandeau.insertAdjacentHTML("beforeend",
  '<svg class="icone chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>');
