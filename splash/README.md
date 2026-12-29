# Dink Duel Splash (prototype)

Prototype séparé de Dink Duel : un doigt, tu vises, ton joueur court et frappe seul. Premier à 4 points.
Il ne charge aucun fichier du jeu et ne touche pas à sa sauvegarde.

## Jouer

- Sur le Mac : ouvre `splash.html`.
- Sur le téléphone, même Wi-Fi : `python3 splash/splash-phone.py`, puis scanne le QR code.

## Fichiers

- `splash-engine.js` : règles, physique, Coco (sans dessin). Les réglages d'équilibre sont dans `TUNE`.
- `splash.js` : dessin, effets, commandes. `splash-audio.js` : bruitages synthétisés.
- `characters.js`, `qr-vendor.js` : copies inchangées de ceux du jeu.
- `sim.cjs` : `node splash/sim.cjs 600` rejoue des profils de joueurs. À relancer après tout réglage.
- `browser-test.mjs` : ouvre la page dans Chromium et WebKit, en taille téléphone, et joue.

## Ce qui reste à vérifier

Un vrai téléphone, et le son.
