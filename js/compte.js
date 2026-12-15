// =====================================================================
// Rade Glan - Interface du compte (US05)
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
function majEntete() {
  const compte = Store.compteCourant();
  zoneCompte.replaceChildren();
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "bouton-entete";
  bouton.textContent = compte ? `${compte.prenom} · Mon compte` : "Se connecter";
  bouton.addEventListener("click", ouvrirDialogue);
  zoneCompte.append(bouton);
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
  Store.inscrire({ prenom: d.get("prenom"), email: d.get("email"), motDePasse: d.get("motDePasse") }));

dialogue.querySelectorAll("[data-vue]").forEach((lien) =>
  lien.addEventListener("click", () => afficherVue(lien.dataset.vue)));

document.getElementById("dialogue-fermer").addEventListener("click", () => dialogue.close());

document.getElementById("deconnexion").addEventListener("click", () => {
  Store.deconnecter();
  majEntete();
  dialogue.close();
});

// ---------- Mon compte ----------
function remplirMonCompte(compte) {
  document.getElementById("compte-prenom").textContent = compte.prenom;
  document.getElementById("compte-email").textContent = compte.email;
}

majEntete();
