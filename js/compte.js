// =====================================================================
// Rade Glan - Interface du compte (US05), QR code personnel (QR02) et RGPD (EN2)
// =====================================================================

const dialogue = document.getElementById("dialogue-compte");
const zoneCompte = document.getElementById("compte-zone");
const vues = ["vue-connexion", "vue-inscription", "vue-compte"];

function afficherVue(id) {
  vues.forEach((v) => { document.getElementById(v).hidden = v !== id; });
  dialogue.querySelectorAll(".message").forEach((m) => { m.textContent = ""; });
}

function ouvrirDialogue() {
  const compte = Store.compteCourant();
  if (compte) {
    remplirMonCompte(compte);
    afficherVue("vue-compte");
  } else {
    afficherVue("vue-connexion");
  }
  dialogue.showModal();
}

// ---------- En-tête : bouton de connexion ou prénom ----------
const ICONE_COMPTE = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';

function majEntete() {
  const compte = Store.compteCourant();
  zoneCompte.replaceChildren();
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "bouton-entete";
  bouton.title = compte ? "Mon compte" : "Se connecter";
  bouton.innerHTML = ICONE_COMPTE;                 // icône fixe, aucune donnée dedans
  const libelle = document.createElement("span");
  libelle.className = "libelle";
  libelle.textContent = compte ? `${compte.prenom} · Mon compte` : "Se connecter";
  bouton.append(libelle);
  bouton.addEventListener("click", ouvrirDialogue);
  zoneCompte.append(bouton);
  majDonnees();
  // US08 : prévient la carte (fiche ouverte) qu'on vient de se connecter ou de partir
  document.dispatchEvent(new Event("session-changee"));
}

// ---------- US05 : formulaires ----------
function brancherFormulaire(idFormulaire, action) {
  const formulaire = document.getElementById(idFormulaire);
  const message = formulaire.querySelector(".message");
  const bouton = formulaire.querySelector("button[type=submit]");

  formulaire.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.textContent = "";
    bouton.disabled = true;
    try {
      const compte = await action(new FormData(formulaire));
      formulaire.reset();
      notifier(`Bienvenue, ${compte.prenom} !`); // UX01
      majEntete();
      remplirMonCompte(compte);
      afficherVue("vue-compte");
    } catch (err) {
      message.textContent = err.message;
    } finally {
      bouton.disabled = false;
    }
  });
}

brancherFormulaire("form-connexion", (d) =>
  Store.connecter(d.get("email"), d.get("motDePasse")));

brancherFormulaire("form-inscription", (d) =>
  Store.inscrire({
    prenom: d.get("prenom"),
    email: d.get("email"),
    motDePasse: d.get("motDePasse"),
    consentement: d.get("consentement") === "on"
  }));

dialogue.querySelectorAll("[data-vue]").forEach((lien) =>
  lien.addEventListener("click", () => afficherVue(lien.dataset.vue)));

document.getElementById("dialogue-fermer").addEventListener("click", () => dialogue.close());

document.getElementById("deconnexion").addEventListener("click", () => {
  Store.deconnecter();
  majEntete();
  dialogue.close();
  notifier("Vous êtes déconnecté."); // UX01
});

// ---------- Mon compte ----------
function remplirMonCompte(compte) {
  document.getElementById("compte-prenom").textContent = compte.prenom;
  document.getElementById("compte-email").textContent = compte.email;
  // QR04 : total des dépôts crédités par les bornes
  const { nombre, totalKg } = Store.mesDepots();
  document.getElementById("compte-depots").textContent = nombre
    ? `${nombre} dépôt${nombre > 1 ? "s" : ""}, ${totalKg.toLocaleString("fr-FR")} kg`
    : "Aucun dépôt pour l'instant";
  dessinerQR(compte.jeton);
}

// ---------- QR02 : QR code personnel ----------
// Le QR code ne contient qu'un jeton aléatoire, jamais le nom ni l'email
function dessinerQR(jeton) {
  // QR01 : code de secours affiché sous le QR code, par groupes de 4 caractères
  const zoneCode = document.getElementById("qr-code-texte");
  if (zoneCode) zoneCode.textContent = jeton.match(/.{1,4}/g).join(" ");

  const qr = qrcode(0, "H");          // taille automatique, correction d'erreur maximale
  qr.addData("RADEGLAN:" + jeton);
  qr.make();

  const canvas = document.getElementById("qr-canvas");
  const modules = qr.getModuleCount();
  const taille = 6;                   // pixels par module
  const marge = 4 * taille;           // zone blanche autour, nécessaire à la lecture
  canvas.width = canvas.height = modules * taille + 2 * marge;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0b2545";
  for (let ligne = 0; ligne < modules; ligne++) {
    for (let col = 0; col < modules; col++) {
      if (qr.isDark(ligne, col)) {
        ctx.fillRect(marge + col * taille, marge + ligne * taille, taille, taille);
      }
    }
  }
}

document.getElementById("qr-telecharger").addEventListener("click", () => {
  const lien = document.createElement("a");
  lien.href = document.getElementById("qr-canvas").toDataURL("image/png");
  lien.download = "qr-code-rade-glan.png";
  lien.click();
});

document.getElementById("qr-revoquer").addEventListener("click", () => {
  const ok = confirm("L'ancien QR code ne fonctionnera plus aux bornes. Générer un nouveau QR code ?");
  if (!ok) return;
  const compte = Store.revoquerJeton();
  dessinerQR(compte.jeton);
  document.getElementById("qr-message").textContent = "Ancien QR code révoqué, voici le nouveau.";
  notifier("Nouveau QR code généré."); // UX01
});

// ---------- EN2 : page « Vos données » et suppression du compte ----------
const dialogueDonnees = document.getElementById("dialogue-donnees");

function majDonnees() {
  const compte = Store.compteCourant();
  document.getElementById("donnees-compte").hidden = !compte;
  // EN2 (revue du sprint 3) : résumé de ce qui est enregistré pour ce compte
  document.getElementById("donnees-export").hidden = !compte;
  if (compte) {
    const d = Store.exporterMesDonnees();
    document.getElementById("donnees-resume").textContent =
      `Compte de ${compte.prenom} (${compte.email}) : ${d.depots.length} dépôt${d.depots.length > 1 ? "s" : ""}, ` +
      `${d.inscriptions.length} inscription${d.inscriptions.length > 1 ? "s" : ""} à une collecte.`;
  }
}

function ouvrirDonnees() {
  majDonnees();
  dialogueDonnees.showModal();
}

document.getElementById("btn-donnees").addEventListener("click", ouvrirDonnees);
document.querySelectorAll("[data-ouvrir-donnees]").forEach((b) => b.addEventListener("click", ouvrirDonnees));
document.getElementById("donnees-fermer").addEventListener("click", () => dialogueDonnees.close());

// EN2 (revue du sprint 3) : droit d'accès, les données partent dans un fichier JSON
document.getElementById("exporter-donnees").addEventListener("click", () => {
  const fichier = new Blob([JSON.stringify(Store.exporterMesDonnees(), null, 2)], { type: "application/json" });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(fichier);
  lien.download = "mes-donnees-rade-glan.json";
  lien.click();
  URL.revokeObjectURL(lien.href);
  notifier("Vos données ont été téléchargées.");
});

document.getElementById("supprimer-compte").addEventListener("click", () => {
  const ok = confirm("Supprimer définitivement votre compte, votre QR code et vos dépôts ?");
  if (!ok) return;
  Store.supprimerMonCompte();
  dialogueDonnees.close();
  majEntete();
  notifier("Votre compte et vos données ont été supprimés."); // UX01
});

majEntete();
