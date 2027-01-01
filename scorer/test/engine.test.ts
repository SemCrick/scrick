import { test } from "node:test";
import assert from "node:assert/strict";
import { derive, oversText, type MatchConfig, type MatchEvent } from "../src/engine.ts";

const team = (id: string, name: string) => ({
  id, name,
  players: Array.from({ length: 11 }, (_, i) => ({ id: `${id}${i + 1}`, name: `${name} ${i + 1}` })),
});
const cfg: MatchConfig = { teams: [team("A", "Alpha"), team("B", "Beta")], overs: 2, battingFirst: 0, maxOversPerBowler: 1 };
const open: MatchEvent[] = [
  { type: "openers", strikerId: "A1", nonStrikerId: "A2" },
  { type: "bowler", playerId: "B1" },
];
const ball = (batRuns: number): MatchEvent => ({ type: "ball", batRuns });
const inn = (ev: MatchEvent[], c: MatchConfig = cfg) => derive(c, ev).innings[0];

test("basic runs, strike rotation, over end", () => {
  const ev = [...open, ball(1), ball(4), ball(0), ball(2), ball(1), ball(6)];
  const i = inn(ev);
  assert.equal(i.runs, 14);
  assert.equal(i.legalBalls, 6);
  assert.equal(oversText(i.legalBalls), "1.0");
  // A1: 1 (swap), A2: 4,0,2,1 (swap), A1: 6, over-end swap -> A2 on strike
  assert.equal(i.batters["A1"].runs, 7);
  assert.equal(i.batters["A2"].runs, 7);
  assert.equal(i.strikerId, "A2");
  assert.equal(i.bowlerId, null);
  assert.equal(i.bowlers["B1"].runs, 14);
});

test("wide: not a legal ball, not faced, bowler charged", () => {
  const i = inn([...open, { type: "ball", extra: "wide", extraRuns: 1 }]);
  assert.equal(i.runs, 2);
  assert.equal(i.legalBalls, 0);
  assert.equal(i.batters["A1"].balls, 0);
  assert.equal(i.bowlers["B1"].runs, 2);
  assert.equal(i.extras.wide, 2);
  assert.equal(i.strikerId, "A2"); // crossed once
});

test("wide stumping counts, bowler gets wicket", () => {
  const i = inn([...open, { type: "ball", extra: "wide", wicket: { kind: "stumped", fielderId: "B2" } }]);
  assert.equal(i.runs, 1);
  assert.equal(i.wickets, 1);
  assert.equal(i.bowlers["B1"].wickets, 1);
  assert.equal(i.strikerId, null);
});

test("no-ball sets free hit; free hit survives wide, consumed by legal ball", () => {
  const ev: MatchEvent[] = [...open,
    { type: "ball", extra: "noball", batRuns: 2 },
    { type: "ball", extra: "wide" },
  ];
  assert.equal(inn(ev).freeHit, true);
  assert.equal(inn([...ev, ball(0)]).freeHit, false);
  assert.equal(inn(ev).runs, 4); // 1+2 + 1 wide
});

test("bowled on free hit is rejected; run-out allowed", () => {
  const base: MatchEvent[] = [...open, { type: "ball", extra: "noball" }];
  assert.throws(() => derive(cfg, [...base, { type: "ball", wicket: { kind: "bowled" } }]), /free hit/);
  const i = inn([...base, { type: "ball", batRuns: 1, wicket: { kind: "run-out", outBatterId: "A1" } }]);
  assert.equal(i.wickets, 1);
  assert.equal(i.bowlers["B1"].wickets, 0);
});

test("run-out off no-ball, non-striker out, crossed runs move vacant end", () => {
  const i = inn([...open,
    { type: "ball", extra: "noball", batRuns: 1, wicket: { kind: "run-out", outBatterId: "A2" } }]);
  assert.equal(i.runs, 2);
  assert.equal(i.wickets, 1);
  // A2 out at non-striker end, 1 crossed -> vacant end becomes striker
  assert.equal(i.strikerId, null);
  assert.equal(i.nonStrikerId, "A1");
});

test("bye/leg-bye not charged to bowler or batter", () => {
  const i = inn([...open, { type: "ball", extra: "legbye", extraRuns: 2 }]);
  assert.equal(i.runs, 2);
  assert.equal(i.bowlers["B1"].runs, 0);
  assert.equal(i.batters["A1"].runs, 0);
  assert.equal(i.batters["A1"].balls, 1);
});

test("maiden over with a bye still counts for bowler", () => {
  const ev = [...open, ball(0), ball(0), { type: "ball", extra: "bye", extraRuns: 1 } as MatchEvent,
    ball(0), ball(0), ball(0)];
  const i = inn(ev);
  assert.equal(i.bowlers["B1"].maidens, 1);
  assert.equal(i.runs, 1);
});

test("bowler cannot bowl consecutive overs or exceed limit", () => {
  const over = [...open, ...Array.from({ length: 6 }, () => ball(0))];
  assert.throws(() => derive(cfg, [...over, { type: "bowler", playerId: "B1" }]), /consecutive|limit/);
  const ok = inn([...over, { type: "bowler", playerId: "B2" }]);
  assert.equal(ok.bowlerId, "B2");
});

test("retired hurt can return; retired out counts as wicket", () => {
  const ev: MatchEvent[] = [...open, ball(3),
    { type: "retire", batterId: "A2", kind: "hurt" },
    { type: "new-batter", playerId: "A3" },
    { type: "ball", wicket: { kind: "bowled" } },
    { type: "new-batter", playerId: "A2" }];
  const i = inn(ev);
  assert.equal(i.wickets, 1);
  assert.ok(i.strikerId === "A2" || i.nonStrikerId === "A2");
  const out = inn([...open, { type: "retire", batterId: "A1", kind: "out" }]);
  assert.equal(out.wickets, 1);
  assert.equal(out.batters["A1"].dismissal, "retired out");
});

test("penalty runs to fielding side add to their total", () => {
  const s = derive(cfg, [...open, ball(4), { type: "penalty", runs: 5, awardedTo: "fielding" }]);
  assert.equal(s.innings[0].runs, 4);
  assert.equal(s.penaltyRuns[1], 5);
});

test("full match: chase, result by wickets", () => {
  const c: MatchConfig = { ...cfg, overs: 1, maxOversPerBowler: 1 };
  const ev: MatchEvent[] = [...open,
    ball(4), ball(4), ball(1), ball(0), ball(0), ball(1), // Alpha 10
    { type: "start-innings", battingTeam: 1 },
    { type: "openers", strikerId: "B1", nonStrikerId: "B2" },
    { type: "bowler", playerId: "A1" },
    ball(6), ball(4), ball(1)]; // Beta 11, target reached
  const s = derive(c, ev);
  assert.equal(s.phase, "done");
  assert.equal(s.winner, 1);
  assert.match(s.result!, /Beta won by 10 wickets/);
});

test("tie goes to super over; super over decides", () => {
  const c: MatchConfig = { ...cfg, overs: 1, maxOversPerBowler: 1 };
  const ev: MatchEvent[] = [...open,
    ball(1), ball(0), ball(0), ball(0), ball(0), ball(0), // Alpha 1
    { type: "start-innings", battingTeam: 1 },
    { type: "openers", strikerId: "B1", nonStrikerId: "B2" },
    { type: "bowler", playerId: "A1" },
    ball(1), ball(0), ball(0), ball(0), ball(0), ball(0)]; // Beta 1, tied
  let s = derive(c, ev);
  assert.equal(s.phase, "super-over-break");
  s = derive(c, [...ev,
    { type: "start-super-over", battingFirst: 1 },
    { type: "openers", strikerId: "B1", nonStrikerId: "B2" },
    { type: "bowler", playerId: "A1" },
    ball(4), ball(0), ball(0), ball(0), ball(0), ball(0), // Beta super 4
    { type: "start-innings", battingTeam: 0 },
    { type: "openers", strikerId: "A1", nonStrikerId: "A2" },
    { type: "bowler", playerId: "B1" },
    ball(6)]); // Alpha super 6, wins
  assert.equal(s.phase, "done");
  assert.equal(s.winner, 0);
  assert.match(s.result!, /super over/);
});

test("super over ends at 2 wickets", () => {
  const c: MatchConfig = { ...cfg, overs: 1, maxOversPerBowler: 1 };
  const ev: MatchEvent[] = [...open,
    ...Array.from({ length: 6 }, () => ball(0)),
    { type: "start-innings", battingTeam: 1 },
    { type: "openers", strikerId: "B1", nonStrikerId: "B2" },
    { type: "bowler", playerId: "A1" },
    ...Array.from({ length: 6 }, () => ball(0)),
    { type: "start-super-over", battingFirst: 0 },
    { type: "openers", strikerId: "A1", nonStrikerId: "A2" },
    { type: "bowler", playerId: "B1" },
    { type: "ball", wicket: { kind: "bowled" } },
    { type: "new-batter", playerId: "A3" },
    { type: "ball", wicket: { kind: "bowled" } }];
  const s = derive(c, ev);
  assert.equal(s.innings[2].complete, true);
  assert.equal(s.phase, "break");
});

test("undo/edit by changing the log re-derives cleanly", () => {
  const ev = [...open, ball(4), ball(1)];
  assert.equal(inn(ev).runs, 5);
  assert.equal(inn(ev.slice(0, -1)).runs, 4); // undo
  const edited = [...open, ball(6), ball(1)];
  assert.equal(inn(edited).runs, 7); // scorer correction
});

test("revised target (rain) decides chase", () => {
  const c: MatchConfig = { ...cfg, overs: 1, maxOversPerBowler: 1 };
  const ev: MatchEvent[] = [...open,
    ball(6), ball(6), ball(6), ball(6), ball(6), ball(6), // Alpha 36
    { type: "start-innings", battingTeam: 1 },
    { type: "revise-target", target: 10 },
    { type: "openers", strikerId: "B1", nonStrikerId: "B2" },
    { type: "bowler", playerId: "A1" },
    ball(6), ball(4)];
  const s = derive(c, ev);
  assert.equal(s.winner, 1);
});

test("invalid events throw with event number", () => {
  assert.throws(() => derive(cfg, [...open, ball(8)]), /event 3/);
  assert.throws(() => derive(cfg, [{ type: "ball", batRuns: 1 }]), /batters not set/);
});

test("scorer decides new batter end after run-out", () => {
  const base: MatchEvent[] = [...open,
    { type: "ball", batRuns: 1, wicket: { kind: "run-out", outBatterId: "A1" } }];
  // A1 out, 1 crossed: vacant end is non-striker by default
  const def = inn([...base, { type: "new-batter", playerId: "A3" }]);
  assert.equal(def.nonStrikerId, "A3");
  // scorer overrides: new batter takes strike, survivor moves
  const over = inn([...base, { type: "new-batter", playerId: "A3", end: "striker" }]);
  assert.equal(over.strikerId, "A3");
  assert.equal(over.nonStrikerId, "A2");
});

test("swap ends and change bowler before over starts", () => {
  const i = inn([...open, { type: "swap-ends" }]);
  assert.equal(i.strikerId, "A2");
  const j = inn([...open, { type: "change-bowler", playerId: "B2" }]);
  assert.equal(j.bowlerId, "B2");
  assert.throws(() => derive(cfg, [...open, ball(1),
    { type: "change-bowler", playerId: "B2" }]), /before the over/);
});

test("dead ball does not count", () => {
  const i = inn([...open, { type: "dead-ball" }, ball(2)]);
  assert.equal(i.runs, 2);
  assert.equal(i.legalBalls, 1);
  assert.equal(i.batters["A1"].balls, 1);
});
