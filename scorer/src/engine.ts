// Scrick Scorer — cricket scoring engine (clean-room, original code).
// The event log is the single source of truth: match state is always
// derived by replaying events. Undo/edit = change the log, re-derive.

export type ExtraType = "wide" | "noball" | "bye" | "legbye";
export type WicketKind =
  | "bowled" | "caught" | "lbw" | "run-out" | "stumped"
  | "hit-wicket" | "retired-out" | "obstructing" | "timed-out";

export interface Player { id: string; name: string }
export interface Team { id: string; name: string; players: Player[] }
export interface MatchConfig {
  teams: [Team, Team];
  overs: number;
  battingFirst: 0 | 1;
  maxOversPerBowler?: number; // default ceil(overs/5)
}

export type MatchEvent =
  | { type: "openers"; strikerId: string; nonStrikerId: string }
  | { type: "bowler"; playerId: string }
  | {
      type: "ball";
      batRuns?: number;        // runs off the bat (0-7)
      extra?: ExtraType | null;
      extraRuns?: number;      // wide: additional runs beyond the 1 penalty
                               // noball: bye/leg-bye runs beyond bat runs
                               // bye/legbye: total bye runs
      crossedRuns?: number;    // explicit end-swaps when boundary makes it ambiguous
      wicket?: { kind: WicketKind; outBatterId?: string; fielderId?: string } | null;
    }
  | { type: "new-batter"; playerId: string; end?: "striker" | "nonStriker" }
  | { type: "swap-ends" }
  | { type: "change-bowler"; playerId: string }
  | { type: "dead-ball" }
  | { type: "retire"; batterId: string; kind: "hurt" | "out" }
  | { type: "penalty"; runs: number; awardedTo: "batting" | "fielding" }
  | { type: "revise-target"; target: number }
  | { type: "end-innings" }
  | { type: "start-super-over"; battingFirst: 0 | 1 }
  | { type: "start-innings"; battingTeam: 0 | 1 };

export interface BatterCard {
  playerId: string; runs: number; balls: number; fours: number; sixes: number;
  dismissal: string; // "" = not out / yet to be dismissed
  retiredHurt: boolean;
}
export interface BowlerCard {
  playerId: string; legalBalls: number; maidens: number; runs: number; wickets: number;
}
export interface Innings {
  battingTeam: 0 | 1;
  runs: number; wickets: number; legalBalls: number;
  extras: { wide: number; noball: number; bye: number; legbye: number };
  battingOrder: string[];
  batters: Record<string, BatterCard>;
  bowlers: Record<string, BowlerCard>;
  fallOfWickets: { score: number; wicket: number; playerId: string; over: string }[];
  strikerId: string | null;
  nonStrikerId: string | null;
  bowlerId: string | null;
  lastBowlerId: string | null;
  freeHit: boolean;
  thisOver: string[];
  complete: boolean;
  superOver: boolean;
}
export interface MatchState {
  config: MatchConfig;
  innings: Innings[];
  phase: "innings" | "break" | "super-over-break" | "done";
  penaltyRuns: [number, number]; // awarded to team index, added to its total
  revisedTarget: number | null;
  result: string | null;
  winner: 0 | 1 | null;
}

const maxBowlerOvers = (c: MatchConfig) =>
  c.maxOversPerBowler ?? Math.max(1, Math.ceil(c.overs / 5));
export const oversText = (legalBalls: number) =>
  `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
const other = (t: 0 | 1): 0 | 1 => (t === 0 ? 1 : 0);

function newInnings(battingTeam: 0 | 1, superOver = false): Innings {
  return {
    battingTeam, runs: 0, wickets: 0, legalBalls: 0,
    extras: { wide: 0, noball: 0, bye: 0, legbye: 0 },
    battingOrder: [], batters: {}, bowlers: {}, fallOfWickets: [],
    strikerId: null, nonStrikerId: null, bowlerId: null, lastBowlerId: null,
    freeHit: false, thisOver: [], complete: false, superOver,
  };
}

export function effectiveTotal(s: MatchState, inn: Innings): number {
  return inn.runs + s.penaltyRuns[inn.battingTeam];
}

function targetFor(s: MatchState): number | null {
  if (s.innings.length < 2) return null;
  const cur = s.innings[s.innings.length - 1];
  if (cur.superOver) {
    const first = s.innings[s.innings.length - 2];
    return first && first.superOver ? effectiveTotal(s, first) + 1 : null;
  }
  if (s.revisedTarget != null) return s.revisedTarget;
  return effectiveTotal(s, s.innings[0]) + 1;
}

function maxWickets(s: MatchState, inn: Innings): number {
  if (inn.superOver) return 2;
  return Math.min(10, s.config.teams[inn.battingTeam].players.length - 1);
}
function inningsOvers(s: MatchState, inn: Innings): number {
  return inn.superOver ? 1 : s.config.overs;
}

function playerName(s: MatchState, team: 0 | 1, id: string): string {
  return s.config.teams[team].players.find((p) => p.id === id)?.name ?? id;
}

function ensureBatter(s: MatchState, inn: Innings, id: string): BatterCard {
  if (!inn.batters[id]) {
    inn.batters[id] = { playerId: id, runs: 0, balls: 0, fours: 0, sixes: 0, dismissal: "", retiredHurt: false };
    inn.battingOrder.push(id);
  }
  return inn.batters[id];
}
function ensureBowler(inn: Innings, id: string): BowlerCard {
  if (!inn.bowlers[id]) inn.bowlers[id] = { playerId: id, legalBalls: 0, maidens: 0, runs: 0, wickets: 0 };
  return inn.bowlers[id];
}

function finishInnings(s: MatchState, inn: Innings) {
  inn.complete = true;
  const isSuper = inn.superOver;
  const mainCount = s.innings.filter((i) => !i.superOver).length;
  const superCount = s.innings.filter((i) => i.superOver).length;
  if (!isSuper && mainCount === 1) { s.phase = "break"; return; }
  if (!isSuper && mainCount === 2) {
    const a = effectiveTotal(s, s.innings[0]);
    const b = effectiveTotal(s, s.innings[1]);
    const target = s.revisedTarget ?? a + 1;
    if (b >= target) {
      s.winner = s.innings[1].battingTeam;
      const wktsLeft = maxWickets(s, s.innings[1]) - s.innings[1].wickets;
      s.result = `${s.config.teams[s.winner].name} won by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`;
      s.phase = "done";
    } else if (b === target - 1 && s.revisedTarget == null) {
      s.result = "Match tied";
      s.phase = "super-over-break";
    } else {
      s.winner = s.innings[0].battingTeam;
      const margin = target - 1 - b;
      s.result = `${s.config.teams[s.winner].name} won by ${margin} run${margin === 1 ? "" : "s"}`;
      s.phase = "done";
    }
    return;
  }
  if (isSuper && superCount === 1) { s.phase = "break"; return; }
  if (isSuper && superCount >= 2) {
    const first = s.innings[s.innings.length - 2];
    const second = inn;
    if (effectiveTotal(s, second) > effectiveTotal(s, first)) {
      s.winner = second.battingTeam;
      s.result = `${s.config.teams[s.winner].name} won the super over`;
    } else if (effectiveTotal(s, second) < effectiveTotal(s, first)) {
      s.winner = first.battingTeam;
      s.result = `${s.config.teams[s.winner].name} won the super over`;
    } else {
      s.result = "Super over tied";
    }
    s.phase = "done";
  }
}

function checkInningsEnd(s: MatchState, inn: Innings) {
  if (inn.complete) return;
  const target = targetFor(s);
  const reached = target != null && s.innings.length >= 2 &&
    inn === s.innings[s.innings.length - 1] && effectiveTotal(s, inn) >= target;
  if (inn.wickets >= maxWickets(s, inn) ||
      inn.legalBalls >= inningsOvers(s, inn) * 6 || reached) {
    finishInnings(s, inn);
  }
}

function applyBall(s: MatchState, inn: Innings, e: Extract<MatchEvent, { type: "ball" }>) {
  if (inn.complete) throw new Error("innings already complete");
  if (!inn.strikerId || !inn.nonStrikerId) throw new Error("batters not set");
  if (!inn.bowlerId) throw new Error("bowler not set");
  const batRuns = e.batRuns ?? 0;
  const extra = e.extra ?? null;
  const extraRuns = e.extraRuns ?? 0;
  if (batRuns < 0 || batRuns > 7) throw new Error("batRuns out of range");
  if (extraRuns < 0 || extraRuns > 7) throw new Error("extraRuns out of range");
  if ((extra === "wide" || extra === "bye" || extra === "legbye") && batRuns !== 0)
    throw new Error("batRuns must be 0 for wide/bye/legbye");

  const kind = e.wicket?.kind ?? null;
  if (kind) {
    if (inn.freeHit && kind !== "run-out" && kind !== "obstructing")
      throw new Error("only run-out is possible on a free hit");
    if (extra === "noball" && kind !== "run-out" && kind !== "obstructing")
      throw new Error("only run-out is possible off a no-ball");
    if (extra === "wide" && !["stumped", "run-out", "hit-wicket", "obstructing"].includes(kind))
      throw new Error(`${kind} is not possible off a wide`);
  }

  const legal = extra !== "wide" && extra !== "noball";
  const striker = ensureBatter(s, inn, inn.strikerId);
  const bowler = ensureBowler(inn, inn.bowlerId);
  const bowlerName = playerName(s, other(inn.battingTeam), inn.bowlerId);

  let total = 0;
  let bowlerRuns = 0;
  if (extra === "wide") {
    total = 1 + extraRuns; bowlerRuns = total; inn.extras.wide += total;
  } else if (extra === "noball") {
    total = 1 + batRuns + extraRuns; bowlerRuns = 1 + batRuns; inn.extras.noball += 1;
    inn.extras.bye += extraRuns;
  } else if (extra === "bye" || extra === "legbye") {
    total = extraRuns; inn.extras[extra] += extraRuns;
  } else {
    total = batRuns; bowlerRuns = batRuns;
  }

  inn.runs += total;
  bowler.runs += bowlerRuns;
  if (extra !== "wide") striker.balls += 1;
  striker.runs += batRuns;
  if (batRuns === 4) striker.fours += 1;
  if (batRuns === 6) striker.sixes += 1;
  if (legal) { inn.legalBalls += 1; bowler.legalBalls += 1; }

  const label =
    (extra === "wide" ? `Wd${extraRuns ? "+" + extraRuns : ""}` :
     extra === "noball" ? `Nb${batRuns + extraRuns ? "+" + (batRuns + extraRuns) : ""}` :
     extra === "bye" ? `B${extraRuns}` :
     extra === "legbye" ? `Lb${extraRuns}` :
     String(batRuns)) + (kind ? " W" : "");
  inn.thisOver.push(label);

  // Strike rotation: runs the batters physically crossed for.
  const crossed = e.crossedRuns ??
    (extra === "wide" ? extraRuns :
     extra === "bye" || extra === "legbye" ? extraRuns :
     batRuns + (extra === "noball" ? extraRuns : 0));

  let vacantEnd: "striker" | "nonStriker" | null = null;
  if (kind) {
    const outId = e.wicket?.outBatterId ?? inn.strikerId;
    if (outId !== inn.strikerId && outId !== inn.nonStrikerId)
      throw new Error("out batter is not at the crease");
    const outCard = ensureBatter(s, inn, outId);
    const fielder = e.wicket?.fielderId
      ? playerName(s, other(inn.battingTeam), e.wicket.fielderId) : "";
    outCard.dismissal =
      kind === "bowled" ? `b ${bowlerName}` :
      kind === "caught" ? `c ${fielder} b ${bowlerName}`.replace("c  b", "c & b") :
      kind === "lbw" ? `lbw b ${bowlerName}` :
      kind === "stumped" ? `st ${fielder} b ${bowlerName}`.replace("st  b", "st b") :
      kind === "hit-wicket" ? `hit wicket b ${bowlerName}` :
      kind === "run-out" ? `run out${fielder ? ` (${fielder})` : ""}` :
      kind;
    inn.wickets += 1;
    if (kind !== "run-out" && kind !== "retired-out" && kind !== "obstructing" && kind !== "timed-out")
      bowler.wickets += 1;
    inn.fallOfWickets.push({
      score: inn.runs, wicket: inn.wickets, playerId: outId,
      over: oversText(inn.legalBalls),
    });
    vacantEnd = outId === inn.strikerId ? "striker" : "nonStriker";
  }

  if (crossed % 2 === 1) {
    [inn.strikerId, inn.nonStrikerId] = [inn.nonStrikerId, inn.strikerId];
    if (vacantEnd) vacantEnd = vacantEnd === "striker" ? "nonStriker" : "striker";
  }
  if (vacantEnd === "striker") inn.strikerId = null;
  if (vacantEnd === "nonStriker") inn.nonStrikerId = null;

  // Free hit: set by a no-ball, survives wides/no-balls, consumed by a legal ball.
  if (extra === "noball") inn.freeHit = true;
  else if (legal) inn.freeHit = false;

  // Over completion.
  if (legal && inn.legalBalls % 6 === 0) {
    if (inn.thisOver.every((l) => /^(0|B\d+|Lb\d+)( W)?$/.test(l))) bowler.maidens += 1;
    [inn.strikerId, inn.nonStrikerId] = [inn.nonStrikerId, inn.strikerId];
    inn.lastBowlerId = inn.bowlerId;
    inn.bowlerId = null;
    inn.thisOver = [];
  }

  checkInningsEnd(s, inn);
}

export function derive(config: MatchConfig, events: MatchEvent[]): MatchState {
  const s: MatchState = {
    config,
    innings: [newInnings(config.battingFirst)],
    phase: "innings",
    penaltyRuns: [0, 0],
    revisedTarget: null,
    result: null,
    winner: null,
  };
  events.forEach((e, i) => {
    try {
      const inn = s.innings[s.innings.length - 1];
      switch (e.type) {
        case "openers": {
          if (inn.strikerId || inn.nonStrikerId) throw new Error("openers already set");
          if (e.strikerId === e.nonStrikerId) throw new Error("openers must differ");
          inn.strikerId = e.strikerId; inn.nonStrikerId = e.nonStrikerId;
          ensureBatter(s, inn, e.strikerId); ensureBatter(s, inn, e.nonStrikerId);
          break;
        }
        case "bowler": {
          if (inn.bowlerId) throw new Error("bowler already set for this over");
          if (e.playerId === inn.lastBowlerId && inn.legalBalls > 0)
            throw new Error("bowler cannot bowl consecutive overs");
          const card = ensureBowler(inn, e.playerId);
          const limit = inn.superOver ? 1 : maxBowlerOvers(config);
          if (card.legalBalls >= limit * 6) throw new Error("bowler over limit reached");
          inn.bowlerId = e.playerId;
          break;
        }
        case "ball":
          if (s.phase !== "innings") throw new Error("not in a live innings");
          applyBall(s, inn, e);
          break;
        case "new-batter": {
          const vacant = !inn.strikerId ? "strikerId" : !inn.nonStrikerId ? "nonStrikerId" : null;
          if (!vacant) throw new Error("no vacant end");
          const existing = inn.batters[e.playerId];
          if (existing && existing.dismissal) throw new Error("batter already out");
          if (existing && !existing.retiredHurt) throw new Error("batter already batting");
          if (e.playerId === inn.strikerId || e.playerId === inn.nonStrikerId)
            throw new Error("batter already at crease");
          if (e.end) {
            const want = e.end === "striker" ? "strikerId" : "nonStrikerId";
            if (want !== vacant) {
              // Scorer decides: survivor moves to the vacant end,
              // new batter takes the chosen end.
              inn[vacant] = inn[want];
              inn[want] = e.playerId;
            } else inn[vacant] = e.playerId;
          } else inn[vacant] = e.playerId;
          const card = ensureBatter(s, inn, e.playerId);
          card.retiredHurt = false;
          break;
        }
        case "swap-ends": {
          if (!inn.strikerId || !inn.nonStrikerId) throw new Error("both batters needed to swap");
          [inn.strikerId, inn.nonStrikerId] = [inn.nonStrikerId, inn.strikerId];
          break;
        }
        case "change-bowler": {
          if (inn.thisOver.length > 0) throw new Error("bowler can only change before the over starts");
          if (e.playerId === inn.lastBowlerId && inn.legalBalls > 0)
            throw new Error("bowler cannot bowl consecutive overs");
          const card = ensureBowler(inn, e.playerId);
          const limit = inn.superOver ? 1 : maxBowlerOvers(config);
          if (card.legalBalls >= limit * 6) throw new Error("bowler over limit reached");
          inn.bowlerId = e.playerId;
          break;
        }
        case "dead-ball": {
          if (inn.complete) throw new Error("innings already complete");
          inn.thisOver.push("DB");
          break;
        }
        case "retire": {
          if (e.batterId !== inn.strikerId && e.batterId !== inn.nonStrikerId)
            throw new Error("retiring batter not at crease");
          const card = ensureBatter(s, inn, e.batterId);
          if (e.kind === "hurt") {
            card.retiredHurt = true;
          } else {
            card.dismissal = "retired out";
            inn.wickets += 1;
            inn.fallOfWickets.push({ score: inn.runs, wicket: inn.wickets, playerId: e.batterId, over: oversText(inn.legalBalls) });
          }
          if (inn.strikerId === e.batterId) inn.strikerId = null;
          else inn.nonStrikerId = null;
          checkInningsEnd(s, inn);
          break;
        }
        case "penalty": {
          if (e.runs <= 0) throw new Error("penalty runs must be positive");
          const team = e.awardedTo === "batting" ? inn.battingTeam : other(inn.battingTeam);
          s.penaltyRuns[team] += e.runs;
          checkInningsEnd(s, inn);
          break;
        }
        case "revise-target":
          s.revisedTarget = e.target;
          break;
        case "end-innings":
          if (!inn.complete) finishInnings(s, inn);
          break;
        case "start-innings": {
          if (s.phase !== "break") throw new Error("not at an innings break");
          const prev = s.innings[s.innings.length - 1];
          s.innings.push(newInnings(e.battingTeam, prev.superOver));
          s.phase = "innings";
          break;
        }
        case "start-super-over": {
          if (s.phase !== "super-over-break") throw new Error("super over not available");
          s.innings.push(newInnings(e.battingFirst, true));
          s.phase = "innings";
          break;
        }
      }
    } catch (err) {
      throw new Error(`event ${i + 1} (${e.type}): ${(err as Error).message}`);
    }
  });
  return s;
}
