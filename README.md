# Rade Glan (version locale)

Application web en HTML, CSS et JavaScript, sans installation ni serveur.

## Lancer l'appli

Double-cliquer sur `index.html` : elle s'ouvre dans le navigateur.
La librairie Leaflet et le fond de carte se chargent depuis Internet.

À partir du sprint 3 (lecture du QR code avec la caméra), lancer plutôt un petit serveur local :

```
python -m http.server 8000
```

puis ouvrir http://localhost:8000

## Démonstration

- **Compte bénévole** : bouton « Se connecter », puis « Créer un compte ». Le QR code apparaît dans « Mon compte ».
- **Mode borne** : bouton « Mode borne ». Codes de démonstration des points de dépôt :
  - port du Château : `CHATEAU-2027`
  - port de Lanvéoc : `LANVEOC-2027`
- Sans caméra, la borne lit le QR code depuis l'image PNG téléchargée dans « Mon compte », ou par saisie du code de secours.
- **Collecte** : clic sur un repère ou sur le bandeau « collectes à venir ». La fiche donne les consignes de sécurité, les trois parkings les plus proches (vue satellite et itinéraire) et le bouton « Je participe ».
- **Mon impact** : bouton visible une fois connecté. Kilos déposés, dépôts, collectes et badges.
- Les comptes, les inscriptions et les dépôts sont simulés dans le stockage du navigateur : ils restent sur cet ordinateur.

## Organisation des fichiers

- `index.html` : structure de la page
- `css/style.css` : charte graphique
- `js/ui.js` : notifications de l'interface
- `js/data.js` : données de démo (collectes, points de dépôt, parkings, consignes ; remplace la base de données)
- `js/carte.js` : carte, fonds plan/satellite, fiche d'une collecte (inscription, parkings, consignes), points de dépôt
- `js/store.js` : comptes, QR code, bornes, dépôts et inscriptions (simule la base de données)
- `js/compte.js` : connexion, « Mon compte » et page « Vos données »
- `js/impact.js` : « Mon impact » (kilos, collectes, badges)
- `js/borne.js` : mode borne (lecture du QR code, pesée, crédit)

## Règles du dépôt

- Un commit par tâche, avec l'identifiant de la story dans le message (ex. `US01 : affichage des collectes`).
- Chaque changement est relu par un autre membre avant d'être fusionné sur main.
