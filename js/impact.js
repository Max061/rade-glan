// =====================================================================
// Rade Glan - Mon impact (US23) : kilos déposés, collectes et badges
// Le bénévole ne voit que ses propres chiffres (Store.monImpact).
// =====================================================================

const boutonImpact = document.getElementById("btn-impact");
const dialogueImpact = document.getElementById("dialogue-impact");

const ICONE_BADGE = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/></svg>';

function majBoutonImpact() {
  boutonImpact.hidden = !Store.compteCourant();
  if (boutonImpact.hidden && dialogueImpact.open) dialogueImpact.close();
}

function ouvrirImpact() {
  const impact = Store.monImpact();

  document.getElementById("impact-kg").textContent = impact.kg.toLocaleString("fr-FR");
  document.getElementById("impact-depots").textContent = impact.depots;
  document.getElementById("impact-collectes").textContent = impact.collectes;
  document.getElementById("impact-dernier").textContent = impact.dernierDepot
    ? `Dernier dépôt le ${new Date(impact.dernierDepot).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`
    : "Pas encore de dépôt : scannez votre QR code à un point de dépôt après une collecte.";

  document.getElementById("impact-badges").replaceChildren(...impact.badges.map((b) => {
    const li = document.createElement("li");
    li.className = b.obtenu ? "badge obtenu" : "badge";
    li.title = b.obtenu ? "Badge obtenu" : `À débloquer : ${b.aide}`;
    li.innerHTML = ICONE_BADGE;                   // icône fixe, aucune donnée dedans
    const nom = document.createElement("span");
    nom.className = "badge-nom";
    nom.textContent = b.nom;
    const aide = document.createElement("span");
    aide.className = "badge-aide";
    aide.textContent = b.obtenu ? "Obtenu" : b.aide;
    li.append(nom, aide);
    return li;
  }));

  const liste = document.getElementById("impact-a-venir");
  if (!impact.collectesAVenir.length) {
    const li = document.createElement("li");
    li.className = "vide";
    li.textContent = "Aucune inscription pour l'instant : choisissez une collecte sur la carte.";
    liste.replaceChildren(li);
  } else {
    liste.replaceChildren(...impact.collectesAVenir.map((c) => {
      const li = document.createElement("li");
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "lien-collecte";
      const titre = document.createElement("strong");
      titre.textContent = c.titre;
      const date = document.createElement("span");
      date.textContent = formaterDate(c.debut);   // carte.js
      bouton.append(titre, date);
      // Retour sur la carte, fiche de la collecte ouverte
      bouton.addEventListener("click", () => {
        dialogueImpact.close();
        carte.setView([c.lat, c.lng], 14);
        ouvrirFiche(c);
      });
      li.append(bouton);
      return li;
    }));
  }

  dialogueImpact.showModal();
}

boutonImpact.addEventListener("click", ouvrirImpact);
document.getElementById("impact-fermer").addEventListener("click", () => dialogueImpact.close());
document.addEventListener("session-changee", majBoutonImpact);
majBoutonImpact();
