// =====================================================================
// Rade Glan - Comptes (US05), QR code (QR02), RGPD (EN2), bornes (QR01), dépôts (QR04),
// inscriptions aux collectes (US08) et impact du bénévole (US23)
// Simule la base de données et l'authentification dans le stockage du
// navigateur (localStorage). Limite connue : les données restent sur cet
// ordinateur. En production, ce serait Supabase Auth et des règles RLS.
// =====================================================================

const Store = (() => {
  const CLE_COMPTES = "radeglan.comptes";
  const CLE_SESSION = "radeglan.session";
  const ITERATIONS = 600000;      // PBKDF2-SHA256, valeur recommandée par l'OWASP
  const ESSAIS_MAX = 5;           // limite d'essais de connexion...
  const BLOCAGE_MS = 30000;       // ...puis 30 secondes d'attente

  let echecs = 0;
  let bloqueJusqua = 0;

  // ---------- Outils ----------
  const enHex = (octets) =>
    [...new Uint8Array(octets)].map((b) => b.toString(16).padStart(2, "0")).join("");

  function aleatoire(nbOctets) {
    const octets = new Uint8Array(nbOctets);
    crypto.getRandomValues(octets);
    return enHex(octets);
  }

  async function hacher(motDePasse, sel) {
    const cle = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(motDePasse), "PBKDF2", false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: new TextEncoder().encode(sel), iterations: ITERATIONS, hash: "SHA-256" },
      cle, 256
    );
    return enHex(bits);
  }

  // Comparaison en temps constant, pour ne rien laisser deviner par la durée
  function egaux(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  const normaliser = (email) => String(email || "").trim().toLowerCase();

  function lireComptes() {
    try {
      return JSON.parse(localStorage.getItem(CLE_COMPTES)) || [];
    } catch {
      return [];
    }
  }

  function ecrireComptes(comptes) {
    localStorage.setItem(CLE_COMPTES, JSON.stringify(comptes));
  }

  // On ne renvoie jamais le hachage ni le sel à l'interface
  function versPublic(c) {
    return { id: c.id, prenom: c.prenom, email: c.email, jeton: c.jeton, creeLe: c.creeLe };
  }

  // QR02 : jeton aléatoire de 128 bits, sans aucune donnée personnelle
  const nouveauJeton = () => aleatoire(16);

  // ---------- US05 : inscription ----------
  async function inscrire({ prenom, email, motDePasse, consentement }) {
    // EN2 : pas de compte sans accord explicite
    if (consentement !== true) throw new Error("Vous devez accepter l'utilisation de vos données pour créer un compte.");
    prenom = String(prenom || "").trim();
    email = normaliser(email);
    if (prenom.length < 1 || prenom.length > 40) throw new Error("Le prénom doit faire entre 1 et 40 caractères.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("L'adresse email n'est pas valide.");
    if (String(motDePasse || "").length < 8) throw new Error("Le mot de passe doit faire au moins 8 caractères.");

    const comptes = lireComptes();
    // Message neutre : on ne confirme pas qu'une adresse est déjà inscrite (pas d'énumération)
    if (comptes.some((c) => c.email === email)) {
      throw new Error("Le compte n'a pas pu être créé. Si vous avez déjà un compte, connectez-vous.");
    }

    const sel = aleatoire(16);
    const compte = {
      id: aleatoire(8),
      prenom,
      email,
      sel,
      hachage: await hacher(motDePasse, sel),
      jeton: nouveauJeton(),
      consentementLe: new Date().toISOString(),
      creeLe: new Date().toISOString()
    };
    comptes.push(compte);
    ecrireComptes(comptes);
    localStorage.setItem(CLE_SESSION, compte.id);
    return versPublic(compte);
  }

  // ---------- US05 : connexion ----------
  async function connecter(email, motDePasse) {
    const maintenant = Date.now();
    if (maintenant < bloqueJusqua) {
      const secondes = Math.ceil((bloqueJusqua - maintenant) / 1000);
      throw new Error(`Trop d'essais. Réessayez dans ${secondes} s.`);
    }

    email = normaliser(email);
    const compte = lireComptes().find((c) => c.email === email);
    // On calcule un hachage même si le compte n'existe pas, pour un temps de réponse identique
    const hachage = await hacher(String(motDePasse || ""), compte ? compte.sel : "sel-factice");

    if (!compte || !egaux(hachage, compte.hachage)) {
      echecs += 1;
      if (echecs >= ESSAIS_MAX) {
        echecs = 0;
        bloqueJusqua = Date.now() + BLOCAGE_MS;
      }
      throw new Error("Email ou mot de passe incorrect.");
    }

    echecs = 0;
    localStorage.setItem(CLE_SESSION, compte.id);
    return versPublic(compte);
  }

  function deconnecter() {
    localStorage.removeItem(CLE_SESSION);
  }

  function compteCourant() {
    const id = localStorage.getItem(CLE_SESSION);
    if (!id) return null;
    const comptes = lireComptes();
    const compte = comptes.find((c) => c.id === id);
    if (!compte) return null;
    // Compte créé avant QR02 : on lui attribue un jeton
    if (!compte.jeton) {
      compte.jeton = nouveauJeton();
      ecrireComptes(comptes);
    }
    return versPublic(compte);
  }

  // ---------- QR02 : révocation ----------
  // L'ancien jeton est remplacé : un QR code perdu ou volé ne sert plus à rien
  function revoquerJeton() {
    const id = localStorage.getItem(CLE_SESSION);
    const comptes = lireComptes();
    const compte = comptes.find((c) => c.id === id);
    if (!compte) throw new Error("Vous n'êtes pas connecté.");
    compte.jeton = nouveauJeton();
    ecrireComptes(comptes);
    return versPublic(compte);
  }

  // ---------- QR01 : activation d'une borne ----------
  // Seule une borne activée avec son propre code peut identifier un bénévole
  const CLE_BORNE = "radeglan.borne";

  async function activerBorne(idBorne, code) {
    const borne = BORNES.find((b) => b.id === idBorne);
    const hachage = await hacher(String(code || ""), borne ? borne.sel : "sel-factice");
    if (!borne || !egaux(hachage, borne.hachageCode)) throw new Error("Code de borne incorrect.");
    localStorage.setItem(CLE_BORNE, borne.id);
    return { id: borne.id, nom: borne.nom };
  }

  function borneActive() {
    const borne = BORNES.find((b) => b.id === localStorage.getItem(CLE_BORNE));
    return borne ? { id: borne.id, nom: borne.nom } : null;
  }

  function desactiverBorne() {
    localStorage.removeItem(CLE_BORNE);
  }

  // Le QR code contient « RADEGLAN: » suivi d'un jeton de 32 caractères hexadécimaux
  function lireJeton(texte) {
    const t = String(texte || "").replace(/\s+/g, "");
    const jeton = t.startsWith("RADEGLAN:") ? t.slice(9) : t;
    return /^[0-9a-f]{32}$/i.test(jeton) ? jeton.toLowerCase() : null;
  }

  // QR01 : la borne retrouve le bénévole et ne reçoit que son prénom
  function identifierParJeton(texte) {
    if (!borneActive()) throw new Error("Aucune borne n'est activée.");
    const jeton = lireJeton(texte);
    const compte = jeton && lireComptes().find((c) => c.jeton === jeton);
    if (!compte) throw new Error("QR code inconnu ou révoqué.");
    return { prenom: compte.prenom };
  }

  // ---------- QR04 : enregistrement d'un dépôt pesé ----------
  const CLE_DEPOTS = "radeglan.depots";

  function lireDepots() {
    try {
      return JSON.parse(localStorage.getItem(CLE_DEPOTS)) || [];
    } catch {
      return [];
    }
  }

  // Réservé à une borne activée : un bénévole ne peut pas se créditer lui-même
  function enregistrerDepot(texte, poidsKg) {
    const borne = borneActive();
    if (!borne) throw new Error("Aucune borne n'est activée.");
    const poids = Math.round(Number(poidsKg) * 10) / 10;
    if (!(poids > 0 && poids <= 50)) throw new Error("Le poids doit être compris entre 0,1 et 50 kg.");
    const jeton = lireJeton(texte);
    const compte = jeton && lireComptes().find((c) => c.jeton === jeton);
    if (!compte) throw new Error("QR code inconnu ou révoqué.");

    const depots = lireDepots();
    depots.push({ id: aleatoire(8), benevoleId: compte.id, borneId: borne.id, poidsKg: poids, date: new Date().toISOString() });
    localStorage.setItem(CLE_DEPOTS, JSON.stringify(depots));
    const totalKg = depots.filter((d) => d.benevoleId === compte.id).reduce((t, d) => t + d.poidsKg, 0);
    return { prenom: compte.prenom, poidsKg: poids, totalKg: Math.round(totalKg * 10) / 10 };
  }

  // Le bénévole connecté ne voit que ses propres dépôts
  function mesDepots() {
    const id = localStorage.getItem(CLE_SESSION);
    const miens = id ? lireDepots().filter((d) => d.benevoleId === id) : [];
    const totalKg = miens.reduce((t, d) => t + d.poidsKg, 0);
    return { nombre: miens.length, totalKg: Math.round(totalKg * 10) / 10, depots: miens };
  }

  // ---------- US08 : inscription à une collecte en un clic ----------
  const CLE_INSCRIPTIONS = "radeglan.inscriptions";

  function lireInscriptions() {
    try {
      return JSON.parse(localStorage.getItem(CLE_INSCRIPTIONS)) || [];
    } catch {
      return [];
    }
  }

  function participer(collecteId) {
    const id = localStorage.getItem(CLE_SESSION);
    if (!id || !compteCourant()) throw new Error("Connectez-vous pour vous inscrire.");
    const collecte = COLLECTES.find((c) => c.id === collecteId);
    if (!collecte) throw new Error("Collecte introuvable.");
    if (new Date(collecte.debut) < new Date()) throw new Error("Cette collecte est déjà passée.");
    const inscriptions = lireInscriptions();
    // Une seule inscription par bénévole et par collecte, même en cliquant deux fois
    if (!inscriptions.some((i) => i.benevoleId === id && i.collecteId === collecteId)) {
      inscriptions.push({ benevoleId: id, collecteId, date: new Date().toISOString() });
      localStorage.setItem(CLE_INSCRIPTIONS, JSON.stringify(inscriptions));
    }
    return nombreInscrits(collecteId);
  }

  function estInscrit(collecteId) {
    const id = localStorage.getItem(CLE_SESSION);
    return !!id && lireInscriptions().some((i) => i.benevoleId === id && i.collecteId === collecteId);
  }

  // L'organisateur voit un nombre ; personne ne voit qui d'autre est inscrit
  function nombreInscrits(collecteId) {
    const collecte = COLLECTES.find((c) => c.id === collecteId);
    const reels = lireInscriptions().filter((i) => i.collecteId === collecteId).length;
    return (collecte ? collecte.inscritsDemo || 0 : 0) + reels;
  }

  function mesInscriptions() {
    const id = localStorage.getItem(CLE_SESSION);
    if (!id) return [];
    const ids = lireInscriptions().filter((i) => i.benevoleId === id).map((i) => i.collecteId);
    return COLLECTES.filter((c) => ids.includes(c.id))
      .sort((a, b) => new Date(a.debut) - new Date(b.debut));
  }

  // ---------- US23 : mon impact (kilos, collectes, badges) ----------
  const BADGES = [
    { id: "premiere-collecte", nom: "Première collecte", aide: "S'inscrire à une collecte", ok: (s) => s.collectes >= 1 },
    { id: "premier-depot", nom: "Premier dépôt", aide: "Déposer une première fois à une borne", ok: (s) => s.depots >= 1 },
    { id: "5kg", nom: "5 kg ramassés", aide: "Atteindre 5 kg déposés", ok: (s) => s.kg >= 5 },
    { id: "10kg", nom: "10 kg ramassés", aide: "Atteindre 10 kg déposés", ok: (s) => s.kg >= 10 },
    { id: "fidele", nom: "Fidèle de la rade", aide: "S'inscrire à 3 collectes", ok: (s) => s.collectes >= 3 }
  ];

  function monImpact() {
    if (!compteCourant()) throw new Error("Vous n'êtes pas connecté.");
    const { nombre, totalKg, depots } = mesDepots();
    const collectes = mesInscriptions();
    const stats = { kg: totalKg, depots: nombre, collectes: collectes.length };
    return {
      ...stats,
      dernierDepot: depots.length ? depots[depots.length - 1].date : null,
      collectesAVenir: collectes.filter((c) => new Date(c.debut) >= new Date()),
      badges: BADGES.map((b) => ({ id: b.id, nom: b.nom, aide: b.aide, obtenu: b.ok(stats) }))
    };
  }

  // ---------- EN2 : droit d'accès (correction après la revue du sprint 3) ----------
  // Tout ce qui est enregistré sur le bénévole connecté, sauf le hachage et le sel
  function exporterMesDonnees() {
    const compte = compteCourant();
    if (!compte) throw new Error("Vous n'êtes pas connecté.");
    const brut = lireComptes().find((c) => c.id === compte.id);
    return {
      exporteLe: new Date().toISOString(),
      compte: { ...compte, consentementLe: brut.consentementLe || null },
      depots: mesDepots().depots.map(({ borneId, poidsKg, date }) => ({ borneId, poidsKg, date })),
      inscriptions: lireInscriptions()
        .filter((i) => i.benevoleId === compte.id)
        .map(({ collecteId, date }) => ({ collecteId, date }))
    };
  }

  // ---------- EN2 : droit à l'effacement ----------
  // Supprime le compte et tous ses dépôts, puis ferme la session
  function supprimerMonCompte() {
    const id = localStorage.getItem(CLE_SESSION);
    if (!id) throw new Error("Vous n'êtes pas connecté.");
    ecrireComptes(lireComptes().filter((c) => c.id !== id));
    try {
      const depots = JSON.parse(localStorage.getItem("radeglan.depots")) || [];
      localStorage.setItem("radeglan.depots", JSON.stringify(depots.filter((d) => d.benevoleId !== id)));
    } catch {
      localStorage.removeItem("radeglan.depots");
    }
    // US08 : les inscriptions partent avec le compte
    localStorage.setItem(CLE_INSCRIPTIONS, JSON.stringify(lireInscriptions().filter((i) => i.benevoleId !== id)));
    localStorage.removeItem(CLE_SESSION);
  }

  return {
    inscrire, connecter, deconnecter, compteCourant, revoquerJeton, supprimerMonCompte,
    activerBorne, borneActive, desactiverBorne, identifierParJeton,
    enregistrerDepot, mesDepots,
    participer, estInscrit, nombreInscrits, mesInscriptions, monImpact, exporterMesDonnees
  };
})();
