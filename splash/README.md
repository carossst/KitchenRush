# Dink Duel Splash

Le jeu servi à la racine du site depuis le 28 décembre 2026 : un doigt, tu vises, ton joueur court et frappe seul. Premier à 4 points.
La page est `index.html`. L'ancien jeu reste à `classic.html` (anglais) et `classic-fr.html`, avec sa sauvegarde.
Pour revenir en arrière : annuler (Revert) la pull request qui a fait le remplacement.

## Jouer

- Sur le Mac : ouvre `index.html`.
- Sur le téléphone, même Wi-Fi : `python3 splash/splash-phone.py`, puis scanne le QR code.

## Fichiers

- `splash-engine.js` : règles, physique, Coco (sans dessin). Les réglages d'équilibre sont dans `TUNE`.
- `splash.js` : dessin, effets, commandes. `splash-audio.js` : bruitages synthétisés.
- `characters.js` : copie inchangée de celui du jeu.
- `sim.cjs` : `node splash/sim.cjs 600` rejoue des profils de joueurs. À relancer après tout réglage.
- `browser-test.mjs` : ouvre la page dans Chromium et WebKit, en taille téléphone, et joue.

## Ce qui reste à vérifier

Un vrai téléphone, et le son.
