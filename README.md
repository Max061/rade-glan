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

## Organisation des fichiers

- `index.html` : structure de la page
- `css/style.css` : charte graphique
- `js/data.js` : données de démo (remplace la base de données)
- `js/carte.js` : carte de la rade (US01)

## Règles du dépôt

- Un commit par tâche, avec l'identifiant de la story dans le message (ex. `US01 : affichage des collectes`).
- Chaque changement est relu par un autre membre avant d'être fusionné sur main.
