// Opening courses. Each line is SAN moves from the start position; {text} after a move is the
// explanation shown when that move is played. Lines in a course that share moves are merged into
// one tree, so a comment only needs to be written once. In every course the learner's side
// (side: 'w' or 'b') has exactly one move in each position; the opponent may branch.

export const COURSES = [
  // ======================================================================= WHITE
  {
    id: 'italian', side: 'w', name: 'Italian Game', eco: 'C50–C55',
    tagline: 'Fast development and pressure on f7: the classical way to play 1.e4 e5.',
    ideas: [
      'The bishop on c4 aims at f7, the square only Black\'s king defends.',
      'c3 and d3 (the "Giuoco Pianissimo") keep everything protected; d4 comes once you are ready.',
      'Standard plan: castle, Re1, h3, then the knight tour Nbd2–f1–g3 and a well-timed d4.',
      'Do not attack before your development is finished. Slow and strong wins here.',
    ],
    lines: [
      { name: 'Giuoco Pianissimo', moves: `e4 {Grabs the centre and opens lines for the queen and bishop.}
        e5 Nf3 {Develops with a threat: the e5 pawn is attacked.} Nc6 {Defends e5.}
        Bc4 {The Italian bishop: it targets f7.} Bc5 {Black copies the idea and aims at f2.}
        c3 {Prepares d4 and gives the bishop a retreat square on b3 or c2.} Nf6 {Counterattacks e4.}
        d3 {Calm and solid: e4 is protected and the c4 bishop keeps its diagonal.} d6 O-O O-O
        Re1 {Supports e4 and frees f1 for the knight manoeuvre.} a6 {Makes room for the bishop on a7, out of reach of d4 or b4.}
        Bb3 {Tucks the bishop away before ...Na5 or ...d5 can hit it.} Ba7
        h3 {Stops ...Bg4 pinning your knight.} h6 Nbd2 Re8
        Nf1 {The classic route: the knight heads for g3, where it eyes f5 and supports d4.} Be6
        Bc2 {Keeps the bishop. Next comes Ng3 and d4 with a strong centre.}` },
      { name: 'Two Knights: 4.d3', moves: `e4 e5 Nf3 Nc6 Bc4 Nf6 {The Two Knights Defence attacks e4 at once.}
        d3 {Keeps things simple: e4 is protected. (4.Ng5 is the sharp alternative.)} Be7
        O-O O-O Re1 d6 c3 {The same setup as the Pianissimo: Nbd2–f1–g3 and a later d4.} a6
        Bb3 {Retreat early, before ...b5 or ...Na5 gains time.}` },
      { name: 'Punishing an early ...d5', moves: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d5 {Black breaks in the centre too early.}
        exd5 Nxd5 Qb3 {Attacks the d5 knight and f7 at the same time!} Nf6 {The best defence: the knight retreats and covers h7.}
        Bxf7+ {Wins a pawn and keeps Black's king stuck in the centre.} Kf8 d4 {Opens lines against the exposed king.} exd4
        O-O {An extra pawn and a lasting initiative.}` },
      { name: 'Blackburne Shilling Gambit', moves: `e4 e5 Nf3 Nc6 Bc4 Nd4 {A trap! It hopes for 4.Nxe5?, which runs into 4...Qg5!, attacking the knight and g2.}
        Nxd4 {Take the knight instead: it is perfectly safe.} exd4
        O-O {Castle and develop. Black's pawn on d4 is a weakness, and White is clearly better.}` },
      { name: 'Hungarian Defence: 3...Be7', moves: `e4 e5 Nf3 Nc6 Bc4 Be7 {Solid but passive: the bishop does not pressure f2.}
        d4 {With Black's bishop passive, take the centre.} exd4 Nxd4 d6 O-O Nf6 Nc3 O-O
        h3 {Prevents ...Bg4 and ...Ng4. White has a free, comfortable position.}` },
    ],
  },
  {
    id: 'ruy', side: 'w', name: 'Ruy Lopez', eco: 'C60–C99',
    tagline: 'The Spanish Game: centuries-old, top-level, and full of rich middlegame plans.',
    ideas: [
      'Bb5 pressures the knight that defends e5. The pressure lasts the whole game.',
      'Build slowly with c3, h3 and d4; the bishop drops back to a4, b3 and later c2.',
      'The knight tour Nbd2–f1–g3 brings an extra piece to the kingside.',
      'Black often gets the bishop pair or space on the queenside; you get the centre.',
    ],
    lines: [
      { name: 'Closed: Chigorin', moves: `e4 e5 Nf3 Nc6 Bb5 {The Spanish bishop pressures c6, the defender of e5.}
        a6 {Asks the bishop what it wants.} Ba4 {Keeps the pin. (4.Bxc6 is the Exchange Variation.)}
        Nf6 O-O {Castle. e4 is not really hanging: after ...Nxe4, d4 or Re1 wins it back.}
        Be7 Re1 {Protects e4, so now Bxc6 followed by Nxe5 is a real threat.} b5
        Bb3 d6 c3 {Prepares d4 and keeps a home for the bishop on c2.} O-O
        h3 {Stops ...Bg4 before White plays d4.} Na5 {The Chigorin: Black chases the strong bishop.}
        Bc2 c5 d4 {The classic Ruy Lopez centre.} Qc7
        Nbd2 {The knight heads for f1 and g3; White plays on the kingside.}` },
      { name: 'Marshall Attack', moves: `e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O {Keeps open the option of the Marshall with ...d5.}
        c3 d5 {The Marshall Gambit: a pawn for a fierce kingside attack.}
        exd5 Nxd5 Nxe5 Nxe5 Rxe5 c6 {The main line. Black's pieces swarm toward White's king.}
        d4 Bd6 Re1 Qh4 g3 Qh3 Be3 {Develop and defend. White is a pawn up but must stay careful.}
        Bg4 Qd3 Rae8 Nd2 {Brings the last piece over to defend the king.}` },
      { name: 'Berlin: 4.d3', moves: `e4 e5 Nf3 Nc6 Bb5 Nf6 {The Berlin Defence: very solid.}
        d3 {Avoids the famous Berlin endgame: e4 is simply protected.} Bc5
        c3 {Prepares d4 and gives the bishop a retreat.} O-O O-O d6
        Nbd2 {The knight is heading for f1 and g3.} a6 Ba4 Ba7
        h3 {Familiar plans follow: Re1, Nf1–g3 and d4.}` },
      { name: 'Open Ruy Lopez', moves: `e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 {The Open Spanish: Black takes the pawn.}
        d4 {Strike back at once. The e-file is opening toward Black's king.} b5
        Bb3 d5 dxe5 Be6 c3 {Main line: White has the e5 pawn and the better structure; Black has active pieces.}
        Be7 Nbd2 O-O Bc2 {Puts pressure on the e4 knight.}` },
      { name: 'Steinitz Defence', moves: `e4 e5 Nf3 Nc6 Bb5 d6 {Solid but passive.}
        d4 {Hit the centre right away.} Bd7 Nc3 Nf6 O-O Be7 Re1 exd4
        Nxd4 {White has more space and freer play.} O-O Bf1 {Avoids exchanges; White's space advantage stays.}` },
    ],
  },
  {
    id: 'scotch', side: 'w', name: 'Scotch Game', eco: 'C44–C45',
    tagline: 'Open the centre on move 3 for clear, active positions.',
    ideas: [
      '3.d4 opens the position immediately, so there is far less theory than in the Ruy Lopez.',
      'After ...Nf6, trading on c6 and pushing e5 gains time on Black\'s knight.',
      'Develop quickly and castle: open positions reward the side that is ahead in development.',
    ],
    lines: [
      { name: 'Main line: Mieses', moves: `e4 e5 Nf3 Nc6 d4 {The Scotch: challenge the centre right away.}
        exd4 Nxd4 {A strong central knight.} Nf6 {Attacks e4.}
        Nxc6 {Trade first...} bxc6 e5 {...then kick the knight away from f6.}
        Qe7 {Pins the e5 pawn against White's king.} Qe2 {Unpins: the queen guards e5.}
        Nd5 c4 {Kicks the knight again and gains space.} Ba6 {Pins the c4 pawn against the queen.}
        b3 {Defends c4 and frees the queen. White's space and structure are worth more than Black's activity.}` },
      { name: 'Classical: 4...Bc5', moves: `e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 {Develops with an attack on d4.}
        Nxc6 {Trade before Black can pile up on d4.} Qf6 {Threatens ...Qxf2+.}
        Qd2 {Covers f2 and keeps the queen flexible.} dxc6 Nc3 Be6
        Na4 {Hits the strong c5 bishop.} Rd8 Bd3 {Develop, then castle.}` },
      { name: 'Steinitz: 4...Qh4', moves: `e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 {Attacks e4. Ambitious but risky.}
        Nc3 {Just develop. e4 is defended indirectly.} Bb4 Be2 Qxe4
        Nb5 {Threatens Nxc7+.} Bxc3+ bxc3 Kd8 O-O {White's lead in development is huge.}` },
    ],
  },
  {
    id: 'qgambit', side: 'w', name: "Queen's Gambit", eco: 'D06–D69',
    tagline: '1.d4 d5 2.c4: pressure Black\'s centre and enjoy a lasting edge.',
    ideas: [
      'c4 attacks d5 to pull Black\'s central pawn away from the centre.',
      'It is not a real gambit: if Black takes on c4, you regain the pawn with e3 and Bxc4.',
      'Classical development: Nc3, Bg5, e3, Nf3, then castle.',
      'In Carlsbad structures (pawns d4 & e3 against c6, d5) use the minority attack: b4–b5.',
    ],
    lines: [
      { name: 'Declined: Tartakower', moves: `d4 {Takes the centre; this pawn is protected by the queen.}
        d5 c4 {The Queen's Gambit: attack d5 from the side.}
        e6 {Declined: Black keeps a firm point on d5.} Nc3 Nf6
        Bg5 {Pins the f6 knight and adds pressure on d5.} Be7 e3 O-O Nf3 h6 Bh4 {Keeps the pin.}
        b6 {The Tartakower: Black's bishop goes to b7.}
        cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5
        Rc1 {Pressure down the c-file. White plays against c7 and Black's centre.} Be6` },
      { name: 'Queen\'s Gambit Accepted', moves: `d4 d5 c4 dxc4 {Accepted: Black gives up the centre for quick development.}
        Nf3 {Stops ...e5 and develops.} Nf6 e3 {Opens a path for the bishop to recapture.}
        e6 Bxc4 {Pawn regained; White has the extra central pawn.} c5 O-O a6
        a4 {Stops ...b5, which would gain space with tempo.} Nc6 Qe2 cxd4
        Rd1 {Pins the d-pawn so White can regain it under ideal conditions.} Be7 exd4 O-O
        Nc3 {A typical isolated-pawn position: active pieces and the d4–d5 break.}` },
      { name: 'Slav Defence', moves: `d4 d5 c4 c6 {The Slav: supports d5 without blocking the c8 bishop.}
        Nf3 Nf6 Nc3 dxc4 a4 {Stops ...b5, so Black cannot hold on to the pawn.}
        Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2 {Prepares e4.} Nbd7 e4 Bg6
        Bd3 {White has the centre; plans include e5 and a kingside push.}` },
      { name: 'Semi-Slav', moves: `d4 d5 c4 e6 Nc3 c6 {A Semi-Slav setup.}
        Nf3 Nf6 e3 {Solid: Black can take on c4, but White regains it with tempo.} Nbd7
        Qc2 {Supports a later e4.} Bd6 Bd3 O-O O-O dxc4 Bxc4 {White is ready for e4.}` },
      { name: 'Albin Countergambit', moves: `d4 d5 c4 e5 {The Albin: a sharp gambit.}
        dxe5 d4 {The d4 pawn cramps White. Avoid 4.e3? Bb4+ 5.Bd2 dxe3! 6.Bxb4?? exf2+ 7.Ke2 fxg1=N+!, the Lasker Trap.}
        Nf3 Nc6 g3 {Fianchetto: the bishop attacks d4 down the long diagonal.} Be6 Nbd2 Qd7
        Bg2 O-O-O O-O {White keeps the extra pawn and plans Qa4 and b4.}` },
    ],
  },
  {
    id: 'london', side: 'w', name: 'London System', eco: 'D02, A46, A48',
    tagline: 'One reliable setup against almost everything Black plays.',
    ideas: [
      'Same pieces, same squares: d4, Bf4, e3, Nf3, c3, Nbd2, Bd3.',
      'Bring the bishop out to f4 before playing e3 so it does not get locked in.',
      'If Black plays ...Bd6 to trade bishops, keep yours with Bg3.',
      'Typical plans: Ne5 with f4 or Qf3, or quietly prepare e4.',
    ],
    lines: [
      { name: 'Against ...d5 & ...e6', moves: `d4 d5 Bf4 {Develop the dark-squared bishop before playing e3.}
        Nf6 e3 e6 Nf3 c5 c3 {The London pyramid: d4 is rock solid.} Nc6 Nbd2 Bd6
        Bg3 {Do not let Black trade off your good bishop.} O-O
        Bd3 {The classic London setup. Next: O-O and Ne5 or Qe2 with e4.}` },
      { name: 'Against early ...c5 & ...Qb6', moves: `d4 d5 Bf4 c5 {The most testing try: hit d4 at once.}
        e3 Nc6 c3 {Shore up d4.} Qb6 {Attacks b2.}
        Qb3 {Offer a queen trade; b2 is defended.} c4 {Gains space and avoids opening the a-file for White.}
        Qc2 {The queen sits safely. Next Nd2 and e4 at the right moment.}` },
      { name: 'Against the King\'s Indian setup', moves: `d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O
        Be2 d6 h3 {Gives the bishop a retreat on h2 if Black plays ...Nh5.} Nbd7
        O-O {Simple and solid. Plans: c4, or Nbd2 with e4.}` },
      { name: 'Against ...e6 & ...c5', moves: `d4 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nd2 d5
        Ngf3 Bd6 Bg3 {Same idea as always: keep the bishop.} O-O Bd3 {Back in the familiar London setup.}` },
    ],
  },
  {
    id: 'alapin', side: 'w', name: 'Anti-Sicilian: Alapin 2.c3', eco: 'B22',
    tagline: 'Meet the Sicilian with a big centre and far less theory.',
    ideas: [
      '2.c3 prepares d4, so White can recapture with a pawn and keep two centre pawns.',
      'Against ...Nf6, push e5 and chase the knight.',
      'Against ...d5, Black\'s queen comes out early: develop with tempo against it.',
    ],
    lines: [
      { name: '2...Nf6', moves: `e4 c5 c3 {Prepares d4 and avoids the theory of the Open Sicilian.}
        Nf6 {Attacks e4, which can no longer be defended by Nc3.}
        e5 {Gain space and kick the knight.} Nd5 d4 cxd4
        Nf3 {Develop first; recapture on d4 later.} Nc6 cxd4 d6
        Bc4 {Hits the d5 knight.} Nb6 Bb5 {Pins the knight and keeps up the tension.} dxe5
        Nxe5 {White has active pieces and the better centre.}` },
      { name: '2...d5', moves: `e4 c5 c3 d5 {Challenges the centre at once.} exd5 Qxd5 d4 Nf6 Nf3 Bg4 Be2 e6 O-O Nc6
        Be3 {Solid development. Next Nc3 with tempo.} cxd4 cxd4 Be7
        Nc3 {Develops while attacking the queen.}` },
      { name: '2...e6 (French-style)', moves: `e4 c5 c3 e6 d4 d5 {A French-like centre.}
        e5 {Now it is an Advance French with c3 already in.} Nc6 Nf3 Qb6
        a3 {Prepares b4, gaining space on the queenside.}` },
    ],
  },
  {
    id: 'french-adv', side: 'w', name: 'Anti-French: Advance 3.e5', eco: 'C02',
    tagline: 'Grab space and cramp the French straight away.',
    ideas: [
      'e5 gains space and keeps Black\'s light-squared bishop shut in.',
      'c3 and Nf3 support d4, the base of White\'s pawn chain.',
      'Black hits the chain with ...c5, ...Qb6 and ...f6. Keep d4 solid.',
      'White plays on the kingside, Black on the queenside.',
    ],
    lines: [
      { name: 'Main line: 5...Qb6', moves: `e4 e6 d4 d5 e5 {The Advance: claim space and block Black's bishop.}
        c5 {Black attacks the base of the pawn chain.} c3 {Supports d4.} Nc6 Nf3
        Qb6 {Piles up on d4 and b2.} a3 {Prepares b4 to gain queenside space.} c4 {Locks the queenside.}
        Nbd2 Na5 Rb1 {Protects b2 so that b3 or b4 can follow.}` },
      { name: '5...Bd7', moves: `e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Bd7 {Prepares ...Qb6 and ...Rc8.}
        Be2 {Solid development.} Nge7 Na3 {Heading for c2, where the knight defends d4.} cxd4 cxd4 Nf5 Nc2` },
    ],
  },
  {
    id: 'caro-adv', side: 'w', name: 'Anti-Caro-Kann: Advance 3.e5', eco: 'B12',
    tagline: 'Space and a calm, positional squeeze against the Caro-Kann.',
    ideas: [
      'e5 gains space. Black usually develops the bishop to f5 before ...e6.',
      'The Short System (Nf3, Be2, O-O) is calm and strong.',
      'If Black plays ...c5, Be3 keeps an eye on it and Nxd4 can hit the f5 bishop.',
    ],
    lines: [
      { name: 'Short System: 5...c5', moves: `e4 c6 {The Caro-Kann prepares ...d5 with a sturdy structure.}
        d4 d5 e5 {The Advance: space and a cramp.} Bf5 {Develops the bishop before ...e6.}
        Nf3 e6 Be2 {The Short System: quiet but strong.} c5 {The thematic break.}
        Be3 {Pressure on c5. If ...cxd4, Nxd4 hits the bishop on f5.} cxd4 Nxd4` },
      { name: 'Short System: 5...Nd7', moves: `e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O Ne7 Nbd2 h6 Nb3 {Eyes c5 and a5, and frees d2 for the bishop.}` },
      { name: '3...c5', moves: `e4 c6 d4 d5 e5 c5 {Black spends a second tempo on the c-pawn.}
        dxc5 {Take it, and keep it with gain of time.} Nc6 Nf3 Bg4 Bb5 {Pins the knight and makes ...e6 hard to time.}` },
    ],
  },

  // ======================================================================= BLACK
  {
    id: 'najdorf', side: 'b', name: 'Sicilian Najdorf', eco: 'B90–B99',
    tagline: 'The fighting answer to 1.e4, played by Fischer, Kasparov and today\'s elite.',
    ideas: [
      '...c5 trades a wing pawn for White\'s d-pawn, leaving Black an extra central pawn.',
      '5...a6 rules out Nb5 and Bb5, and prepares ...e5 or ...b5.',
      'Black counterattacks on the queenside and down the c-file.',
      'Also know the anti-Sicilians: 2.c3, 3.Bb5+, 2.Nc3 and the Smith-Morra Gambit.',
    ],
    lines: [
      { name: 'English Attack: 6.Be3', moves: `e4 c5 {The Sicilian: fight for d4 from the side and unbalance the game.}
        Nf3 d6 d4 cxd4 {Trade a wing pawn for a centre pawn.} Nxd4 Nf6 {Hits e4, forcing Nc3.}
        Nc3 a6 {The Najdorf: controls b5 and keeps options of ...e5 or ...e6.}
        Be3 e5 {Gains time on the knight and claims the d4 square.} Nb3 Be6 f3 Be7 Qd2 O-O O-O-O Nbd7
        g4 b5 {A race: Black's queenside pawns against White's kingside pawns.}` },
      { name: '6.Bg5', moves: `e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5
        e6 {Solid: the f6 knight stays defended and ...Be7 comes next.} f4 Be7 Qf3 Qc7 O-O-O
        Nbd7 {Classical main line: Black's king stays in the centre for now.}` },
      { name: '6.Be2', moves: `e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3
        Be6 {Black's freeing break will be ...d5.}` },
      { name: '6.Bc4 (Sozin)', moves: `e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 {Blunts the bishop's diagonal.}
        Bb3 b5 {Gains space and threatens ...b4.} O-O Be7 Qf3 Qc7 {Covers the long diagonal and c-file.}` },
      { name: 'Anti-Sicilian: 2.c3', moves: `e4 c5 c3 Nf6 {Attack e4 right away.} e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4
        d6 {Undermine the e5 pawn.} Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7 {Challenge the strong knight.}` },
      { name: 'Anti-Sicilian: 3.Bb5+', moves: `e4 c5 Nf3 d6 Bb5+ Bd7 {Offer a trade of bishops.}
        Bxd7+ Qxd7 O-O Nc6 c3 Nf6 d4 cxd4 cxd4 d5 {Strike back in the centre.} e5 Ne4 {Active and solid.}` },
      { name: 'Smith-Morra Gambit', moves: `e4 c5 d4 cxd4 c3 {The Smith-Morra: a pawn for fast development.}
        dxc3 {Take it.} Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2 Be7 Rd1
        e5 {Blocks the d-file and the c4 bishop's play. Black keeps the extra pawn.}` },
      { name: 'Closed Sicilian: 2.Nc3', moves: `e4 c5 Nc3 Nc6 g3 g6 {Mirror White's fianchetto.} Bg2 Bg7 d3
        d6 {Next ...e6 and ...Nge7, with queenside play via ...Rb8 and ...b5.}` },
    ],
  },
  {
    id: 'french', side: 'b', name: 'French Defence', eco: 'C00–C19',
    tagline: 'Solid, strategic and counterattacking: 1.e4 e6.',
    ideas: [
      '...e6 and ...d5 build a solid centre. Black usually accepts a little less space.',
      'Strike at White\'s centre with ...c5 and ...f6.',
      'The c8 bishop is Black\'s problem piece: free it or trade it.',
      'Black plays on the queenside while White attacks on the kingside.',
    ],
    lines: [
      { name: 'Advance: 5...Qb6', moves: `e4 e6 {The French: prepare ...d5 with solid support.} d4 d5 {Challenge e4.}
        e5 c5 {Attack the base of the pawn chain.} c3 Nc6 Nf3 Qb6 {Maximum pressure on d4.}
        a3 c4 {Gains space and rules out b4 hitting the knight.} Nbd2 Na5 {Heading for b3.}` },
      { name: 'Advance: Milner-Barry Gambit', moves: `e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 {The Milner-Barry Gambit.}
        cxd4 cxd4 Bd7 {Safe. Avoid 7...Nxd4? 8.Nxd4 Qxd4?? 9.Bb5+, which wins the queen.}` },
      { name: 'Exchange', moves: `e4 e6 d4 d5 exd5 exd5 {Symmetrical, and Black's development is easy.}
        Bd3 Nc6 c3 Bd6 Nf3 Nge7 O-O Bg4 {Active play: pin the knight.}` },
      { name: 'Tarrasch: 3.Nd2', moves: `e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 cxd4 cxd4
        f6 {Hit the head of the pawn chain too.}` },
      { name: 'Classical: 4.Bg5', moves: `e4 e6 d4 d5 Nc3 Nf6 {The Classical French.} Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3
        c5 {The thematic counter against d4.}` },
      { name: 'Steinitz: 4.e5', moves: `e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3 cxd4 Nxd4
        Bc5 {Challenge the d4 knight.} Qd2 O-O O-O-O a6 {Prepares ...b5, attacking on the queenside.}` },
    ],
  },
  {
    id: 'caro', side: 'b', name: 'Caro-Kann Defence', eco: 'B10–B19',
    tagline: 'Rock-solid against 1.e4, with free development for the light-squared bishop.',
    ideas: [
      '...c6 and ...d5 build a structure with very few weaknesses.',
      'Develop the light-squared bishop to f5 or g4 before playing ...e6.',
      'Typical counter-breaks: ...c5 and ...e5.',
      'Great for players who like solid, low-risk positions.',
    ],
    lines: [
      { name: 'Classical: 4...Bf5', moves: `e4 c6 {Prepares ...d5.} d4 d5 Nc3 dxe4 Nxe4
        Bf5 {Develop the bishop before ...e6.} Ng3 Bg6 h4 h6 {Stops h5 from trapping the bishop.}
        Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6 Bd2 Ngf6 O-O-O Be7 {A solid, well-known main line.}` },
      { name: '3.Nd2 (transposes)', moves: `e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5 Ng3 Bg6 {Same as the Classical.}` },
      { name: 'Advance: Short System', moves: `e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 {The thematic break.}
        Be3 cxd4 Nxd4 Ne7 {The knight heads to c6 or f5.}` },
      { name: 'Exchange', moves: `e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 {Active: develop the bishop outside the chain.}
        Qb3 Na5 Qa4+ Bd7 Qc2 e6 {Solid and equal.}` },
      { name: 'Panov–Botvinnik Attack', moves: `e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6 O-O
        O-O {Black plays against White's isolated d-pawn.}` },
      { name: 'Two Knights', moves: `e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d4 Nf6 Bd3 dxe4 Nxe4 Nxe4 Qxe4
        Nd7 {Solid; Black will play ...Nf6 and ...Be7.}` },
    ],
  },
  {
    id: 'scandi', side: 'b', name: 'Scandinavian Defence', eco: 'B01',
    tagline: 'Hit e4 on move one and steer the game into your territory.',
    ideas: [
      '1...d5 challenges e4 at once, so there is little theory to learn.',
      'After 2...Qxd5 3.Nc3, the queen goes to a5, where it is safe and pins the c3 knight.',
      'Typical setup: ...Nf6, ...c6, ...Bf5 or ...Bg4, ...e6: a Caro-Kann with free development.',
    ],
    lines: [
      { name: '3.Nc3 Qa5', moves: `e4 d5 {Hit e4 at once.} exd5 Qxd5 Nc3 Qa5 {Out of the way, and pinning the c3 knight.}
        d4 Nf6 Nf3 c6 {Gives the queen a retreat and prepares ...Bf5.} Bc4 Bf5 Bd2 e6
        Nd5 Qd8 {Retreat; the d5 knight must be dealt with.} Nxf6+ Qxf6 {Black has the bishop pair and a solid position.}` },
      { name: '3.Nf3', moves: `e4 d5 exd5 Qxd5 Nf3 Bg4 {Pin the knight.} Be2 Nc6 d4
        O-O-O {Long castling: the rook joins the pressure on d4.}` },
    ],
  },
  {
    id: 'open-games', side: 'b', name: '1...e5: the Open Games', eco: 'C20–C99',
    tagline: 'The classical answer to 1.e4, with a solid plan against every white try.',
    ideas: [
      '...e5 claims an equal share of the centre.',
      'Develop knights before bishops and castle quickly.',
      'Know the main tries: the Italian, Ruy Lopez, Scotch and Four Knights, plus the Vienna and gambits.',
    ],
    lines: [
      { name: 'Against the Italian', moves: `e4 e5 {Classical: claim the centre.} Nf3 Nc6 Bc4 Bc5 {Mirror White's development.}
        c3 Nf6 d3 d6 O-O O-O Re1 a6 {Room for the bishop on a7.} Bb3 Ba7 h3 h6 Nbd2 Re8 Nf1 Be6 {Trade off White's strong bishop.}` },
      { name: 'Against the Ruy Lopez', moves: `e4 e5 Nf3 Nc6 Bb5 a6 {Question the bishop.} Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3
        Na5 {Chase the strong bishop.} Bc2 c5 d4 Qc7 {The Chigorin: solid and time-tested.}` },
      { name: 'Against the Scotch', moves: `e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 {Hit e4.} Nxc6 bxc6 e5 Qe7 {Pin the e5 pawn.}
        Qe2 Nd5 c4 Ba6 {Pin the c4 pawn to the queen.}` },
      { name: 'Against the Four Knights', moves: `e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4 Nxd4 Bb4 {Pin, and pressure e4.}
        Nxc6 bxc6 Bd3 d5 {Strike in the centre.} exd5 cxd5 O-O O-O Bg5 c6 {Solid and equal.}` },
      { name: 'Against the Four Knights: 4.Bb5', moves: `e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 {The Symmetrical Variation.}
        O-O O-O d3 d6 Bg5 Bxc3 bxc3 Qe7 {Unpin with ...Nd8–e6 next.}` },
      { name: 'Against the Vienna: 3.f4', moves: `e4 e5 Nc3 Nf6 {Develop and prepare ...d5.} f4 d5 {Counter in the centre.}
        fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3 f5 {Support the strong e4 knight.}` },
      { name: 'Against the Vienna: 3.Bc4', moves: `e4 e5 Nc3 Nf6 Bc4 Nc6 d3 Bc5 {Simple, healthy development.}` },
      { name: 'Against the King\'s Gambit', moves: `e4 e5 f4 exf4 {Accept the pawn.} Nf3 d5 {The Modern Defence: return the pawn for activity.}
        exd5 Nf6 Bc4 Nxd5 O-O Be7 {Black develops comfortably and keeps the f4 pawn for now.}` },
      { name: 'Against the Ponziani', moves: `e4 e5 Nf3 Nc6 c3 Nf6 {Hit e4 at once.} d4 Nxe4 d5
        Bc5 {Counterattack! Ignore the threat to the knight and aim at f2.} dxc6 Bxf2+ Ke2 {Forced: Kd2 is covered by the e4 knight.}
        Bb6 {Keeps the bishop on the a7–g1 diagonal.} Qd5 Nf2 {Hits the h1 rook.} cxb7 Bxb7 {White's king is stuck in the centre; Black is better.}` },
    ],
  },
  {
    id: 'qgd', side: 'b', name: "Queen's Gambit Declined", eco: 'D30–D69',
    tagline: 'The most solid answer to 1.d4: hold the centre with ...d5 and ...e6.',
    ideas: [
      '...e6 keeps a firm grip on d5. Black accepts a slightly passive c8 bishop.',
      'The freeing moves are ...c5 and ...e5; ...b6 with ...Bb7 solves the bishop problem.',
      'Trades ease Black\'s slight lack of space.',
      'Trap to know: after 4...Nbd7, 5.cxd5 exd5 6.Nxd5?? loses a piece to 6...Nxd5! 7.Bxd8 Bb4+.',
    ],
    lines: [
      { name: 'Tartakower', moves: `d4 d5 c4 e6 {Declined: d5 stays rock solid.} Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4
        b6 {The Tartakower: the bishop goes to b7.} cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1 Be6 {Solid and well-tested.}` },
      { name: 'Exchange (Carlsbad)', moves: `d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 {Solid support for d5.} Qc2 Be7 e3 Nbd7 Bd3 O-O Nge2
        Re8 {Plans: ...Nf8, ...Ne4 and kingside activity.}` },
      { name: '5.Bf4', moves: `d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 c5 {Free the position.} dxc5 Bxc5 {Equal and active.}` },
      { name: 'Catalan', moves: `d4 d5 c4 e6 Nf3 Nf6 g3 Be7 Bg2 O-O O-O dxc4 {The Open Catalan: take the pawn.}
        Qc2 a6 Qxc4 b5 {Gains time on the queen.} Qc2 Bb7 {The bishop fights for the long diagonal.}` },
      { name: 'Against the London', moves: `d4 d5 Bf4 Nf6 e3 c5 {Hit d4 straight away.} c3 Nc6 Nd2 e6 Ngf3 Bd6 {Challenge the f4 bishop.}
        Bg3 O-O Bd3 {Next ...b6 and ...Bb7, or ...Qe7 with ...e5.}` },
    ],
  },
  {
    id: 'slav', side: 'b', name: 'Slav Defence', eco: 'D10–D19',
    tagline: 'Support d5 with ...c6 and keep your light-squared bishop free.',
    ideas: [
      '...c6 supports d5 without blocking the c8 bishop, unlike ...e6.',
      'Develop the bishop to f5 or g4 before playing ...e6.',
      'In the main line Black takes on c4, then develops with ...Bf5, ...e6 and ...Bb4.',
    ],
    lines: [
      { name: 'Main line: 4...dxc4', moves: `d4 d5 c4 c6 {The Slav: solid support for d5.} Nf3 Nf6 Nc3
        dxc4 {Take the pawn now that e4 is hard for White to play.} a4 Bf5 {The bishop develops outside the pawn chain.}
        e3 e6 Bxc4 Bb4 O-O O-O Qe2 Nbd7 e4 Bg6 {Solid; Black meets e5 with ...Nd5.}` },
      { name: 'Exchange Slav', moves: `d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Bf4 Nc6 e3 Bf5 {Symmetrical and solid.}
        Nf3 e6 Bb5 Bb4 {Mirror White's pin.}` },
      { name: '4.e3', moves: `d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 {Develop the bishop before ...e6.} Nc3 e6
        Nh4 {White goes after the bishop.} Bg6 Nxg6 hxg6 {Black gets a half-open h-file in return.}` },
    ],
  },
  {
    id: 'kid', side: 'b', name: "King's Indian Defence", eco: 'E60–E99',
    tagline: 'Let White build a big centre, then attack it and go for the king.',
    ideas: [
      'Fianchetto, castle, then strike White\'s centre with ...e5 (or ...c5).',
      'The g7 bishop is Black\'s pride. Keep it.',
      'In closed centres White attacks on the queenside; Black storms the kingside with ...f5–f4–g5.',
    ],
    lines: [
      { name: 'Classical: Mar del Plata', moves: `d4 Nf6 c4 g6 {Fianchetto: the bishop will rule the long diagonal.} Nc3 Bg7
        e4 d6 {Let White take the centre; Black attacks it later.} Nf3 O-O Be2 e5 {The thematic strike.}
        O-O Nc6 d5 Ne7 {The knight reroutes to support ...f5.} Ne1 Nd7 {Clears the way for the f-pawn.}
        Be3 f5 f3 f4 Bf2 g5 {The kingside pawn storm.}` },
      { name: 'Sämisch: 5.f3', moves: `d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 {Strike the centre.}
        Nge2 c6 Qd2 Nbd7 {Flexible: ...exd4 and ...d5 are both possible.}` },
      { name: 'Fianchetto Variation', moves: `d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5 e4 c6 {A solid, classical setup.}` },
      { name: 'Four Pawns Attack', moves: `d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5 {Strike before White's centre rolls forward.}
        d5 e6 Be2 exd5 cxd5 Re8 {Pressure on e4.}` },
      { name: 'Against the London', moves: `d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 Nbd7 {Prepare ...e5.}` },
    ],
  },
];
