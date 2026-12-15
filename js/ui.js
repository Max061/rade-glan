// =====================================================================
// Rade Glan - Interface moderne et fluide (UX01) : notifications
// Un message bref apparaît en bas de l'écran puis disparaît tout seul.
// =====================================================================

const zoneNotification = document.getElementById("notification");
let minuteurNotification = null;

function notifier(texte, type = "ok") {
  zoneNotification.textContent = texte;          // jamais de HTML
  zoneNotification.className = `notification ${type} visible`;
  clearTimeout(minuteurNotification);
  minuteurNotification = setTimeout(() => {
    zoneNotification.classList.remove("visible");
  }, 3200);
}
