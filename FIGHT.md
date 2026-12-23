# Le combat 3D dans Dink Duel (versions 82 à 87)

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
| Super | Énergie pleine : le coup signature du personnage, qui passe la garde. |
| Parade | Garde juste avant que le coup arrive (moins d’un cinquième de seconde) : le coup est renvoyé, l’attaquant chancelle et on peut frapper à coup sûr. Marche contre Dink, Drive et Smash, pas contre un super. |

## Haut, bas et prise (version 85)

Trois hauteurs, comme dans les jeux de combat en 3D :

- le Dink est haut : une garde accroupie passe dessous ;
- le Drive et le Smash sont au milieu : ils touchent une garde accroupie ;
- le coup Bas (un Dink aux chevilles) passe sous la garde debout. Garde avec le joystick vers le bas (ou Espace + flèche bas) : garde accroupie, qui l'arrête.

La Prise attrape l'adversaire qui reste debout, qu'il garde ou non. Elle rate un adversaire accroupi ou qui frappe. Appuyer sur Prise dans les 0,4 seconde après avoir été attrapé la casse. Une prise réussie fait tourner l'adversaire, le jette derrière soi (près d'une ligne de fond, il peut sortir).

Garder tout le temps ne marche donc plus : un coup bas ou une prise passe, et s'accroupir tout le temps prend des Drives.

## Un style par personnage (version 85)

Le bouton Spécial donne trois coups propres au personnage, selon le super équipé dans le Duel : Spécial seul, joystick vers l'adversaire + Spécial, joystick en arrière + Spécial. Les adversaires ont le style de leur super.

| Style | Spécial | → + Spécial | ← + Spécial |
| --- | --- | --- | --- |
| Grande allonge | Dink allongé (touche de loin) | Drive de loin (fonce) | Lob qui retombe (seulement de loin, fait décoller) |
| Toucher | Amorti (coup bas, sonne longtemps) | Dink croisé (attrape une esquive) | Position de contre (pare un Dink ou un Drive) |
| Puissance | Coup d'épaule (encaisse un coup et continue) | Drive lourd (casse la garde) | Smash au sol (frappe bas, fait décoller) |
| Précision | Bas ciblé | Passing (le Drive le plus rapide) | Coup précis (critique en contre) |
| Vitesse | Dink foncé (arrive en courant) | Volée rapide | Recul et frappe (un Drive rate d'abord) |
| Cuisine | Volée de cuisine (attrape une esquive) | Balle courbe (suit l'adversaire, se garde) | Smash sauté (passe au-dessus d'un coup bas, fait décoller) |

Le nom du coup s'affiche au-dessus du personnage quand il le lance. Le menu du combat liste les trois coups de votre style.

## Sensations (version 85)

- Poses plus marquées : élan plus profond, accompagnement complet, garde accroupie, coup bas un genou au sol, prise avec rotation, smash sauté, atterrissage écrasé.
- Réaction au coup selon d'où il vient : renversé en arrière par un coup vertical, tourné par un horizontal, plié par un coup bas.
- Coup critique (Coup précis en contre) : ralenti, éclair doré, « Critique ! ». Petit ralenti sur chaque gros coup.
- Sons propres au combat, faits dans le navigateur (aucun fichier) : élan, impact, gros impact, garde, parade (son métallique), prise, critique, super, cloche de manche, foule au K.O. Ils suivent le réglage son du Duel.

## Qui est qui, et la force des coups (version 85)

- Un fin anneau aux pieds de chaque combattant (bleu pour vous, rouge pour l'adversaire), un badge VOUS sur votre barre de vie, et une flèche VOUS au-dessus de votre tête au début de chaque manche seulement (Caro trouvait la flèche permanente trop lourde).
- La liste des coups, ouverte dans le menu et la pause : pour chaque attaque, le bouton ou la touche, la puissance et la vitesse en points (1 à 3), et ce qu'elle fait. Les trois coups de votre style et votre super de la même façon, puis la défense. Le bouton Combattre est au-dessus de la liste.
- Les boutons d'attaque montrent leur puissance en points, et chaque coup qui touche affiche ses dégâts en chiffres.

## Combos (version 84)

Après un coup qui touche, le bouton suivant part tout de suite (plus vite que d’habitude) :

- Dink, Dink, Dink ;
- Dink (ou deux) puis Drive ;
- Drive puis Smash, qui fait décoller l’adversaire ;
- en l’air, jusqu’à trois Dinks le touchent encore avant qu’il retombe.

Chaque coup porté sur un adversaire encore sonné compte dans le combo, affiché en grand de son côté de l’écran (« 3 coups »). Les dégâts baissent un peu à chaque coup du combo (10 % de moins par coup, jamais moins de la moitié), pour qu’un combo reste une récompense et pas une victoire sur un seul bouton. Le meilleur combo du match s’affiche à la fin.

L’adversaire fait pareil : il enchaîne quand son coup touche, réplique après avoir gardé, et à partir du milieu de l’échelle il lui arrive de parer.

Les six supers reprennent les noms du Duel : Lob arc-en-ciel (grand balayage), Drop plume (onde qui ralentit l’adversaire), Smash météore (énorme smash qui projette), Ligne laser (balle droite), Frappe éclair (rafale de quatre coups), Balle courbe (balle qui suit l’adversaire).

Un coup dans le vide coûte du temps, comme une frappe dans le vide au Duel : taper sans arrêt laisse ouvert. L’adversaire repère un joueur qui tape tout le temps : il garde, puis frappe entre deux coups.

## Le terrain et les manches

L’arène est un terrain de pickleball posé sur une scène. Le grillage retient sur les côtés. Derrière une ligne de fond, on tombe : c’est une sortie, qui donne la manche. Seul un gros coup (Smash, super, fin d’une série de Dinks) peut faire sortir. On ne peut jamais sortir en marchant. La ligne de fond s’allume en rouge quand un joueur s’en approche.

Une manche dure 60 secondes. Le premier à deux manches gagne. Au temps, celui qui a le plus de vie gagne la manche. Une victoire fait passer à l’adversaire suivant. Après le boss, un nouveau monde recommence, plus difficile.

## Commandes

Téléphone : le pouce gauche déplace (un joystick apparaît sous le pouce), le pouce droit tape les neuf boutons Dink, Drive, Smash, Bas, Garde (à tenir, joystick vers le bas pour la garde basse), Esquive, Prise, Spécial et Super. Le joueur est toujours à gauche de l’écran : droite pour avancer, gauche pour reculer, haut et bas pour tourner autour de l’adversaire.

Clavier : flèches ou WASD pour bouger, J Dink, K Drive, L Smash, B coup bas, G prise, P spécial, Espace garde (avec flèche bas : garde basse), U esquive (ou deux fois haut ou bas), O super, Échap pause.

## Tutoriel (versions 84 et 85)

Le premier combat commence par un tutoriel de deux minutes contre le premier adversaire, sans chrono et sans K.O. : onze étapes, chacune validée dès que le joueur la fait une fois (avancer, Dink, combo Dink puis Drive, garder, parer, coup bas, garde basse, prise, esquiver un Smash, Spécial, lancer le super). Pendant la garde, la parade et l’esquive, l’adversaire frappe au ralenti pour qu’on voie venir. Le bouton à utiliser clignote. « Passer » lance le vrai combat à tout moment. Si la parade rate trois fois, le tutoriel continue quand même. Le menu du combat propose ensuite de le refaire.

## Ce qu’on voit (version 84)

- Une grande barre d’énergie sous la vie, découpée en quatre, qui affiche SUPER quand elle est pleine.
- Une traînée de couleur suit la raquette pendant un coup, et la raquette s’allume pendant l’élan : vert Dink (se garde), bleu Drive et orange Smash (s’esquivent).
- Un anneau et un éclair blanc sur le corps touché, la caméra qui se rapproche un instant sur les gros coups, un ralenti sur une parade.
- Au début de chaque manche la caméra arrive de derrière l’adversaire ; au K.O. elle se rapproche de celui qui tombe. Les deux noms face à face avant la première manche, des confettis à la victoire.
- L’arène : bandes lumineuses autour de la scène (rouges aux lignes de fond), quatre tours d’éclairage derrière les tribunes, banderoles Dink Duel, deux écrans géants dans les coins avec les noms, des arbres et des nuages au loin.

Des lignes d’aide apparaissent une seule fois par appareil au bon moment : approcher et taper, enchaîner les Dinks, esquiver un Smash, casser une garde, lancer le super, se méfier du bord. Après une défaite, une ligne dit quoi changer.

## Téléphone (version 87)

Corrections après une critique de design des écrans sur téléphone :

- Téléphone tenu droit : la caméra garde moins de marge autour des combattants et tourne un peu vers votre côté (vous devant, l'adversaire un pas derrière). Les personnages passent de 15 % à 21 % de la hauteur de l'écran à 1,8 m l'un de l'autre (de 13 % à 18 % à 2,5 m). Quand quelqu'un est au sol ou en l'air, la caméra garde plus de marge pour que le corps reste dans l'image.
- Bouton Son : oui / non dans le menu du combat et en pause, à côté de Musique. Il allume le son du Duel, coupé au départ ; sans lui on n'entendait ni musique ni bruitages.
- Bouton Garde en blanc plein, texte foncé : il ne ressemble plus à un bouton désactivé.
- En français, une espace insécable avant « : », « ! », « ? » dans tous les textes du combat (« Esquives : 1 » ne se coupe plus).
- Les alertes sur le coup de l'adversaire (Smash, coup bas) disparaissent dès que ce coup est fini.

## Arènes et musique (version 86)

Trois arènes, chacune avec sa musique :

| Arène | Décor | Musique |
| --- | --- | --- |
| Stade | Ciel bleu, pelouse, tours d’éclairage, arbres, nuages | 128 battements par minute, la mineur, entraînante |
| Plage | Coucher de soleil, île de sable dans la mer, écume, palmiers, parasols, soleil bas | 108 battements par minute, ré majeur, plus détendue (claps, shaker) |
| Toit de nuit | Ciel violet, tours de la ville aux fenêtres allumées, lune, étoiles, néons roses | 140 battements par minute, mi mineur, électro avec nappes |

- Dans le menu du combat, une ligne Arène : Auto, Stade, Plage, Toit de nuit. Auto (par défaut) donne à chaque adversaire son arène à tour de rôle ; un choix reste enregistré.
- La musique est jouée par le navigateur (Web Audio), sans fichier à charger. Elle suit le son du Duel (coupé = pas de musique) et a son propre bouton Musique : oui / non dans le menu et l’écran de pause.
- Au dernier round, ou quand un combattant a moins d’un tiers de sa vie, une seconde ligne de mélodie et plus de cymbales arrivent.
- La musique s’arrête en pause, à la fin du match et quand l’onglet est caché.

Vérifié par `tests/fight-music.test.mjs` (chaque musique pas à pas, sans navigateur) et la partie 5 de `tests/fight-browser.mjs` (choisir chaque arène sur téléphone, la musique joue pendant le match, se coupe en pause).

## Ce qui n’est pas fait dans cette version

- Pas de jetons Dink pour une victoire en combat : l’économie du Duel reste telle quelle. C’est un choix à faire.
- Pas de combat du jour ni de partage.

## Équilibrage

Le réglage se mesure avec `node tools/fight-sim.mjs 40` : quatre joueurs simulés contre chaque adversaire, 40 matchs chacun. Mesures du 22 décembre 2026, version 85 (victoires sur 40) :

| Joueur simulé | 1 | 2 | 3 | 4 | 5 | 6 | Boss | Monde 2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tape 10 fois par seconde | 40 | 40 | 40 | 38 | 39 | 33 | 25 | 39 |
| Débutant (tape au hasard, tous les boutons) | 39 | 31 | 21 | 21 | 10 | 5 | 1 | 25 |
| Joueur posé (garde, s'accroupit, casse une prise sur trois) | 40 | 28 | 24 | 20 | 13 | 19 | 1 | 27 |
| Bon joueur (plus rapide, pare, casse une prise sur deux) | 40 | 33 | 31 | 33 | 22 | 15 | 6 | 32 |

Le joueur qui tape sans arrêt gagne encore souvent, comme en version 84 : l'adversaire le lit (il garde, puis frappe entre deux coups), mais un vrai joueur au doigt ne tape pas dix fois par seconde pendant une minute.

Contre un joueur qui reste sur place, l’adversaire frappe environ 0,9 fois par seconde au lieu de 0,6 en version 83. Une manche dure environ 20 secondes de jeu. Environ une manche sur six finit par une sortie. Taper deux fois ou plus avant que le coup touche ne lance pas d’enchaînement : un combo se tape au bon moment.

Les règles sont vérifiées par `tests/fight-engine.test.mjs` (sans navigateur) et le mode entier par `tests/fight-browser.mjs` (téléphone, ordinateur, téléphone à l’horizontale), qui enregistre des captures dans `test-results/fight/`.

## Fichiers

- `fight-engine.js` : règles, coups, adversaire (sans affichage).
- `fight.js` : les trois arènes 3D, la musique, les personnages, les écrans et les commandes.
- `vendor/three.module.min.js` : three.js r169 (licence MIT, `vendor/three-LICENSE.txt`), chargé seulement à l’ouverture du combat.
