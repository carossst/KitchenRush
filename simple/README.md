# Le Simple à un doigt

Depuis la version 88, un match en Simple se joue ici : on glisse le pouce pour viser, le joueur court et frappe seul.
Le Duel (`duel.js`) l'affiche dans un cadre, envoie l'adversaire, et garde l'échelle, les jetons et l'historique.
Le double, le Duel du jour, les exercices et le combat 3D ne changent pas.

- L'ancien Simple : ajoute `?single=classic` à l'adresse.
- `simple-engine.js` : règles et adversaire. Les réglages sont dans `TUNE`.
- `simple.js`, `simple-audio.js`, `simple-wording.js` : dessin, commandes, sons, textes.
- `sim.cjs` : `node simple/sim.cjs 600` rejoue des profils de joueurs. À relancer après tout réglage.
- `browser-test.mjs` : joue un match dans Chromium et WebKit en taille téléphone.

Pas encore en Simple : le choix du terrain, les pouvoirs des personnages, les effets, les styles des adversaires et le score à l'engagement.
