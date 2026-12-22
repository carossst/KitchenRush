# Le combat 3D dans Dink Duel (version 82)

## Le principe

Un mode bonus, à côté du Duel (choix de Caro le 21 décembre : « mode bonus, pas effacer le simple ») : les mêmes personnages s’affrontent directement à la raquette, dans une arène en 3D, comme dans un jeu de combat en 3D. Il s’ouvre depuis l’écran d’accueil (bouton « Bonus : combat 3D » sous le bouton principal, depuis la version 83), depuis l’onglet Jouer du menu du Duel (sous les réglages du match) ou par un lien `?duel=fight`. Le Duel (Simple, Double, Duel du jour, exercices) ne change pas.

Le style reste cartoon, parce que les adversaires s’inspirent de vrais joueurs qui ont accepté une ressemblance légère : un coup fait jaillir des étincelles et des balles de pickleball, un K.O. fait tourner des étoiles au-dessus de la tête. Jamais de sang.

Le joueur prend le personnage équipé dans le Duel, avec son apparence et le nom de son super. Les adversaires sont ceux du Duel, dans le même ordre (six adversaires puis le boss), dans leur tenue blanche. L’arène reprend les couleurs du terrain choisi dans le Duel. La difficulté du Duel (Détente, Standard, Défi) règle aussi celle du combat.

## Les coups

Chaque coup vient d’un coup de pickleball.

| Coup | Effet |
| --- | --- |
| Dink | Rapide et court, jusqu’à trois de suite quand il touche. Horizontal : il attrape un pas de côté. |
| Drive | Plus fort, plus loin. Vertical : un pas de côté l’évite. |
| Smash | Lent, la raquette monte haut avant (on le voit venir). Casse la garde, fait tomber, et près d’une ligne de fond il sort l’adversaire du terrain. |
| Garde | Arrête un Dink ou un Drive, pas un Smash. |
| Esquive | Un pas de côté : évite un Drive, un Smash et la balle droite, pas un Dink. |
| Super | Jauge pleine : le coup signature du personnage, qui passe la garde. |

Les six supers reprennent les noms du Duel : Lob arc-en-ciel (grand balayage), Drop plume (onde qui ralentit l’adversaire), Smash météore (énorme smash qui projette), Ligne laser (balle droite), Frappe éclair (rafale de quatre coups), Balle courbe (balle qui suit l’adversaire).

Un coup dans le vide coûte du temps, comme une frappe dans le vide au Duel : taper sans arrêt laisse ouvert. L’adversaire repère un joueur qui tape tout le temps : il garde, puis frappe entre deux coups.

## Le terrain et les manches

L’arène est un terrain de pickleball posé sur une scène. Le grillage retient sur les côtés. Derrière une ligne de fond, on tombe : c’est une sortie, qui donne la manche. Seul un gros coup (Smash, super, fin d’une série de Dinks) peut faire sortir. On ne peut jamais sortir en marchant. La ligne de fond s’allume en rouge quand un joueur s’en approche.

Une manche dure 60 secondes. Le premier à deux manches gagne. Au temps, celui qui a le plus de vie gagne la manche. Une victoire fait passer à l’adversaire suivant. Après le boss, un nouveau monde recommence, plus difficile.

## Commandes

Téléphone : le pouce gauche déplace (un joystick apparaît sous le pouce), le pouce droit tape les boutons Dink, Drive, Smash, Garde (à tenir), Esquive et Super. Le joueur est toujours à gauche de l’écran : droite pour avancer, gauche pour reculer, haut et bas pour tourner autour de l’adversaire.

Clavier : flèches ou WASD pour bouger, J Dink, K Drive, L Smash, Espace garde, U esquive (ou deux fois haut ou bas), O super, Échap pause.

Des lignes d’aide apparaissent une seule fois par appareil au bon moment : approcher et taper, enchaîner les Dinks, esquiver un Smash, casser une garde, lancer le super, se méfier du bord. Après une défaite, une ligne dit quoi changer.

## Ce qui n’est pas fait dans cette version

- Pas de jetons Dink pour une victoire en combat : l’économie du Duel reste telle quelle. C’est un choix à faire.
- Pas de combat du jour ni de partage.
- Pas de son propre au combat : il reprend les sons du jeu (coupés par défaut, comme dans le Duel).

## Équilibrage

Le réglage se mesure avec `node tools/fight-sim.mjs 40` : trois joueurs simulés contre chaque adversaire, 40 matchs chacun. Mesures du 21 décembre 2026 (victoires sur 40) :

| Joueur simulé | 1 | 2 | 3 | 4 | 5 | 6 | Boss | Monde 2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tape 10 fois par seconde | 40 | 40 | 40 | 39 | 38 | 24 | 8 | 40 |
| Débutant (tape au hasard) | 39 | 39 | 36 | 34 | 14 | 3 | 0 | 31 |
| Joueur posé (garde, esquive, punit) | 40 | 37 | 37 | 37 | 32 | 21 | 7 | 38 |

Une manche dure environ 20 secondes de jeu, un match une minute. Environ une manche sur cinq finit par une sortie.

Les règles sont vérifiées par `tests/fight-engine.test.mjs` (sans navigateur) et le mode entier par `tests/fight-browser.mjs` (téléphone, ordinateur, téléphone à l’horizontale), qui enregistre des captures dans `test-results/fight/`.

## Fichiers

- `fight-engine.js` : règles, coups, adversaire (sans affichage).
- `fight.js` : l’arène 3D, les personnages, les écrans et les commandes.
- `vendor/three.module.min.js` : three.js r169 (licence MIT, `vendor/three-LICENSE.txt`), chargé seulement à l’ouverture du combat.
