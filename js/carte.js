// =====================================================================
// Rade Glan - Carte (US01, MAP01), fiche d'une collecte (US02), points de dépôt (QR03)
// et consignes de sécurité (US18)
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
    bouton.textContent = "◎";
    bouton.style.fontSize = "1.2rem";
    bouton.style.color = "#0b2545";
    L.DomEvent.disableClickPropagation(conteneur);
    L.DomEvent.on(bouton, "click", (e) => {
      L.DomEvent.preventDefault(e);
      carte.setView(CENTRE_RADE, ZOOM_RADE);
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

function ouvrirFiche(c) {
  // textContent partout : aucune donnée n'est interprétée comme du HTML
  document.getElementById("fiche-titre").textContent = c.titre;
  document.getElementById("fiche-quand").textContent =
    `${formaterDate(c.debut)}, jusqu'à ${formaterHeure(c.fin)}`;
  document.getElementById("fiche-ou").textContent = `${c.lieu}, ${c.commune}`;
  document.getElementById("fiche-materiel").textContent = c.materiel || "Non précisé";
  document.getElementById("fiche-description").textContent = c.description || "";
  afficherConsignes(c);
  fiche.hidden = false;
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
}

document.getElementById("fiche-fermer").addEventListener("click", fermerFiche);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerFiche(); });
carte.on("click", fermerFiche); // clic sur la carte, hors d'un point

// ---------- US01 : collectes à venir, triées par date ----------
const maintenant = new Date();
const aVenir = COLLECTES
  .filter((c) => new Date(c.debut) >= maintenant)
  .sort((a, b) => new Date(a.debut) - new Date(b.debut));

aVenir.forEach((c) => {
  const bulle = document.createElement("div");
  const titre = document.createElement("div");
  titre.className = "popup-titre";
  titre.textContent = c.titre;
  const lieu = document.createElement("div");
  lieu.textContent = `${c.lieu}, ${c.commune}`;
  const date = document.createElement("div");
  date.textContent = formaterDate(c.debut);
  bulle.append(titre, lieu, date);

  L.circleMarker([c.lat, c.lng], {
    radius: 10,
    color: "#0b2545",
    fillColor: "#1d70a2",
    fillOpacity: 0.9,
    weight: 2,
    bubblingMouseEvents: false // sinon le clic remonte à la carte et ferme la fiche
  })
    .bindPopup(bulle)
    .on("click", () => ouvrirFiche(c))
    .addTo(carte);
});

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

document.getElementById("bandeau").textContent =
  `${aVenir.length} collecte${aVenir.length > 1 ? "s" : ""} à venir`;
