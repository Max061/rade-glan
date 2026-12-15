// =====================================================================
// Rade Glan - Carte de la rade (US01) et fiche d'une collecte (US02)
// =====================================================================

// Centre et zoom qui cadrent la rade, de Plouzané à Plougastel-Daoulas
const CENTRE_RADE = [48.35, -4.43];
const ZOOM_RADE = 11;

const carte = L.map("carte").setView(CENTRE_RADE, ZOOM_RADE);

// Fond de carte Esri World Street Map (Internet nécessaire).
// Ouverte en double-clic (file://), la page n'envoie pas de référent web :
// les tuiles OpenStreetMap et CARTO sont alors refusées, celles d'Esri sont acceptées.
// Esri fournit aussi la vue satellite prévue en MAP01 (sprint 2).
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 18,
  attribution: 'Tuiles &copy; Esri, sources : Esri, HERE, Garmin, &copy; contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(carte);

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
  fiche.hidden = false;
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

document.getElementById("bandeau").textContent =
  `${aVenir.length} collecte${aVenir.length > 1 ? "s" : ""} à venir`;
