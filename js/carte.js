// =====================================================================
// Rade Glan - Carte de la rade (US01, Raphaël)
// =====================================================================

// Centre et zoom qui cadrent la rade, de Plouzané à Plougastel-Daoulas
const CENTRE_RADE = [48.35, -4.43];
const ZOOM_RADE = 11;

const carte = L.map("carte").setView(CENTRE_RADE, ZOOM_RADE);

// Fond de carte CARTO Voyager, basé sur les données OpenStreetMap (Internet nécessaire).
// Les serveurs de tuiles d'OpenStreetMap refusent les pages ouvertes en local (file://),
// car ils exigent un référent web : CARTO les accepte.
L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
  maxZoom: 19,
  subdomains: "abcd",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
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
