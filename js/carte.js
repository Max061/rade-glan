// =====================================================================
// Rade Glan - Carte de la rade (US01, Raphaël)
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

// US01 : uniquement les collectes à venir, triées par date
const maintenant = new Date();
const aVenir = COLLECTES
  .filter((c) => new Date(c.debut) >= maintenant)
  .sort((a, b) => new Date(a.debut) - new Date(b.debut));

aVenir.forEach((c) => {
  // On construit la bulle avec textContent : pas d'injection HTML possible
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
    weight: 2
  }).bindPopup(bulle).addTo(carte);
});

document.getElementById("bandeau").textContent =
  `${aVenir.length} collecte${aVenir.length > 1 ? "s" : ""} à venir`;
