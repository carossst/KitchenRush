# Dink Duel (dépôt KitchenRush) : fiche de passation

État au 22 décembre 2026. Version 84 (`config.js`), `main` `225c31e`, tests GitHub verts (rapides et navigateur), publication GitHub Pages réussie.

## Par où commencer

1. Cette fiche.
2. `HANDOFF.md` pour les conventions. Attention : son bloc « START HERE » date de la version 16 et les notes par version s'arrêtent à la 78. Pour 79 à 84, lire `git log` et `FIGHT.md` (combat 3D).
3. `README.md` pour les principes produit, `CLAUDE.md` pour la boucle d'amélioration.

## Lancer

```bash
python3 -m http.server 8123
```

Puis http://localhost:8123/ (`?lang=fr`, ou `fr.html`). Aucun build.

## Tester

```bash
npm ci
npm run test:syntax && npm run test:fast     # rapide, sans navigateur
npm run test:browser                          # Playwright + Chromium requis
npm run test:smoke                            # matchs joués par un robot, environ 5 min
npm run test:fight                            # combat 3D dans le navigateur
```

## Mettre en ligne

Fusion dans `main` : GitHub Pages publie en 1 à 2 minutes (https://carossst.github.io/KitchenRush/). Augmenter `version` dans `config.js` à chaque changement de fichier publié (pas pour la documentation).

## Décisions à ne pas rouvrir

- Nom affiché « Dink Duel ». Le dépôt, l'adresse, les noms de fichiers et la clé `kitchen_rush_v1` gardent « Kitchen Rush » : changer la clé effacerait la progression.
- Les jetons Dink se gagnent en jouant : pas d'argent réel ni de tirages payants pour eux.
- Le combat 3D est un mode bonus ; le Simple reste. Le combat ne donne pas de jetons (pas encore décidé).
- Fusion seulement quand la propriétaire le demande.

## Ce qui reste

- L'adresse de contact de `privacy.html`, `terms.html` et `success.html` est sur `kitchenrush.app`, qui n'est pas à la propriétaire. À remplacer.
- Paiement non opérationnel (`config.js` contient des `REPLACE_WITH_...`). Décider : lancer ou retirer.
- Essais sur de vrais téléphones, relecture des textes par une personne de langue maternelle.

## Ce qui tourne sans IA

Tout le jeu (statique), les tests GitHub à chaque pull request, la publication, les simulations (`tools/fight-sim.mjs`, `tests/duel-smoke.mjs`), l'affiche et son QR (`tools/make-qr.py`).

## Pièges

- `fr.html` et `manifest.fr.json` sont générés : modifier `index.html` puis `npm run build:fr`.
- Textes uniquement dans `wording*.js`. Après un texte modifié, le relire sur un écran étroit.
- Un nouveau script doit aussi être ajouté à la liste de `sw.js`.

## Travailler avec un agent moins fort (local ou Codex)

- Partir de `main` à jour (`git pull`). La propriétaire et d'autres sessions modifient aussi le dépôt.
- Une seule petite tâche à la fois, sur une branche à part, avec une pull request. La propriétaire fusionne.
- Lancer les vérifications avant et après. Si un test casse, annuler le changement plutôt que modifier le test.
- Demander avant tout ce qui dépense, met en ligne, envoie un message ou touche aux données des joueurs.
- Jamais de clé, de mot de passe ou de donnée personnelle dans Git.
