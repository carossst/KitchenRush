# Kitchen Rush — handoff notes

## Reprise prioritaire pour Claude Code — Dink Duel Splash · 28 décembre 2026

**Commencer par [splash.html](splash.html).** Carole a validé la direction arcade et cartoon pour un essai indépendant. Le Duel actuel lui semble difficile à contrôler, lent et frustrant, même après une victoire. Le critère de réussite est simple. Après une défaite, a-t-elle envie de sourire, de toucher « Revanche » puis de faire essayer le jeu à quelqu’un ?

### Périmètre et état du dépôt

- Lire le `AGENTS.md` du dossier parent et le [README](README.md). Travailler uniquement dans `KitchenRush-github/` sur `main`. Les anciennes consignes de création de branche ci-dessous sont historiques.
- Conserver le jeu original intact. Modifier uniquement les fichiers dédiés à Splash. La page utilise [characters.js](characters.js) en lecture seule pour dessiner les joueurs. Elle ne dépend ni du menu ni des sauvegardes du Duel.
- Au 28 décembre après synchronisation, `main` local est à `fe2c0d5`, deux commits devant `origin/main` à `473bc9f`. Seul `splash.html` diffère entre ces deux versions, ajouté dans `a9c3387`. Splash est déjà suivi par Git en local. Il est absent de cette version distante. Vérifier de nouveau avant de travailler. Aucun commit, envoi ou déploiement sans accord de Carole.

### Essayer la version actuelle

Depuis `KitchenRush-github/`, lancer `python3 -m http.server 8137 --bind 127.0.0.1` puis ouvrir [Splash sur le Mac](http://127.0.0.1:8137/splash.html). Pour un essai sur téléphone, vérifier l’adresse Wi-Fi actuelle du Mac et servir uniquement `splash.html` et `characters.js` sur le réseau local. L’ancien serveur était temporaire. Aucune confirmation de jeu sur téléphone réel à ce stade.

- Match solo de 40 secondes contre Coco sur un terrain tropical. Toucher une moitié du terrain, utiliser les boutons ou les flèches du clavier. Le personnage se déplace et frappe seul. On peut préparer et corriger la direction avant le contact.
- Au deuxième renvoi de l’échange, Coco protège un côté. Le jeu indique où viser. Tous les trois renvois du joueur, la balle géante passe la garde. La charge se conserve entre les points. Sons synthétiques, plongeon de Coco, pause et revanche sont déjà présents.
- Pour reprendre le code, lire `choose()` et `incoming()` pour la visée et la garde, `strike()` et `tick()` pour la frappe et le score, `actor()` et `draw()` pour le rendu.

### Prochain essai à mener

1. Jouer trois manches avant toute modification. Comparer une visée toujours identique, une alternance mécanique et une stratégie qui observe Coco. Mesurer les scores et la longueur des échanges. Une simulation en visant toujours du même côté gagnait encore 6 à 3 après ajout de la garde. Ce résultat isolé est à reproduire.
2. Tester en priorité la lecture des mouvements de Coco. L’indication « VISE À GAUCHE / DROITE » donne actuellement la réponse. Chercher à rendre le contre-pied satisfaisant tout en gardant le premier échange facile à une main.
3. Travailler le rythme, la sensation d’impact et les réactions comiques. Essayer une surprise à la fois. Raquette géante, balle de feu et multiballe restent des pistes à tester. Garder la boutique, les comptes, les niveaux et les récompenses hors de cet essai.

**Vérifications déjà faites.** Essais automatisés dans Chrome en 320 × 568, 390 × 844, 844 × 390 et 1366 × 768, avec commandes tactiles simulées, clavier, pause, score et revanche. Vérifications ponctuelles en clair, sombre et mouvement réduit. Aucun test automatisé dédié à Splash enregistré dans le dépôt. Le plaisir de jeu reste à valider avec Carole sur téléphone.

## Prompt de Carole pour Claude Code — Dink Duel Splash

Je souhaite poursuivre le développement de mon jeu Dink Duel (anciennement Kitchen Rush).

### Dossier de travail

`/Users/carole/Documents/ApplicationsHTML/KR Kitchen Rush /KitchenRush-github/`

Lis d’abord `AGENTS.md` à la racine du workspace, puis `HANDOFF.md` et `README.md`.

- Travaille exclusivement dans `KitchenRush-github/`.
- Conserve intégralement le jeu actuel. Ne modifie pas les fichiers du jeu original.
- Ne publie rien et ne fais aucun commit sans mon accord.
- Préserve les modifications locales existantes.

### Prototype à reprendre

Codex a créé un prototype expérimental indépendant appelé Dink Duel Splash, dans `splash.html`.

C’est cette direction que je souhaite poursuivre. Examine le code existant et teste-le avant de commencer. Tu peux créer des fichiers supplémentaires dédiés au prototype si nécessaire.

### Pourquoi ce changement ?

Le jeu original est trop compliqué, difficile à contrôler, frustrant, trop lent et finalement peu amusant, même lorsque l’on gagne.

Je souhaite retrouver le plaisir immédiat d’un excellent jeu mobile arcade, avec une dimension complètement délirante.

### La direction créative

Un mélange de pickleball arcade et de jeu cartoon déjanté.

- Jouable avec un seul doigt.
- Déplacements et frappes automatiques.
- Le joueur décide principalement où envoyer la balle.
- Possibilité de préparer son coup à l’avance.
- Prise en main intuitive en moins de 5 secondes, sans apprentissage fastidieux.
- Matchs courts de 30 à 60 secondes et revanche immédiate.

### Ce que je veux améliorer en priorité

1. **Le plaisir de frapper.** Des impacts satisfaisants, des bruitages variés, des accélérations, des traînées de balle, des effets visuels et des smashs spectaculaires. Chaque frappe doit procurer une sensation agréable.
2. **Le rythme.** Des échanges dynamiques, une intensité progressive, peu de temps morts et des retournements de situation. Évite les séquences répétitives.
3. **Les personnages.** Des personnages expressifs et attachants avec des personnalités originales. Ils peuvent courir, plonger, glisser, rater une balle de manière ridicule, célébrer, bouder ou provoquer gentiment leur adversaire.
4. **Le côté délirant.** Explore la balle géante déjà présente, une raquette gigantesque, une balle qui prend feu ou se divise, un adversaire projeté dans le décor ou un terrain qui réserve des surprises. Sélectionne les meilleures idées sans surcharger le jeu.
5. **La stratégie.** Le joueur doit sentir qu’il est responsable de ses victoires. Faire courir l’adversaire, le prendre à contre-pied, exploiter une ouverture et déclencher un smash doivent être naturels et gratifiants. Évite que le jeu se résume à appuyer alternativement sur deux boutons ou à suivre des indications à l’écran. Le joueur doit pouvoir observer son adversaire et prendre de vraies décisions.
6. **La qualité visuelle.** Conserve l’univers tropical et coloré du prototype et pousse la qualité graphique vers celle d’un véritable jeu mobile professionnel. Travaille les animations, les proportions, la profondeur, les ombres, les expressions et la fluidité.
7. **Le mobile.** Le téléphone en portrait est la priorité absolue. Vérifie la jouabilité à une main, la visibilité de la balle, les zones tactiles et les performances sur différents formats d’écran.

### Méthode de travail

Commence par analyser le prototype actuel avec un regard critique de game designer expérimenté. Identifie ce qui risque de devenir ennuyeux après trois parties.

Puis améliore concrètement le prototype. Tu as carte blanche pour expérimenter dans les fichiers qui lui sont exclusivement dédiés, sans toucher au jeu original.

Teste réellement le résultat dans un navigateur, simule plusieurs profils de joueurs et plusieurs matchs. Vérifie notamment qu’une stratégie répétitive ne permet pas de gagner systématiquement.

Prépare-moi également un accès depuis mon téléphone sur le même réseau Wi-Fi que mon Mac, avec un QR code si possible.

Ne développe pas encore de boutique, de monnaie, de comptes, de classements, de niveaux complexes ou de systèmes de récompenses. Notre priorité est de rendre une seule minute de jeu véritablement amusante.

### Le critère de réussite

Je veux perdre une partie, sourire et appuyer immédiatement sur « Revanche ».

Je veux aussi avoir envie de tendre mon téléphone à quelqu’un en lui disant « Tiens, essaie ça ! ».

Sois créatif, ambitieux et critique. Si une mécanique existante du prototype ne fonctionne pas, ose la repenser.

Réponds-moi en français et reste concis.

## Historique du jeu original — version 16, 2026-11-16

**Where things are**
- Everything is merged into `main` (PRs #2 to #8). Live site (GitHub Pages, deploys from `main`, takes 1-2 minutes):
  https://carossst.github.io/KitchenRush/ (`?lang=fr` / `?lang=en`; poster: `poster.html?lang=fr|en`). Footer shows the version.
- Start new work on a **new branch from `main`**, push it, open a **draft PR**. Do not merge or mark ready unless the owner says so.
- Repo: `carossst/KitchenRush`. PR #1 (`improve/pickleball-rally`, another agent's rally game) was **closed without merging** by the owner on 2026-11-16; the branch is kept as a read-only reference and must NOT be merged:
  it conflicts with `main` and replaces the UI. Treat it as a reference (see "What was taken from the rally branch").
- Other owner repos seen read-only: `carossst/pickleballgame` = the Pickleball Rules Quiz (domain www.pickleballrulesquiz.com, has its own
  `poster.html`; the owner once reported a font-colour bug there: question text white on a light box, not investigated),
  `carossst/CoffeeGameGithub` = a coffee quiz. The owner's Arkanoid-style prototype with US/French players is NOT in any repo; it was hosted by the
  other agent (ChatGPT "Sites"), address given by the owner but never opened (the owner only wanted the chat read). Don't use real player names.

**What the game is now**: the original arcade (Classic / Daily / Power Run, in `ui.js` + `game.js`) plus **Duel** (`duel.js`), the main mode:
aimed rallies against AI, singles or doubles, slow motion at contact, 7-opponent ladder with a final boss, worlds, 6 courts, powers and capsules,
coins and 7 fictional players, daily duel, tutorial, FR/EN. Details in the sections below, newest last.

**How to run and test** (no build; needs `python3`, `node`, and `playwright` for the browser tests)
```bash
python3 -m http.server 8123          # then open http://localhost:8123/
node tests/wording.test.mjs          # texts: keys, placeholders (fast, no browser)
node tests/duel-rules.mjs            # rules and features, drives the game directly (about 10 s)
node tests/duel-smoke.mjs            # bot-played matches, catches stalls (about 5 min)
```
Run all three before every Duel change. Poster QR: `python3 tools/make-qr.py` (needs `pip install segno`).

**Working agreements with the owner** (French speaker; replies in French; keep answers short, they are token-limited)
- Ask before merging; "fusionne" means: mark the draft PR ready and merge it. Create PRs as drafts.
- Soft currency only: no real money, no random paid packs (legal/ethical reasons, see the audit). Real athlete names need permission (legal).
- Never publish a design claim you did not test; say what is unverified (nothing was playtested by humans or on a real phone).
- This session widened the sandbox network allowlist once for a site and removed it again; nothing is left open.

**Locked decisions** (confirmed by the owner; do not reopen without her agreement)
- Soft currency only: no real money, no random paid packs.
- No real athlete names in the repo (pun names exist behind `duelNames: "fun"`, default neutral, by the owner's decision, pending a legal check); the rally branch's `players.js` must not be ported.
- PR #1 (rally branch) is closed; the branch stays as a reference. Merge only when the owner says "fusionne" (draft PRs first).
**Open decisions**: the legal check before `duelNames` is switched to `"fun"`, native-speaker review of the 12 pun names and of the per-edition looks, final public domain,
payment architecture. Decided and DONE in this PR: 6 characters (same in both editions, only names and look differ), per-edition look, capsule = +1 super charge, names switch (default neutral).

**Goal of the 2026-11-18 batch (done, version 17):** make the game safe to hand around and easy to distribute: CI on every PR, a French entry page,
a shareable score image, a tagged-link pilot with optional anonymous statistics, sound and vibration rules, and locked documentation.
Details in "Goal, CI and tooling (version 17)" at the end of this file. **CI ran green on GitHub for PR #12** (jobs "Syntax and fast tests" and "Browser tests", about 4 minutes).

**Priorities next** (from the owner to-do list and the audit): 1) human playtest on real phones and read the exported playtest data
(Progress tab "Copy my playtest data"); 2) sound design and haptics; 3) daily quests and coin sinks (cosmetics, upgrades), raise prices;
4) colour-blind-safe power cues; 5) translate the remaining screens (paywall, share card, legal pages); 6) decide the payment architecture
or remove it; 7) final domain, then regenerate the QR codes. Sections below are chronological: later sections supersede earlier details.

Written for whoever (human or AI) picks this up next. Read `README.md` first for product
intent; this file covers the state of the code, what was changed recently, what is known
to be broken, and how to verify work.

**Practical rules (found by a cold-start test of this document)**
- **Which tests when**: `wording.test.mjs` and `duel-rules.mjs` after every change. `duel-smoke.mjs` (about 5 minutes, 4 bot-played scenarios: singles
  bot, doubles-left bot, doubles idle, daily bot) before opening any PR that touches Duel gameplay, physics, the render loop or the menu; skip it for
  copy-only, CSS-only or docs-only changes.
- **Version bump**: increase `version` in `config.js` once per PR that changes shipped files (so the service worker refreshes); not for docs-only PRs.
- **Numbering**: `unlock` in `VENUES` is a 0-based opponent index; the UI shows `unlock + 1` ("Reach opponent 5" means `unlock: 4`). `VENUE_ORDER` is the order
  of the court picker; `AUTO` maps each ladder step to a court (7 entries, same length as `LADDER`) and is a separate decision.
- **Adding a court**: entry in `VENUES`; id in `VENUE_ORDER`; English and French names in `wording.duel.venues` and `wording.duelFr.venues` (both in `wording.js`);
  the id in the "every venue renders" list of `tests/duel-rules.mjs`; look at portrait and landscape screenshots (colours are only verified by eye).
- **Where French lives**: app screens in `wording-fr.js`; the Duel's French is `duelFr` inside `wording.js`.
- **Playwright**: preinstalled in the original cloud sandbox; elsewhere run `npm i -D playwright && npx playwright install chromium` (the tests `require("playwright")`).

## Version 78 (2026-12-18): a tap waits for the ball, new token curve

- Built on top of v77 (Caro's playability update: friend challenge on the Daily share, open court cue "VISEZ ICI").
- One tap while the ball comes is kept and fires when the ball is in reach (white dashed ring under the player). A tap kept
  more than 0.6 s before can never be a perfect hit; a second tap on the same ball cancels the first.
- Players cost 150, 250, 400, 600, 900; a win pays 30 + 8 per level + 25 per world (+60 boss); missions pay 10, none in the very first match.
- Sim (fresh save, 48 matches): novice level 2 2 -> 24 wins; steady level 2 29 -> 26, level 4 6 -> 4; nonstop tapping 0.

## Version 76 (2026-12-17): honest point texts, why a ball got past you, paddle tap after a won point

Caro: "on comprend pas pourquoi on touche la balle parfois" and "le texte pour autre equipe pas juste".
- An opponent miss with nothing in your shot behind it (no run, perfect hit, drop or top spin) now says "Leur faute : une balle facile mise dans le filet / envoyée dehors" instead of a plain "Leur balle est sortie". About 23 % of your points were such easy misses.
- A ball that bounces twice on your side says why, from what you did with that ball (`_noteTap` in `_swing`, `_greenBall` from the frame, `_missWhy`): tapped before the ring ("Trop tôt"), the ring was green with no tap, or never in reach ("Trop loin"). In doubles only for the ball that was closer to you than to your partner. A tap on the ring that still missed keeps the old line.
- Celebration: in doubles the partners who win the point walk to each other and tap paddles (state "tap" in characters.js, `_celebrate` brings their paddles together on screen, small spark and a "pock" for your team). A singles winner pats the paddle with the free hand ("clap") then cheers. Reduced motion: no walk, the old cheer.
- Measuring note: sim runs at "stage 0" without a fresh save drifted to level 2 after the first win. Clean runs (fresh save each match): novice with placement help wins 16/16 at level 1, alone 4/16; at level 2 (no help) 0/16 and returns 51 % (26 % of balls tapped before the ring); steady player 10/16 at level 2.

## Version 75 (2026-12-17): character cards say what the player does better, no weakness line
- Caro (2026-12-17) found Jay's card still unclear: "Atout : Droitier. 40 % de temps en plus pour viser." and
  "Point faible : Vitesse et portée normales." Right-handed is not a strength (the hand is looks only), "40 % of time"
  did not say what changes in a match, and "normal speed" is not a weakness.
- Every player has exactly one plus and no minus in the rules, so Caro chose to remove the weakness line
  (`playerWeakness`, `weaknessLabel` are gone from the select card and the profile modal).
- `playerSkill` now says in plain words what happens in a match, with no number: Jay the slow motion lasts longer to aim,
  Noé runs faster, Cyril reaches farther, Myriam starts with the gauge at one third, Valentine smashes more balls and harder,
  Laura gets more energy capsules. The hand moved to `playerHand`, shown under the name only when the drawn player is
  left-handed (Laura, French fun edition: "Gauchère").
- Tests: the card test now also fails on a weakness line, "Droitier"/"Right-handed" or a number with a unit; the Laura test
  checks "Gauchère" under her name and no hand line for Jay.

## Version 74 (2026-12-17): three opponents each play their own way
- Caro (2026-12-17): "super fais tout ça" on the three-game review; its last Dink Duel point was "give each opponent a way of
  playing, and show its intent". Measured on v73 (sim, 96 matches each): always playing drops, or always top spin, beat every
  opponent of world 1 (Bo 92 and 96/96, Ace 96 and 96/96), so no opponent asked for a different answer.
- `LADDER[i].style` (world 1 order, kept in later worlds):
  - "lob", Lobster Lou: when you stand forward (`|y| < STYLE_LOB_FWD` = 13) it plans a deep lob to your far side 45% of the
    time (`STYLE_LOB_P`), and "LOB" (`t.lobWord`) shows over its head from the plan to the hit (`a.lobPlan`). The first time,
    a banner says to step back (`save.lobTellSeen`). Its random lob chance went 0.35 -> 0.05, so lobs come from the plan.
  - "back", Banger Bo: waits at y = 18 (`STYLE_BACK_Y`, others 15). react 0.22 -> 0.25, err 1.5 -> 2 to keep its level
    (waiting deep alone made it far harder: club 77 -> 18/96).
  - "rush", Kitchen Ace: once the return is played (`b.hits >= 2`, rally) it waits at the Kitchen line + 3 (`STYLE_RUSH_Y`).
    speed 15.5 -> 17, react 0.14 -> 0.12 to keep its level (err stays 0.9: lower, it hits the 0.4 floor by world 3 and
    stops getting tougher, which the boss test caught). Also Captain Kitchen's partner in doubles.
- Versus card: the trait line says the style ("Style: stays at the baseline") and a "How to beat it" box gives the answer
  (`t.styles`, `t.styleBeat`, `t.styleTips`, EN and FR). Not in the Daily.
- Sim (96 matches each, v73 -> v74): Bo: drops 92 -> 96/96 (points against 69), top spin 96 -> 96, club 77 -> 83, steady (no
  aim) 46 -> 37, aimer 91 -> 92. Ace: drops 96 -> 6/89, top spin 96 -> 96, club 82 -> 92, steady 4 -> 44, aimer 93 -> 94.
  Lou: everyone still wins 96/96 (level 3), a player who comes forward gives away a few more points (97 -> 108).
  Stages 3/6/9/12 together: club 173 -> 163/192, aimer 187 -> 189, steady 73 -> 102.
- Not changed: always top spin still wins 96/96 everywhere (known since v69).
- Tests: duel test checks the three styles, Bo's spot, Ace moving up only after the return, Lou's LOB plan (forward yes, back
  no), the LOB word drawn, and the card tip; wording test holds style lines to 30 characters and tips to 70.

## Version 73 (2026-12-17): "How to play" describes the duel, and Rookie Rae has a French name
- Caro (2026-12-17): "super fais tout ça" on the three-game review: rewrite "Comment jouer" and fix "Rookie Rae" (English name
  in the French version). The playing style per opponent is a separate round.
- The help (the "?" on the home screen) still described the old falling-balls game ("Balls drop onto the court", "you lose a
  life"). It is now `howto.lines`: 8 short steps in EN and FR (move, hit on the green ring, aim, gold target, make them run,
  drop from level 2, top spin from level 4, double tap for the special), then the two rules (bounce, Kitchen).
  `openHowToModal` renders `lines` as a numbered list, with the old line1-3 kept as a fallback.
- `duelFr.oppNames` gives French names by ladder position (only "Rae la Recrue" for now; the others already use pickleball
  words French players say). `_dict()` sets `LADDER[i].name` from it on each language change and keeps the English one in
  `enName`, so every screen (ladder, versus, daily, share card, boss banner) follows. The match log keeps the English name.
- Tests: wording test holds each help step to 100 characters and bans lives / falling balls; duel test checks the names in FR
  and EN.

## Version 72 (2026-12-17): points come from placement, not from timing alone
- Caro (2026-12-17): "Oui, lance" to the next loop round, starting from the Dink Duel fixes in the three-game review
  ("on gagne encore au timing seul, sans viser", and DROP on the target against "Amortie" on the cards).
- Measured on v71 (sim, steady / aimer / club x stages 3, 6, 9): a player with good timing who never aims won 43/72 and never
  hit a winner; every point was an opponent miss. Cause: every human serve had badness 0.1, so it counted as a perfect hit and
  the return was missed 40% of the time, and a perfect ball to the middle pushed the opponent as much as a placed one.
- Now: a serve is never a perfect hit (`b.hits >= 1`), and a perfect hit pushes the opponent only when placed (`b.placed`:
  aimed at least PLACED_AIM = 0.3 to a side, a drop, a top spin or a combo finisher). PRESS_BASE 0.5 -> 0.4 (an easy ball is
  missed 5% instead of 8%), PRESS_RUN 0.7 -> 1.0 (making it run pays more).
- Sim (96 matches each, stages 3/6/9): never aims 38/96 (v71 43/72), always aims to the open side 67/96 (v71 57/72), club
  (moves, drops and top spin, no side aim) 54/96 (v71 44/72). The gap between aiming and not aiming went from 19 to 30 points
  of win rate. Level 1 unchanged (steady 9/16 against 8/16, hurry 8/16 against 8/16).
- FR: the feather super is now "Drop plume" (was "Amortie plume"), as the target, the tips and the miss line all say "drop".
  "Amorti" stays for the dink (boss tag, endings).

## Version 71 (2026-12-17): the opponent's misses come from your shots
- Caro (2026-12-16, with the v69 fixes): "Oui, lance" to tying the opponent's misses to the player's shots instead of chance.
- Measured on v69 (sim, 3 personas x stages 2/5/8): a computer opponent hit at the edge of its reach on 93% of its shots (it
  swung the first frame the ball was in reach), so its scatter was err + about 2.2 every time and it missed about 1 ball in 4
  whatever you did: 22% after an easy ball, 27% after a good one.
- Now (`_ai`): an opponent in the ball's path waits for a clean contact, like you, and hits at the edge of its reach only when
  the ball is getting away or about to bounce again. Its scatter comes from `_aiPressure` (PRESS_* constants): 0.5 for an easy
  ball, plus how far it had to run against how far it could run in that time (`runFrom`, set on every hit), your perfect hit
  (`b.perfect`), your drop when it stood at the back, your top spin. Only the opponents (team 1): the doubles partner is as before.
- Sim (432 matches each side, same stages): opponent misses 10% after an easy ball, 23% when you made it run, 24% after a drop,
  36% after a perfect hit. Whole matches stay as hard: club 147/216 (v69 103/144), steady 140/216 (82/144), hurry 101/216
  (73/144); tapping at random still loses (random 3/24, tapping while moving 1/24 at stage 5). The high gold ball still comes on
  about 17% of returns (v69 19%): it now also needs a pushed opponent (HIGH_BAD on the pressure).
- A miss under pressure says which of your shots caused it (`pointWhyForced`: run / perfect / drop / top, EN and FR); an easy
  ball the opponent misses gets the plain line. This replaces `pointWhyStretch`, which v69 showed on nearly every opponent miss.

## Version 70 (2026-12-16): the super is one special shot
- Caro picked "Un seul coup spécial": a full gauge and a double tap (Space x2, E, the SUPER button) arm the super, the next decent
  hit is the character's special shot, and that is all. The 10 s power after it is gone (`_activatePower`/`_startPower`
  removed; `this.power` is never set now, so the `_pw(...)` effects and the timed aura are dormant code).
- Each super is now named after its shot (powerNames = specialNames): FR Lob arc-en-ciel, Amortie plume, Smash météore,
  Ligne laser, Frappe éclair, Balle courbe; EN Rainbow Lob, Feather Drop, Meteor Smash, Laser Line, Lightning Drive, Curveball.
  Cards, shop and setup line say what the shot does; no "10 s" left in the wording.
- The shop trial (a drill with trialPower) now fires the special shot; plain drills and the Daily still have none.
- Tests: the super spends the gauge on one shot and starts no lasting power; the trial arms the shot; the card test refuses "10".

## Version 69 (2026-12-16): shot control you can see (target under the mouse, shot name, perfect hit)
- Caro (2026-12-16): "on a aucune maîtrise des coups on tape un peu au hasard et ça part". She said "Oui, lance" to three fixes.
- Mouse: the aim marker follows the cursor (`_pMove`, `_aimInput = "mouse"`, Space goes back to the arrows' aim) and a click sends
  the ball to the court point under the cursor (`_courtAt` inverts `_project` on the ground, `_mouseAimAt` turns that point into the
  aim `_shotFor` reads: drop below court y 8.4, top spin past 15.35, once open). The old mapping stretched the far half over the
  screen, the marker stayed in the middle, and a click on your own half silently played a drop.
- The marker shows the real shot (`_shotFor`, and the serve's own box), with its name on it from level 2 (`aimNames`:
  DRIVE/DROP/TOP SPIN, FR FRAPPE/DROP/TOP SPIN). It turns solid gold when you stand right for a perfect hit (distance badness
  under PERFECT_BAD 0.2).
- A perfect hit scatters PERFECT_SIGMA 0.35 of the normal scatter and says "PERFECT!" / "PARFAIT !" (was CLEAN!/NICKEL !; the
  energy texts now say perfect hits / coups parfaits). A stretched hit (badness from STRETCH_BAD 0.6) still scatters wide; if it
  misses, the point text says why (`shotStretch`). Shown on every stretched hit it came 15 times a match at level 6, so it is not.
- Keyboard/mouse players get their own shot unlock text (`shotUnlockKeys`: click near the net / the far baseline, or the arrows).
- Sim, levels 3 and 6 fixed (sim11, 32 matches each), before then after: club 22/23 then 23/19+19 (64 at level 6: 39 then 38),
  steady 16 then 21 and 19 then 21, mouse tapper on the ring 25 then 24 at level 6 with the same top spin. Tapping nonstop while
  moving 2/32 then 2/32 and 0/32. Same click spot (0.55, 0.33) used to give a hidden top spin and now gives the plain ball the
  target shows (24 then 11): the click spot matters now, which is the point.
- Noted, not changed: a mouse player who always clicks a deep top spin wins 24-25/32 at level 6, more than the club persona.
- Tests: mouse aim (3 court points, Space, click, level 1), marker name and gold ring, perfect vs stretched scatter and the miss text.
## Version 68 (2026-12-16): card units stay on their number
- Read on a narrow screen, the v67 card broke "10 s" and left "s" alone on a line. wording.js now uses a non-breaking
  space (\u00a0) between a number and "s" or "%". The super title and effect lines are left-aligned like the rest.
- The card test fails if a plain space separates a number from "s" or "%".

## Version 67 (2026-12-16): short character cards
- Caro (2026-12-16) found the v65 card text too long ("trop long les explications car trop compliqué non ?").
- Cards and profiles now show one short strength line, "Super {name}: {shot}, then {effect} 10 s" (`superCards`, under 70
  characters) and a short weakness. The how-to (`superHowCard`, `superHowLabel`) is gone from the cards: the gauge already says
  "SUPER prêt : double tap / Espace x2", the coach tip shows it, and the "energy full" banner now names the action too
  (`superFullTouch` / `superFullKeys`).
- The super is two lines: "⚡ Super {name}" and its effect (`.kr-duel-super-effect`). Test "character cards stay short..."
  replaces the v65 card test and holds each line to a phone-width limit (title 30, effect 45, strength 55, weakness 45
  characters, label included). Caro asked why she saw it first: card text was checked for being true, not for being read in
  two seconds; any text change now gets this limit and a read on a phone-size window before merging.

## Version 66 (2026-12-16): buttons inside a modal work again
- Caro (2026-12-16): "retour à l'accueil ne marche pas sur dink duel". It was the "Retour à l'accueil" button of the player profile
  (home page, tap a player). The modal shell #kr-modal-overlay is outside #app, and data-action clicks were only handled on #app, so
  every button inside a modal did nothing (only a click on the backdrop closed it). Same for the support modal's open/copy buttons
  and the sprint "show-paywall" button.
- ui.js now has a second delegated handler on the overlay; it ignores clicks that only reach the overlay's own data-action (the
  backdrop is handled by openModal), and closes the modal before showing the paywall.
- Browser test in pages-browser.test.mjs: open a profile, click its text (stays open), press the button (closes), open another.

## Version 65 (2026-12-16): character cards say plainly what the super does and how to start it
- Caro (2026-12-16) quoted Jay's card ("Pouvoir / Ralenti plus long pendant 10 s / Point faible / Le super met du temps à se charger /
  Polyvalent droitier : ralenti de 40 %...") and wrote "pas clair". The v64 change had not reached the select card or the profile.
- Select card and player profile (both languages) now read: Strength (`playerSkill`, the passive in numbers), "Super {name}" with
  `superCards[i]` (signature shot, then the 10 s effect), `superHowCard` (gauge size, double tap / double click / Space twice, what
  fills a segment) and a Weakness. `powerDescs` are full sentences now (shop, setup line). FR "Pouvoir" labels became "Super".
- The old weaknesses were not in the rules (no stat is below 1; Jay's gauge needs 3 like everyone's), so each one now says what
  the player lacks (normal speed or reach, no bonus during rallies). If a real weakness is wanted, it needs a stat below 1.
- Test: "character cards say in plain words what the super does..." renders every card in FR and EN.

## Version 64 (2026-12-16): one energy gauge, the super starts with a double tap
- Caro (2026-12-16): "aucun super pouvoir n'est clair ... il faudrait une jauge d'energie comme dnas les sports de baston et un bouton
  combo à réaliser comme taper deux fois"; she picked the double tap (benchmark doc "Dink Duel : une jauge d'énergie pour le super").
- Before: two charges (super power charged by points and capsules, fired by tap/E; special shot charged by 3 clean hits, fired by
  itself) and two names per character. Now one gauge (`charge`, `_chargeMax()` segments, gold, drawn over the player): +1 per point won,
  per CLEAN_PER_ENERGY (3) clean hits, per attacked gold ball, per combo finisher and per capsule (`_gainEnergy`). Taps never fill it,
  and nothing fills it while the super is armed or running (capsules excepted, as before).
- Full gauge: gold glow, gold circle at the player's feet, "SUPER", `superFull` banner, coach line `superTip` (first 3 uses).
  Double tap (two taps within DOUBLE_TAP 0.35 s real time; Space twice; double click), E or the SUPER button arms it (`_superTap`,
  `_armSuper`): the second tap never swings and the first tap's recovery is forgiven, so it is not counted as tapping nonstop.
  The next decent hit is the signature shot of the power in use (`SPECIAL_KIND[_equippedKey()]`, so a shop power changes it too),
  and the 10 s power starts with that shot (`_startPower`). Armed at once, the power ran out before the shot in 4 supers out of 5
  in the simulator (balls going out, pause between points). Drills (no signature shot) start the power at once, as before.
- One plain name per super, same for the power and its shot: FR Bras long, Ralenti, Frappe lourde, Viseur, Turbo, Volée en cuisine;
  EN Long Arm, Slow-Mo, Heavy Hit, Bullseye, Turbo, Kitchen Volley. "+1 énergie" on capsules. Daily Duel: no gauge, as before.
- Simulator (sim2.mjs, taps go through `_superTap`, 48 matches per level): tapping at random 0 -> 2 of 192 wins (points 241 -> 202),
  tapping nonstop while moving 0 -> 0 of 192; weaker club player on Challenge levels 4, 8, 10: 105 -> 120 of 144 wins when it uses
  the super, points lost 561 -> 485; about 3 supers per match.
- Tests: energy from clean hits and the double tap, Space twice (no swing in the air, no lost tap), energy sources and caps.

## Version 62 (2026-12-16): silhouettes follow the players' heights
- Heights from the PPA Tour player pages (read 2026-12-16), all right-handed: Ben Johns 1.85, JW Johnson 1.80, Hayden Patriquin 1.75,
  Tyra Black 1.73, Anna Bright 1.70, Anna Leigh Waters 1.68; Noé Khlif 1.78, Cyril Peltier 1.78 (Caro confirmed who he is), Myriam Enmer 1.57.
  From Caro: Jay 1.92; Valentine Vernaz and Laura Rocchi about 1.60 m at most (no public height found).
- Builds (h): EN Tyra 1.06 -> 0.99, Anna Bright 1.02 -> 0.97 (were taller than JW / Hayden). FR Cyril 1.17 (pal) -> 1.0,
  Valentine 0.98 and very wide (pal power build) -> 0.94 x 0.9, Laura 0.98 -> 0.9. Hair unchanged (no source lists it).
- Test: "the silhouettes follow the players' real heights, tallest to shortest, in both editions".

## Version 61 (2026-12-16): one swing per ball, tapping nonstop no longer wins
- Caro (2026-12-16): "si je tape en continu sans rien faire je gagne". Sim persona "tap every 0.1 s while moving to the ball"
  won 12, 13, 14, 7 and 8 of 24 matches at levels 1, 2, 4, 7, 10 (Relaxed 18, 17, 16 at levels 1, 4, 7), more than a player
  who waits for the ring (hurry 2, 9, 3, 7, 4). The old "random" persona never moved, so it lost and hid this.
- `_swing`: a tap with the ball nowhere near (not green, not "almost", not orange) is a swing in the air: the player needs
  SWING_RECOVER (0.45 s) to recover. A tap during recovery is lost and restarts it, and the coach line says "One tap per ball"
  (`shotSpam`, EN+FR). Reset at each point.
- After: nonstop tapping while moving 0/24 at every level, Standard, Relaxed and Challenge (1/24 Relaxed level 4); tapping every
  0.5 s 0, 3, 4 of 24 (was 11, 9, 7). Club persona unchanged (78 vs 79 wins over levels 1-10), hurry within noise (22 vs 27 of 96 at level 7).
- Tests: new "one swing per ball"; three older tests that tap twice with no ball now clear the recovery between taps.

## Version 60 (2026-12-16): Jay is the tallest with short hair; Laura's card says left-handed
- Caro (2026-12-16): Jay (FR "touch", inspired look) is 1.92 m with short, fine hair, so his build is now { w: 0.98, h: 1.26 }
  (tallest of the cast; was 1.02 x 1.16) and his hair "short" (was "curly"). The portrait fits tall builds by itself.
- Laura plays left-handed since v56, but the French player card still said "Soutien droitier": now "Soutien gauchère".
- Test: "inspired looks: Laura plays left-handed (and her card says so), Cyril wears a cap, Jay is the tallest with short hair".
- Not changed: the other players' looks (no verified traits given yet), the super HUD and capsule text (a redesign is being benchmarked elsewhere).

## Version 59 (2026-12-16): a win in Challenge pays 50% more tokens
- What: DIFFICULTIES.challenge.reward 1.5. A won ladder match in Challenge pays Math.round(base x 1.5); new stars still add 5 each,
  a replayed level still pays half, a loss and the Daily Duel pay the same. The difficulty picker shows "Challenge: +50% Dink Tokens
  per win" / "Défi : +50 % de jetons Dink par victoire" (difficultyBonus).
- Why (round 17): Challenge is harder and still winnable (steady player 10, 12-14 and 9 wins of 48 at levels 4, 7 and 10 against
  24, 18 and 17 in Standard; random tapping 1/48), but a win paid the same tokens, so picking Challenge earned fewer tokens. Caro said yes.
- Test: "a win in Challenge pays 50% more tokens; a loss and the Daily Duel pay the same".

## Version 58 (2026-12-15): a high ball to attack
- What: from level 2 (not in drills), an opponent who has to stretch (badness 0.6 or more) pops the ball up half the time,
  once per rally: a slow, high ball (HIGH_P, HIGH_BAD). While it comes at you it glows gold. Attacking it (a swipe or an
  arrow to the side, or a top spin) sends it faster to the side with the most room and the opponent reads it 0.3 s late
  (the boss reads it on time). A tap to the middle is a safe return (no accidental smash). The high ball is a little easier
  to hit cleanly (HIGH_EASE). A coach line explains it (EN + FR) until the player has attacked 2 high balls (save.highHits).
  Version 57 was left for the improvement loop's round 17.
- Why: Caro found the game boring and repetitive, with almost no control: nearly every point came from an opponent fault
  (club persona: 20 to 100 winners in 240 matches). Benchmark (Tennis Clash, Mario Tennis chance shots, Lethal League) and
  Caro's choice: keep the reflex game and add readable situations that ask for the right shot.
- Sim, 48 matches per stage, stages 2, 4, 6, 9 and 13 (240 matches), new persona "popper" (club player who attacks every
  high ball to the side): its winners go from 90 to 302 (Standard), 111 to 396 (Relaxed), 60 to 240 (Challenge), and the
  points it concedes stay about the same (321 to 343, 187 to 223, 451 to 456). A club player who ignores the high ball concedes
  about a third more points (283 to 375 in Standard). Random tapping still loses (3/240). Tried and not kept: popping up
  every stretched return (too easy, opponent points down by half), a pop-up aimed at the player (players hit it late,
  into the net), a pop-up the opponent could pop up again (endless rallies against stage 6).
- Tests: "a high ball (from level 2): attacking it to the side puts it away..." and "a high ball coming at you glows gold
  and gets its coach line, until 2 attacks".

## Version 56 (2026-12-16): Laura plays left-handed, Cyril's cap shows
- Caro's corrections (2026-12-16): Laura (FR "pass", inspired look) is left-handed, so lookFun.fr.hand is now "left"; the paddle,
  the serve and the character card follow it (pal.hand was already handled everywhere). Cyril (FR "reach") always wears a cap:
  he already had a near-white cap worn backwards, which from the front had no brim and read as hair. It is now a navy cap
  with the brim to the front (acc "cap", capColor #1c2f6e). Other players unchanged; EN looks unchanged.
- Test: "inspired looks: Laura plays left-handed and Cyril wears a cap with its brim to the front".

## Version 55 (2026-12-15): Relaxed mode reaches a little further
- What: in Relaxed mode the player's hit reach is 1.15 times the normal one (DIFFICULTIES.relaxed.reach). Standard and
  Challenge keep 1. The Daily Duel and drills always keep the plain reach. The "three tries" note now says Relaxed also
  gives a little more reach (EN + FR), and DUEL-GAMEPLAY.md says it too.
- Why: a slow player who reacts late (sim persona "hurry") lost mostly balls that passed just out of reach (closest
  approach 4.7 to 5.5 units, reach 4.7). On version 54 at level 4 it won 9/48 in Standard and 17/48 in Relaxed; at level 6,
  13/48 and 8/48, so the mode offered to help did not really help. With the extra reach in Relaxed: 23 and 24/48 at level 4,
  27 and 21/48 at level 6 (two runs each), 24/48 at level 9. Random tapping in Relaxed stays at 0-2/48.
  Slower opponent shots in Relaxed (pace x0.88) were tried and not kept: 15/48 at levels 4 and 6, no clear gain.
- Test: "Relaxed mode gives a little more reach, but not in the Daily Duel or a drill".

## Version 54 (2026-12-15): official service rules, inspired looks for the 12 players
- Service follows USA Pickleball in every format (not only the boss): only the serving side scores (side-out scoring everywhere);
  the server stands on the right when the server's score is even and on the left when odd (singles), serves diagonally, and a serve
  that lands in the wrong court is a fault (`serveBox` reason). Doubles: 0-0-2 start with the right-court player, the pair switches
  courts after each point it wins, server 1 then server 2, then side out (`_placeForServe`, `_switchCourts`, `_rightCourt`,
  `_partner`, `srvActor`). First side out shows a one-time rule line (`rulesSeen.sideOut`). The banner says from which side you serve.
  Placement help (level 1) no longer walks the receiver back to the middle before the serve, so it waits in the diagonal court.
- Serve pose: underhand swing (`swingServe`) and a ready pose (`serveReady`) in `characters.js`; the paddle stays in the strong hand
  between shots (`pal.hand`, default right).
- Looks: `lookFun` per edition now also sets strong hand, outfit colours, build (height/width) and cap or visor, as a light resemblance
  (no logos). `playerPal(p, lang)` merges it for chips, landing cast and select hero. Stats do not change.
- Effect (sim, 48 matches per stage, seed 7): win rates unchanged; rallies per match rise on ladder steps (club step 4: 14.2 -> 18.8,
  1.8 -> 2.5 min) because only the server scores; the boss was already official. Wrong-court serves almost never happen.
- Tests: official serve singles, wrong-court fault, doubles rotation 0-0-2, first side-out rule line, inspired looks.

## Version 53 (2026-12-15): Relaxed mode keeps the orange get-ready ring
- `_readyCue` in `duel.js` no longer turns the orange ring off whenever timing is forgiving: it stays off on levels 1-3 and in
  forgiving drills, but shows in Relaxed mode from level 4, as in Standard.
- Why: Relaxed mode is offered after 3 losses in a row. A slow player who reacts to the ring (sim persona "hurry") won 16/48 at level 4
  and 12/48 at level 6 in Standard, but 2/48 and 0/48 in Relaxed: with no orange warning the short green ring passed before the tap.
  With the orange ring kept: 16/48 and 20/48 in Relaxed. Random tapping in Relaxed stays at 0-2/48.
- Test: "in Relaxed mode the orange ring still shows from level 4, and a tap on it still fires at green".

## Version 52 (2026-12-15): the combo finisher goes to the open side
- `COMBO_OPEN = 5.5` in `duel.js`: in `_tryHit`, a finisher's `tx` moves to +-5.5 when that side leaves the opponent more room
  (by more than 0.5) than where it was aimed; a wider aim on the open side is kept. Not against the boss (it is not fooled).
- Why: the steady player made about 110 finishers per 48 matches but won the point on the finisher only 1 to 3 times, because a
  finisher to the middle came straight back. Now, stages 4/6/9/12 (48 each): 68 finisher winners instead of 10, points with a
  finisher won 62% instead of 46%, matches won 86/192 instead of 71. Random tapping 0/48 and hurry 9/48 unchanged.
- Coach line (EN+FR) and DUEL-GAMEPLAY.md say the 3rd shot goes to the open side. Test: "a combo finisher goes to the open side,
  unless the player aimed wider there or it is the boss".

## Version 51 (2026-12-15): the widest swipe aims part way to the side
- `SWIPE_SIDE_AIM = 0.65` in `duel.js`: `_swipeAim` scales the sideways part, so a full sideways swipe aims like a held side arrow
  (`KEY_SIDE_AIM`), not onto the sideline. The aim marker uses `_swipeAim` too, so it stays honest.
- Why: in world 2 a player who swipes fully to the side won 71-74 of 288 matches (stages 7-12, 48 each) with 125-165 balls out per 48.
  At 0.65: 87-94 of 288, about three times fewer outs. Random tapping unchanged (2/48), world 1 aimer unchanged (16 vs 14 of 48).
- Test: "a full sideways swipe aims part way to the side, not onto the sideline".

## Version 50 (2026-12-15): graphics from the benchmark (title picture, hit stop, cleaner match screen)
- Why: a graphics benchmark against pickleball and tennis arcade games and duel fighting games found the match clean but the
  title screen plain (dark background, text logo, half the screen empty), normal hits light, and a few overlaps on the match screen.
- Title screen: `renderLandingHero` in duel.js draws a still picture (court under evening lights, crowd, two players facing each
  other, ball in flight) above the logo; it fades into the page and the logo sits on it with a dark outline. The cast strip moved
  under the play button and has no system scrollbar (a fade on the right says it scrolls).
- Hit stop: the player's contact stops game time for `HIT_STOP` = 40 ms of real time (slow motion does not stretch it), with a
  white flash and four-point star (`HIT_FLASH` = 120 ms, skipped under reduced motion) and the ball squashed along its flight for 120 ms. Smashes keep their
  60 ms freeze. Opponent shots do not stop the world, so the player's timing is untouched.
- Match screen: the stand board names sit at the quarters, not behind the opponent's head; under 600 px wide only the left one is
  drawn (the power chip covers the right end). The slow-motion call-out ("HIT!") moved to a dark pill near the top (pushed left when the power chip would cover it on a phone), fully visible
  almost at once (it was drawn faintly over the opponent).
- Test: "the player's contact stops the world for a blink (hit stop); an opponent's does not" in tests/duel-rules.mjs.

## Version 49 (2026-12-15): the world 2 boss is no longer a wall
- Each new world, Captain Kitchen now gets half the toughening the other opponents get (`BOSS_WORLD_STEP = 0.5` in duel.js `_opp`). The other opponents are unchanged.
- Why (48 simulated matches per level, version 47 with combo and GameGene changes): a steady player ("club" persona) won 16 to 20 of 48 against every opponent of worlds 1 and 2, the world 1 boss included, but only 7 of 48 against the world 2 boss. At half a step: 13 of 48 (the side-swiping "aimer" persona 7 -> 12). With no step at all the boss was as easy as Kitchen Ace (20 of 48), so half a step keeps it the hardest match of its world.
- Test: "each new world the boss gets half as much tougher as the other opponents".

## Version 47 (2026-12-15): GameGene review pistes (boss signature, world habits, placement credit, first visit, streak joker, Relaxed offer)

From the GameGene review of version 37 (Caro asked to do all the pistes). None of these balance changes was measured with the
persona simulation: run it (24+ matches per line) before tuning further.
- **Boss signature lob**: `LADDER` boss has `sig: true` and random `lobP` 0.25 -> 0.1. When it plans a ball (`_ai`, new `b.id`) and
  the player is at the net (`|y| < KIT + 2`, rally ball `hits >= 2`), it plans a deep lob to the side away from the player with
  probability `BOSS_SIG` 0.3 (`BOSS_SIG_RAGE` 0.45 in rage); `a.sig` draws a pulsing "!" over the boss until the hit
  (`_aiShot` returns `{ loft, sig }` and clears it). First time: banner `bossSig` (`save.bossSigSeen`). Menu line `bossSigName/How`.
- **World habits** (`worldHabit(lv)`, `HABITS`): from world 2, non-boss opponents get one habit: world 2 "lob" (`lobP >= 0.35`),
  world 3 "mix" (`o.mix`: short then deep in turn, via `_mixDeep`), and so on in turn. Raw speed scaling per world lowered
  `extra * 1.2` -> `extra * 0.9`. Menu line `_habitHtml` (`habitNames/Descs`).
- **Placement credit**: `_launch` marks `b.stretched` when the computer hits with `badness >= 0.5`; if that ball goes out or into
  the net, the point text is `pointWhyStretch` ("You made them run"). Builds on v38 `aimTip`.
- **First visit**: `_newcomer()` (no character picked, stage 0, not Daily) skips player and court screens (straight to
  `_showVersus`, no step bar) and the menu shows only the Play tab. Tests seed `{ picked: true }` to keep the old path.
- **Streak joker**: `_checkStreak` forgives one missed day (`last === dayKey(-2)`) at most once a week (`streak.joker` date);
  note `streakJoker`.
- **Relaxed offer**: after `STUCK_LOSSES` (3) losses in a row on the level just played and not already Relaxed, the result
  screen offers `relax-retry` (sets `save.difficulty = "relaxed"`). Character attachment (piste 5) and the drill after a loss
  (piste 6) were already in the game.

## Version 46 (2026-12-15): combo, three different shots in a row
- From level 3 (`COMBO_FROM`), returns that are each a different shot (middle, left, right, drop, top spin; `_shotFamily`) count up: "COMBO x2" shows over the ball, and the 3rd (`COMBO_NEED`) is a finisher.
  The finisher keeps its aim (`COMBO_AIM` cuts the spread), always clears the net, a plain ball or top spin goes 12% faster (a drop keeps its pace), and the computer player reads it 0.3 s late (`COMBO_LATE`; the boss reads it on time). Gold burst, short freeze, buzz.
- Playing the same shot twice starts again at 1, so tapping (always the middle) never builds a combo. A badly stretched return (`COMBO_BAD`) does not count; a lost point breaks the chain, a won point keeps it, because most points last one or two of your returns. A character's signature shot takes priority. Off in the Daily Duel and in drills.
- Coach line `comboTip` (EN and FR) after "make them run", until 2 finishers (`save.comboHits`).
- Why: depth without a new button, in the spirit of real pickleball (vary depth and width, then take the opening). Precedents: Downwell's combo (rewards skill, no difficulty menu), Devil May Cry's style rank (vary your attacks).
- Simulation, 96 matches per level, human-like timing (MISS 0.3, MRT 0.55, PERR 2.5), main then this version: random tapper 5/6/1/0/4 then 8/10/0/0/5 (no finisher), random swiper 4/7/1/0/5 then 7/8/0/0/8, hurried middle player 54/77/57/47/32 then 49/67/54/38/35 (no finisher; spread is noise), varied player 78/89/76/52/44 then 67/88/80/73/42 (levels 3, 4, 6, boss, 11).
  At the boss, 192 matches: varied player 121 then 143, club player 116 then 136, side aimer 132 then 154. A point after a finisher is won 0.29 to 0.46 of the time, against 0.25 to 0.38 after a normal return. The ladder still gets harder (Ace > boss > level 11).
- Measured again on top of PR #52 (version 45, boss signature lob), 192 matches at the boss: varied player 107 then 144, club player 110 then 124, side aimer 130 then 148, hurried middle player 69 then 77 (no finisher, noise). Level 11: 85 then 83, 73 then 93, 87 then 91, 73 then 68. Random tapper and swiper still win 0 to 7 of 96 at every level.
- Tests: "from level 3 three different shots in a row make a combo..." and "from level 3 a coach line explains the combo..." in tests/duel-rules.mjs.

## Version 43 (2026-12-15): the keyboard aim marker matches the shot
- Versions 39 and 40 made held arrows aim part way (`KEY_SIDE_AIM`, `KEY_UP_FORCE`), but the aim marker drawn on the court still used full arrows, so it showed the ball landing further out than it did. `_keyAim()` now gives both the shot and the marker.
- Swipe aim was measured and left as it is: over 48 simulated matches at level 4, a narrower swipe (0.8) halved balls out but won the same (17/48 either way), the balls went into the net instead. At world 3 a side-swiping player wins about 4/24 whatever the width.
- Test: "on the keyboard the aim marker shows where held arrows really send the ball".

## Version 40 (2026-12-15): a held up arrow attacks with a firm top spin, not the strongest one
- On the keyboard, Space with the up arrow held now asks for a top spin at 0.65 force (`KEY_UP_FORCE` in duel.js) instead of the strongest one. Swipe and click are unchanged, and so is the down arrow (drop).
- Why: in 24 simulated matches per level, arrow up then Space won 10/24 (level 4) and 8/24 (level 6), with 27 and 30 balls out and 39 and 45 in the net. At 0.65 it won 22/24 and 15/24, with 2 and 0 out.
- Test: "on the keyboard a held up arrow attacks with a firm top spin, not the strongest one" in tests/duel-rules.mjs.

## Version 39 (2026-12-15): a held arrow key aims part way to the side

- Before: Space with a side arrow held aimed onto the sideline (`aimX` = 1), and most of those balls went out.
  Simulation, 24 matches each, a player who aims away from the opponent with a flat shot, levels 4 and 6:
  full side aim 3 and 7 wins (60 and 78 balls out), 0.8 17 and 15, 0.65 15 and 19 (no ball out), 0.5 12 and 15.
- Now `KEY_SIDE_AIM = 0.65` scales the side part of the keyboard aim. Click and swipe aiming are unchanged.
  The keyboard `aimTip` line says to hold the arrow again (it said to click while the arrow aimed fully wide).

## Version 38 (2026-12-15): "make them run" coach line from level 3

- Simulation on version 37 (24 matches per line, same bots as before): a player who taps down the middle, or plays drops
  and top spin, wins almost no point with their own shot (0 to 2 % of the points they win). One who swipes a little to the
  side away from the opponent, with a flat shot, won 18 of 24 matches at level 4 and 15 of 24 at level 6, against 10 and 13
  for the club player and 4 and 10 for the hurried tapper. A full side aim (what a held arrow key gives) goes out too often:
  8 and 12 of 24. The game said "swipe to aim" but never said why.
- `aimTip` (touch: swipe a little toward the side away from the opponent; keys: click on their side of the court, a little
  toward that side, because a held arrow aims fully wide), EN and FR, shown while the opponent's ball is coming, from level 3,
  once `moveTip` is done (`_aimTipOn`). It stops after 3 returns with `|aimX| >= 0.3` (`save.aimHits`, `AIM_TIP_HITS`).
  Shown to existing saves too (aiming is not needed to pass a level, so a saved player may never have learned it).
  Not in the Daily or drills. Text only: no change to gameplay.
- Also measured, no change made: tightening the orange ring to balls that will really come into reach cost wins
  (17 to 10 of 54), because a tap on orange stays armed and fires when the player then reaches the ball. With 72 matches
  the boss is beaten 32 % of the time by these bots (Kitchen Ace 39 %, level 4 50 %, level 11 25 %): the ladder rises.
  Samples of 6 to 12 matches gave misleading spikes; use 24 or more before changing balance.

## Version 34 (2026-12-14): strong opponents net less, so the ladder gets harder

- Before: a stretched shot (`badness`) lowered the net margin the same way for every computer player, so even the
  final boss netted most stretched balls. 70 to 85% of the player's points came from the opponent hitting the net,
  and the ladder got easier as it went: a player who moves and taps on green won about 6 in 10 matches at level 2
  but 8 to 9 in 10 at levels 4, 6, the boss and level 11.
- Now `_launch` scales that margin loss for computer players by `tape = clamp(err / 2, 0.5, 1)`: no change for
  Rae and Dee, half the loss for Kitchen Ace and the boss, in between for the others and in later worlds.
- Simulation, wins over 24 matches (8 each for a hurried player, a club player and one who aims at the corners):
  level 2: 14, level 4: 15, level 6: 5, boss: 9, level 11: 7. Rallies are longer, random tapping still wins nothing.

## Version 33 (2026-12-14): "move to the ball" coach line from level 2

- Caro's choice: since placement help stops after level 1, a coach line (`moveTip`, touch and keys versions, EN and FR)
  tells the player to move to the ball while the opponent's ball is coming, from level 2 on (`_moveTipOn`).
- It stops once the player has returned 3 balls from level 2 on (`save.moveHits`, `MOVE_TIP_HITS`). A saved player
  already past level 2 (stage > 1) starts at 3, so they never see it. Not shown in the Daily or drills.
- Text only: no change to gameplay.

## Version 32 (2026-12-14): placement help on level 1 only

- Caro's choice: placement help (`_assistOn`) now works on level 1 only (`_assistHere`: `_lv() === 0`, not in the Daily
  or drills). From level 2 the menu shows a note in place of the switch, and the "Rematch with placement help" button
  only shows on level 1. The saved `assist` value is kept, so replaying level 1 brings the help back.
- Why: with the help on, the player stood perfectly and the green ring stayed on for about 1.3 s, so random tapping
  won 4 matches in 4 at levels 1, 2 and 3.
- Simulation with the help switched on, 4 matches each: random tapping at levels 2, 3 and 4 won 1, 0 and 0 (4, 4 and 4 before).

## Version 31 (2026-12-14): orange ring, Dink Tokens

- From level 4 (no timing forgiveness) an orange ring shows at your feet about 0.3 s before the green one
  (`READY_LEAD`, `_readyCue`, `_cueState`). A tap on it is kept (`h.armedBall`) and fires the moment the ring
  turns green, with the green swing's extra reach; it does not end the slow motion. Levels 1 to 3 are unchanged.
- The currency is now called Dink Tokens / jetons Dink in every on-screen text, the English "coins" leftovers
  included. Save keys and field names (`coins`) are unchanged, so balances are kept.
- Simulation, levels 4 to 6, hurried and club players, 24 matches each side: balls returned 41% -> 62%,
  taps made on the ring that missed 30% -> 21%. Random tapping still loses (2 wins in 12 matches, 1 before).

## Version 30 (2026-12-14): play-test fixes

From a headless play-test (bots that tap like a beginner, a hurried phone player and a club player):
- Early levels (`_forgiving()`): the long 0.6 s swing window is only for a swing on the green ring (`_hittable()`), within
  0.35 s after it went off (reaction time; 0.2 s at strict levels), or just before it (`_hittableSoon(0.3)`). Any other tap
  gets the normal 0.26 s window, so tapping at random no longer wins. A swing on the green ring (`h.greenSwing`) hits at
  once (no "wait for a cleaner contact") and keeps 35% extra reach. Placement help pauses while a swing waits to connect.
- First match (`_firstGame()`, frozen at match start in `_firstMatch`): stays "first to 5" with the gentler opponent until
  it ends, even after the first return sets `save.coached`. Its first serve waits for a first touch or key (`_waitTouch`,
  5 s fallback, so an idle player still gets the ball) with the coach line `coachStartTouch/Keys`.
- Super button (`.kr-duel-power`) moved to the top right: at the bottom it covered the player's feet and the ring.
- "New best score" counts your own points (`save.bestPoints`); a 0-5 loss no longer shows a record.
- Wording: the net rule no longer says a longer swipe goes higher; serve hints say a tap serves; "stayed in the net".

## What this is

A static, no-build, no-backend browser game (vanilla JS, one `<canvas>`, PWA). Open
`index.html` from any static server. All state is in `localStorage`.

Run locally:

```bash
python3 -m http.server 8123
```

Then open `http://localhost:8123/`. There is no bundler and no build step. `package.json` only declares the test tooling, and GitHub Actions runs the tests on every pull request (see START HERE and "Goal, CI and tooling").

## File map

| File | Role |
| --- | --- |
| `config.js` | Single source of truth for tuning, colours, pricing, version. `config-boot.js` validates it and throws on missing keys. |
| `wording.js` / `wording-fr.js` / `wording-dom.js` | Every user-facing string (English base; `wording-fr.js` overrides it in French; `wording.duelFr` for Duel). Never hardcode copy in UI code. |
| `game.js` | Pure game engine (`KR_Game.GameEngine`): ball state machine, scoring, power-ups, daily modifiers. No DOM. |
| `ui.js` | Main UI class: state machine, canvas renderer (`_renderCanvasV2`), input, HUD, events, run recording. |
| `ui-screens.js` | Landing, end and paywall screens (HTML strings). |
| `ui-overlays.js`, `ui-modals.js`, `ui-sharing.js` | Start overlay/toasts, modals, share card. |
| `fx.js` | **New.** Cosmetic effects: backdrop, particles, rings, ball trail, camera punch, combo meter, confetti. |
| `characters.js` | **New.** Cartoon player (back view) and opponent (front view). Accepts `palette` and `swingT` overrides. |
| `duel.js` | **New.** Duel mode: its own engine, 3D-projected renderer, input and DOM (about 1422 lines, the main mode). See "Duel mode" below and the later version sections. |
| `poster.html`, `icons/qr-*.svg`, `icons/poster-duel-*.jpg`, `tools/make-qr.py` | Printable FR/EN poster with QR codes. |
| `tests/` | `wording.test.mjs`, `duel-rules.mjs`, `duel-smoke.mjs` (see START HERE). |
| `storage*.js` | `StorageManager` over `localStorage`: runs balance, history, personal best, premium, codes. |
| `success.html` / `success.js` | Post-payment page that displays the premium code. |
| `sw.js` / `pwa.js` | Service worker (cache-first). Cache name derives from `KR_CONFIG.version`. |
| `simulate.js` | Business/funnel simulation (revenue, virality). **Not** a gameplay test. |

Script order in `index.html` matters (all `defer`); a new script must also be added to
`ASSET_GROUPS.appScripts` in `sw.js`.

## Conventions that will bite you

- **Bump `version` in `config.js` on every release.** The service worker is cache-first and
  only refreshes when the version (passed as `?v=`) changes. Currently `"16"`.
- **Coordinates.** The engine works in *logical canvas pixels* (`run.canvasW/H`), in a flat
  "world" space. The renderer projects world → screen with `projectX` / `projectCourtY`
  inside `_renderCanvasV2`. Anything drawn at the ball must use the projected position
  (`this._runtime._ballScreen`), not `ball.x/y`.
- **HiDPI.** The canvas backing store is `logical × devicePixelRatio` (capped at 2). Use
  `this._logicalW/_logicalH`, never `canvas.width/height`, for layout or input maths.
- **`smashes` is the score, not a hit count.** Perfect hits are worth 2 and Smash Boost
  multiplies. Use `totalSmashed` (or the `accuracyPct()` helper in `ui.js`) for hit counts.
- `style.css` has a hygiene contract in its header (no duplicate selectors, tokens only,
  weights 400/500/700). Keep to it.
- `fx.js` and `characters.js` are optional by design: `ui.js` guards every call and falls
  back to the legacy drawing if they are missing. Both honour `prefers-reduced-motion`
  and the adaptive perf tier (`_getRenderPerfTier()`: 0 full, 1 low, 2 minimal).

## What was done (November 2026)

PR 2 (merged) — visual modernisation:
- `fx.js` effects layer; vivid court palette, depth shading, glowing kitchen lines.
- Landing hero (animated mini court + wordmark), night-arena CSS theme, tactile buttons.
- Fixed: blurry canvas on phones (no DPR handling); hit flash and score popup drawn at
  world instead of screen coordinates; start overlay not dismissable by keyboard
  (Space/Enter now work); Classic hidden on first visit (now a secondary button).
- Focus-visible outlines, canvas `role`/`aria-label`, `.DS_Store` removed.

Follow-up PR — characters and engine/storage/payment audit:
- `characters.js`: new cartoon athletes replace the flat silhouettes.
- Fixed: accuracy could exceed 100% (it divided score by balls served) on the end screen,
  landing nudges and improvement checks. `totalSmashed` is now stored with each run.
- Fixed: frame step is clamped to 100 ms so a long frame cannot teleport the ball.
- Fixed: a storage schema bump dropped `isPremium` and the redeemed code, and migrated
  data was not persisted. Both are now carried over and saved.
- Fixed: the Buy button did nothing at all when the Stripe URL is unset; it now shows a toast.

Duel PR — new main mode, after owner feedback that the arcade loop was "ugly and not
interesting" (the player only positioned; the return was automatic):
- `duel.js`: a real rally against AI. Singles, or doubles with a choice of left/right side.
- Landing: "Play Duel" is the primary CTA; Daily and Classic sit under "Arcade modes".

## Duel mode (`duel.js`)

Entirely separate from `game.js`/`ui.js`: `UI._startDuel()` calls `KR_DUEL.start()`, which
mounts a full-screen `.kr-duel` element on `<body>` and removes it on exit. It reuses
`KR_FX`, `KR_CHARACTERS` and the UI sound function, nothing else.

- **World**: feet. x −10..10, y −22 (near baseline) .. 22, z up, net at y=0, kitchen ±7.
  Team 0 is the near side (human, plus partner in doubles); team 1 the far side.
- **Camera**: pinhole projection in `_project()`, pitch 59° portrait / 34° landscape,
  auto-fitted to the screen in `_resize()`. Static scenery is cached in `_drawBackground()`.
- **Ball**: real ballistic flight (`G`), bounce damping, net collision in `_stepBall()`.
- **Shots**: `_launch()` solves the arc to a target and raises it until it clears the net;
  a stretched contact (`badness`) adds target error and removes net margin, which is where
  outs and net faults come from. Contact above 5.4 ft becomes a smash.
- **Aim**: `aimToShot(ax, ay)` — x picks the side, y −1 dink / 0 middle / +1 deep drive.
  Keyboard: arrows/WASD + Space (held direction aims). Mouse: click where the ball should
  go. Touch: left thumb joystick, right thumb swipe (release = swing).
- **Rules**: rally scoring to 5, point winner serves; serve and return must bounce
  (`ball.hits < 3` on a volley is a fault); volley while standing in the kitchen is a fault;
  serve landing in the kitchen is a fault; second bounce ends the point.
- **AI** (`_ai`, `_aiShot`): predicts the bounce, reacts after `react` s, runs at `speed`,
  targets the most open spot weighted by `aggr`, error `err`, misjudges out balls by `judge`.
  Six opponents in `LADDER`; beyond the last one stats keep scaling.
- **Save**: `localStorage["kr:duel"]` = `{ stage, mode, side, wins }`.
- Duel is not behind the free-run counter or paywall.

Not done in Duel: no partner/side switching between points, no doubles service rotation or
score-calling, AI never poaches across the centre line, no tutorial, tuning was done with a
bot only (a perfect bot beats opponent 1 about 5–1) — real-player difficulty is unverified.

## Known issues — not fixed, need a decision

1. **Payment is not operational.** `stripeEarlyPaymentUrl` and `stripeStandardPaymentUrl`
   in `config.js` are still `REPLACE_WITH_…` placeholders.
2. **Nothing generates the premium code.** `success.js` only *reads* `kr:vanityCode` from
   `localStorage`; no code in the repo ever writes it. A paying customer landing on
   `success.html` would see an empty code. This flow has never worked end to end here.
3. **Premium is honour-system.** Codes are validated client-side by a regex
   (`^KR-[A-Z0-9]{4}-[A-Z0-9]{4}$`), so any matching string unlocks premium, and the free-run
   counter lives in `localStorage` (clearing site data resets it). Real enforcement needs a
   backend (Stripe webhook or Checkout Session verification issuing signed codes).
4. **Diagonal movement is about 41% faster** than straight movement (`game.js` `update()`
   adds X and Y steps independently). Mouse and touch input are mostly diagonal, so
   normalising would slow the game noticeably — a balance decision, left alone.
5. **Shield-saved faults still play the fault feedback** (shake, sound, red burst) because
   the UI only looks at `ball.state === FAULTED`; check `ball.savedByShield` to soften it.
6. `config.identity.appUrl` is marked "TBD: confirm domain"; canonical/OG tags point at
   `https://kitchenrush.app/`. No `CNAME` file in the repo.
7. The end screen shows two primary-styled buttons (Play again, Share) competing for attention.
8. Not tested on real devices: touch input and low-end Android performance at 2× DPR.

## How to verify changes

The automated tests are in `tests/` (see START HERE). Two older, lighter checks that are still useful:

```bash
for f in *.js; do node --check "$f"; done
```

Then a headless Chromium pass with Playwright (viewport 390×844, DPR 1 and 2):
landing → click `[data-action="play-daily"]` → press Enter → wait for `.kr-screen--end`,
asserting no console errors. To make a bot play, wrap `KR_UI.prototype._renderCanvasV2` to
capture the UI instance and the state, then move the mouse to `ball.targetX/targetY`
(auto-return fires when the player is close). A streak of 8–9 is typical for that bot.

Useful debug handles: `window.storageManager`, `window.KR_CONFIG`, and on localhost
`window.KR_DEBUG.resetStorage()`.

## Suggested next steps

- Decide the payment architecture (items 1–3) before any launch.
- Add a small automated smoke test (the Playwright flow above) and run it in CI.
- Sound design and music are still basic (`audio.js`, synthesised).
- More character variety (palettes live in `KR_CHARACTERS.palettes`), court skins per milestone.


## Duel update (version 7) and TODO for the next agent

Done in this update:
- **Focus time**: in `duel.js`, `_wantSlow()` slows the world to 16-40% speed (`_slowScale()`, scales with
  the opponent stage) while an incoming ball is in reach, for a per-ball real-time budget
  (`_slowBudget()`, shrinks with stage). Any touch / held direction + Space / click then aims the shot.
  It never triggers on a ball that must still bounce or on an illegal kitchen volley.
- **Looks**: `LOOKS` in `duel.js` + `hairStyle` in `characters.js` (short, ponytail, bob, long, bun, curly)
  with varied skin tones; "Change my look" button in the match menu; opponents renamed to neutral names.
- **Fixed a stall**: `_launch()` could inflate flight time without bound for a ball struck just past the net
  (ball at z~1000, point never ended; mostly visible in doubles). The net-clearance loop now only runs
  when the shot actually crosses the net and is capped.
- Human reach 3.9 -> 4.7 ft, speed 16 -> 18 ft/s, focus trigger radius widened, to make wide balls catchable.

Verification used: a Playwright script that plays Duel matches with a bot and detects "phase/score/ball id
unchanged for 7 s" as a stall (see "How to verify" above). Doubles idle, doubles bot and singles bot all finish.

TODO, in priority order (written for a smaller model; do them one at a time, run the stall test after each):
1. **Playtest balance with a human.** Opponent 1 should be easy but not free, opponent 6 hard. Tune only
   `LADDER` numbers (`speed`, `react`, `err`, `aggr`) and `_slowScale()/_slowBudget()`.
2. **Doubles polish**: add service rotation and side switching; make the AI partner poach balls that
   cross the centre line; show which half is "mine" with a subtle floor marker.
3. **Too simple?** Ideas, cheapest first: opponent stage modifiers (wind, a bonus ball, shorter focus time),
   a spin/curve shot when swiping with a curve, combo score for consecutive winners, daily Duel opponent.
4. **Arcade-style effects with celebrity players** (owner mentioned an earlier version with Arkanoid-like
   effects and 10 US + 10 French famous pickleball players, one set per language version). Not found in this
   repo; ask the owner where it lives before rebuilding. Do not use real names/likenesses of real people
   without checking rights; fictional lookalike characters are safer.
5. Payment is still not operational (see "Known issues"). Decide the architecture before launch.
6. Real-device test (touch, low-end Android). Sound design for Duel (distinct paddle hit, crowd, ball bounce).

## Audit: `main` vs the rally branch (written 2026-11-16, read-only audit, rally branch not run)

Two lines exist and have diverged:
- **`main`**: original Kitchen Rush (Classic, Daily, Power Run) + **Duel** (aimed shots, slow-motion focus time, singles/doubles, 6 AI opponents, cartoon 3D court). English only, no real athlete names, no tests, no server, payment unfinished.
- **`improve/pickleball-rally`** (PR #1, draft, conflicting with `main`, work by another agent): 2v2 doubles rally with automatic returns, FR and US editions, 10 identities per edition with fixed FR<->US power pairs (9 effects), six round profiles, drop/drive and Pillar/Creator options, end screen with record gap / next goal / history / collection, daily seed, Node + SQLite leaderboard with replay verification (not deployed), 59 tests, FR/US manifests, deferred service-worker update. It no longer loads `ui*.js` / `main.js`, so merging it would **replace** the arcade and Duel instead of adding to them.

**Decision recorded: do not merge PR #1.** Keep `main` as the base and port ideas one at a time.

### Port from the rally branch to `main`, in order
1. **FR/EN for Duel**: move the `duel` block of `wording.js` behind a language switch (browser language, persisted choice) and add French. Also the landing, menu and banners.
2. **End screen / progress for Duel**: record gap, next objective, last 5 matches, opponents beaten (`kr:duel` already stores `stage`, `wins`).
3. **Tests**: port the idea of `tests/rally.test.mjs` (determinism, rules) and keep the stall detector from "How to verify". `duel.js` uses `Math.random`; a seeded RNG is needed for deterministic tests and for any daily mode.
4. **One power per opponent** (reach, slow, reflex volley, life, shield, speed, drive, ATP, smash), discovered from stage 1 to 4. Keep fixed pairs across languages: same effect, same strength, same duration.
5. **Round profiles as opponent traits** (centre-heavy, sides, slow/fast alternation).
6. **Daily Duel** with a shared seed; ranking only once a server exists.
7. **Defer the service-worker update** until the match ends.

### Port from `main` to the rally branch (only if that line is kept)
Aimed shots and focus time, real ball physics and rules, cartoon characters with varied looks, the `fx.js` layer, the stall fix.

### Real athlete names: set aside (legal)
The rally branch's `players.js` uses real professional players' names with source links. Using a real person's name or likeness in a game generally needs their permission (personality / publicity rights; in France also droit à l'image and the right to one's name), and a source link is not permission. **Do not port `players.js`, and do not put real names in the game, until written permission or a legal opinion exists.** Ask the owner before reintroducing them.

Placeholder roster until then: fictional names that only echo the originals (not the same name, no likeness). Still have a lawyer check them if the game goes public.

| Power (same in both editions) | FR placeholder | US placeholder |
|---|---|---|
| Block Volley (bigger paddle, 6 s) | Léo Pavel | Anya Lee Watts |
| Erne | Lara Rocca | Ana Brightwell |
| Reset | Matéo Rey | Bo Jones |
| ATP | Miriam Emery | Tara Blake |
| Drive | Émile Bernel | Haden Patrick |
| Dig | Anaïs Loriel | JT Jensen |
| Reflex Volley | Noa Khalil | Noa Khalil (same in both) |
| Smash | Jay Delvaux | Jay Delvaux (same in both) |
| Lob (+1 life) | Valentina Verne | Jordi Jansen |
| Reflex Volley | Manon Sarceau | Perry Dodd |

The arcade-style effects mentioned by the owner (an earlier version with Arkanoid-like effects and 10 US + 10 French players) are not in this repository; ask where that prototype lives before rebuilding.


## Port status (2026-11-16, version 8)

Ported from the rally branch into `main` (no real athlete names, see the legal note above):
- **FR/EN for Duel** (item 1): `wording.duel` (EN, base) + `wording.duelFr` (overrides). Language is the saved
  choice (`kr:duel.lang`) else the browser language; a "Francais / English" button sits in the match menu.
  The rest of the app (landing, arcade, end screen, share card) is still English only: next step is to
  generalise the same override pattern to `wording.js` as a whole.
- **Match history and end screen** (item 2): last 20 matches, last 5 shown as W/L dots, win count, best margin,
  goal for the next match, and a collection of opponents beaten. Stored in `kr:duel` and sanitised on load
  (`loadSave()`), so corrupted or hand-edited storage cannot break the menu.
- **Smoke test** (item 3): `tests/duel-smoke.mjs` (needs `playwright`; see the file header). It plays full
  matches with a bot and fails on a stall, a console error, a match that never ends, missing history, or a
  broken language toggle. Run all three scenarios before every Duel change. It found a real bug on its first
  run: after a point (e.g. net), an AI player could still hit the dead ball, which put the match back in the
  rally phase with no way to end it. Fixed in `_tryHit` / `_ai`, plus a watchdog after `_stepBall`.
- **Deferred update** (item 7): the service-worker update toast is hidden while a Duel is open
  (`body:has(.kr-duel) #update-toast`), so it can never be tapped mid-match.

Still to port, in order: one power per opponent (4), round profiles as opponent traits (5), Daily Duel with a
seeded RNG (6; `duel.js` uses `Math.random`), FR for the rest of the app, deterministic unit tests of the rules.


## Daily Duel (version 9)

- **Daily Duel** (item 6 of the port list): a "Daily Duel" button in the match menu plays today's opponent
  (picked from the UTC date: `dailyInfo()`), singles, on a seeded RNG (`seeded()`, mulberry32). All gameplay
  randomness goes through `rand()` in `duel.js`; only the screen shake still uses `Math.random`. It never
  touches the ladder (no stage, wins, beaten list or history); only the first attempt of the day is stored
  in `kr:duel.daily`. A result line and a Share button (Web Share, else clipboard; text = date, score,
  opponent, link) replace the button once played.
- Limits: the seed is shared but the match is not fully deterministic (it depends on frame timing and on
  the player), so two players do not get identical rallies. There is no ranking: that needs a server
  (see the rally branch's `server/`, replay verification and per-day boards). Daily and Share strings are
  in `wording.duel` / `wording.duelFr`.
- `tests/duel-smoke.mjs` now has four scenarios (singles bot, doubles-left bot, doubles idle, daily bot).

Still to port: one power per opponent, round profiles as opponent traits, French for the rest of the app,
deterministic unit tests of the rules.


## Powers, opponent styles, full French, rule tests (version 10)

All four remaining port items are done:
- **One power per opponent**: beating opponent i earns `POWERS[i]` (reach, touch, power, precision, sprint, pass).
  Win points to charge (3 points), then tap the HUD button or press E to fire it for 10 s. Choose which earned
  power is equipped by tapping its chip in the match menu. Disabled in the Daily Duel (same conditions for all).
  Effects live in `_launch` (power, precision), `_tryHit` (reach, pass), the move speed in `_update` (sprint),
  `_slowScale/_slowBudget` (touch). Names and descriptions: `wording.duel.powerNames/powerDescs` (+ `duelFr`).
- **Opponent styles**: `trait` on each `LADDER` entry (centre, sides, tempo, left, right) biases `_aiShot`;
  shown in the menu as "Style: ...".
- **French for the whole app**: `wording-fr.js` overrides `wording.js` when the language is French
  (`localStorage["kr:lang"]`, else the browser language; the FR/EN button on the landing switches and reloads).
  Covered: system, landing, in-game labels, end screen, first-run, how-to. NOT translated: paywall, share card,
  stats sharing, house ad, waitlist, install prompt, support, micro-feedback, challenges, notFound, the daily
  modifier names in `game.js` (`DAILY_MODIFIERS` labels are hard-coded English), `privacy.html`, `terms.html`.
  To translate more: add the section to the `FR` object in `wording-fr.js` and run `node tests/wording.test.mjs`
  (it rejects unknown keys and changed `{placeholders}`).
- **Rule tests**: `tests/duel-rules.mjs` (19 checks: net, out, serve, double bounce, kitchen volley, dead ball,
  net clearance, powers, seeded RNG, sanitised storage) and `tests/wording.test.mjs` (616 checks, no browser).
  `Duel.paused` freezes the loop so tests can drive methods directly; `KR_DUEL._test` exposes helpers.
- Test commands (server on 8123, `playwright` installed): `node tests/wording.test.mjs`,
  `node tests/duel-rules.mjs`, `node tests/duel-smoke.mjs` (about 5 minutes).

Remaining ideas: translate the sections listed above; make `DAILY_MODIFIERS` labels translatable; sound
design for Duel; a server for rankings; balance after real playtests; real-device test; the payment flow.


## Power visuals (version 11)

Each power has its own look while active (`_drawPowerFx`, `_drawPowerTint`, plus hooks in `_drawBall`,
`_drawAim`, `_powerHud`, colours in `POWER_RGB`): a coloured aura on the court with a shrinking time arc,
a coloured vignette, a flash on activation and a ring when it ends, and the ball gets a glow and a trail in the
power's colour. Per power: reach = dashed ring showing the real catch radius; touch = time ripples; power = rising
embers; precision = crosshair on the aim marker; sprint = ground streaks behind the player; pass = the Kitchen
lights up (volleys are legal there). The effects blink in the last 20% of the duration, and respect reduced
motion (`fx.reduced`: no pulse, no flash, no embers). Test: "every power renders without errors" in
`tests/duel-rules.mjs`.


## Language URLs and poster (version 12)

- **One address per language**: `https://carossst.github.io/KitchenRush/?lang=fr` and `...?lang=en`. The parameter
  is read in `wording-fr.js` (`pickLang`) and remembered in `localStorage["kr:lang"]`; without it the saved choice,
  then the browser language, decide. The Daily Duel share text already carries `?lang=`.
- **Poster** (`poster.html`, FR and EN, one A4 page, QR code + Duel screenshot): `poster.html?lang=fr` or `?lang=en`,
  then "Imprimer / Print" (save as PDF). Text lives in the `T` object inside the page. QR codes:
  `icons/qr-fr.svg` / `icons/qr-en.svg`, regenerated with `python3 tools/make-qr.py [BASE_URL]` (needs `pip install segno`).
  **If the public address changes, regenerate the QR codes and reprint.** Screenshots: `icons/poster-duel-{fr,en}.jpg`
  (taken from a paused Duel with the Power effect on; retake after big visual changes).

## What was taken from the rally branch, and what was not

Taken (adapted to the Duel): French/English, match history and end screen, tests, Daily mode with a date seed,
one power per opponent (own design), opponent styles (like round profiles), deferred update prompt.
Not taken: 18 real-athlete identities (legal), server leaderboard with replay verification, drop/drive and
Pillar/Creator tactics, ball capture and precision challenge, GoatCounter / Kit email, FR/US manifests.
Not found anywhere in the repos: the Arkanoid-style effects with 10 US + 10 French players.

## Owner to-do list (things only the owner can do or decide)

1. **Playtest** on a real phone and a computer; report difficulty (too easy/hard), controls, power balance.
2. **Have the French (and English) copy read by a native speaker**; tests only check keys and placeholders.
3. **Payment**: decide to launch or remove it. Needs Stripe payment links in `config.js`, something that creates
   premium codes (`success.html` only reads one), and ideally a small server to verify them.
4. **Real player names**: get written permission or a lawyer's opinion before using any; until then keep fictional names.
5. **Legal pages**: `privacy.html` and `terms.html` are English only; check they match what the game actually
   stores and shares (local storage, optional analytics/email), and translate them.
6. **Final address**: decide the public domain (`kitchenrush.app` is a placeholder in `config.js` and the meta tags);
   then update them, regenerate the QR codes and reprint the poster.
7. **Rally branch / PR #1**: PR closed on 2026-11-16 (branch kept as a reference). Still open: tell the next agent where the
   Arkanoid prototype with the US/French player sets lives (repo `carossst/pickleballgame` is a candidate, unread).
8. **Server** (only if rankings are wanted): HTTPS hosting, persistence and secrets; the rally branch has a starting point.
9. **Optional**: contact email setup (`email.js`), a social-share image (the current one is the app icon),
   analytics choice, translating the remaining screens listed in the French section above.


## Capsules, rally ramp, final boss (version 13)

Arkanoid-inspired additions to the Duel (ideas from the original game, not from any other repo):
- **Capsules** (`_spawnCapsule`, `_capsules`, `_collectCapsule`, `_drawCapsule`): during a rally a capsule falls onto the
  player's half; running over it grants one of the six powers for 7 s (`CAPSULE_SECONDS`), it vanishes after 8 s
  (`CAPSULE_LIFE`). One at a time, 6-11 s apart, never in the Daily Duel. Icons are drawn (`capIcon`), not text.
- **Rally ramp**: each shot of a rally makes the ball clock run 3.5% faster, up to +30% (`b.rate`, applied in
  `_stepBall`), with a "RALLY n" counter (`_drawRally`). Speeding up the shot itself does NOT work: the arc must
  still clear the net, which fixes the flight time. The rate resets with every point.
- **Final boss**: `LADDER[6]` "Captain Kitchen" (`boss: true`): 30% bigger, red aura, intro banner, "RAGE" when he
  reaches 3 points (faster and harder shots, embers), no power reward, a normal partner in doubles. After the boss
  the ladder keeps scaling his stats. `wording.duelFr.tags` must have 7 entries (tested).
- Tests: 25 rule checks (capsule spawn/catch/expiry, ramp rate, boss and rage, rendering of capsules and counter).
- Ideas not done: target "bricks" on the opponent's court (Arkanoid's core idea), multiball (only one ball here),
  a laser/catch capsule, boss patterns beyond rage.


## Worlds and courts (version 14)

- **Worlds**: the ladder (6 opponents + boss) is one world. Beating the boss starts world 2: the same opponents again,
  tougher (`_opp()` scales speed, error, reaction and pace per world), with a "World n" label and a "World n
  unlocked" note. `_oppIdx()` = `stage % 7`, `_world()` = `floor(stage / 7) + 1`. The slow-motion budget still depends on the raw `stage`.
- **Courts** (`VENUES`, `AUTO`, `VENUE_ORDER` in `duel.js`): park, beach, night arena, gym, rooftop, stadium, each with its own
  sky/scenery, stands and crowd, ground, boards, court and line colours (`_drawBackground`, `_scene`). The court follows the
  ladder step by default (`AUTO`), and you can pick one in the match menu like a fighting game's stage select; a court unlocks
  when you reach its opponent (`unlock`). The Daily Duel always uses its opponent's court. The choice is saved in
  `kr:duel.venue` (sanitised). Adding a court = one entry in `VENUES` (+ `AUTO`/`VENUE_ORDER` and the two `venues` word lists).
- Scenery behind the stands (sea, skyline, floodlights, beams) is mostly visible in landscape; in portrait the colours carry it.
- Tests: 28 rule checks (worlds, court choice rules, every court renders, sanitised `venue`).


## Coins, shop and players (version 15)

First version of a progression economy, deliberately **soft-currency only**: no real money, no random packs.
- **Coins** are earned by playing (`_afterPoint`): win = 30 + 8 x opponent index + 25 x (world - 1) + 60 for a boss kill (v77; was 20 + 6 + 10),
  plus 1 per point scored; a loss pays 6 + points scored; the Daily Duel pays 25 (win) or 10 (loss) once a day, first attempt only.
- **Players = the cast of 6** (`PLAYERS` in `duel.js`, replaces the old 7 fictional players). One character per super power, identical in both
  editions (stats, super, price, unlock order); only the display name and, per edition, the drawn look (`look: { fr, en }`: hair style, hair, skin) differ.
  `id`/super/price/passive: `touch` (free, +40% slow motion), `sprint` (150, +12% speed), `reach` (250, +15% reach), `precision` (400, starts with 1 charge),
  `power` (600, easier faster smashes), `pass` (900, capsules sooner/longer/easier) (v77 prices; were 120 to 280). The character's super (`sup`) is always theirs (`_equippedKey()`);
  beating opponents no longer grants powers (the Progress shelf only shows the opponents beaten). The Daily Duel uses `DAILY_PLAYER` (no super, no passive: equal terms).
  Names come from `ROSTER`: `neutral` (invented: Alex, Sam, Lou, Nina, Max, Kit; the default) or `fun` (pun names, per language). Switch with
  `KR_CONFIG.duelNames` in `config.js` (`"neutral"` or `"fun"`); keep `"neutral"` until the legal check (see the analysis below). Skills are read through
  `_player()`, `_pstat()`, `_chargeMax()` (always 3), `_capDelay()`, `_pname()`, `_plook()`. Old saves with former player ids fall back to `touch` (coins kept).
  The real-player mapping behind the pun names is NOT in this repo (owner holds it); the owner chose the inspiration slots and the French/US pairs herself.
- **Capsules** now give **+1 super charge** (no random power): `_collectCapsule` (the change announced in the owner decisions).
- **UI**: the match menu shows the coin balance and one chip per player (tap to equip; tap an affordable locked one to buy it;
  unaffordable ones are greyed with the price in the tooltip). Result lines show "+n coins".
- **Save** (`kr:duel`): `coins`, `owned`, `player`, all sanitised on load. It is client-side only, so a user can edit it:
  fine for a free soft currency, NOT acceptable if coins ever become purchasable (that needs a server holding the balance).
- Tests: 31 rule checks (earnings, shop rules, skills, sanitising). Balance is untested with real players: watch how fast
  coins accumulate versus prices, and whether any skill is clearly best.
- Not done / decisions needed: paid currency or random packs (legal review needed: loot-box rules in France and Belgium,
  minors, refunds; also needs the payment flow and a server), choosing your doubles partner, upgrading players, cosmetics shop.

## Expert audit (2026-11-16, version 15) - design, math, UX, live-ops, using Hearthstone as the reference

Method: code reading plus calculations (no human playtest, no real device). Hearthstone lessons used: rules simple, depth grows
(pre-made decks, visual cues); fast pace; juicy feedback (board shakes, stingers); free-to-play with earnable currency and daily
quests; no trading; rotation to avoid power creep; beta used to rebalance; experimental weekly mode; AND the criticism: pay-to-win
perception and a 2022 class action about minors buying packs (reason we avoid random paid packs).

Numbers (see the calculation in this section's tables):
- Coins: a perfect clear of one world (7 wins) pays 361 / 431 / 501 coins in worlds 1 / 2 / 3; the whole roster costs 1190 =
  about 3 perfect worlds = about 23 wins = roughly 35-45 minutes of play. Too fast for retention, and nothing to spend on afterwards.
- AI coverage model (reach after the flight time, T = 0.9 s, rate 1.0): Rookie 8.6 ft, Dee 10.3, Lou 11.4, Bo 12.6, Sam 13.8, Ace 15.2,
  Boss 17.0 (half-court width is 10 ft). With the rally ramp (rate 1.3) they drop to 6.5 / 7.9 / 8.8 / 9.8 / 10.8 / 12.0 / 13.5.
  Hypothesis to verify with an instrumented bot: from opponent 3 on, placement alone cannot beat the AI; points come from AI error
  (`err`), the ramp and short balls. If true, aiming matters less at high stages and the game drifts toward luck.
- Ramp: rate = 1 + 0.035 x (hits - 1), capped at +30% from the 10th shot.

Findings, by priority:
P0 (before showing it to the public)
1. No tutorial or guided first match; the aim + slow-motion idea is not self-explanatory (Hearthstone: "depth grows as you go").
2. The match menu is overloaded (stats, daily, collection, power, courts, coins, players, mode, look, rules). Split into tabs: Play /
   Players / Courts / Stats.
3. Touch controls and performance are untested on real phones; chip buttons are about 28 px high (guideline 44 px); skills and prices
   of locked players are only in `title` tooltips, invisible on touch: show a detail panel on tap.
4. Difficulty and economy are unvalidated by humans; there is no telemetry to tune them (Hearthstone rebalanced in beta).
P1
5. Economy: add sinks (cosmetics, ball trails, court themes, player upgrades), raise prices 2-3x or add content, add daily quests
   (win 2 matches, catch 3 capsules, reach a 10-shot rally) and a weekly twist mode.
6. Sound design (hit, capsule, rally milestones, boss rage, music), haptics. Hearthstone sells the "feel" with sound and shake.
7. Capsules give a random power: fine for fun, but telegraph it (icon is shown) and keep it out of competitive/daily modes (done).
8. Colour-only power effects: add shapes/labels for colour-blind players; honour reduced motion (done).
9. The Daily Duel uses the device date, so changing the clock repeats it (and its coins): fine for a free currency, not for rankings.
P2
10. Content cadence and rotation (new courts/players per season, skills as side-grades, no strict upgrades) to avoid power creep.
11. Social: friend challenge by link (seeded match), async leaderboard (needs a server).
12. Monetisation, if ever: cosmetics only, fixed prices, no random packs, no pay-to-win; server-held balance; legal review for minors.
13. Architecture: `duel.js` is large and untyped; split rendering, rules and UI before adding more features.


## Audit fixes: tutorial, tabs, touch, local playtest log (version 16)

Done from the audit's P0 list:
- **Tutorial**: the first match (stage 0, `save.coached` false) uses a gentler opponent (`_opp()`: speed x0.8, error x1.4, reaction x1.4,
  aggression x0.6), 60% longer slow-motion, and a coach box (`_coachTick`) with one hint at a time: serve, get to the ball, aim while
  time slows, "nice". It ends after 4 of your shots or at the end of the match (`save.coached = true`). "Replay the tutorial" is in the
  Play tab. Touch and keyboard wordings are separate (`coachServeTouch/Keys`, `coachAimTouch/Keys`).
- **Menu tabs**: Play / Players / Courts / Progress (`_showMenu`, `panel()`); Start / Back / language buttons stay visible. Tab switches
  toggle `hidden` without re-rendering (`tab-` action). The result and the opponent header stay on top.
- **Touch**: chips and tabs are at least 44 px high; tapping a player previews it (skill, price, status) and a separate button equips
  or buys it (`pl-` previews, `act-` acts), so purchases need two deliberate taps; locked courts are `aria-disabled` and explain
  themselves when tapped instead of relying on `title` tooltips.
- **Local playtest log** (`kr:duel-stats`, last 60 matches, never sent anywhere): day, version, stage, world, opponent, mode, score,
  duration, longest rally, capsules, powers used, player, court and the cause of every point (`team:reason`). The Progress tab shows
  win rate and average duration and has "Copy my playtest data" so testers can paste their data to the owner. This is what is needed to
  verify the AI-coverage hypothesis (how points are won) and to tune coins and difficulty.
- Tests: 37 rule checks (tutorial, coach, tabs, preview/buy, locked court, log and export), 686 wording checks.
Still open from the audit: real-device test, sound design, daily quests and coin sinks, colour-blind shapes, seasons, server.


## Character-select concept: studio analysis (2026-11-17, five expert profiles, read-only, nothing implemented)

Owner's idea: a fighting-game style start: choose a character (names evoking real pro players, American-sounding for the US edition,
French-sounding for the French edition), each with a super power, then choose the stage. (The owner's example "Tyra Banks" is a different
famous person, a supermodel: it must not be used; the pro is Tyra Black.)

**Verdict of all profiles**: the mechanics are a good fit and the code is about 70% there (`PLAYERS` passives, `POWERS` charge meter, `VENUES` stage
picker); the **risk is the names**, not the selector.

**Names / legal (counsel profile, not legal advice, not web-verified)**
- Pun or lookalike names of real players ("Bon Jonesy") = HIGH risk: the evoked identity is the point, which is exactly what right of publicity /
  false endorsement (US) and droit au nom, droit a l'image, parasitisme (France) look at. "Parody" or "inspired by" and disclaimers protect little.
  Highest risk when the game is public, reaches minors and sells cosmetics. Copying a player's signature move, look or nickname adds risk.
- Safe paths: (1) fictional archetypes inspired by a playing STYLE (the Pillar, the Creator), with no phonetic or visual allusion: LOW risk;
  (2) real names under a signed licence: LOW risk once signed (scope: name, stylised image, voice; territories FR/US; duration; cosmetics;
  revenue share or flat fee; right of withdrawal; visual approval; parental consent for minors). Do not mention anyone publicly before signature.
- Process: list players; approach agents or federations (PPA, MLP, FFP; check league trademarks); French players first (small scene, the owner's
  media is a lever; offer visibility and a dedicated character with the power they choose, no money at first); written simple agreement; IP lawyer review.
- **Owner's decision (2026-11-18), overriding the counsel profile's recommendation:** the characters get names that SOUND LIKE the real players (puns/lookalikes, for example
  "Bon Jonesy"), American-sounding in the US edition and French-sounding in the French edition. The legal profile rated this HIGH risk (see above); the owner has been told and
  chose to go ahead. Safeguards agreed to propose: names evoke by sound only (no likeness, nickname or signature move copied), a config switch
  (`roster names: neutral | lookalike`, default neutral) so nothing evoking a real person goes live until the owner flips it after a legal check, and the mapping
  "real name -> lookalike name" is kept OUT of this public repository (only the final in-game names are committed). Real names stay forbidden without a signed agreement.
  The roster data must make names swappable per edition so that a licence costs nothing technically.
- One profile (product) called lookalikes "risk-free": the legal profile contradicts it; follow the legal profile.

**Design and balance (designer profile)**
- One model: character = identity + stats + one passive + one super (reuse the charge meter: `charge`, `chargeNeed`, `startCharge`). The 6 `POWERS`
  become the characters' supers (no longer "earned by beating opponent i"); capsules would be a second power system: neutralise (neutral bonus) or remove.
- Opponents: reuse the same cast (reskins or draws) for the ladder; AI tier = difficulty, character = style; the boss stays unique; mirror matches allowed.
- Courts stay cosmetic (no gameplay effect). Daily Duel stays without supers (equal terms).
- Measure with the playtest log: add character id, super used/hit, opponent, court; targets: win rate per character within +-10 points of the average,
  at most one character picked in more than 40% of matches.

**UX / art (UX profile)**: first launch = full-screen Character -> Court -> tutorial -> match; returning players keep the tabs. Character card = animated
signature pose, power icon and name, 3 stat bars (speed, reach, focus) with numbers; each power gets a shape and a label besides its colour; distinct
silhouettes (build, height, accessory: headband, visor, sleeve, glasses) and an idle pose per character, all in code (`characters.js` has `palette`,
`swingT`); keep the independent look picker (hair, skin) so appearance and gender are not tied to a power; intros skippable and reduced-motion aware.
Start with 6-8 characters, not 10-20.

**Product / community (producer profile)**: one codebase, two cast lists switched by `?lang=`; minimal first slice (1-2 weeks): selection screen with
4 characters (2 FR-flavoured, 2 US-flavoured), one passive each, existing court picker, text read by a native speaker; milestones: 10 real phone
testers using "Copy my playtest data"; metrics: at least 40% finish a first duel, at least 20% start a second, daily-duel shares. Refuse: payment,
random packs, server rankings, 20 characters, real names without agreement.

**Engineering / QA / feel (engineer profile)**: add a `super` field to each `PLAYERS` entry mapped to the existing powers; names as `{en, fr}` in the
roster data (or `wording.duel`/`duelFr`) with a wording test that every id has both. New supers are one more `_pw` branch in `_launch`/`_tryHit`.
Pitfall: `beaten` and `equipped` are indexed by `POWERS`; reordering `POWERS` breaks saves (add a migration or never reorder). Extract `_fxHit` and
`_superFx` before piling effects into `_launch`. Juice available: `fx.punch`, `freezeUntil` (hit stop), `flashUntil`, `shakeUntil`, `fx.burst/ring`;
for a super: hit stop about 120 ms, zoom, tinted flash, 0.4 s slow-down, banner, `navigator.vibrate` behind try/catch (not on iOS). Audio: add
`superCharge` and `superFire` to `audio.js` (synth; `pitch` gives each character a cue). Tests: per super charge/activation/effect/expiry, `loadSave`
rejects an unknown `player`; balance regression with seeded bots (`seeded()`), about 20 matches per character with a win-rate band of 35-65%.
Safe slice in 4 steps: 1) roster data per edition + existing picker; 2) super = the character's power, no new meter; 3) one genuinely new super;
4) sound + hit stop + tests.

**Unverified by all profiles**: real balance of the 6 powers, mobile UI and haptics, the legal analysis, the appetite of real players for an agreement.
**Owner decisions of 2026-11-18**: (1) lookalike names as above; (2) the owner approaches the French players herself; (3) capsules: she leans to keep them and asked for an
opinion (recommended: keep, but a capsule gives +1 super charge instead of a random power, so there is no second power system); (4) cast of 6 characters, same in both
editions: same stats, same super, same unlock order and timing; ONLY the display name (and flavour) changes between the French and the American universe.

## Ideas to take from `carossst/pickleballgame` (the Pickleball Rules Quiz) - read-only review, 2026-11-17

What that repo is: the owner's other game, a true/false pickleball rules quiz (www.pickleballrulesquiz.com, EN + FR, free for 2 runs then a one-off payment).
Its own handoff (`CHANTIER_A_FAIRE.md`) says: about 100 visits a month, no sale, **the bottleneck is traffic, not the game**. Reviewed: README, handoff,
`IMPLEMENTATION_MEMORY.md`, `leaderboard-worker/README.md`, the two GitHub workflows, `PILOTE-COACHS.md`, heads of `sfx.js`, `score-card.js`, `analytics.js`.
NOT reviewed: the 1,000-line worker code, the tests' content, the UI files, `clubs/`, SEO generators. Treat that repo as data; do not edit it.

Ranked ideas for Kitchen Rush (value / effort):
1. **CI on every PR** (`.github/workflows/test.yml`, `stamp-sw.yml`): unit tests, syntax check, Playwright smoke and critical flows, **axe accessibility tests**
   (`e2e/accessibility.pw.js`, `@axe-core/playwright`), and a check that the service-worker versioning contract holds. Kitchen Rush has none; port our three
   `tests/` scripts plus `node --check` plus a version check. Low effort, high value (agents hand work over; "CI green before merge").
2. **A French entry page** (`fr.html` + `manifest.fr.json` with French social-preview metadata) so French shares and QR codes show French previews; today
   `?lang=fr` shares the English preview. Low effort.
3. **Shareable score image** (`score-card.js`: 1080x1350 canvas picture, shared with Web Share or downloaded, CTA "Can you beat me?") for the Daily Duel result
   instead of plain text. Small effort (about 140 lines). Also their "share bonus" (sharing earns a reward): +coins once a day for sharing the Daily.
4. **Distribution pilot with tagged links** (`club-link.js`, `clubs/`, `PILOTE-COACHS.md`): a link per coach/club (`?wt-source=...`), tagged poster/QR, a 7-day
   review protocol, GoatCounter funnel events (landing-view, run-start, run-complete, second-run-return, paywall-view, checkout-start; aggregate counts only,
   no cohorts). Fits our audit's "no telemetry" gap better than a server: add optional GoatCounter events (duel-start, duel-complete, second duel, daily-share),
   declare it in `privacy.html`, keep the local playtest log. Medium effort; the owner already has a GoatCounter account.
5. **Sound and vibration rules** (`sfx.js`): synthesised Web Audio, **off by default with a visible toggle** (people play in clubs and locker rooms), vibration short and
   Android-only, skipped for reduced motion. Adopt these rules when we add Duel sound design.
6. **Documentation discipline**: split `HANDOFF.md` into a locked "owner decisions, do not reopen without agreement" list, technical memory (contracts, cache,
   storage migrations), and the open-work list; keep the working rules they use (merge only when the owner says "fusionne la N", short French answers,
   never say "done" without verifying).
7. **Server leaderboard** (`leaderboard-worker/`: Cloudflare Worker + D1, `POST /score` recomputes the score server-side, weekly and all-time boards, opt-in
   pseudonym, `DELETE /player`, tests): a good template but high effort (owner deploys, secrets, privacy). Duel replays are heavier to verify than quiz answers.
   Postpone until there is traffic.
8. Lower priority: bilingual content files with a rule citation per item (fits any future "rules" content), SEO page generator with draft/ready/live statuses,
   "Mistakes mode" (replay what you got wrong) as a "rematch your last loss" idea, daily target derived from player level.

Do NOT copy: their payment (the same gap: the unlock code is checked by format and `success.html` fabricates one; their fix is "server-issued codes after a Stripe payment",
not built yet); the 25-script plus generated-bundle setup (needs a build step; not needed here); their locked product decisions (ticket economy, the x2 threshold, the
Rapid Fire speed) belong to that game only. Their decision "no French SEO pages on the .com so as not to compete with bonjourpickleball.fr" is worth keeping in mind for ours.


## Goal, CI and tooling (version 17, 2026-11-18)

Inspired by the owner's other game, the Pickleball Rules Quiz (see "Ideas to take from `carossst/pickleballgame`").

**Commands** (`package.json`; needs Node 22, Python 3, Playwright and, for the accessibility test, `axe-core`)
```bash
npm run serve          # python3 -m http.server 8123, keep it running for the browser tests
npm run test:syntax    # node --check on every script
npm run test:fast      # wording (694), pages (64), modules (20): no browser
npm run test:browser   # duel-rules (40) and pages-browser (16)
npm run test:a11y      # axe-core, WCAG 2.1 A/AA, on landing EN/FR, the 4 Duel menu tabs, a match, the poster
npm run test:smoke     # bot-played matches (about 5 min); CI runs two scenarios: DUEL_SCENARIOS="singles:bot,daily:bot"
npm run build:fr       # regenerate fr.html and manifest.fr.json after changing index.html or manifest.json
```
- **CI** (`.github/workflows/test.yml`): job "fast" (syntax + fast tests) and job "browser" (rules, pages, a11y, two smoke scenarios). It was written and
  it ran green on GitHub for PR #12; if a later run is red, fix the cause (never skip a test).
- **a11y**: `tests/a11y.test.mjs` fails on serious or critical axe violations not listed in `KNOWN` (currently empty). It found one real defect, fixed: the
  language button's accessible name did not contain its visible text ("FR"); it is now "FR, Francais".
  Locally, install axe outside the repo if Playwright is global: `npm i axe-core` in a temp folder and set `NODE_PATH`.
- **`fr.html` and `manifest.fr.json` are generated** from `index.html` / `manifest.json` by `tools/make-fr.mjs`; never edit them by hand.
  `tests/pages.test.mjs` fails when they are stale, when `index.html` and `fr.html` load different scripts, or when a script is missing from the service-worker list.
  `tools/make-fr.mjs` throws if a sentence it translates is no longer in `index.html`. Language priority (`wording-fr.js`): `?lang=` > `<meta name="kr-lang">`
  (set by `fr.html`, so French links open in French) > saved choice > browser language. The language buttons now navigate to `?lang=` instead of reloading.
- **Share card** (`share-card.js`, `KR_CARD`): 1080x1350 canvas picture of the Daily Duel result; shared with Web Share (files) when the browser can, else text,
  plus a "Save image" button. Sharing pays +10 coins once per UTC day (`save.shareDay`); cancelling the share sheet pays nothing.
- **Sound and vibration** (Duel): sound is OFF until the player turns it on with the speaker button (key M); the choice is saved in `kr:duel.sound` and also written to
  the global sound setting. Vibration is short, Android-only (`navigator.vibrate`), through the UI's haptics setting, skipped for reduced motion. The arcade modes keep their own defaults.
- **Analytics** (`analytics.js`, `KR_Analytics`): OFF by default. To enable GoatCounter, set `analytics.goatcounterUrl` in `config.js` (for example
  `https://<site>.goatcounter.com/count`, a GoatCounter account the owner controls) AND add a sentence about it to `privacy.html` first (cookie-less, aggregate counts, no cohorts).
  It never runs when the browser sends Do Not Track. Events: `landing`, `duel-start`, `duel-second`, `duel-complete`, `daily-start`, `daily-complete`, `tutorial-complete`, `daily-share`.
  A link such as `fr.html?src=club-lyon` is remembered on the device (`kr:src`) and appended as `src-club-lyon`; the same tag is in the local playtest log.
- **Club poster**: `poster.html?lang=fr&club=Name` prints the name and draws a QR to `fr.html?src=club-name` in the browser with `qr-vendor.js` (Kazuhiko Arase's
  qrcode-generator, MIT, copied from the quiz repo with its licence header). The static `icons/qr-*.svg` are only the untagged fallback (French now points to `fr.html`).
  The pilot protocol is in `PILOT.md` (French).
- New files: `analytics.js`, `share-card.js`, `qr-vendor.js`, `PILOT.md`, `package.json`, `package-lock.json`, `fr.html`, `manifest.fr.json`, `tools/make-fr.mjs`,
  `.github/workflows/test.yml`, `tests/{pages,modules,pages-browser,a11y}.test.mjs`. The `index.html` descriptions now mention the Duel.
- Not done from the quiz review: server leaderboard, SEO page generator, newsletter, bundle build (deliberately postponed or skipped, see that section).

## Character select: the 6-character cast (implemented on PR #12, version 17)
- Owner choices: names must be funny but not suggestive or weird (no body, sex, violence, origin or skin-colour jokes; cooking or sport puns); option 2 for looks (a palette per
  edition, so the American Precision character is drawn as a Black woman and the French one as a different look); the three French removals; capsules give +1 charge.
- Pun names (final, in `ROSTER.fun`): FR: Jay Devine-Tout, Noe Clic-Clac, Cyril Patissier, Myriam Dans-le-Mille, Valentine Vermicelle, Laura Rock-Chef.
  US: Bon Jonesy, JW Jetson, Anna Leigh Watermelon, Tyra Bullseye, Hayden Patty-Melt, Anna Bright-Whisk. Alternatives the owner liked: see chat history (not stored).
- Tests: `tests/duel-rules.mjs` covers the cast (same stats per edition, neutral by default, one super per character, looks per edition), capsules and the shop.
- Not done: a dedicated fighting-game style selection screen (the Players tab is the selection for now), distinct portraits, a second look pass by a designer.
- **Inspired looks (prepared, empty):** a character may carry `lookFun: { fr, en }` (hair style, hair colour, skin), used only when `duelNames` is `"fun"`; otherwise (and while a
  `lookFun` is missing) `look` is used (`_plook`). Generic cartoon traits only, no portraits, no accessories yet (the renderer has none). The owner must supply the traits per
  character and edition (hair, skin tone, distinguishing sign); do not guess a real person's appearance. Preferably each player validates their own drawing once approached.
- **Inspired looks (filled 2026-11-18, from the owner's research via Claude; sources not stored here):** `lookFun` now holds hair style/colour and skin for 11 of the 12 slots; a trait
  the research marked "unverified" is left out and falls back to the generic `look` (Cyril Peltier: skin only; Laura Rocchi's traits came later from a photo the owner sent: ponytail, light brown hair, light skin; her headphones were a video call, not a match accessory).
  Accessories (headband, cap, glasses) were found for several players but the renderer has none: open item. The research itself says publishing such looks without the player's
  written agreement is potentially sensitive for all 12; photographs seen are references, not reproducible. Keep `duelNames: "neutral"` until the legal check and the players' agreement.
- **Beard:** `characters.js` supports `pal.beard = true` (hair-coloured cap on the lower face, front view; the mouth is redrawn in the skin colour on top). Used for the French Sprint
  character's inspired look (owner's information, not from the research); cap and glasses are drawn since the accessories change below.
- **Accessories and portrait (added before merging PR #13):** `characters.js` draws `pal.acc` = `cap` | `capBack` | `glasses` (cap colour `pal.capColor`, default the shirt colour; colours were not
  verified, only the presence of the cap or glasses). The Players tab now shows a front-view portrait (`_drawPortrait`) of the previewed character. Cyril Peltier's slot: short dark hair, light skin,
  beard, backwards cap (from a photo the owner sent). The "headband" of the research is the existing coloured band every character already wears.

## State after PR #13 (version 19, merged to main as 6ee8cd7)
- Everything above is in `main`; no unmerged work of this session remains. The Players tab shows a front-view portrait; the cast, names switch, inspired looks, beard, cap and glasses are live in code
  but names and looks stay generic until `KR_CONFIG.duelNames` is set to `"fun"` (do that only after the legal check and the players' agreement).
- A second AI reviewed the Duel menu and added three accessibility fixes on the PR (version 18 -> 19): arrow keys, Home and End switch tabs and each tab is linked to its panel
  (`tests/a11y.test.mjs` covers it); keyboard focus stays on the selected or equipped character, also after court or mode changes; on short screens the top of the menu scrolls into reach.
  Its report says mobile checks were done in a desktop browser only: a real-phone test is still open.
- To verify after a deploy: open the game normally, reload once more (the service worker updates on the second load), then check the Players tab shows a portrait.
- Branches: `main` is the only live branch; `improve/pickleball-rally` is kept as a read-only reference (PR #1 closed). Do not port its `players.js` (real names).

## Fighting-game screens (version 20)
- **Character select** (`_showSelect`, actions `sel-<id>`, `selact-<id>`, `selok`, `select`): a roster of 6 tiles (portrait, name, price or star), a large preview with the super power line (`superLine`),
  buy or equip, then Continue. It opens first on a player's first visit (`save.picked`), and from the Players tab ("Open the select screen"). Portraits are drawn by `_paintPortraits`
  (`canvas[data-portrait]` for a character, `canvas[data-opp]` for the opponent).
- **Versus screen** (`_showVersus`, action `versus-go`): before every match (and the Daily), you vs the opponent with the court name; a tap, Enter or Space skips it, otherwise the match starts
  after 1.9 s (0.9 s with reduced motion). `go` and `daily` now lead here, not straight to `_startMatch`.
- **Victory splash** (`_showSplash`, action `splash-go`): after a match, "VICTORY!" / "BOSS DEFEATED!" / a gentle defeat line with the character, the score and the coins, then the menu.
- Copy: `selectTitle`, `selectOk`, `selectOpen`, `superLine`, `versusVs`, `versusTap`, `splashWin`, `splashBoss`, `splashLose` (EN base + `duelFr`). Tests: 3 new rule tests; `duel-smoke` and `a11y` click through the new screens.
- Not done: character voice or announcer sounds, a "press start" intro, animated victory poses, a screen to compare characters side by side. Those are the next steps toward the fighting-game feel.
- Research gap: no dedicated research on Street Fighter or Hearthstone was done for this (general knowledge and the owner's description only). Validate the flow with real players.

## Real scoring, missions, streak, endings, mastery (ported onto the drills/shop work of PR #17)
Two sessions worked on this branch at the same time; this block is the work of the second one, re-applied on top of the first one's drills, Rush Tokens,
power shop, difficulty levels and selection screens (those stay as they were). Work on this branch from ONE session at a time.
- **Scoring, the owner's "mixed" formula** (`_fmt`): first guided match first to 5; Daily and ladder steps 1-4 rally scoring to 7, win by 2; steps 5-6 rally scoring to 11,
  win by 2; the final boss, or every match with the "Official match" toggle on (`save.official`, play tab): real side-out scoring to 11, win by 2 (only the serving side
  scores; doubles starts "0-0-2", server 1, then server 2, then side out). The call ("4-2-1") shows under the score and in the serve banner (`_scoreCall`).
  Simplification: servers do not swap court sides after a point. Boss rage now starts at 55% of the target (6 points of 11).
- **Retention**: 3 daily missions from `MISSIONS` (same for everyone each UTC day, +10 Dink Tokens each since v77, was 15; not in drills nor in the very first match); day streak (`_checkStreak`: +5 tokens per day in a row,
  max +35, a gap restarts); "next unlock" line; mastery (wins per character: 3 = gold band, 10 = gold trim, shown in the Progress tab); character endings
  (beating the boss with a character shows its ending on the result screen, `wording.duel.endings`, Progress shows n/6).
- **Feel**: announcer through the browser's speech voice (`_announce`, only with sound on): "Play!", "Final boss!", the result title. Victory pose on the result portrait (`_animatePose`, off with reduced motion).
- Save fields added (sanitised): `official`, `endings`, `mastery`, `streak`, `missions`. Tests: 9 new rule tests (65); the smoke test allows 4 minutes per match.
- To measure: match length under the new formats (`sec` in the exported playtest log) before tuning `_fmt`.

## Audit 2026-12-14 (version 23)

The 2026-11-25 merge of the local `kr` commit (built on the closed rally branch) kept the rally versions of several Duel files.
Restored from `main` as it was on 2026-11-19 (`2b3782a`): `sw.js`, `manifest.json` (then `manifest.fr.json` regenerated), `privacy.html`,
`terms.html`, `README.md`, `package.json` scripts (`test:browser` runs `duel-rules.mjs` again in CI). `game.js` keeps the rally edits
(hit-range depth fix, no volley while standing in the Kitchen in Classic): they change Classic, decide whether to keep them.
Bugs fixed: tapping a toast threw a ReferenceError and the global handler replaced the game with the error screen; the update notice's
buttons had no handler (it is outside `#app`); a new service worker reloaded open pages by itself (now the player taps "Reload");
errors from other origins (extensions) no longer trigger the error screen; screen shake respects reduced motion; `.kr-screen` uses `100dvh`;
unused Stripe preconnects removed. New contract checks at the end of `tests/pages.test.mjs`.
The rally leftovers (`rally-*.js`, `rally.css`, `players.js`, `server/`, `manifest-us.json`, `reports/`, `.env.example`, `simulate.js`
and the rally tests) were removed in version 24 on the owner's word; `improve/pickleball-rally` keeps them for reference.

## Pause, debug, cleanup (version 24)

- **Pause**: leaving the app during a match (`visibilitychange` with `document.hidden`) pauses it (`_pause`, `_unpause`, `_inMatch`).
  The exit button and Escape pause first and ask ("Resume" / "Quit match"); a second tap on the exit button or "Quit match" leaves.
  While paused, game time stands still (`dt = 0` in `_frame`). The rule tests also set `paused = true`, which is why time must not move.
  Copy: `pauseTitle`, `pauseText`, `pauseTextDrill`, `pauseResume`, `pauseQuit` (EN + `duelFr`).
- **Battery**: behind a menu panel the court is redrawn about 8 times a second instead of 60.
- **Debug** (`config.js`): on only on localhost; the live GitHub Pages site shows the plain error message, never raw error text.
- **Address**: `kitchenrush.app` is not the owner's domain (her answer, 2026-12-14). Canonical, hreflang, `og:url`, `twitter:url`
  (`index.html`, `tools/make-fr.mjs`, then `fr.html`), `identity.appUrl` and the share card tagline now use `https://carossst.github.io/KitchenRush/`.
  The poster QR codes already did. Still open: the "Contact us" links in `privacy.html`, `terms.html` and `success.html` build an address
  at `kitchenrush.app`, which does not reach the owner; she has to choose the contact address.
- **Cleanup**: unused variables removed in `duel.js`, `game.js`, `ui.js` (config values are still validated). `ui-screens.js` still builds
  `nextPowerHtml` and `weeklyPowerHtml` without showing them: show them or remove them, a product choice.

## Beauty pass: courts and court picker (version 25)
- Four courts now: park, beach, rooftop and a new night "garden" (unlocks at opponent 6, stage 5). AUTO follows the ladder: park, park, beach, rooftop, park, garden, garden.
- Each venue carries its own court palette (`court: {apron, court, kitN, kitF, line, rim}`), a floor texture (grass, sand, deck, moss) and optional night touches: stars, aurora, moon, fairy lights on the grandstand, lights along the apron (rim courts), and fireflies outside the sidelines (garden only, static under reduced motion).
- Everything is painted once into the cached background; only the fireflies are drawn per frame (16 small dots). The menu frame stays throttled.
- Court picker: 2x2 grid, preview drawn by the match painter with a landscape camera (`_paintCourtPreview`, cached per court and size), a glow ring in the court's own colour on the selected tile, a lock badge on locked courts, and a short mood line (`venueMoods` in EN and FR).
- Panels that open get a short entrance (opacity and scale, 280 ms) through `_panelOn()`; re-rendering inside an open panel does not replay it. Buttons, tiles and chips scale to 0.97 on press. Reduced motion, reduced transparency and higher contrast each have their own fallback.
- Not checked on a real phone yet: picker layout on a small screen, glow and blur cost on older Android phones, and the garden's readability in bright daylight.

## Characters and feel (version 26)
- characters.js has three new states: `ready` (knees bent, paddle up while the ball comes to you), `cheer` (hop with both arms up) and `slump` (head down, paddle low). Front view adds brows that carry the mood, eye highlights, light cheeks and a blink on each character's own clock.
- Each playable character has its own paddle and headband colour, and a body build that matches the skill: Sprint is slimmer, Reach taller, Power broader (`pal.build`). Mastery still turns the headband gold.
- In a match, the side that wins a point cheers and the other slumps for about a second; whoever the ball is heading to waits in the ready pose. The result screen shows the cheer (win, animated) or the slump (loss).
- Clean hit: a return made close to the ball (badness < 0.2, from the 3rd shot) shows "CLEAN!" / "NICKEL !" with a gold ring; reduced motion gets a fixed label. Every hit by the player now sends a very short vibration (`haptic.hitPattern`, Android only).
- README starts with the to-do before going live: planned name Dink Duel (domains to check), contact address to choose.

## Levels, specials, placement help, spin (version 27)
- Levels: the ladder of 7 opponents is now World 1. Beating the boss opens World 2, then 3, and so on (`stage` counts levels; opponent = level mod 7, world = floor(level / 7) + 1). Each new world makes the same opponents faster, steadier and quicker to react, with a bit more pace. From World 2, every non-boss level has one twist, alternating between wind (sideways drift, shown with streaks and a "WIND" label) and a fast ball (x1.12). World 1 and every boss have no twist.
- Stars: 1 for a win, 2 for a win by 3 or more, 3 when the opponent scores 35% of the target or less. Best per level is kept in `save.stars`; each new star pays 5 coins.
- Levels tab (5th tab): a 7-node map per world with done, current, locked and boss states, best stars, and a card with Play or Replay. A replay keeps the ladder where it is and pays half.
- Special move: each clean ("NICKEL") hit adds one of three charges (pips over the player's marker). At three, the next good hit fires the character's special: Feather, Bolt, Rainbow, Laser, Meteor or Boomerang. Short slow motion and a cut-in band in the character's colour; reduced motion gets a fade only. Specials always land in, but the AI can still return them (it reacts later). Off in Daily and drills.
- Placement help ("Aide au placement"): when the player gives no input, their character walks to where the ball will land. Any input takes over at once. On by default for new players only, a switch on the Play tab, no score penalty, and a "retry with help" button after a loss. Off in Daily and drills.
- Spin: a curved swipe (only the end of the swipe counts) or Q / R with Space adds side spin; the ball bends in the air and kicks at the bounce. A dashed curve shows the path while aiming. Spin Sam, Kitchen Ace and Captain Kitchen use spin too. One tip banner the first time it matters.
- GameGene consult (2026-12-14) applied: gauge filled by clean hits, neutral name for the help with the player in control, spin read from the end of the swipe and shown during aiming, one new habit per opponent with spin from opponent 5. Not applied yet: equal power across specials is by design, not measured; there is no dedicated parry move.
- Tests: tests/duel-rules.mjs has 12 more checks (curve lands on aim, spin kick, swipe shape, special charge and fire, every special in, help moves and gives way, help ignores balls going out, replay, twists, wind drift, levels tab, switch).

## Name change: Dink Duel (version 28)
- Displayed name is now Dink Duel everywhere a player sees it: `KR_CONFIG.identity.appName` (landing wordmark, court banner, share card, success page),
  wording.js strings (share templates, hashtag `#DinkDuel`, install and contact texts), index.html and the generated fr.html, both manifests,
  press, privacy, terms, success, 404 and poster pages, email subject prefixes, download file names, favicon SVG and PNG/ICO icons (DD instead of KR),
  the share image and the two poster screenshots (text repainted with tools outside the repo, artwork unchanged).
- Kept on purpose: storage key `kitchen_rush_v1` (renaming it would wipe progress; `gameId` inside the save is a label, never checked on load),
  export id `kitchen-rush-duel`, file names `kr-*` and `kitchen-rush-share.jpg`, npm package name, repo and GitHub Pages address, `kitchenrush.app`
  contact address (domain decision pending), code comments and console logs. The Rush mode keeps its name; the currency is Dink Tokens since version 31.

## Clear returns (version 29)
- Owner feedback (2026-12-14): returning felt random, no rules seemed to apply, the partner missed a lot, and the clock icon on the court was unclear.
- Hit cue: `_hittable()` is true when a swing now would hit legally; `_drawHitCue` draws a green ring at the player's feet (no pulse under reduced motion). The slow-motion label is now "HIT!" / "FRAPPEZ !". The shrinking yellow ring around the ball (read as a clock) is gone.
- Forgiving timing: `_forgiving()` is true below level 3, in Relaxed, and in relaxed drills; never in the Daily. The swing window is 0.6 s instead of 0.26 s, an illegal early volley is not played (coach line `shotBounce` / `shotKitchen`), and the swing waits for a closer contact while the ball still comes in.
- Points: `_point(team, reason, by)` takes the actor at fault; `b.lastHitter` is set on every launch. The banner shows a reason line naming you, your partner or them (`pointWhy` in EN and FR), then the point. The first time each reason happens (`save.rulesSeen`) the coach line shows the rule (`pointRules`) and the point pause is 3.2 s instead of 1.35 s.
- Partner: `allySkill(level)` blends from a steady helper at level 0 (err 0.45, react 0.15, safe targets within 5 ft of the centre and 12 to 16.5 ft deep, no lobs) to the old `ALLY` values at level 5.
- Capsules show "+1" instead of a power icon (the "touch" icon was a clock); the first one shows `capsuleHint` (`save.capsTip`).
- Shot types by swipe (owner's choice, 2026-12-14: "one gesture per shot"): a tap is a safe ball to the middle; a swipe down is a drop (soft arc, `minT` 1.15 s, lands 4 to 7 ft past the net) from level 2; a swipe up is a top spin (40 to 50 ft/s, gravity x1.45 in flight so it clears the net sooner and dips, runs on low after the bounce) from level 4. The swipe's length sets the force. Before a type opens, a long swipe stays a plain shot of medium length. `SHOT_AT`, `_shotOpen`, `_shotFor`; `b.top` is followed by `_stepBall` and `_predict`. The Daily has every shot. A new shot is announced once at the start of the next match (`save.shotTips`), and the shot's name flies up from the ball when played.
- Tests: 12 new checks in tests/duel-rules.mjs (shot types and unlocks, force, drop and top spin land in and clear the net, unlock announced once, forgiving timing and its limits, waiting for contact, hit cue, point reason and who, rule shown once, steady partner over 150 shots, capsule hint). Existing rule checks run with strict timing through `fresh()`.
