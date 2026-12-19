// wording.js v1.0 - Kitchen Rush
// UI copy only (split from config.js)
// Kitchen Rush

(() => {
  "use strict";

  window.KR_WORDING = {
    brand: {
      creatorLine: "",                    // TBD
      creatorLineHtml: ""                 // TBD
    },

    system: {
      close: "Close",
      skipToContent: "Skip to main content",
      home: "Home",
      versionPrefix: "v",

      // Short month names (used in daily badge + share card date)
      monthsShort: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],

      updateAvailable: "Update available.",
      dismiss: "Dismiss",
      closeIcon: "\u2715",

      offlinePayment: "Payment requires an internet connection.",
      copied: "Copied",
      copyFailed: "Copy failed",
      openFailed: "Could not open this action.",
      emailOpenFailed: "Could not open your email app.",
      more: "How to play",
      notNow: "Not now",

      playAria: "Start a new run",
      shareAria: "Share your score",
      scoreAria: "Score",
      endActionsAria: "End screen actions",

      premiumUnlockedToast: "Premium unlocked",
      downloaded: "Downloaded",
      storageSaveFailedToast: "Saving is disabled in this browser mode. Your progress may be lost if you refresh.",

      // Fatal / loading (main.js bootstrap)
      loadingLabel: "Loading...",
      reloadCta: "Reload",
      fatalGeneric: "Unable to load the game. Please refresh the page.",
      fatalModules: "Unable to load game components. Please refresh the page.",
      fatalConfig: "Configuration error: Application settings not loaded.",
      fatalWording: "Configuration error: UI wording not loaded.",
      fatalStorage: "Your browser doesn't support local storage. Please use a modern browser.",
      fatalContainer: "Critical error: App container not found.",
      fatalPromise: "An unexpected issue occurred. Please refresh the page."
    },


    footer: {
      contact: "Contact",
      privacy: "Privacy",
      terms: "Terms"
    },


    success: {
      title: "Payment successful",
      subtitle: "Your code is ready. Save it, then activate it in game.",

      codeLabel: "Your activation code",
      clearDataWarning: "Keep this code if you clear data or change device.",

      howToActivateTitle: "How to activate",
      howToActivateStep1: "Return to the game.",
      howToActivateStep2Prefix: "Tap",
      howToPlayLabel: "How to play",
      activateWithCodeLabel: "Activate with a code",
      howToActivateStep3Prefix: "Paste your code and tap",
      activateLabel: "Activate",

      whatYouGetTitle: "What you get",
      benefitsTitle: "What you get",
      benefitUnlimitedRuns: "Unlimited runs.",
      benefitSprint: "Power Run unlocked.",
      benefitPersonalBest: "Personal best tracking.",

      ctaBackToGame: "Back to game",
      ctaDownload: "Download code (.txt)",
      shortcutHint: "How to play -> Activate with a code.",

      thankYouLine: "Thank you for supporting an independent game.",
      supportLabel: "Need help?",

      copyCta: "Copy code",
      copyAgainCta: "Copy code again",
      tipNoRecover: "Keep this code safe. It can't be recovered.",
      txtTitle: "Your Dink Duel activation code",
      txtSaveLine: "Tip: keep this code somewhere safe.",
      txtNoRecoverLine: "It can't be recovered from a server.",

      // Order bump (if enabled in marketing config)
      orderBumpTitle: "",          // TBD: product name
      orderBumpBody: ""            // TBD: product description
    },


    duel: {
      canvasAria: "Match court",
      exit: "Exit match",
      pauseTitle: "Paused",
      pauseText: "If you quit now, this match will not count.",
      pauseTextDrill: "If you quit now, this drill ends here.",
      pauseResume: "Resume",
      pauseQuit: "Quit match",
      you: "YOU",
      stageLabel: "Opponent {n}",
      modeAria: "Match type",
      singles: "Singles",
      doublesLeft: "Doubles \u00b7 Left",
      doublesRight: "Doubles \u00b7 Right",
      howTouch: "Left half: drag to move. Right half: tap to hit down the middle, or swipe to aim.",
      howKeys: "Arrows / WASD: move. When time slows, hold a direction and press Space \u2014 or click where you want the ball.",
      changeLook: "Change my look",
      focus: "HIT!",
      rules: "First to 5. Serve and return must bounce. No volleys in the Kitchen.",
      start: "Start match",
      next: "Next opponent",
      retry: "Rematch",
      home: "Back to menu",
      win: "You win!",
      lose: "So close. Run it back.",
      yourServe: "Press Space or click to serve.",
      yourServeTouch: "Tap the right side to serve, or swipe up to aim.",
      yourPoint: "Your point",
      theirPoint: "Their point",
      out: "Ball out!",
      net: "Ball into the net!",
      twoBounce: "It had to bounce!",
      kitchen: "Volley in the kitchen!",
      serveShort: "Serve too short!",
      serveBox: "Wrong service court!",
      serveFromRight: "You serve from the right.",
      serveFromLeft: "You serve from the left.",
      kitchen2: "KITCHEN",
      hintMove: "MOVE",
      hintHit: "SWIPE TO HIT",
      recent: "Last matches",
      winLetter: "W",
      loseLetter: "L",
      record: "Wins {w} \u00b7 Best margin +{m}",
      collection: "Opponents beaten",
      goalFirst: "Beat {name} to move up the ladder.",
      goalNext: "Next: beat {name}",
      goalLose: "Lost {you}\u2013{them}. Beat {name} to move up.",
      dailyBtn: "Daily Duel \u00b7 vs {name}",
      dailyDone: "Daily Duel today: {you}\u2013{them} vs {name}",
      dailyGoal: "Daily Duel: {you}\u2013{them} vs {name}. Back tomorrow!",
      share: "Share",
      copied: "Copied!",
      copyFailed: "Copy failed",
      shareText: "Dink Duel, Daily Duel {date}: {you}\u2013{them} vs {name}. Can you do better?",
      powerNames: ["Rainbow Lob", "Feather Drop", "Meteor Smash", "Laser Line", "Lightning Drive", "Curveball"],
      powerDescs: ["Your next hit becomes a high, deep lob away from your opponent.", "Your next hit becomes a soft drop that dies in the Kitchen.", "Your next hit becomes a very fast smash away from your opponent.", "Your next hit goes deep, right down the line.", "Your next hit becomes a very fast, deep flat drive.", "Your next hit curves away from your opponent."],
      superCards: ["High deep lob, away from your opponent", "Soft drop that dies in the Kitchen", "Very fast smash, away from your opponent", "Deep shot right down the line", "Very fast flat drive, deep", "Curving ball, away from your opponent"],
      powerCharge: "Energy {n}/{m}",
      powerReady: "SUPER ready: double tap",
      powerReadyTouch: "SUPER ready: double tap",
      powerReadyKeys: "SUPER ready: Space x2",
      powerActive: "{name} {s}s",
      superFull: "Energy full: SUPER ready!",
      superFullTouch: "Energy full: double tap!",
      superFullKeys: "Energy full: Space x2!",
      powerArmed: "SUPER {name}: hit!",
      superArmed: "Super on: your next hit is your special shot.",
      superTipTouch: "Energy full: double tap as the ball comes to start your super.",
      superTipKeys: "Energy full: press Space twice (or E) as the ball comes to start your super.",
      powerEquip: "Super: {name} \u2014 {desc}",
      powerNone: "Points, perfect hits and capsules fill your energy.",
      capsuleHint: "Run over the +1 capsules: each gives +1 energy.",
      capsuleGot: "+1 energy",
      venues: { park: "Wooded park", beach: "Sunset beach", rooftop: "City rooftop", garden: "Enchanted garden" },
      venueMoods: { park: "Fresh grass, blue sky, the classic.", beach: "Warm sand and a sunset glow.", rooftop: "Neon lights above the city.", garden: "Fireflies, moonlight, a little magic." },
      venueAuto: "Auto",
      venueLabel: "Court",
      venueNow: "Playing at: {name}",
      venueLocked: "Reach opponent {n} to unlock",
      tabs: { play: "Play", levels: "Levels", players: "Players", courts: "Courts", progress: "Progress" },
      coachServeTouch: "Your serve: tap the right side, or drag toward where you want the ball and release.",
      coachServeKeys: "Your serve: hold a direction and press Space, or click where you want the ball.",
      coachStartTouch: "When the ball comes, tap the right half of the screen once: you hit when it reaches you. Tap the screen to start.",
      coachStartKeys: "When the ball comes, press Space (or click) once: you hit when it reaches you. Press a key to start.",
      coachReturn: "First return: move toward the bounce marker.",
      coachFirstReturn: "Nice return! Keep the rally going.",
      practiceTitle: "Drills",
      shopTitle: "Power shop",
      shopTry: "Try",
      shopTrialHelp: "Your energy is full: double tap (or Space twice), then try a return.",
      drillAgain: "Try again",
      drillPrevious: "Previous best: {n}/{total}",
      shopBack: "Back to this power",
      resumeMatch: "Resume: {player} · {court}",
      courtUnlocked: "Court unlocked: {name}",
      shareDaily: "Challenge a friend",
      friendTarget: "Your friend scored {score}. Win {target} or better!",
      friendShutout: "Your friend won 7–1. Can you win 7–0?",
      friendMustWin: "Your friend lost {score}. Win your match to beat them!",
      friendPoints: "Your friend scored {score}. Get {points} or better to beat them!",
      friendPerfect: "Your friend won 7–0. Can you match it?",
      friendExpired: "This challenge has ended. Today's duel is ready.",
      friendWin: "You beat your friend’s margin! Their score was {score}.",
      friendTie: "Same point difference! Your friend scored {score}.",
      friendLoss: "Your friend did better with {score}. Try again!",
      friendRetry: "Play again",
      openingHint: "AIM HERE",
      openingHit: "OPEN COURT!",
      playWideTouch: "Tap a side of the far court to make Rae move.",
      playWideKeys: "Click a side to move Rae, or press ← or → with Space.",
      playGapTouch: "Tap the dashed box while Rae is on the other side.",
      playGapKeys: "Aim at the dashed box. Click or use ← or → with Space.",
      aimLocked: "Target set. One tap is enough.",
      attackTell: "ATTACK?",
      defendWide: "Fast shot! Move towards the ball.",
      attackWinner: "Rae attacked down the line.",
      rushGap: "Rae is coming in. Aim behind her!",
      changeSide: "Rae read your last three shots. Change sides!",
      gapWinner: "You found the open side!",
      wideWinner: "Your wide shot was out of reach.",
      counterWinner: "Rae read the repeat. Switch sides.",
      youScore: "+1 for you",
      theyScore: "+1 for them",
      youServeNext: "Your serve · no point",
      theyServeNext: "Their serve · no point",
      dailyReset: "Next challenge at {time} (local time)",
      drillRecommended: "Practise: {name}",
      drillShotStyle: "Shot: {name}",
      drillShotSwitch: "{name}. Switch shot type.",
      drillShotStyles: { touch: "Touch", drive: "Drive" },
      drillMissReasons: {
        short: "Too short", long: "Too long", left: "Too far left", right: "Too far right",
        net: "Into the net", winner: "The ball bounced twice", twoBounce: "Wait for the bounce", kitchen: "Volley in the kitchen"
      },
      shopNative: "Use character super",
      shopRule: "Equip one super for classic matches. Bought powers can be equipped again for free.",
      drillStart: "Practise",
      drillNames: { deep: "Deep return", angle: "Placement", soft: "Short shot" },
      drillGoals: { deep: "Return deep into the marked zone.", angle: "Aim for the highlighted side.", soft: "Land a soft shot in the kitchen." },
      drillBest: "Best: {n}/{total}",
      drillReward: "{n} Dink Tokens at {goal}/{total}",
      drillClaimed: "Reward earned",
      drillScore: "{hits} targets · {attempts}/{total} balls",
      drillHit: "Target hit!",
      drillMiss: "Target missed",
      drillResult: "Targets hit: {n}/{total}",
      difficultyLabel: "Match difficulty",
      difficultyLevels: { relaxed: "Relaxed", standard: "Standard", challenge: "Challenge" },
      difficultyBonus: "Challenge: +50% Dink Tokens per win",
      shotEarly: "Too early — wait for the ball to come to your side.",
      shotReach: "Out of reach — move closer to the ball.",
      shotSpam: "One tap per ball: a second tap cancels the first.",
      shotBounce: "Wait for the bounce: the serve and the return must bounce once.",
      shotNames: { drop: "DROP!", topspin: "TOP SPIN!" },
      aimNames: { plain: "DRIVE", drop: "DROP", topspin: "TOP SPIN" },
      shotStretch: "You hit it at full stretch, so it went wide of the target. Get in its path and hit when the target turns gold.",
      shotUnlock: {
        drop: "New shot: the drop. Swipe down for a soft ball that lands in the kitchen. A longer swipe drops it closer to the net.",
        topspin: "New shot: the top spin. Swipe up for a fast ball that dips, then runs on after the bounce. A longer swipe hits harder."
      },
      shotUnlockKeys: {
        drop: "New shot: the drop. Click close to the net (or hold the down arrow, then Space) for a soft ball that lands in the kitchen. The target shows DROP.",
        topspin: "New shot: the top spin. Click near the far baseline (or hold the up arrow, then Space) for a fast ball that dips. The target shows TOP SPIN."
      },
      shotKitchen: "Step back behind the kitchen line to volley, or let it bounce.",
      pointWhy: {
        out: { you: "Your shot landed out.", partner: "Your partner's shot landed out.", them: "Their shot landed out." },
        net: { you: "Your shot stayed in the net.", partner: "Your partner's shot stayed in the net.", them: "Their shot stayed in the net." },
        serveShort: { you: "Your serve landed in the kitchen.", partner: "Your partner's serve landed in the kitchen.", them: "Their serve landed in the kitchen." },
        serveBox: { you: "Your serve did not land in the court diagonally across.", partner: "Your partner's serve did not land in the court diagonally across.", them: "Their serve did not land in the court diagonally across." },
        twoBounce: { you: "You hit before the bounce.", partner: "Your partner hit before the bounce.", them: "They hit before the bounce." },
        kitchen: { you: "You volleyed in the kitchen.", partner: "Your partner volleyed in the kitchen.", them: "They volleyed in the kitchen." },
        winner: { you: "The ball bounced twice on your side.", team: "The ball bounced twice on your side.", them: "They couldn't reach your shot." }
      },
      pointRules: {
        out: "Rule: the ball must land inside the lines. Aiming toward the middle is safer.",
        net: "Rule: the ball must clear the net. A simple tap sends a safe ball over it.",
        serveShort: "Rule: the serve must land past the kitchen line.",
        serveBox: "Rule: serve underhand, diagonally, into the court across from you. Even score: from the right, odd: from the left.",
        twoBounce: "Rule: the serve and the return must each bounce once before anyone hits.",
        kitchen: "Rule: no hitting before the bounce while standing in the kitchen, the zone by the net.",
        winner: "Rule: the ball may bounce only once. Move to the bounce and tap once as the ball comes."
      },
      nextRival: "Next opponent: {name}",
      resultMenu: "Match menu",
      newRecord: "New best score!",
      retryTips: {
        net: "On the next return, aim deeper to clear the net.",
        out: "Aim toward the middle to leave room for error.",
        twoBounce: "Let the serve and the return bounce before you hit.",
        kitchen: "Stay behind the kitchen line to volley.",
        serveShort: "Serve beyond the kitchen line.",
        serveBox: "Serve diagonally, into the court across from you.",
        winner: "Move toward the bounce as soon as the ball crosses the net."
      },
      coachMove: "Get to the ball. Tap once: you hit when it reaches you.",
      moveTipTouch: "No placement help from level 2: drag on the left half to get to the ball, then hit on green.",
      moveTipKeys: "No placement help from level 2: move to the ball with the arrows or WASD, then hit on green.",
      aimTipTouch: "Make them run: as you hit, swipe a little toward the side away from your opponent.",
      aimTipKeys: "Make them run: as you hit, hold the arrow toward the side away from your opponent.",
      pointWhyForced: {
        run: "You made them run: their stretched shot missed.",
        perfect: "Your perfect hit forced the miss.",
        drop: "Your drop pulled them in: their low ball missed.",
        top: "Your top spin came too fast: their shot missed."
      },
      pointWhyEasy: {
        net: "Their mistake: an easy ball into the net.",
        out: "Their mistake: an easy ball hit out."
      },
      pointMiss: {
        double: "One tap per ball: a second tap cancels your shot.",
        noTap: "No tap: tap once as the ball comes to you.",
        far: "Out of reach: move toward the ball once it crosses the net."
      },
      bossSig: "When the \u201c!\u201d lights up over Captain Kitchen, a deep lob is coming: step back!",
      bossSigName: "Signature shot",
      bossSigHow: "When a \u201c!\u201d lights up over Captain Kitchen, a deep lob is coming to the side away from you. Step back as soon as you see it.",
      habitNames: { lob: "Habit: the lob", mix: "Habit: short, then deep" },
      habitDescs: { lob: "In this world, opponents lob over you when you come to the net. Watch the high ball.", mix: "In this world, opponents mix a short ball and a deep one in turn. Expect the next one to change." },
      streakJoker: "You missed a day, and your streak kept going. That happens once a week.",
      stuckNote: "Three tries on this level. Relaxed mode slows the opponent down and gives you a little more reach; you can switch back any time in the menu.",
      relaxRetry: "Rematch in Relaxed mode",
      coachAimTouch: "Swipe on the right half to aim, then release to hit.",
      coachAimKeys: "Time slows down! Hold a direction and press Space, or click where you want the ball.",
      coachNice: "Nice! Keep the rally going. Grab capsules for bonuses.",
      tutorialBtn: "Replay the tutorial",
      fmtFirst: "First to {n}. Only the serving side scores.",
      fmtRally: "First to {n}, win by 2. Only the serving side scores.",
      fmtOfficial: "Official: to 11, win by 2, only the serving side scores.",
      officialToggle: "Official match: to 11, real scoring",
      callLabel: "Call: {c}",
      sideOut: "Side out",
      sideOutRule: "Rule: only the serving side scores. Win the rally on their serve and the serve comes to you.",
      missionsTitle: "Today's missions",
      missionNames: { win: "Win a match", points: "Score {n} points", caps: "Catch {n} capsules", rally: "Reach a {n}-shot rally", super: "Use your super {n} times" },
      missionDone: "Mission complete! +{n} Dink Tokens",
      streakLine: "Streak: {n} days",
      streakBonus: "Day {n} in a row! +{c} Dink Tokens",
      nextUnlock: "{n} more Dink Tokens for {name}",
      nextUnlockReady: "You can unlock {name}!",
      masteryLine: "{name}: {n} wins",
      endingTitle: "{name}: the ending",
      endingsLine: "Endings unlocked: {n}/{m}",
      endings: {
        touch: "{name} slowed time so much that the final dink is still floating over the net. The crowd is still waiting. Nobody minds.",
        sprint: "{name} ran to the trophy so fast that it arrived before the last point. It had to wait, politely.",
        reach: "With that kind of reach, {name} high-fived the whole stadium without leaving the court.",
        precision: "{name} landed match point on a coin at the baseline. The coin is now in a museum.",
        power: "{name}'s last smash is still in orbit. Scientists call it the Dink Duel comet.",
        pass: "{name} took over Captain Kitchen's kitchen and cooked a victory feast for both teams."
      },
      announceGo: "Play!",
      announceBoss: "Final boss!",
      selectTitle: "Choose your player",
      selectOk: "Continue",
      setupNextCourt: "Choose setting",
      setupStepPlayer: "Player",
      setupStepMatch: "Match",
      setupNextMatch: "See the matchup",
      setupCourtTitle: "Choose a setting",
      setupBackPlayer: "Back to player selection",
      selectOpen: "Open the select screen",
      superLine: "Super: {name} \u2014 {desc}",
      versusVs: "VS",
      versusTap: "Tap to start",
      versusAria: "{a} versus {b}. Start the match",
      splashWin: "VICTORY!",
      splashBoss: "BOSS DEFEATED!",
      splashLose: "Not this time",
      playerEquip: "Equip",
      playerEquipped: "Equipped",
      playerMissing: "Need {n} more Dink Tokens",
      winRate: "Win rate {p}% over {n} matches \u00b7 avg {m}",
      noProgress: "Play a match to see your progress here.",
      exportBtn: "Copy my playtest data",
      exportDone: "Copied!",
      exportFail: "Copy failed",
      soundOn: "Sound on",
      soundOff: "Sound off",
      saveImage: "Save image",
      shareBonus: "+{n} Dink Tokens for sharing!",
      coins: "Dink Tokens: {n}",
      earned: "+{n} Dink Tokens",
      playerLabel: "My player",
      playerBuy: "Buy for {n} Dink Tokens",
      playerNeed: "Not enough Dink Tokens ({n})",
      castLabel: "Duel players",
      playerProfilePower: "Super",
      skillLabel: "Strength",
      playerProfileClose: "Back to home",
      castSkills: { touch: "Slow motion", sprint: "Fast footwork", reach: "Long reach", precision: "Precision", power: "Smash", pass: "Capsules" },
      playerSkill: { touch: "Time slows down longer so you can aim.", sprint: "Runs faster: gets to wide balls.", reach: "Longer arm: reaches balls farther away.", precision: "Gauge starts a third full: super sooner.", power: "Smashes more balls, and harder.", pass: "More energy capsules to catch." },
      playerHand: { pass: "Left-handed" },
      playerSlogan: { touch: "New game, new life!", sprint: "Zero paddle, zero panic!", reach: "It’s only the beginning!", precision: "No second thoughts!", power: "Another training session!", pass: "Point by point!" },
      worldLabel: "World {w}",
      worldUp: "World {w} unlocked: tougher opponents",
      rallyLabel: "RALLY {n}",
      cleanHit: "PERFECT!",
      comboTipTouch: "Combo: change your shot each time (middle, side, drop). The 3rd different shot in a row goes faster, to the open side.",
      comboTipKeys: "Combo: change your shot each time (Space, arrow + Space, down + Space). The 3rd different shot in a row goes faster, to the open side.",
      highTipTouch: "Gold ball: it is high, attack it! Swipe to the side to put it away. A tap to the middle only sends it back.",
      highTipKeys: "Gold ball: it is high, attack it! Hold an arrow to the side + Space to put it away. Space alone only sends it back.",
      comboCount: "COMBO x{n}",
      comboFinish: "COMBO!",
      levelLabel: "Level {n}",
      replayTag: "replay",
      twistNames: { wind: "Wind", fast: "Fast ball" },
      twistDescs: { wind: "A gust pushes the ball sideways. It changes every point.", fast: "The ball travels 12% faster." },
      windLabel: "WIND",
      assistLabel: "Placement help",
      assistOn: "Your player walks to the ball by itself. Move whenever you like.",
      assistOff: "Turn it on and your player walks to the ball by itself.",
      assistLevel1: "Placement help is for level 1. From level 2 you move to the ball yourself.",
      assistRetry: "Rematch with placement help",
      spinHowTouch: "Curve your swipe and the ball curves too.",
      spinHowKeys: "Hold Q or R while you hit to curve the ball.",
      spinTipTouch: "Tip: curve your swipe and the ball curves too.",
      spinTipKeys: "Tip: hold Q or R while you hit to curve the ball.",
      specialHow: "Points, perfect hits and capsules fill your energy. When it is full, double tap (or Space twice): your next hit is your special shot.",
      specialLine: "Your super starts with {desc}",
      specialNames: { feather: "Feather Drop", bolt: "Lightning Drive", rainbow: "Rainbow Lob", laser: "Laser Line", meteor: "Meteor Smash", curve: "Curveball" },
      specialDescs: { feather: "a soft drop that dies in the Kitchen.", bolt: "a flat drive deep into the open corner.", rainbow: "a high lob to the far baseline.", laser: "a dead-straight shot along the line.", meteor: "a smash that lands like a rock.", curve: "a ball that curves away and kicks off the bounce." },
      starsTotal: "{n} stars collected",
      starsLine: "{n} of 3 stars",
      starsBest: "Best: {n} of 3 stars",
      starsNew: "+{n} new star(s)",
      starsRule: "3 stars: win and hold them to {n} points or fewer. 2 stars: win by 3 or more. 1 star: win.",
      worldTwists: "with twists",
      levelLocked: "locked",
      levelNext: "next to play",
      levelPlay: "Play level {n}",
      levelReplay: "Replay level {n}",
      replayNote: "A replay pays half the Dink Tokens, plus 5 per new star. Your place on the ladder stays the same.",
      fmtShort: "First to {n}",
      bossLabel: "FINAL BOSS",
      bossIntro: "FINAL BOSS: {name}",
      bossRage: "RAGE!",
      bossWin: "Boss defeated!",
      traitLabel: "Style: {x}",
      traits: { centre: "mostly down the middle", sides: "goes wide", tempo: "mixes soft and hard", left: "favours your left", right: "favours your right" },
      styles: { lob: "lobs when you move up", back: "stays at the baseline", rush: "rushes the Kitchen line" },
      styleBeat: "How to beat it",
      styleTips: { lob: "When LOB lights up over it, step back and keep your balls deep.", back: "Play drops: it has to run the whole court.", rush: "Hit deep, or top spin: the ball goes past it." },
      lobWord: "LOB",
      lobTell: "LOB over the opponent: a high ball is coming deep. Step back!"
    },

    // French overrides for `duel` (keys missing here fall back to English).
    duelFr: {
      // Opponent names in French, by ladder position (empty = keep the English name). The others already use
      // pickleball words French players say (dink, lob, bang, spin, ace); "Rookie" is not one of them (v73).
      oppNames: ["Rae la Recrue"],
      canvasAria: "Terrain de match",
      exit: "Quitter le match",
      pauseTitle: "Pause",
      pauseText: "Si vous quittez maintenant, ce match ne comptera pas.",
      pauseTextDrill: "Si vous quittez maintenant, l\u2019exercice s\u2019arr\u00eate ici.",
      pauseResume: "Reprendre",
      pauseQuit: "Quitter le match",
      you: "VOUS",
      stageLabel: "Adversaire {n}",
      modeAria: "Type de match",
      singles: "Simple",
      doublesLeft: "Double \u00b7 Gauche",
      doublesRight: "Double \u00b7 Droite",
      howTouch: "À gauche, glissez pour vous déplacer. À droite, touchez pour frapper au milieu ou glissez pour viser.",
      howKeys: "Fl\u00e8ches / WASD : bouger. Quand le temps ralentit, tenez une direction puis Espace, ou cliquez o\u00f9 vous voulez la balle.",
      changeLook: "Changer mon look",
      focus: "FRAPPEZ !",
      rules: "Premier \u00e0 5. Service et retour doivent rebondir. Pas de vol\u00e9e dans la cuisine.",
      start: "Commencer le match",
      next: "Adversaire suivant",
      retry: "Revanche",
      home: "Retour au menu",
      win: "Victoire !",
      lose: "Si pr\u00e8s. On recommence.",
      yourServe: "Pour servir, appuyez sur Espace ou cliquez.",
      yourServeTouch: "Touchez à droite pour servir, ou glissez vers le haut pour viser.",
      yourPoint: "Point pour vous",
      theirPoint: "Point adverse",
      out: "Balle sortie !",
      net: "Balle dans le filet !",
      twoBounce: "Il fallait attendre le rebond !",
      kitchen: "Volée dans la cuisine !",
      serveShort: "Service trop court !",
      serveBox: "Mauvaise zone de service !",
      serveFromRight: "Vous servez de la droite.",
      serveFromLeft: "Vous servez de la gauche.",
      kitchen2: "CUISINE",
      hintMove: "BOUGER",
      hintHit: "GLISSER POUR FRAPPER",
      recent: "Derniers matchs",
      winLetter: "V",
      loseLetter: "D",
      record: "Victoires {w} \u00b7 Meilleur \u00e9cart +{m}",
      collection: "Adversaires battus",
      goalFirst: "Battez {name} pour monter dans l'\u00e9chelle.",
      goalNext: "Prochain objectif : battre {name}",
      goalLose: "Perdu {you}\u2013{them}. Battez {name} pour monter.",
      dailyBtn: "Duel du jour \u00b7 contre {name}",
      dailyDone: "Duel du jour : {you}\u2013{them} contre {name}",
      dailyGoal: "Duel du jour : {you}\u2013{them} contre {name}. \u00c0 demain !",
      share: "Partager",
      copied: "Copi\u00e9 !",
      copyFailed: "Copie impossible",
      shareText: "Dink Duel, Duel du jour {date} : {you}\u2013{them} contre {name}. À toi de jouer !",
      powerNames: ["Lob arc-en-ciel", "Drop plume", "Smash m\u00e9t\u00e9ore", "Ligne laser", "Frappe \u00e9clair", "Balle courbe"],
      powerDescs: ["Votre prochain coup devient un lob haut et profond, loin de l\u2019adversaire.", "Votre prochain coup devient un drop qui meurt dans la cuisine.", "Votre prochain coup devient un smash tr\u00e8s rapide, loin de l\u2019adversaire.", "Votre prochain coup part au fond, le long de la ligne.", "Votre prochain coup devient une frappe \u00e0 plat tr\u00e8s rapide, au fond.", "Votre prochain coup tourne et file loin de l\u2019adversaire."],
      superCards: ["Lob haut et profond, loin de l\u2019adversaire", "Drop qui meurt dans la cuisine", "Smash tr\u00e8s rapide, loin de l\u2019adversaire", "Coup le long de la ligne, au fond", "Frappe \u00e0 plat tr\u00e8s rapide, au fond", "Balle qui tourne, loin de l\u2019adversaire"],
      powerCharge: "\u00c9nergie {n}/{m}",
      powerReady: "SUPER pr\u00eat : double tap",
      powerReadyTouch: "SUPER pr\u00eat : double tap",
      powerReadyKeys: "SUPER pr\u00eat : Espace x2",
      powerActive: "{name} {s} s",
      superFull: "Jauge pleine : SUPER pr\u00eat !",
      superFullTouch: "Jauge pleine : double tap !",
      superFullKeys: "Jauge pleine : Espace x2 !",
      powerArmed: "SUPER {name} : frappez !",
      superArmed: "Super lanc\u00e9 : votre prochaine frappe est votre coup sp\u00e9cial.",
      superTipTouch: "Jauge pleine : faites un double tap quand la balle arrive pour lancer votre super.",
      superTipKeys: "Jauge pleine : appuyez deux fois sur Espace (ou sur E) quand la balle arrive pour lancer votre super.",
      powerEquip: "Super : {name} \u2014 {desc}",
      powerNone: "Les points, les coups parfaits et les capsules remplissent votre jauge d\u2019\u00e9nergie.",
      capsuleHint: "Passez sur les capsules +1 : chacune donne +1 \u00e9nergie.",
      capsuleGot: "+1 \u00e9nergie",
      venues: { park: "Parc arboré", beach: "Plage au coucher du soleil", rooftop: "Toit-terrasse en ville", garden: "Jardin enchant\u00e9" },
      venueMoods: { park: "Herbe fra\u00eeche, ciel bleu, le classique.", beach: "Sable chaud et lumi\u00e8re du soir.", rooftop: "N\u00e9ons au-dessus de la ville.", garden: "Lucioles, clair de lune, un peu de magie." },
      venueAuto: "Auto",
      venueLabel: "Terrain",
      venueNow: "Vous jouez : {name}",
      venueLocked: "Atteignez l'adversaire {n} pour d\u00e9bloquer",
      tabs: { play: "Jouer", levels: "Niveaux", players: "Joueurs", courts: "Terrains", progress: "Progr\u00e8s" },
      coachServeTouch: "Votre service : touchez \u00e0 droite, ou glissez vers l'endroit vis\u00e9 puis rel\u00e2chez.",
      coachServeKeys: "Votre service : tenez une direction et appuyez sur Espace, ou cliquez o\u00f9 vous voulez la balle.",
      coachStartTouch: "Quand la balle vient, touchez une fois la moitié droite de l'écran : vous frappez quand elle arrive à vous. Touchez l'écran pour commencer.",
      coachStartKeys: "Quand la balle vient, appuyez une fois sur Espace (ou cliquez) : vous frappez quand elle arrive à vous. Appuyez sur une touche pour commencer.",
      coachReturn: "Premier retour : placez-vous près du repère de rebond.",
      coachFirstReturn: "Beau retour ! Continuez l’échange.",
      practiceTitle: "Exercices",
      shopTitle: "Boutique",
      shopTry: "Essayer",
      shopTrialHelp: "Votre jauge est pleine : faites un double tap (ou Espace deux fois), puis essayez un retour.",
      drillAgain: "Réessayer",
      drillPrevious: "Record précédent : {n}/{total}",
      shopBack: "Revenir à ce super",
      resumeMatch: "Reprendre : {player} · {court}",
      courtUnlocked: "Terrain débloqué : {name}",
      shareDaily: "Défier un ami",
      friendTarget: "Votre ami a fait {score}. Visez {target} ou mieux !",
      friendShutout: "Votre ami a gagné 7–1. À vous de gagner 7–0 !",
      friendMustWin: "Votre ami a perdu {score}. Gagnez le match pour faire mieux !",
      friendPoints: "Votre ami a fait {score}. Visez {points} ou mieux !",
      friendPerfect: "Votre ami a gagné 7–0. Pouvez-vous l’égaler ?",
      friendExpired: "Ce défi est terminé. Le Duel du jour est prêt.",
      friendWin: "Défi réussi ! Votre ami a fait {score}.",
      friendTie: "Même écart de points ! Votre ami a fait {score}.",
      friendLoss: "Votre ami fait mieux avec {score}. À vous la revanche !",
      friendRetry: "Retenter le défi",
      openingHint: "VISEZ ICI",
      openingHit: "BIEN PLACÉ !",
      playWideTouch: "Touchez un côté du terrain adverse pour faire bouger Rae.",
      playWideKeys: "Visez un côté avec un clic ou avec ← ou → et Espace.",
      playGapTouch: "Rae est décalée. Touchez la zone en pointillés !",
      playGapKeys: "Visez la zone en pointillés. Clic ou ← ou → et Espace.",
      aimLocked: "Cible choisie. Inutile de retaper.",
      attackTell: "ATTAQUE\u00a0?",
      defendWide: "Balle rapide ! Allez vers le rebond.",
      attackWinner: "Rae a accéléré sur le côté.",
      rushGap: "Rae monte au filet. Visez derrière elle !",
      changeSide: "Rae a anticipé vos trois coups. Changez de côté !",
      gapWinner: "Vous avez visé le côté libre !",
      wideWinner: "Balle hors de portée sur l’aile !",
      counterWinner: "Rae a anticipé. Variez la cible.",
      youScore: "+1 pour vous",
      theyScore: "+1 pour l’adversaire",
      youServeNext: "Vous servez · score inchangé",
      theyServeNext: "Service adverse · score inchangé",
      dailyReset: "Prochain défi à {time} (heure locale)",
      drillRecommended: "Travailler : {name}",
      drillShotStyle: "Coup : {name}",
      drillShotSwitch: "{name}. Changer de type de coup.",
      drillShotStyles: { touch: "Toucher", drive: "Drive" },
      drillMissReasons: {
        short: "Trop court", long: "Trop long", left: "Trop à gauche", right: "Trop à droite",
        net: "Balle dans le filet", winner: "La balle a rebondi deux fois", twoBounce: "Attendez le rebond", kitchen: "Volée dans la cuisine"
      },
      shopNative: "Utiliser le super du personnage",
      shopRule: "Équipez un seul super pour un match classique. Un super acheté peut être rééquipé gratuitement.",
      drillStart: "S’entraîner",
      drillNames: { deep: "Retour profond", angle: "Placement latéral", soft: "Balle courte" },
      drillGoals: { deep: "Renvoyez au fond, dans la zone marquée.", angle: "Visez le côté indiqué.", soft: "Déposez une balle douce dans la cuisine." },
      drillBest: "Record : {n}/{total}",
      drillReward: "{n} jetons Dink à {goal}/{total}",
      drillClaimed: "Récompense obtenue",
      drillScore: "{hits} cibles · {attempts}/{total} balles",
      drillHit: "Cible atteinte !",
      drillMiss: "Cible manquée",
      drillResult: "Cibles atteintes : {n}/{total}",
      difficultyLabel: "Difficulté du match",
      difficultyLevels: { relaxed: "Détente", standard: "Standard", challenge: "Défi" },
      difficultyBonus: "Défi : +50\u00a0% de jetons Dink par victoire",
      shotEarly: "Trop tôt. Attendez que la balle arrive de votre côté.",
      shotReach: "Hors de portée. Rapprochez-vous de la balle.",
      shotSpam: "Un seul tap par balle : le 2e annule le premier.",
      shotBounce: "Attendez le rebond : le service et le retour doivent rebondir une fois.",
      shotNames: { drop: "DROP !", topspin: "TOP SPIN !" },
      aimNames: { plain: "FRAPPE", drop: "DROP", topspin: "TOP SPIN" },
      shotStretch: "Frappée trop loin de vous, la balle est partie à côté de la cible. Placez-vous sur sa route et frappez quand la cible devient dorée.",
      shotUnlock: {
        drop: "Nouveau coup : le drop. Glissez vers le bas pour une balle douce qui tombe dans la cuisine. Plus le geste est long, plus elle tombe près du filet.",
        topspin: "Nouveau coup : le top spin. Glissez vers le haut pour une balle rapide qui plonge puis file après le rebond. Plus le geste est long, plus elle part fort."
      },
      shotUnlockKeys: {
        drop: "Nouveau coup : le drop. Cliquez près du filet (ou tenez la flèche du bas, puis Espace) pour une balle douce qui tombe dans la cuisine. La cible affiche DROP.",
        topspin: "Nouveau coup : le top spin. Cliquez près de la ligne du fond (ou tenez la flèche du haut, puis Espace) pour une balle rapide qui plonge. La cible affiche TOP SPIN."
      },
      shotKitchen: "Reculez derrière la ligne de la cuisine pour volleyer, ou laissez rebondir.",
      pointWhy: {
        out: { you: "Votre balle est sortie.", partner: "La balle de votre partenaire est sortie.", them: "Leur balle est sortie." },
        net: { you: "Votre balle est restée dans le filet.", partner: "La balle de votre partenaire est restée dans le filet.", them: "Leur balle est restée dans le filet." },
        serveShort: { you: "Votre service est tombé dans la cuisine.", partner: "Le service de votre partenaire est tombé dans la cuisine.", them: "Leur service est tombé dans la cuisine." },
        serveBox: { you: "Votre service n'est pas tombé dans la zone en diagonale.", partner: "Le service de votre partenaire n'est pas tombé dans la zone en diagonale.", them: "Leur service n'est pas tombé dans la zone en diagonale." },
        twoBounce: { you: "Vous avez frappé avant le rebond.", partner: "Votre partenaire a frappé avant le rebond.", them: "Ils ont frappé avant le rebond." },
        kitchen: { you: "Vous avez volleyé dans la cuisine.", partner: "Votre partenaire a volleyé dans la cuisine.", them: "Ils ont volleyé dans la cuisine." },
        winner: { you: "La balle a rebondi deux fois chez vous.", team: "La balle a rebondi deux fois chez vous.", them: "Ils n'ont pas rattrapé votre balle." }
      },
      pointRules: {
        out: "Règle : la balle doit tomber dans les lignes. Viser vers le milieu est plus sûr.",
        net: "Règle : la balle doit passer le filet. Un simple toucher envoie une balle sûre par-dessus.",
        serveShort: "Règle : le service doit tomber après la ligne de la cuisine.",
        serveBox: "Règle : le service se fait par en dessous, en diagonale, dans la zone d’en face. Score pair : de la droite, impair : de la gauche.",
        twoBounce: "Règle : le service et le retour doivent chacun rebondir une fois avant d'être frappés.",
        kitchen: "Règle : pas de frappe avant le rebond quand vous êtes dans la cuisine, la zone près du filet.",
        winner: "Règle : la balle ne doit rebondir qu'une fois. Allez au rebond et tapez une fois quand la balle vient."
      },
      nextRival: "Prochain adversaire : {name}",
      resultMenu: "Menu du match",
      newRecord: "Nouveau meilleur score !",
      retryTips: {
        net: "Au prochain retour, visez plus long pour franchir le filet.",
        out: "Visez le milieu pour laisser de la marge.",
        twoBounce: "Laissez rebondir le service et le retour avant de frapper.",
        kitchen: "Restez derrière la ligne de la cuisine pour jouer de volée.",
        serveShort: "Servez au-delà de la ligne de la cuisine.",
        serveBox: "Servez en diagonale, dans la zone d’en face.",
        winner: "Déplacez-vous vers le rebond dès que la balle franchit le filet."
      },
      coachMove: "Placez-vous sur la balle. Tapez une fois : la frappe part quand elle arrive.",
      moveTipTouch: "Plus d’aide au placement à partir du niveau 2 : glissez à gauche pour aller vers la balle, puis frappez au vert.",
      moveTipKeys: "Plus d’aide au placement à partir du niveau 2 : allez vers la balle avec les flèches, puis frappez au vert.",
      aimTipTouch: "Faites courir l’adversaire : en frappant, glissez un peu vers le côté opposé à lui.",
      aimTipKeys: "Faites courir l’adversaire : en frappant, tenez la flèche du côté opposé à lui.",
      pointWhyForced: {
        run: "Vous l’avez fait courir : sa balle de rattrapage a raté.",
        perfect: "Votre coup parfait a forcé sa faute.",
        drop: "Votre drop l’a fait monter : sa balle basse a raté.",
        top: "Votre top spin arrivait trop vite : sa balle a raté."
      },
      pointWhyEasy: {
        net: "Leur faute : une balle facile mise dans le filet.",
        out: "Leur faute : une balle facile envoyée dehors."
      },
      pointMiss: {
        double: "Un seul tap par balle : un 2e tap annule votre frappe.",
        noTap: "Pas de tap : tapez une fois quand la balle arrive.",
        far: "Trop loin : allez vers la balle dès qu'elle passe le filet."
      },
      bossSig: "Quand le \u00ab ! \u00bb s’allume au-dessus de Captain Kitchen, un lob long arrive : reculez !",
      bossSigName: "Coup signature",
      bossSigHow: "Quand un \u00ab ! \u00bb s’allume au-dessus de Captain Kitchen, un lob long part du côté opposé à vous. Reculez dès que vous le voyez.",
      habitNames: { lob: "Habitude : le lob", mix: "Habitude : court, puis long" },
      habitDescs: { lob: "Dans ce monde, les adversaires lobent quand vous montez au filet. Surveillez la balle haute.", mix: "Dans ce monde, les adversaires alternent une balle courte et une balle longue. Attendez-vous au changement." },
      streakJoker: "Vous avez manqué un jour et votre série continue. C’est possible une fois par semaine.",
      stuckNote: "Trois essais sur ce niveau. Le mode Détente ralentit l’adversaire et vous donne un peu plus de portée ; vous pouvez revenir en arrière à tout moment dans le menu.",
      relaxRetry: "Revanche en mode Détente",
      coachAimTouch: "À droite, glissez pour viser puis relâchez pour frapper.",
      coachAimKeys: "Le temps ralentit ! Tenez une direction et appuyez sur Espace, ou cliquez o\u00f9 vous voulez la balle.",
      coachNice: "Bien jou\u00e9 ! Continuez l'\u00e9change. Attrapez les capsules pour des bonus.",
      tutorialBtn: "Rejouer le tutoriel",
      fmtFirst: "Premier à {n}. Seul le camp au service marque.",
      fmtRally: "Premier à {n}, 2 points d’écart. Seul le camp au service marque.",
      fmtOfficial: "Officiel : 11 points, 2 points d’écart, seul le camp au service marque.",
      officialToggle: "Match officiel : 11 points, vrai décompte",
      callLabel: "Annonce : {c}",
      sideOut: "Changement de service",
      sideOutRule: "Règle : seul le camp au service marque. Gagnez l’échange sur leur service et le service passe chez vous.",
      missionsTitle: "Missions du jour",
      missionNames: { win: "Gagner un match", points: "Marquer {n} points", caps: "Attraper {n} capsules", rally: "Tenir un échange de {n} frappes", super: "Utiliser votre super {n} fois" },
      missionDone: "Mission accomplie ! +{n} jetons Dink",
      streakLine: "Série : {n} jours",
      streakBonus: "{n} jours d’affilée ! +{c} jetons Dink",
      nextUnlock: "Plus que {n} jetons Dink pour {name}",
      nextUnlockReady: "Vous pouvez débloquer {name} !",
      masteryLine: "{name} : {n} victoires",
      endingTitle: "{name} : la fin",
      endingsLine: "Fins débloquées : {n}/{m}",
      endings: {
        touch: "{name} a tellement ralenti le temps que le dernier amorti flotte encore au-dessus du filet. Le public attend toujours. Personne ne s’en plaint.",
        sprint: "{name} a couru si vite vers le trophée qu’il a fallu attendre poliment la fin du dernier point.",
        reach: "Avec une telle allonge, {name} a tapé dans la main de tout le stade sans quitter le terrain.",
        precision: "{name} a posé la balle de match pile sur une pièce au fond du court. La pièce est aujourd’hui au musée.",
        power: "Le dernier smash de {name} est toujours en orbite. Les scientifiques l’appellent la comète Dink Duel.",
        pass: "{name} a repris la cuisine de Captain Kitchen et a préparé un festin de victoire pour les deux équipes."
      },
      announceGo: "Jouez !",
      announceBoss: "Boss final !",
      selectTitle: "Choisissez votre joueur",
      selectOk: "Continuer",
      setupNextCourt: "Choisir le décor",
      setupStepPlayer: "Joueur",
      setupStepMatch: "Match",
      setupNextMatch: "Commencer le match",
      setupCourtTitle: "Choisissez le décor",
      setupBackPlayer: "Revenir au choix du joueur",
      selectOpen: "Ouvrir l\u2019\u00e9cran de choix",
      superLine: "Super : {name} \u2014 {desc}",
      versusVs: "VS",
      versusTap: "Touchez pour commencer",
      versusAria: "{a} contre {b}. Commencer le match",
      splashWin: "VICTOIRE !",
      splashBoss: "BOSS VAINCU !",
      splashLose: "Pas cette fois",
      playerEquip: "\u00c9quiper",
      playerEquipped: "\u00c9quip\u00e9",
      playerMissing: "Il manque {n} jetons Dink",
      winRate: "{p} % de victoires sur {n} matchs \u00b7 dur\u00e9e moy. {m}",
      noProgress: "Jouez un match pour voir votre progression ici.",
      exportBtn: "Copier mes donn\u00e9es de test",
      exportDone: "Copi\u00e9 !",
      exportFail: "Copie impossible",
      soundOn: "Son activ\u00e9",
      soundOff: "Son coup\u00e9",
      saveImage: "Enregistrer l'image",
      shareBonus: "+{n} jetons Dink pour le partage !",
      coins: "Jetons Dink : {n}",
      earned: "+{n} jetons Dink",
      playerLabel: "Mon joueur",
      playerBuy: "Acheter pour {n} jetons Dink",
      playerNeed: "Pas assez de jetons Dink ({n})",
      castLabel: "Joueurs du Duel",
      playerProfilePower: "Super",
      skillLabel: "Atout",
      labelSep: " :",
      playerProfileClose: "Retour à l’accueil",
      castSkills: { touch: "Ralenti", sprint: "Vitesse", reach: "Portée", precision: "Précision", power: "Smash", pass: "Capsules" },
      playerSkill: { touch: "Le temps ralentit plus longtemps pour viser.", sprint: "Court plus vite\u00a0: arrive sur les balles loin.", reach: "Bras plus long\u00a0: touche des balles plus loin.", precision: "Jauge déjà au tiers\u00a0: premier super plus tôt.", power: "Smashe plus de balles, et plus fort.", pass: "Plus de capsules d’énergie à attraper." },
      playerHand: { pass: "Gauchère" },
      playerSlogan: { touch: "Nouveau jeu, nouvelle vie !", sprint: "Zéro raquette, zéro panique !", reach: "Ce n’est que le début !", precision: "Pas d’états d’âme !", power: "Encore un entraînement !", pass: "Point après point !" },
      worldLabel: "Monde {w}",
      worldUp: "Monde {w} d\u00e9bloqu\u00e9 : adversaires plus forts",
      rallyLabel: "\u00c9CHANGE {n}",
      cleanHit: "PARFAIT !",
      comboTipTouch: "Combo : changez de coup à chaque frappe (milieu, côté, drop). Le 3e coup différent d’affilée part plus vite, du côté libre.",
      comboTipKeys: "Combo : changez de coup à chaque frappe (Espace, flèche + Espace, bas + Espace). Le 3e coup différent d’affilée part plus vite, du côté libre.",
      highTipTouch: "Balle dorée : elle est haute, attaquez-la ! Glissez sur le côté pour la placer. Un tap au milieu ne fait que la renvoyer.",
      highTipKeys: "Balle dorée : elle est haute, attaquez-la ! Flèche sur le côté + Espace pour la placer. Espace seul ne fait que la renvoyer.",
      comboCount: "COMBO x{n}",
      comboFinish: "COMBO !",
      levelLabel: "Niveau {n}",
      replayTag: "rejouer",
      twistNames: { wind: "Vent", fast: "Balle rapide" },
      twistDescs: { wind: "Une rafale pousse la balle sur le c\u00f4t\u00e9. Elle change \u00e0 chaque point.", fast: "La balle va 12\u00a0% plus vite." },
      windLabel: "VENT",
      assistLabel: "Aide au placement",
      assistOn: "Votre joueur va vers la balle tout seul. Vous pouvez bouger quand vous voulez.",
      assistOff: "Activez-la et votre joueur ira vers la balle tout seul.",
      assistLevel1: "L’aide au placement sert au niveau 1. À partir du niveau 2, vous allez vous-même vers la balle.",
      assistRetry: "Revanche avec l'aide au placement",
      spinHowTouch: "Courbez votre geste et la balle se courbe aussi.",
      spinHowKeys: "Maintenez Q ou R en frappant pour courber la balle.",
      spinTipTouch: "Astuce : courbez votre geste et la balle se courbe aussi.",
      spinTipKeys: "Astuce : maintenez Q ou R en frappant pour courber la balle.",
      specialHow: "Les points, les coups parfaits et les capsules remplissent votre jauge d\u2019\u00e9nergie. Jauge pleine : double tap (ou Espace deux fois). Votre frappe suivante est votre coup sp\u00e9cial.",
      specialLine: "Votre super commence par {desc}",
      specialNames: { feather: "Drop plume", bolt: "Frappe \u00e9clair", rainbow: "Lob arc-en-ciel", laser: "Ligne laser", meteor: "Smash m\u00e9t\u00e9ore", curve: "Balle courbe" },
      specialDescs: { feather: "un drop tout doux qui meurt dans la cuisine.", bolt: "une frappe \u00e0 plat au fond du coin libre.", rainbow: "un lob tr\u00e8s haut jusqu'\u00e0 la ligne de fond.", laser: "une frappe toute droite le long de la ligne.", meteor: "un smash qui tombe comme une pierre.", curve: "une balle qui s'enroule et fuit au rebond." },
      starsTotal: "{n} \u00e9toiles gagn\u00e9es",
      starsLine: "{n} \u00e9toile(s) sur 3",
      starsBest: "Record : {n} \u00e9toile(s) sur 3",
      starsNew: "+{n} nouvelle(s) \u00e9toile(s)",
      starsRule: "3 \u00e9toiles : gagner en leur laissant {n} points ou moins. 2 \u00e9toiles : gagner avec 3 points d'\u00e9cart ou plus. 1 \u00e9toile : gagner.",
      worldTwists: "avec surprises",
      levelLocked: "verrouill\u00e9",
      levelNext: "prochain \u00e0 jouer",
      levelPlay: "Jouer le niveau {n}",
      levelReplay: "Rejouer le niveau {n}",
      replayNote: "Rejouer rapporte la moiti\u00e9 des jetons Dink, plus 5 par nouvelle \u00e9toile. Votre place dans le parcours ne change pas.",
      fmtShort: "En {n} points",
      bossLabel: "BOSS FINAL",
      bossIntro: "BOSS FINAL : {name}",
      bossRage: "FUREUR !",
      bossWin: "Boss vaincu !",
      traitLabel: "Style : {x}",
      traits: { centre: "surtout au milieu", sides: "joue large", tempo: "alterne doux et fort", left: "pr\u00e9f\u00e8re votre gauche", right: "pr\u00e9f\u00e8re votre droite" },
      styles: { lob: "lobe quand vous avancez", back: "reste au fond du court", rush: "monte \u00e0 la ligne de cuisine" },
      styleBeat: "Pour gagner",
      styleTips: { lob: "Quand LOB s\u2019allume, reculez et jouez long.", back: "Jouez des drops : l\u2019adversaire doit traverser le court.", rush: "Jouez long ou en top spin : la balle passe derri\u00e8re." },
      lobWord: "LOB",
      lobTell: "LOB au-dessus de l\u2019adversaire : une balle haute arrive au fond. Reculez !",
      tags: ["L\u00e0 pour le plaisir", "Mains douces, balles courtes", "Adore la balle haute", "Frappe tout tr\u00e8s fort", "Trouve tous les coins", "Ma\u00eetre de la ligne", "Boss final : ne rate jamais un amorti"]
    },

    landing: {
      title: "Dink Duel",
      tagline: "Fast pickleball arcade.",
      subtitle: "Aim your shots, own the Kitchen, climb the ladder.",
      ctaDuel: "Play a match",
      duelExplain: "Choose your player and court, then return the ball to beat six opponents.",
      arcadeLabel: "Arcade modes",

      // Daily challenge badge (shown when daily.enabled)
      dailyBadge: "Daily Challenge",
      dailyExplain: "One shared challenge each day.",
      classicUnlockHint: "Classic is always available.",
      ctaPlayDaily: "Play Daily Challenge",

      ctaPlay: "Play Classic",
      ctaPlayAfterFirstRun: "Play Classic again",

      bestLabel: "Best",
      bestAriaTemplate: "Personal best: {best} Smashes",
      bestTargetTemplate: "Can you reach {target}?",
      premiumLabel: "Unlimited runs on this device",
      powerTease: "Longer runs unlock powers.",
      nextPowerLabel: "Next power",
      nextPowerTemplate: "{power} at {score} hits",
      weeklyPowerLabel: "This week",
      weeklyPowerTemplate: "{power} featured",

      // Landing stats (spark bars)
      runsLabel: "Runs",

      // Lifetime counter (cumulative investment — Eyal Hook model)
      lifetimeTemplate: "{total} total hits",

      // Post-paywall block (LANDING after free runs exhausted)
      postPaywallTitle: "Free runs are used up.",
      postPaywallBody: "Unlock unlimited runs and keep discovering new powers.",
      postPaywallCta: "See options",

      // Post-paywall + secret bonus hint
      postPaywallSbTitle: "Before you decide...",
      postPaywallSbBody: "You've got a secret mode to find. Look for the power ball."
    },


    ui: {
      livesLabel: "Lives",
      livesAria: "{lives} lives remaining",
      scoreLabel: "",
      scoreAriaTemplate: "Score: {score} Smashes",
      sprintTimerAriaTemplate: "Time left: {remaining} seconds",
      gameOverTitle: "Game over",

      // V2: Canvas in-game labels (drawn on canvas, not DOM)
      kitchenLabel: "KITCHEN",
      comboLabel: "STREAK",
      kitchenOpenLabel: "KITCHEN OPEN",
      waitLabel: "WAIT",
      nowLabel: "NOW!",
      goLabel: "GO!",
      serveLabel: "SERVE",
      doubleBounceLabel: "LET IT BOUNCE",
      returnBounceLabel: "2ND BOUNCE",
      specialBallPrefix: "PWR",
      specialBallDink: "DINK",
      specialBallLob: "LOB",
      specialBallFast: "FAST",
      specialBallSkid: "SKID",
      specialBallHeavy: "HEAVY",
      powerUpExtraLife: "EXTRA LIFE",
      powerUpShield: "SHIELD",
      powerUpSpeedBoost: "SPEED",
      powerUpPerfectWindow: "FOCUS",
      powerUpSmashBoost: "SMASH x2",
      powerUpWeeklyPrefix: "WEEKLY",
      powerUpReadyPrefix: "POWER",
      powerUpActivePrefix: "ACTIVE",
      powerUpSavedByShield: "SHIELD SAVE",
      powerUpRevealHint: "Deeper runs unlock stronger powers.",
      hitLabel: "HIT",
      controlLeftLabel: "\u25C4",
      controlRightLabel: "\u25BA",
      controlMoveLabel: "MOVE",
      controlTimingLabel: "TIME HIT",
      timingPerfectLabel: "PERFECT!",
      timingNiceLabel: "NICE!",
      startOverlayTouchLeftKey: "Left half",
      startOverlayTouchRightKey: "Right half",
      startOverlayMouseKey: "Mouse",
      startOverlayKeyboardKey: "←↑→↓",
      startOverlayClickKey: "Click / Space",
      startOverlayMoveTouch: "Drag to move",
      startOverlayHitTouch: "Tap to time it",
      startOverlayMoveMouse: "Move on court",
      startOverlayMoveKeys: "Move with arrows",
      startOverlayHitDesktop: "Time your hit",
      startOverlayAutoReturnHint: "Get close for auto-return. Time it for double points.",
      startOverlayKitchenHint: "Kitchen ball: bounce first",
      startOverlayPowerHint: "Longer runs unlock power balls and boosts.",
      startOverlayTapToStart: "Tap to start",
      matchViewToggleTemplate: "View: {view}",
      matchViewBroadcast: "Broadcast",
      matchViewPlayer: "Player",
      dailyObjectiveMet: "Daily objective complete!",

      // Start-of-run overlay (economy)
      startRunTypeFree: "FREE RUN",
      startRunTypeLastFree: "Last free run.",
      startRunTypeUnlimited: "",
      startRunRemainingTemplate: "{remaining}/{limit} free runs left",

      // Chance/life state overlays
      lastLifeOverlay: "Last life.",
      gameOverOverlay: "Game over.",

      // HUD deltas
      lifeLostDeltaText: "-1",
      scoreGainedDeltaText: "+1",
      scoreGainedDoubleDeltaText: "+2",

      // Milestones (brief flash, no interruption)
      // Arc B — rare narrator voice. Mystery box: "What happens deeper?"
      milestone25: "",
      milestone50: "",
      milestone100: ""
    },


    sprint: {
      // Power Ball (discovery — unlocks the bonus mode)
      chestAria: "Power Ball",
      chestHint: "Tap the power ball to unlock Power Run.",

      // Modal one-shot (first tap ever)
      modalTitle: "You found Power Run",
      modalBody: "20 seconds. No lives. Kitchen faults cost 2 seconds.",
      modalCta: "Let's rally",

      // Teaser (free runs limit)
      startOverlayFreeRunsLimitLine: "{remaining}/{limit} free Power Runs left",
      freeLimitReachedTitle: "That was a rally.",
      freeLimitReachedBody: "Your {limit} free Power Runs are used.\n\nPremium unlocks unlimited Power Run.",
      freeLimitReachedCta: "Unlock Power Run",
      freeLimitReachedClose: "Not now",

      // In-game HUD
      title: "Power Run",
      timerLabel: "{remaining}s",
      penaltyFlash: "-2s",

      // Start overlay
      startOverlayLine1: "20 seconds. No lives.",
      startOverlayLine2: "Kitchen faults cost 2 seconds.",
      startOverlayTapAnywhere: "Tap anywhere to go",

      // End screen
      endTitle: "Time!",
      scoreLine: "{score} hits in 20s",
      bestLine: "Power Run best: {best}",
      freeRunsLeftLine: "{remaining}/{limit} free Power Runs left.",
      newBest: "New Power Run record!",
      playAgain: "Power Run again",
      backToRuns: "Back to court",

      // End toast
      endGameOverToast: "Time's up",

      // CTA
      ctaPlayAgain: "Power Run again"
    },


    end: {
      title: "Game over",

      scoreLine: "{score} hits",
      personalBestLine: "Personal best: {best}",
      bestStreakLine: "Best rally: {streak}",

      newBest: "New personal best!",

      // Near-best encouragement
      almostBest: "Just {gap} away from your best.",

      // Debrief
      debriefAccuracy: "{accuracy}% accuracy",
      debriefFaults: "{faults} Kitchen faults",
      debriefMisses: "{misses} missed",
      debriefDuration: "{seconds}s on court",

      // Free runs remaining
      freeRunLeft: "{remaining} free run left.",

      playAgain: "Play again",
      playAgainNearBest: "So close — one more",
      playAgainAfterBest: "Defend your record",
      nextRunLabel: "Next run:",
      nextRunBestGap: "+{gap} to beat your best",
      nextRunHoldCleaner: "stay that clean",
      nextRunHoldAccuracy: "keep that timing",
      nextRunHoldStreak: "beat rally {target}",
      nextRunFewerFaults: "1 fewer Kitchen fault",
      nextRunAccuracy: "wait one beat longer",
      nextRunStreak: "push rally {target}",
      nextPowerLabel: "Discover next:",
      nextPowerTemplate: "{power} at {score} hits",
      weeklyPowerLabel: "This week:",
      weeklyPowerTemplate: "{power} featured",

      shareTitle: "Share"
    },


    firstRun: {
      trustLine: "No ads. No tricks. Just the court.",
      kitchenHint: "Kitchen ball? Let it bounce, then hit.",
      powerHint: "Stay alive long enough and new powers start to appear.",
      rule1: "Move into range",
      rule2: "Tap, click, or press Space to hit",
      rule3: "Serve and return must bounce first"
    },


    paywall: {
      headline: "Keep the rally going.",

      headlineLastFree: "That was your last free run.",

      valueTitle: "What you get",
      trustTitle: "No surprises",

      valueBullets: [
        "Unlimited runs on this device",
        "Power Run unlocked",
        "Keep chasing your best",
        "Reach deeper power unlocks"
      ],

      bridgeTitle: "Free runs are done.",
      bridgeBody: "Unlock unlimited play on this device.",

      // Personal progress anchor (shown only if best > 0)
      progressLineTemplate: "Your best: {best} hits.",
      progressionLine: "Deeper runs unlock more power balls and short boosts.",

      trustLine: "One purchase. No subscription.",
      trustBullets: [
        "One-time payment",
        "No ads, ever",
        "No signup needed",
        "Secure checkout via Stripe"
      ],

      // EARLY-only conversion bump
      savingsLineTemplate: "Save {saveAmount} today.",

      checkoutNote: "Secure one-time checkout via Stripe.",

      ctaEarly: "Unlock - $4.99",
      ctaStandard: "Unlock - $6.99",
      cta: "Unlock",

      alreadyHaveCode: "Have a code? Redeem it here.",
      deviceNote: "Premium stays unlocked on this device.",

      earlyBadgeLabel: "Early bird",
      earlyLabel: "Early price",
      standardLabel: "Standard price",

      timerLabel: "Price increases in:",

      postEarlyLine1: "The early price has ended.",
      postEarlyLine2: "{standardPrice} - one-time purchase on this device.",

      ctaNotNow: "Not now"
    },


    howto: {
      title: "How to play",
      lines: [
        "Move to the ball (left half of the screen, or arrows / WASD).",
        "Tap once as the ball comes (right half, click or Space): you hit when it reaches you.",
        "Aim as you hit: swipe toward a side, hold an arrow, or click where you want the ball.",
        "A gold target means a perfect hit: stand right, tap late, and it goes where you aimed.",
        "You score by making your opponent run. A ball down the middle is easy to return.",
        "From level 2: swipe down (or aim near the net) for a drop.",
        "From level 4: swipe up (or aim deep) for top spin.",
        "Full gauge: double tap (or Space twice) for your special shot."
      ],

      ruleTitle: "Two pickleball rules",
      ruleSentence: "The serve and the return must bounce once. No volleys in the Kitchen, the zone near the net: let the ball bounce first.",

      premiumTitle: "Premium",
      alreadyPremium: "Premium is already active.",
      activateTitle: "Activate with a code",
      activateLine1: "Have a premium code? Activate it here.",
      activateLine2: "No account needed. Your code stays on this device.",
      activationCodeLabel: "Activation code",
      activationCodePlaceholder: "KR-XXXX-XXXX",
      enterCode: "Enter a code.",
      codeRejected: "Code rejected.",
      activateCta: "Activate",
      codeInvalid: "Invalid code format.",
      codeUsed: "This device already used a code.",
      codeOk: "Premium enabled on this device.",
      redeemCta: "OK",

      autoActivateTitle: "Premium code ready",
      autoActivateLine1: "Your premium code is already saved.",
      autoActivateLine2: "Activate Premium now?",
      autoActivateCta: "Activate now",
      autoActivateLater: "Not now"
    },


    share: {
      ctaLabel: "Share score",
      ctaDailyLabel: "Share daily score",
      emailAria: "Share via email",
      toastCopied: "Copied!",
      templateDefault: "Dink Duel \u2014 {score} Smashes {hashtag}\nCan you beat that?\n{url}",
      templateFault: "Dink Duel \u2014 {score} Smashes {hashtag}\nThe Kitchen got me. Your turn.\n{url}",
      templateNewBest: "Dink Duel \u2014 NEW BEST: {score} Smashes {hashtag}\nCome get me.\n{url}",
      templateSprint: "Dink Duel Power Run \u2014 {score} in 20s {hashtag}\nPure speed. Beat that.\n{url}",
      templateDaily: "Dink Duel Daily ({date}) {modifier}\n{score} Smashes | Streak {streak} {hashtag}\nSame challenge for everyone. Can you beat {score}?\n{url}",

      // Hashtag (dynamic: #DinkDuel{score})
      hashtagPrefix: "#DinkDuel",

      // Share card modal (auto-shown after new best)
      cardModalTitle: "New personal best!",

      // V2: Share card labels (canvas image)
      cardSprintLabel: "Power Run",
      cardDailyLabel: "Daily Challenge",
      cardSmashesLabel: "Hits",
      cardBestLabel: "Best: {best}",
      cardDateFormat: "{month} {day}, {year}",
      cardTagline: "carossst.github.io/KitchenRush"
    },


    installPrompt: {
      title: "Install Dink Duel",
      body: "Play instantly and jump back in fast. On iPhone: Share > Add to Home Screen.",
      ctaPrimary: "Add to home screen",
      ctaSecondary: "Later"
    },


    houseAd: {
      eyebrow: "",
      title: "",
      bodyLine1: "Dink Duel is a standalone arcade game.",
      bodyLine2: "We make other games too.",
      ctaPrimary: "Try another game",
      ctaRemindLater: "Remind later",

      landingTitle: "",
      landingBodyLine1: "",
      landingBodyLine2: "",
      landingCtaPrimary: "Try another game",
      landingCtaRemindLater: "Remind later"
    },


    waitlist: {
      ctaLabel: "Get updates about future games or features.",
      disclaimer: "No spam. No account.",
      title: "Get updates about future games or features.",
      bodyLine1: "No spam. No account.",
      bodyLine2: "Optional: send one idea too.",
      inputPlaceholder: "Optional: share an idea.",
      cta: "Send email",

      emailSubjectSuffix: "Waitlist",
      emailBodyTemplate: "Hi!\n\nI'd like to join the Dink Duel waitlist.\n\nOptional idea:\n{idea}\n\nThanks!"
    },


    statsSharing: {
      sectionTitle: "Anonymous stats",
      buttonLabel: "Share anonymous stats",

      promptTitle: "Help improve Dink Duel",
      promptBodyTemplate: "You've completed {runCompletes} runs. Share anonymous stats to help improve the game.",
      promptBodyLastFree: "That was your last free run. Share anonymous stats to help improve the game.",
      promptCtaPrimary: "Preview & share",
      promptCtaSecondary: "Not now",

      modalTitle: "Help improve the game",
      modalDescription: "Share anonymous gameplay stats with the creator. You can review everything below.",
      previewLabel: "Data to be shared:",
      ctaSend: "Send via email",
      ctaCancel: "Cancel",
      ctaLater: "Show me later",
      ctaCopy: "Copy to clipboard",
      noStatsToast: "No stats to share yet.",
      successToast: "Email app opened. Send to share your stats.",
      copyToast: "Stats copied to clipboard."
    },


    support: {
      label: "Contact",
      modalTitle: "Write us",
      modalBodyLine1: "Email is the fastest way to reach us.",
      modalBodyLine2: "Copy the address or open your email app.",
      emailSubjectSuffix: "Feedback",
      ctaCopy: "Copy email",
      ctaOpen: "Open email app",

      emailBodyTemplate: "Hi!\n\nI'm writing about Dink Duel.\n\nMessage:\n\n\n\nThanks!"
    },


    microFeedback: {
      // Streak tiers — pickleball rally language + diverse pro nods
      // Waters = Anna Leigh Waters (youngest #1 ever, 17yo prodigy)
      // Jardim = Simone Jardim (Brazilian legend, Hall of Fame 2024)
      // Devilliers = Jay "The Flying Frenchman" (French #1 on US tour)
      // Johns = Ben Johns (GOAT, 167 titles)
      streakStart: "3 clean in a row",
      streakBuilding: "6 clean - keep it clean",
      streakStrong: "10 clean - Jardim vibes",
      streakElite: "15 clean - banger rally",
      streakLegendary: "20 clean - Waters level",
      streakAgain: "{streak} clean",

      // One-shot moments
      kitchenMaster: "Kitchen master!",
      dailyObjectiveMet: "Daily objective complete!",
      lastLife: "Last life.",
      closeCall: "Close call!",
      cleanerRun: "Cleaner than last run.",
      betterAccuracy: "Better timing this run.",
      betterStreak: "Best rally up.",
      tooEarly: "Too early!",
      firstFaultExplain: "Yellow ball: wait for the bounce."
    },


    // Arc B — Reserved for future implementation (Caro's design TBD)


    // Court Challenges — contextual micro-objectives (Deci/Ryan + Csikszentmihalyi)
    // Shown on END screen + LANDING (returning). One challenge max. Priority order.
    // All templates receive: {best}, {score}, {faults}, {streak}, {target}, {accuracy}, {gap}
    challenges: {
      // END screen challenges (priority order)
      newBestChallenge: "New record: {score}. Now defend {target}.",
      fewerFaults: "{delta} fewer Kitchen faults. Cleaner run.",
      improvedAccuracy: "Accuracy up {delta}%. Better timing.",
      betterStreak: "Rally up by {delta}. You're reading it better.",
      cleanRun: "Zero Kitchen faults. Do it again.",
      streakChallenge: "Best rally: {streak}. Can you hit {target}?",
      faultHeavy: "{faults} Kitchen faults. Wait for the bounce.",
      lowAccuracy: "{accuracy}% accuracy. Patience wins rallies.",
      // Sprint
      sprintChallenge: "{score} in 20s. Go for {target}.",
      // LANDING challenges (returning player — based on previous run)
      landingFewerFaults: "{delta} fewer faults last run. Keep that feel.",
      landingImprovedAccuracy: "Accuracy was up {delta}%. Stay sharp.",
      landingBetterStreak: "Best rally improved by {delta}. Push again.",
      landingComeback: "Last run: {faults} Kitchen faults. Stay clean.",
      landingStreakPush: "Your best rally was {streak}. Push it.",
      landingNearBest: "{gap} away last time. This could be the one."
    },


    notFound: {
      title: "Out of bounds.",
      line1: "This page went wide.",
      line2: "The court is right where you left it.",
      cta: "Back to court"
    }

  };

})();
