// =====================================================================
// Rade Glan - Mode borne (QR01) et dépôt pesé (QR04)
// La tablette du point de dépôt lit le QR code du bénévole par la caméra,
// depuis une image, ou par saisie du code, affiche son prénom (QR01),
// puis pèse le dépôt et le crédite sur son compte (QR04).
// =====================================================================

const dialogueBorne = document.getElementById("dialogue-borne");
const sectionActivation = document.getElementById("borne-activation");
const sectionScan = document.getElementById("borne-scan");
const messageBorne = document.getElementById("borne-message");

let lecteur = null;            // instance Html5Qrcode, créée à la demande
let cameraActive = false;

function afficherMessage(texte, type) {
  messageBorne.textContent = texte;
  messageBorne.className = "borne-message" + (type ? " " + type : "");
}

function majBorne() {
  const borne = Store.borneActive();
  sectionActivation.hidden = Boolean(borne);
  sectionScan.hidden = !borne;
  if (borne) document.getElementById("borne-nom").textContent = borne.nom;
  afficherMessage("");
  if (typeof fermerPesee === "function") fermerPesee();
}

// ---------- Activation ----------
const choix = document.getElementById("borne-choix");
BORNES.forEach((b) => {
  const option = document.createElement("option");
  option.value = b.id;
  option.textContent = b.nom;
  choix.append(option);
});

const formBorne = document.getElementById("form-borne");
formBorne.addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = formBorne.querySelector(".message");
  const bouton = formBorne.querySelector("button[type=submit]");
  message.textContent = "";
  bouton.disabled = true;
  try {
    const d = new FormData(formBorne);
    await Store.activerBorne(d.get("borne"), d.get("code"));
    formBorne.reset();
    majBorne();
  } catch (err) {
    message.textContent = err.message;
  } finally {
    bouton.disabled = false;
  }
});

document.getElementById("borne-desactiver").addEventListener("click", async () => {
  await arreterCamera();
  Store.desactiverBorne();
  majBorne();
});

// ---------- Lecture du QR code ----------
// Appelée quel que soit le moyen de lecture (caméra, image, saisie)
async function traiterLecture(texte) {
  await arreterCamera();
  if (typeof fermerPesee === "function") fermerPesee();
  try {
    const { prenom } = Store.identifierParJeton(texte);
    apresIdentification(texte, prenom);
  } catch (err) {
    afficherMessage(err.message, "erreur");
  }
}

// Ce que la borne fait une fois le bénévole reconnu
function apresIdentification(texte, prenom) {
  afficherMessage(`Bonjour ${prenom} ! Vous êtes bien identifié.`, "ok");
  ouvrirPesee(texte);
}

// ---------- QR04 : pesée et crédit du dépôt ----------
const zonePesee = document.getElementById("borne-pesee");
const formPesee = document.getElementById("form-pesee");
let jetonEnCours = null;       // QR code lu, en attente de la pesée

function ouvrirPesee(texte) {
  jetonEnCours = texte;
  formPesee.reset();
  zonePesee.hidden = false;
  formPesee.elements.poids.focus();
}

function fermerPesee() {
  jetonEnCours = null;
  zonePesee.hidden = true;
}

document.getElementById("simuler-pesee").addEventListener("click", () => {
  // Simule la balance : entre 0,5 et 6 kg
  formPesee.elements.poids.value = (0.5 + Math.random() * 5.5).toFixed(1);
});

formPesee.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!jetonEnCours) return;
  try {
    const r = Store.enregistrerDepot(jetonEnCours, formPesee.elements.poids.value);
    const kg = (n) => n.toLocaleString("fr-FR");
    afficherMessage(`Merci ${r.prenom} ! ${kg(r.poidsKg)} kg crédités. Total : ${kg(r.totalKg)} kg.`, "ok");
    fermerPesee();
  } catch (err) {
    afficherMessage(err.message, "erreur");
  }
});

function obtenirLecteur() {
  if (!lecteur) lecteur = new Html5Qrcode("lecteur");
  return lecteur;
}

async function arreterCamera() {
  if (lecteur && cameraActive) {
    try { await lecteur.stop(); } catch { /* déjà arrêtée */ }
    try { lecteur.clear(); } catch { /* rien à effacer */ }
  }
  cameraActive = false;
}

document.getElementById("scan-camera").addEventListener("click", async () => {
  if (typeof Html5Qrcode === "undefined") {
    afficherMessage("Le lecteur de QR code n'a pas pu se charger (Internet nécessaire).", "erreur");
    return;
  }
  if (cameraActive) return;
  afficherMessage("Présentez votre QR code devant la caméra.");
  try {
    await obtenirLecteur().start(
      { facingMode: "environment" },
      { fps: 10, qrbox: 220 },
      (texte) => traiterLecture(texte)
    );
    cameraActive = true;
  } catch {
    afficherMessage("Caméra indisponible : utilisez « Lire une image » ou saisissez le code.", "erreur");
  }
});

document.getElementById("scan-image").addEventListener("change", async (e) => {
  const fichier = e.target.files[0];
  e.target.value = "";
  if (!fichier) return;
  if (typeof Html5Qrcode === "undefined") {
    afficherMessage("Le lecteur de QR code n'a pas pu se charger (Internet nécessaire).", "erreur");
    return;
  }
  await arreterCamera();
  const texte = await lireImage(fichier);
  if (texte) traiterLecture(texte);
  else afficherMessage("Aucun QR code lisible sur cette image.", "erreur");
});

// Correction après la revue du sprint 3 : environ 1 image sur 20 n'était pas lue du
// premier coup. Si la lecture échoue, on réessaie avec l'image réduite puis agrandie.
async function lireImage(fichier) {
  const lecteur = obtenirLecteur();
  try {
    return await lecteur.scanFile(fichier, false);
  } catch {
    // on passe aux essais redimensionnés
  }
  let image;
  try {
    image = await createImageBitmap(fichier);
  } catch {
    return null;
  }
  for (const echelle of [0.5, 2]) {
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * echelle);
    toile.height = Math.round(image.height * echelle);
    const ctx = toile.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, toile.width, toile.height);
    const blob = await new Promise((ok) => toile.toBlob(ok, "image/png"));
    try {
      return await lecteur.scanFile(new File([blob], "qr.png", { type: "image/png" }), false);
    } catch {
      // essai suivant
    }
  }
  return null;
}

document.getElementById("form-jeton").addEventListener("submit", (e) => {
  e.preventDefault();
  const champ = e.target.elements.jeton;
  traiterLecture(champ.value);
  champ.value = "";
});

// ---------- Ouverture et fermeture ----------
document.getElementById("btn-borne").addEventListener("click", () => {
  majBorne();
  dialogueBorne.showModal();
});

document.getElementById("borne-fermer").addEventListener("click", () => dialogueBorne.close());
dialogueBorne.addEventListener("close", arreterCamera);
