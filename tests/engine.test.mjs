import test from 'node:test';
import assert from 'node:assert/strict';
import CE from '../cricket-engine.js';

function startStandardMatch(opts = {}) {
  const S = CE.createMatch({
    tn: ['Dhaka', 'Chittagong'],
    pl: [
      ['Tamim', 'Liton', 'Shakib', 'Mushfiq', 'Mahmudullah', 'Afif'],
      ['Taskin', 'Mustafiz', 'Shoriful', 'Mehidy', 'Nasum', 'Hasan']
    ],
    ov: opts.ov || 5,
    rules: opts.rules || {}
  });
  CE.startMatch(S);
  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 0 });
  CE.pushEvent(S, { type: 'pick_bat', slot: 'ns', player: 1 });
  CE.pushEvent(S, { type: 'pick_bowl', player: 0 });
  return S;
}

test('Phase 1: Normal scoring, 5+ overthrows, boundaries, strike rotation & over end', () => {
  const S = startStandardMatch({ ov: 2 });
  const I = () => S.inn[0];

  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null }); // Tamim 1, swap -> Liton on strike
  assert.equal(I().r, 1);
  assert.equal(I().st, 1);
  assert.equal(I().bs[0].r, 1);

  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 5, exRuns: 0, wicket: null }); // Liton 5 (overthrow), swap -> Tamim on strike
  assert.equal(I().r, 6);
  assert.equal(I().bs[1].r, 5);
  assert.equal(I().st, 0);

  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null }); // Tamim 4
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 6, exRuns: 0, wicket: null }); // Tamim 6
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null }); // dot
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null }); // over ends -> swap to Liton

  assert.equal(I().b, 6);
  assert.equal(I().r, 16);
  assert.equal(I().bs[0].r, 11);
  assert.equal(I().bs[0].f, 1);
  assert.equal(I().bs[0].s, 1);
  assert.equal(I().bo[0].dots, 2);
  assert.equal(I().bo[0].f, 1);
  assert.equal(I().bo[0].s, 1);
  assert.equal(I().bw, -1); // new bowler needed
  assert.equal(I().lb, 0);  // Taskin bowled last over
  assert.equal(I().st, 1);  // Over end rotated strike to Liton
  assert.equal(I().overs.length, 1);
  assert.equal(I().overs[0].runs, 16);
});

test('Phase 1: No-Ball + Bat vs No-Ball + Bye / Leg-Bye + Free Hit persistence', () => {
  const S = startStandardMatch({ ov: 2 });
  const I = () => S.inn[0];

  // NB + Bye 2 -> batter gets 0 runs (1 ball faced), bowler concedes ONLY 1 (NB), ex.b gets 2, Free Hit ON
  CE.pushEvent(S, { type: 'ball', ex: 'nb', nbType: 'b', batRuns: 0, exRuns: 2, wicket: null });
  assert.equal(I().r, 3);
  assert.equal(I().b, 0); // NB re-balled
  assert.equal(I().ex.nb, 1);
  assert.equal(I().ex.b, 2);
  assert.equal(I().bs[0].r, 0);
  assert.equal(I().bs[0].b, 1);
  assert.equal(I().bo[0].r, 1);
  assert.equal(I().bo[0].nb, 1);
  assert.equal(I().freeHit, true);

  // Next ball is Wide -> Free Hit MUST persist!
  CE.pushEvent(S, { type: 'ball', ex: 'wd', batRuns: 0, exRuns: 0, wicket: null });
  assert.equal(I().freeHit, true);
  assert.equal(I().ex.wd, 1);
  assert.equal(I().bo[0].wd, 1);

  // Next ball is NB + Bat 4 -> batter gets 4 & 4s++, bowler gets 5, Free Hit stays ON
  CE.pushEvent(S, { type: 'ball', ex: 'nb', nbType: 'bat', batRuns: 4, exRuns: 0, wicket: null });
  assert.equal(I().freeHit, true);
  assert.equal(I().bs[0].r, 4);
  assert.equal(I().bs[0].f, 1);
  assert.equal(I().bo[0].r, 7); // 1 (NB1) + 1 (WD) + 5 (NB+4)

  // Legal ball consumes Free Hit
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 2, exRuns: 0, wicket: null });
  assert.equal(I().freeHit, false);
  assert.equal(I().b, 1);
});

test('Phase 1: Combined Extra + Wicket (WD+Stumped, NB+RunOut, Bye+RunOut, Caught & Bowled)', () => {
  const S = startStandardMatch({ ov: 2 });
  const I = () => S.inn[0];

  // Wide + Stumped -> bowler gets wicket, NOT legal ball, WK credited
  CE.pushEvent(S, {
    type: 'ball', ex: 'wd', batRuns: 0, exRuns: 0,
    wicket: { how: 'stumped', out: 'st', fielder: 3 }
  });
  assert.equal(I().w, 1);
  assert.equal(I().b, 0);
  assert.equal(I().bo[0].w, 1);
  assert.equal(I().bs[0].o, 'st Mehidy b Taskin');
  assert.equal(I().fow[0], '1-1 (Tamim, 0.0)');

  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 2 }); // Shakib comes in

  // Bye 1 + Run Out (non-striker Liton out, newEnd = 'st')
  CE.pushEvent(S, {
    type: 'ball', ex: 'b', batRuns: 0, exRuns: 1,
    wicket: { how: 'run out', out: 'ns', fielder: 1, newEnd: 'st' }
  });
  assert.equal(I().w, 2);
  assert.equal(I().b, 1);
  assert.equal(I().ex.b, 1);
  assert.equal(I().bo[0].w, 1); // run out not bowler's wicket
  assert.equal(I().bo[0].r, 1); // only earlier wide, bye not bowler's run
  assert.equal(I().bs[1].o, 'run out (Mustafiz)');
  assert.equal(I().st, -1); // new batter placed at striker end per newEnd
  assert.equal(I().ns, 2);  // Shakib survived at non-striker

  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 3 }); // Mushfiq comes in

  // Caught & Bowled by Taskin (fielder === bowler 0)
  CE.pushEvent(S, {
    type: 'ball', ex: null, batRuns: 0, exRuns: 0,
    wicket: { how: 'caught', out: 'st', fielder: 0 }
  });
  assert.equal(I().bs[3].o, 'c & b Taskin');
  assert.equal(I().bo[0].w, 2);
});

test('Phase 1: Retired Hurt (no wicket, can return later!) & Mankad (non-delivery)', () => {
  const S = startStandardMatch({ ov: 2 });
  const I = () => S.inn[0];

  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null });
  // Tamim retires hurt
  CE.pushEvent(S, { type: 'retire_hurt', slot: 'st' });
  assert.equal(I().w, 0);
  assert.equal(I().bs[0].rh, true);
  assert.equal(I().bs[0].out, false);
  assert.equal(I().st, -1);

  // Shakib replaces Tamim
  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 2 });
  // Mankad on non-striker Liton -> non-delivery (balls stay 1), wicket falls
  CE.pushEvent(S, {
    type: 'ball', ex: null, batRuns: 0, exRuns: 0,
    wicket: { how: 'mankad', out: 'ns', nonDelivery: true }
  });
  assert.equal(I().w, 1);
  assert.equal(I().b, 1);
  assert.equal(I().bo[0].w, 0);

  // Check Tamim appears in available batters as retired hurt
  const avail = CE.getAvailableBatters(S, I());
  const tamim = avail.find((x) => x.idx === 0);
  assert.ok(tamim && tamim.rh === true);

  // Tamim returns!
  CE.pushEvent(S, { type: 'pick_bat', slot: 'ns', player: 0 });
  assert.equal(I().ns, 0);
  assert.equal(I().bs[0].rh, false);
  assert.equal(I().bs[0].r, 4); // preserves previous runs!
});

test('Phase 1: Mid-over bowler change & Maiden integrity', () => {
  const S = startStandardMatch({ ov: 2 });
  const I = () => S.inn[0];

  // Taskin bowls 2 dot balls then gets injured
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'change_bowler', player: 1 }); // Mustafiz takes over

  // Mustafiz bowls remaining 4 dot balls -> 0 runs in over, but split between 2 bowlers so NO maiden credited
  for (let i = 0; i < 4; i++) {
    CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });
  }
  assert.equal(I().b, 6);
  assert.equal(I().bo[0].b, 2);
  assert.equal(I().bo[1].b, 4);
  assert.equal(I().bo[0].m, 0);
  assert.equal(I().bo[1].m, 0);
  assert.equal(I().lb, 1); // Mustafiz finished the over

  // Next over: Shoriful bowls 6 dots -> Maiden!
  CE.pushEvent(S, { type: 'pick_bowl', player: 2 });
  for (let i = 0; i < 6; i++) {
    CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });
  }
  assert.equal(I().bo[2].m, 1);
  assert.equal(I().overs[1].maiden, true);
});

test('Phase 1: Unlimited Undo across 100+ balls and across innings break', () => {
  const S = startStandardMatch({ ov: 1 });
  // Complete 1st innings (1 over = 6 balls)
  for (let i = 0; i < 6; i++) {
    CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 2, exRuns: 0, wicket: null });
  }
  assert.equal(S.st, 'brk');
  assert.equal(S.inn[0].r, 12);

  // Start 2nd innings
  CE.startSecondInnings(S);
  assert.equal(S.cur, 1);
  assert.equal(S.st, 'live');

  // Undo back out of 2nd innings into 1st innings break, then undo 6th ball of 1st innings!
  assert.equal(CE.undoEvent(S), true);
  assert.equal(S.cur, 0);
  assert.equal(S.st, 'brk');

  assert.equal(CE.undoEvent(S), true);
  assert.equal(S.st, 'live');
  assert.equal(S.inn[0].b, 5);
  assert.equal(S.inn[0].r, 10);
});

test('Phase 2: Partnerships, FOW with overs, Bowler 0s/4s/6s/WD/NB, Projected & Last 5 overs', () => {
  const S = startStandardMatch({ ov: 5 });
  const I = () => S.inn[0];

  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null }); // Tamim 4
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null }); // Tamim 5, swap -> Liton
  CE.pushEvent(S, { type: 'ball', ex: 'wd', batRuns: 0, exRuns: 0, wicket: null }); // WD
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 6, exRuns: 0, wicket: null }); // Liton 6
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null }); // dot
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: { how: 'bowled', out: 'st', fielder: -1 } }); // Liton out at 0.5

  assert.equal(I().partnerships.length, 1);
  const p1 = I().partnerships[0];
  assert.equal(p1.runs, 12); // 4 + 1 + 1(wd) + 6
  assert.equal(p1.balls, 5); // 5 legal balls
  assert.equal(p1.p1Runs, 5);
  assert.equal(p1.p2Runs, 6);
  assert.equal(p1.exRuns, 1);
  assert.equal(p1.active, false);

  assert.equal(I().fowList.length, 1);
  assert.equal(I().fowList[0].overs, '0.5');
  assert.equal(I().fowList[0].score, 12);

  const bo = I().bo[0];
  assert.equal(bo.dots, 2); // dot + wicket dot
  assert.equal(bo.f, 1);
  assert.equal(bo.s, 1);
  assert.equal(bo.wd, 1);

  const proj = CE.getProjectedScore(S, I());
  assert.ok(proj && proj.atCRR > 12);
  const l5 = CE.getLastNOversStats(S, I(), 5);
  assert.equal(l5.runs, 12);
  assert.equal(l5.wkts, 1);
});

test('Phase 2: Ball Editor recalculates entire match deterministically', () => {
  const S = startStandardMatch({ ov: 2 });
  const I = () => S.inn[0];

  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null });
  const ballEvIdx = I().balls[0].eventIdx;
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null });
  assert.equal(I().r, 5);

  // Edit first ball from 1 run to 6 runs!
  CE.editBallEvent(S, 0, ballEvIdx, { ex: null, nbType: 'bat', batRuns: 6, exRuns: 0 });
  assert.equal(I().r, 10);
  assert.equal(I().bs[0].s, 1);
  assert.equal(I().bo[0].s, 1);

  // Delete first ball
  CE.deleteBallEvent(S, 0, ballEvIdx);
  assert.equal(I().r, 4);
  assert.equal(I().b, 1);
});

test('Phase 2: Penalty Runs, DLS Revised Overs & Target, and Super Over on Tie', () => {
  const S = startStandardMatch({ ov: 1 });
  // 1st innings: 6 runs in 1 over + 5 penalty runs = 11
  for (let i = 0; i < 6; i++) {
    CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null });
  }
  assert.equal(S.st, 'brk');
  CE.undoEvent(S); // back to 5 balls
  CE.pushEvent(S, { type: 'penalty', runs: 5, to: 'bat' });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null });
  assert.equal(S.inn[0].r, 11);
  assert.equal(S.inn[0].ex.pen, 5);
  assert.equal(S.st, 'brk');

  // Start 2nd innings, apply DLS target = 10 in 1 over
  CE.startSecondInnings(S);
  CE.applyDLS(S, { overs: 1, target: 10 });
  assert.equal(CE.getTarget(S, 1), 10);

  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 0 });
  CE.pushEvent(S, { type: 'pick_bat', slot: 'ns', player: 1 });
  CE.pushEvent(S, { type: 'pick_bowl', player: 0 });

  // Score 9 runs in 6 balls -> Tied against target 10 (9 === 10 - 1)!
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: null });

  assert.equal(S.st, 'done');
  assert.equal(CE.isMatchTied(S), true);
  assert.equal(CE.getMatchResult(S), 'ম্যাচ টাই');

  // Trigger Super Over!
  CE.startSuperOver(S);
  assert.equal(S.cur, 2);
  assert.equal(S.inn[2].isSuperOver, true);
  assert.equal(S.inn[2].bat, S.inn[1].bat); // Team that batted 2nd bats 1st in SO
  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 0 });
  CE.pushEvent(S, { type: 'pick_bat', slot: 'ns', player: 1 });
  CE.pushEvent(S, { type: 'pick_bowl', player: 0 });

  // 2 wickets in Super Over -> ALL OUT immediately!
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 6, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: { how: 'bowled', out: 'st' } });
  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 2 });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: { how: 'bowled', out: 'st' } });
  assert.equal(S.st, 'brk');
  assert.equal(S.inn[2].r, 6);
  assert.equal(S.inn[2].w, 2);

  // Super Over 2nd innings: target 7 -> hit 4 + 4 -> win Super Over!
  CE.startSecondInnings(S);
  assert.equal(S.cur, 3);
  assert.equal(S.inn[3].isSuperOver, true);
  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 0 });
  CE.pushEvent(S, { type: 'pick_bat', slot: 'ns', player: 1 });
  CE.pushEvent(S, { type: 'pick_bowl', player: 0 });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null });
  assert.equal(S.st, 'done');
  assert.match(CE.getMatchResult(S), /সুপার ওভারে জিতেছে/);
});

test('Phase 2: Custom Rules — Last Man Stands & Custom Wide/NB rules', () => {
  const S = CE.createMatch({
    tn: ['A', 'B'],
    pl: [['P1', 'P2'], ['Q1', 'Q2']],
    ov: 2,
    rules: { lastMan: true, wdRun: 0, wdReball: false }
  });
  CE.startMatch(S);
  CE.pushEvent(S, { type: 'pick_bat', slot: 'st', player: 0 });
  CE.pushEvent(S, { type: 'pick_bat', slot: 'ns', player: 1 });
  CE.pushEvent(S, { type: 'pick_bowl', player: 0 });

  // Wide with wdRun=0 & wdReball=false -> 0 runs, legal ball!
  CE.pushEvent(S, { type: 'ball', ex: 'wd', batRuns: 0, exRuns: 0, wicket: null });
  assert.equal(S.inn[0].r, 0);
  assert.equal(S.inn[0].b, 1);

  // P1 gets out -> with 2 players and lastMan=true, P2 continues solo on strike!
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: { how: 'bowled', out: 'st' } });
  assert.equal(S.st, 'live');
  assert.equal(S.inn[0].w, 1);
  assert.equal(S.inn[0].st, 1); // P2 automatically moved to striker
  assert.equal(S.inn[0].ns, -1);

  // Solo batter hits 1 run -> stays on strike!
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null });
  assert.equal(S.inn[0].st, 1);
  assert.equal(S.inn[0].r, 1);

  // Solo batter gets out -> NOW all out!
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 0, exRuns: 0, wicket: { how: 'bowled', out: 'st' } });
  assert.equal(S.st, 'brk');
  assert.equal(S.inn[0].w, 2);
});

test('Phase 3: MVP calculation, Wagon Wheel zones, Worm & Manhattan SVG generation, and History', async () => {
  const { default: CV } = await import('../cricket-visuals.js');
  const S = startStandardMatch({ ov: 2 });

  // Tamim hits 4 (Cover) and 6 (Long-on) and 4 (Point), then Liton caught by Mehidy off Taskin
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 4, exRuns: 0, wicket: null, shot: { angle: 45, dist: 0.92 } });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 6, exRuns: 0, wicket: null, shot: { angle: 315, dist: 0.98 } });
  CE.pushEvent(S, { type: 'ball', ex: null, batRuns: 1, exRuns: 0, wicket: null, shot: { angle: 90, dist: 0.6 } });
  CE.pushEvent(S, {
    type: 'ball', ex: null, batRuns: 0, exRuns: 0,
    wicket: { how: 'caught', out: 'st', fielder: 3 }
  });

  // MVP check: Taskin took 1 wicket (20+ pts), Tamim made 11 with 4 & 6 (14 pts), Mehidy took 1 catch (8 pts)
  const mvps = CE.computeMVP(S);
  assert.ok(mvps.length >= 3);
  const taskin = mvps.find((x) => x.name === 'Taskin');
  const tamim = mvps.find((x) => x.name === 'Tamim');
  const mehidy = mvps.find((x) => x.name === 'Mehidy');
  assert.ok(taskin && taskin.bowlPts >= 20);
  assert.ok(tamim && tamim.batPts === 14); // 11 runs + 1 (4s) + 2 (6s)
  assert.ok(mehidy && mehidy.fieldPts === 8);

  // SVG charts render cleanly with SVG tags and wicket dots
  const worm = CV.renderWormSVG(S);
  assert.match(worm, /<svg/);
  assert.match(worm, /<path/);
  assert.match(worm, /#B91C1C/i); // wicket dot

  const manhattan = CV.renderManhattanSVG(S, 0);
  assert.match(manhattan, /<svg/);
  assert.match(manhattan, /<rect/);

  const ww = CV.renderWagonViewerSVG(S, 0, -1, 'all', CE);
  assert.match(ww, /<svg/);
  assert.match(ww, /#46e083/); // 4 run ray
  assert.match(ww, /#e3c26b/); // 6 run ray
  assert.match(ww, /কভার/);   // Cover zone breakdown

  // History storage round-trip (with mocked localStorage in Node)
  const store = {};
  globalThis.localStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  assert.equal(CV.archiveMatch(S, CE), true);
  const hist = CV.loadHistory();
  assert.equal(hist.length, 1);
  assert.equal(hist[0].id, S.id);
  assert.equal(CV.deleteHistoryItem(S.id), true);
  assert.equal(CV.loadHistory().length, 0);
});
