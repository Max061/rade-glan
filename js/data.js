// =====================================================================
// Rade Glan - Données de démo (Maxime)
// Remplace la base de données : tout est dans ce fichier.
// Coordonnées approximatives, à ajuster si un point est mal placé.
// =====================================================================

const COLLECTES = [
  {
    id: 1,
    titre: "Ramassage du Moulin-Blanc",
    lieu: "Plage du Moulin-Blanc",
    commune: "Brest",
    lat: 48.3953, lng: -4.4313,
    debut: "2027-01-09T10:00:00+01:00",
    fin: "2027-01-09T12:00:00+01:00",
    description: "Ramassage sur la laisse de mer à marée descendante.",
    materiel: "Gants et sacs fournis",
    consigne: "On suit la mer qui descend : retour au point de RDV à 11 h 30, avant la remontée."
  },
  {
    id: 2,
    titre: "Défi du Passage",
    lieu: "Plage du Passage",
    commune: "Plougastel-Daoulas",
    lat: 48.3893, lng: -4.3958,
    debut: "2027-01-16T14:00:00+01:00",
    fin: "2027-01-16T16:00:00+01:00",
    description: "Nettoyage de la grève sous le pont Albert-Louppe.",
    materiel: "Bottes conseillées",
    consigne: "Grève vaseuse sous le pont : bottes obligatoires, on ne s'éloigne pas de la cale."
  },
  {
    id: 3,
    titre: "Anse de Camfrout",
    lieu: "Anse de Camfrout",
    commune: "Le Relecq-Kerhuon",
    lat: 48.3965, lng: -4.3940,
    debut: "2027-01-23T10:00:00+01:00",
    fin: "2027-01-23T12:30:00+01:00",
    description: "Collecte dans l'anse, beaucoup de plastiques et de cordages.",
    materiel: "Gants fournis",
    consigne: "Vase molle au fond de l'anse : on reste sur la zone indiquée par l'organisateur."
  },
  {
    id: 4,
    titre: "Plage du Dellec",
    lieu: "Plage du Dellec",
    commune: "Plouzané",
    lat: 48.3560, lng: -4.5640,
    debut: "2027-01-30T10:00:00+01:00",
    fin: "2027-01-30T12:00:00+01:00",
    description: "Ramassage en famille, accessible aux enfants.",
    materiel: "Sacs fournis",
    consigne: "Les enfants restent sous la surveillance d'un adulte, loin des rochers."
  },
  {
    id: 5,
    titre: "Port du Château",
    lieu: "Port du Château",
    commune: "Brest",
    lat: 48.3803, lng: -4.4955,
    debut: "2027-02-06T09:30:00+01:00",
    fin: "2027-02-06T11:30:00+01:00",
    description: "Collecte des déchets flottants et des quais.",
    materiel: "Gilet et gants fournis",
    consigne: "Gilet de sauvetage obligatoire sur les pontons, pas de ramassage dans l'eau."
  }
];

// US18 : « consigne » complète les consignes générales pour ce lieu précis.

// =====================================================================
// QR03 : points de dépôt pilotes (TD2), positions vérifiées sur OpenStreetMap
// Chaque borne s'active avec un code propre. On ne stocke que le hachage
// PBKDF2 du code, jamais le code lui-même. Codes de démo : voir le README.
// =====================================================================

const BORNES = [
  {
    id: "borne-chateau",
    nom: "Point de dépôt du port du Château",
    lieu: "Capitainerie du port du Château",
    commune: "Brest",
    lat: 48.3790, lng: -4.4893,
    horaires: "Tous les jours, 8 h - 19 h",
    sel: "b57a08fb1c3ea6d30091627c40ee72d1",
    hachageCode: "4f05ee20413eca7f6da996e5df0a4dfc4156f1b8f45597fd9171a0ab39ccb90f"
  },
  {
    id: "borne-lanveoc",
    nom: "Point de dépôt du port de Lanvéoc",
    lieu: "Cale de Lanvéoc",
    commune: "Lanvéoc",
    lat: 48.2922, lng: -4.4595,
    horaires: "Tous les jours, 9 h - 18 h",
    sel: "e20d94cb50f9a669c428603624fcd669",
    hachageCode: "407509318b977b3348e23719a05dbd8ebe36aa9536229666823dd038c8dfc71d"
  }
];

// =====================================================================
// US18 : consignes de sécurité, valables pour toutes les collectes
// =====================================================================

const CONSIGNES_SECURITE = [
  "Regardez l'heure de la marée et ne vous laissez pas couper la retraite par la mer qui monte.",
  "Portez des gants et des chaussures fermées, des bottes sur la vase.",
  "Ne touchez pas aux objets dangereux (seringues, bouteilles de gaz, fusées de détresse, bidons de produits) : signalez-les à l'organisateur.",
  "Évitez les rochers glissants et restez à portée de vue du groupe.",
  "Un sac trop lourd se porte à deux. Buvez de l'eau et protégez-vous du soleil."
];
