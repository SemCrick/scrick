/**
 * Scrick — Event-Sourced Cricket Scoring Engine
 * Works in both Browser (window.CricketEngine) and Node.js (CommonJS / ESM).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CricketEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_RULES = {
    bpo: 6,          // Balls per over
    wdRun: 1,        // Base runs for a wide
    wdReball: true,  // Whether wide requires re-ball
    nbRun: 1,        // Base runs for a no-ball
    nbReball: true,  // Whether no-ball requires re-ball
    freeHit: true,   // Whether no-ball grants a free hit
    lastMan: false   // Last man stands (can bat solo after n-1 wickets)
  };

  const DISMISSAL_LABELS = {
    bowled: 'বোল্ড',
    caught: 'ক্যাচ',
    lbw: 'LBW',
    'run out': 'রান আউট',
    stumped: 'স্ট্যাম্পড',
    'hit wicket': 'হিট উইকেট',
    'retired out': 'রিটায়ার্ড আউট',
    mankad: 'মানকাড (রান আউট)',
    obstructing: 'অবস্ট্রাক্টিং দ্য ফিল্ড',
    'hit twice': 'হিট দ্য বল টোয়াইস',
    'timed out': 'টাইমড আউট'
  };

  const FREE_HIT_ALLOWED = new Set(['run out', 'obstructing', 'hit twice', 'retired out']);
  const BOWLER_WICKETS = new Set(['bowled', 'caught', 'lbw', 'stumped', 'hit wicket']);
  const NON_DELIVERY_WICKETS = new Set(['mankad', 'retired out', 'timed out']);

  const WAGON_ZONES = [
    { id: 'straight', name: 'স্ট্রেট / লং-অন', short: 'লং-অন', min: 337.5, max: 360 },
    { id: 'straight2', name: 'স্ট্রেট / লং-অফ', short: 'লং-অফ', min: 0, max: 22.5 },
    { id: 'extra_cover', name: 'কভার / এক্সট্রা কভার', short: 'কভার', min: 22.5, max: 67.5 },
    { id: 'point', name: 'পয়েন্ট / ব্যাকওয়ার্ড পয়েন্ট', short: 'পয়েন্ট', min: 67.5, max: 112.5 },
    { id: 'third_man', name: 'থার্ড ম্যান / স্লিপ', short: 'থার্ড ম্যান', min: 112.5, max: 157.5 },
    { id: 'fine_leg', name: 'ফাইন লেগ', short: 'ফাইন লেগ', min: 157.5, max: 202.5 },
    { id: 'square_leg', name: 'স্কয়ার লেগ', short: 'স্কয়ার লেগ', min: 202.5, max: 247.5 },
    { id: 'mid_wicket', name: 'মিড-উইকেট', short: 'মিড-উইকেট', min: 247.5, max: 292.5 },
    { id: 'long_on', name: 'লং-অন / কাউ কর্নার', short: 'লং-অন', min: 292.5, max: 337.5 }
  ];

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function defaultNames(prefix, count) {
    return Array.from({ length: count }, (_, i) => prefix + (i + 1));
  }

  function getRules(S) {
    return Object.assign({}, DEFAULT_RULES, (S && S.rules) || {});
  }

  function ballsPerOver(S) {
    return Math.max(1, getRules(S).bpo || 6);
  }

  function formatOvers(balls, bpo) {
    const per = Math.max(1, bpo || 6);
    const b = Math.max(0, balls | 0);
    return Math.floor(b / per) + '.' + (b % per);
  }

  function maxBowlerOvers(S, inn) {
    if (inn && inn.isSuperOver) return 1;
    const totalOv = (inn && inn.maxOvers) ? inn.maxOvers : (S.ov || 10);
    if (S.mb && S.mb > 0) return Math.min(S.mb, totalOv);
    return Math.max(1, Math.ceil(totalOv / 5));
  }

  function maxWicketsForInnings(S, inn) {
    if (inn && inn.isSuperOver) return 2;
    const n = (S.pl && S.pl[inn.bat]) ? S.pl[inn.bat].length : 11;
    if (getRules(S).lastMan) return n;
    return Math.max(1, n - 1);
  }

  function inningsMaxOvers(S, inn) {
    if (inn && inn.isSuperOver) return 1;
    if (inn && inn.maxOvers && inn.maxOvers > 0) return inn.maxOvers;
    return Math.max(1, S.ov || 10);
  }

  function getTarget(S, innIdx) {
    const idx = innIdx === undefined ? S.cur : innIdx;
    const inn = S.inn && S.inn[idx];
    if (!inn) return null;
    if (inn.target && inn.target > 0) return inn.target;
    if (idx % 2 === 1 && S.inn[idx - 1]) {
      return S.inn[idx - 1].r + 1;
    }
    return null;
  }

  function createMatch(opts) {
    const o = opts || {};
    return {
      v: 2,
      id: 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      st: 'setup',
      tn: o.tn || ['টিম A', 'টিম B'],
      pl: o.pl || [defaultNames('A', 11), defaultNames('B', 11)],
      ov: o.ov || 10,
      mb: o.mb || 0,
      toss: o.toss || 0,
      ch: o.ch || 'bat',
      cur: 0,
      rules: Object.assign({}, DEFAULT_RULES, o.rules || {}),
      meta: Object.assign({
        tournament: '',
        venue: '',
        ballType: 'টেনিস',
        date: new Date().toISOString().slice(0, 10)
      }, o.meta || {}),
      resultOverride: null,
      inn: []
    };
  }

  function createInnings(bat, opts) {
    const o = opts || {};
    return {
      bat,
      bowl: 1 - bat,
      isSuperOver: !!o.isSuperOver,
      maxOvers: o.maxOvers || 0,
      target: o.target || 0,
      r: 0,
      w: 0,
      b: 0,
      ex: { wd: 0, nb: 0, b: 0, lb: 0, pen: 0 },
      st: -1,
      ns: -1,
      bw: -1,
      lb: -1,
      freeHit: false,
      bs: {},
      bo: {},
      ord: [],
      fow: [],
      fowList: [],
      ovr: [],
      overs: [],
      balls: [],
      partnerships: [],
      orun: 0,
      ol: 0,
      done: false,
      endReason: '',
      events: [],
      legacyBase: null
    };
  }

  function playerName(S, teamIdx, playerIdx) {
    if (playerIdx === undefined || playerIdx === null || playerIdx < 0) return '';
    return (S.pl && S.pl[teamIdx] && S.pl[teamIdx][playerIdx]) || ('প্লেয়ার ' + (playerIdx + 1));
  }

  function formatDismissal(S, bowlTeam, bwIdx, wicket) {
    if (!wicket) return '';
    const bn = playerName(S, bowlTeam, bwIdx);
    const fl = wicket.fielder >= 0 ? playerName(S, bowlTeam, wicket.fielder) : '';
    switch (wicket.how) {
      case 'bowled': return 'b ' + bn;
      case 'lbw': return 'lbw b ' + bn;
      case 'caught':
        if (wicket.fielder >= 0 && wicket.fielder === bwIdx) return 'c & b ' + bn;
        return 'c ' + (fl || 'ফিল্ডার') + ' b ' + bn;
      case 'stumped':
        return 'st ' + (fl ? fl + ' ' : '') + 'b ' + bn;
      case 'hit wicket': return 'hit wkt b ' + bn;
      case 'run out': return fl ? 'run out (' + fl + ')' : 'run out';
      case 'mankad': return 'run out (মানকাড' + (bn ? ', ' + bn : '') + ')';
      case 'retired out': return 'রিটায়ার্ড আউট';
      case 'obstructing': return 'অবস্ট্রাক্টিং দ্য ফিল্ড';
      case 'hit twice': return 'হিট দ্য বল টোয়াইস';
      case 'timed out': return 'টাইমড আউট';
      default: return wicket.how || 'আউট';
    }
  }

  function zoneNameForAngle(angle) {
    if (angle === undefined || angle === null || isNaN(angle)) return '';
    const a = ((angle % 360) + 360) % 360;
    for (const z of WAGON_ZONES) {
      if (a >= z.min && a < z.max) return z.short;
    }
    return 'স্ট্রেট';
  }

  function buildCommentary(S, I, ev, label, overStr) {
    const bw = playerName(S, I.bowl, ev.bowler >= 0 ? ev.bowler : I.bw);
    const bt = playerName(S, I.bat, ev.striker >= 0 ? ev.striker : I.st);
    const parts = [];
    if (bw && bt) parts.push(`${bw} থেকে ${bt}`);
    if (ev.ex === 'wd') {
      parts.push(ev.exRuns ? `ওয়াইড + ${ev.exRuns} রান` : 'ওয়াইড');
    } else if (ev.ex === 'nb') {
      const sub = ev.nbType === 'b' ? `বাই ${ev.exRuns}` : ev.nbType === 'lb' ? `লেগ-বাই ${ev.exRuns}` : ev.batRuns ? `${ev.batRuns} রান` : '';
      parts.push('নো-বল' + (sub ? ' + ' + sub : ''));
    } else if (ev.ex === 'b') {
      parts.push(`বাই ${ev.exRuns} রান`);
    } else if (ev.ex === 'lb') {
      parts.push(`লেগ-বাই ${ev.exRuns} রান`);
    } else if (!ev.wicket || ev.batRuns > 0) {
      if (ev.batRuns === 0) parts.push('ডট বল');
      else if (ev.batRuns === 4) parts.push('চার! দারুণ বাউন্ডারি');
      else if (ev.batRuns === 6) parts.push('ছক্কা! বিশাল শট');
      else parts.push(`${ev.batRuns} রান`);
    }
    if (ev.shot && ev.shot.angle !== undefined) {
      const zn = zoneNameForAngle(ev.shot.angle);
      if (zn) parts.push(`(${zn})`);
    }
    if (ev.wicket) {
      const outP = playerName(S, I.bat, ev.outPlayer);
      const howBn = DISMISSAL_LABELS[ev.wicket.how] || ev.wicket.how;
      parts.push(`আউট! ${outP} (${howBn})`);
    }
    return `${overStr} · ${parts.join(', ')}`;
  }

  /**
   * Ensure an existing v1 match object is cleanly migrated to v2 without losing any data.
   */
  function migrateMatch(S) {
    if (!S || typeof S !== 'object') return createMatch();
    if (!S.rules) S.rules = Object.assign({}, DEFAULT_RULES);
    else S.rules = Object.assign({}, DEFAULT_RULES, S.rules);
    if (!S.meta) {
      S.meta = { tournament: '', venue: '', ballType: 'টেনিস', date: new Date().toISOString().slice(0, 10) };
    }
    if (!S.id) S.id = 'm_' + Date.now().toString(36);
    if (S.resultOverride === undefined) S.resultOverride = null;
    if (!Array.isArray(S.inn)) S.inn = [];

    S.inn.forEach((I) => {
      if (!I.ex) I.ex = { wd: 0, nb: 0, b: 0, lb: 0, pen: 0 };
      if (I.ex.pen === undefined) I.ex.pen = 0;
      if (!Array.isArray(I.events)) {
        // Preserve legacy v1 state as legacyBase so we don't wipe an in-progress old match
        if (I.r > 0 || I.b > 0 || I.w > 0 || (I.ord && I.ord.length)) {
          I.legacyBase = {
            r: I.r || 0, w: I.w || 0, b: I.b || 0,
            ex: clone(I.ex),
            st: I.st !== undefined ? I.st : -1,
            ns: I.ns !== undefined ? I.ns : -1,
            bw: I.bw !== undefined ? I.bw : -1,
            lb: I.lb !== undefined ? I.lb : -1,
            bs: clone(I.bs || {}),
            bo: clone(I.bo || {}),
            ord: clone(I.ord || []),
            fow: clone(I.fow || []),
            ovr: clone(I.ovr || []),
            orun: I.orun || 0,
            ol: I.ol || 0,
            done: !!I.done
          };
        }
        I.events = [];
      }
      if (!Array.isArray(I.overs)) I.overs = [];
      if (!Array.isArray(I.balls)) I.balls = [];
      if (!Array.isArray(I.partnerships)) I.partnerships = [];
      if (!Array.isArray(I.fowList)) I.fowList = [];
      if (I.freeHit === undefined) I.freeHit = false;
      if (I.isSuperOver === undefined) I.isSuperOver = false;
      if (I.maxOvers === undefined) I.maxOvers = 0;
      if (I.target === undefined) I.target = 0;
      if (I.endReason === undefined) I.endReason = '';
    });
    S.v = 2;
    return S;
  }

  /**
   * Deterministic replay of all events in an innings.
   * Computes every derived stat: runs, wickets, overs, batter & bowler lines,
   * maidens, FOW with overs, partnerships, over-by-over history, free hit, and done flag.
   */
  function recomputeInnings(S, innIdx) {
    const I = S.inn[innIdx];
    if (!I) return;
    const rules = getRules(S);
    const bpo = Math.max(1, rules.bpo || 6);
    const maxOv = inningsMaxOvers(S, I);
    const maxBalls = maxOv * bpo;
    const maxWkts = maxWicketsForInnings(S, I);
    const target = getTarget(S, innIdx);

    // Reset derived fields (or start from legacyBase if migrated mid-match)
    if (I.legacyBase) {
      const base = clone(I.legacyBase);
      I.r = base.r; I.w = base.w; I.b = base.b;
      I.ex = Object.assign({ wd: 0, nb: 0, b: 0, lb: 0, pen: 0 }, base.ex);
      I.st = base.st; I.ns = base.ns; I.bw = base.bw; I.lb = base.lb;
      I.bs = base.bs; I.bo = base.bo; I.ord = base.ord;
      I.fow = base.fow; I.ovr = base.ovr; I.orun = base.orun; I.ol = base.ol;
      I.done = base.done;
    } else {
      I.r = 0; I.w = 0; I.b = 0;
      I.ex = { wd: 0, nb: 0, b: 0, lb: 0, pen: 0 };
      I.st = -1; I.ns = -1; I.bw = -1; I.lb = -1;
      I.bs = {}; I.bo = {}; I.ord = [];
      I.fow = []; I.ovr = []; I.orun = 0; I.ol = 0;
      I.done = false;
    }

    I.freeHit = false;
    I.fowList = [];
    I.overs = [];
    I.balls = [];
    I.partnerships = [];
    I.endReason = '';

    // Normalize existing batter/bowler structs from legacyBase
    Object.keys(I.bs).forEach((k) => {
      const b = I.bs[k];
      if (b.dots === undefined) b.dots = 0;
      if (b.out === undefined) b.out = !!b.o && b.o !== 'রিটায়ার্ড হার্ট';
      if (b.rh === undefined) b.rh = false;
    });
    Object.keys(I.bo).forEach((k) => {
      const bo = I.bo[k];
      if (bo.dots === undefined) bo.dots = 0;
      if (bo.f === undefined) bo.f = 0;
      if (bo.s === undefined) bo.s = 0;
      if (bo.wd === undefined) bo.wd = 0;
      if (bo.nb === undefined) bo.nb = 0;
    });

    const ensureBatter = (idx) => {
      if (idx < 0) return null;
      if (!I.bs[idx]) {
        I.bs[idx] = { r: 0, b: 0, f: 0, s: 0, dots: 0, o: '', out: false, rh: false };
      }
      if (!I.ord.includes(idx)) I.ord.push(idx);
      return I.bs[idx];
    };

    const ensureBowler = (idx) => {
      if (idx < 0) return null;
      if (!I.bo[idx]) {
        I.bo[idx] = { b: 0, m: 0, r: 0, w: 0, dots: 0, f: 0, s: 0, wd: 0, nb: 0 };
      }
      return I.bo[idx];
    };

    let curOver = null;
    const ensureOver = (bwIdx) => {
      if (!curOver) {
        curOver = {
          num: I.overs.length + 1,
          bowler: bwIdx,
          bowlers: bwIdx >= 0 ? [bwIdx] : [],
          balls: [],
          runs: 0,
          bowlerRuns: 0,
          wkts: 0,
          legalBalls: 0,
          maiden: false,
          cumRuns: I.r,
          cumWkts: I.w
        };
      } else if (bwIdx >= 0 && !curOver.bowlers.includes(bwIdx)) {
        curOver.bowlers.push(bwIdx);
      }
      return curOver;
    };

    let curPart = null;
    const syncPartnership = () => {
      if (I.st >= 0 && I.ns >= 0) {
        if (!curPart || !curPart.active) {
          curPart = {
            p1: I.st, p2: I.ns,
            runs: 0, balls: 0,
            p1Runs: 0, p1Balls: 0,
            p2Runs: 0, p2Balls: 0,
            exRuns: 0,
            wktNum: I.w + 1,
            active: true
          };
          I.partnerships.push(curPart);
        }
      }
    };

    const closePartnership = () => {
      if (curPart && curPart.active) {
        curPart.active = false;
      }
    };

    const checkAutoEnd = () => {
      if (I.done) return;
      if (I.w >= maxWkts || I.b >= maxBalls || (target && I.r >= target)) {
        I.done = true;
      }
    };

    const events = I.events || [];
    for (let evIdx = 0; evIdx < events.length; evIdx++) {
      const ev = events[evIdx];
      if (!ev || !ev.type) continue;

      if (ev.type === 'pick_bat') {
        const p = ev.player;
        if (p < 0) continue;
        const bt = ensureBatter(p);
        bt.rh = false;
        if (bt.o === 'রিটায়ার্ড হার্ট') bt.o = '';
        let slot = ev.slot;
        // Graceful slot resolution if an earlier ball edit shifted which slot is empty
        if (slot === 'st' && I.st >= 0 && I.ns < 0) slot = 'ns';
        else if (slot === 'ns' && I.ns >= 0 && I.st < 0) slot = 'st';
        if (slot === 'ns') I.ns = p;
        else I.st = p;
        syncPartnership();
        continue;
      }

      if (ev.type === 'pick_bowl') {
        if (ev.player >= 0) {
          I.bw = ev.player;
          ensureBowler(I.bw);
        }
        continue;
      }

      if (ev.type === 'change_bowler') {
        if (ev.player >= 0) {
          I.bw = ev.player;
          ensureBowler(I.bw);
          if (curOver && !curOver.bowlers.includes(I.bw)) {
            curOver.bowlers.push(I.bw);
          }
        }
        continue;
      }

      if (ev.type === 'swap') {
        if (I.st >= 0 && I.ns >= 0) {
          const tmp = I.st; I.st = I.ns; I.ns = tmp;
        }
        continue;
      }

      if (ev.type === 'retire_hurt') {
        let slot = ev.slot;
        if (ev.player !== undefined && ev.player >= 0) {
          if (I.st === ev.player) slot = 'st';
          else if (I.ns === ev.player) slot = 'ns';
        }
        const p = slot === 'ns' ? I.ns : I.st;
        if (p >= 0) {
          const bt = ensureBatter(p);
          bt.rh = true;
          bt.o = 'রিটায়ার্ড হার্ট';
          closePartnership();
          if (slot === 'ns') I.ns = -1;
          else I.st = -1;
          // If lastMan mode and no other batters left, move survivor to st
          if (rules.lastMan && I.st < 0 && I.ns >= 0) {
            const avail = getAvailableBatters(S, I);
            if (!avail.length) { I.st = I.ns; I.ns = -1; }
          }
        }
        continue;
      }

      if (ev.type === 'penalty') {
        const runs = ev.runs | 0;
        if (ev.to !== 'bowl') {
          I.ex.pen += runs;
          I.r = Math.max(0, I.r + runs);
          if (curPart && curPart.active) {
            curPart.runs = Math.max(0, curPart.runs + runs);
            curPart.exRuns += runs;
          }
          if (curOver) {
            curOver.runs = Math.max(0, curOver.runs + runs);
            curOver.cumRuns = I.r;
          }
        }
        checkAutoEnd();
        continue;
      }

      if (ev.type === 'manual_adjust') {
        I.r = Math.max(0, I.r + (ev.dr | 0));
        I.w = Math.max(0, I.w + (ev.dw | 0));
        I.b = Math.max(0, I.b + (ev.db | 0));
        checkAutoEnd();
        continue;
      }

      if (ev.type === 'end_innings') {
        I.done = true;
        I.endReason = ev.reason || 'declared';
        closePartnership();
        continue;
      }

      if (ev.type === 'ball') {
        if (I.done) continue;
        // Handle solo batter in lastMan mode
        if (I.st < 0 && I.ns >= 0 && rules.lastMan) {
          I.st = I.ns; I.ns = -1;
        }
        if (I.st < 0 || I.bw < 0) continue;
        if (I.ns < 0 && !rules.lastMan) continue;

        const bt = ensureBatter(I.st);
        const bw = ensureBowler(I.bw);
        const ovObj = ensureOver(I.bw);
        syncPartnership();

        const ex = ev.ex || null; // null | 'wd' | 'nb' | 'b' | 'lb'
        const nbType = ev.nbType || 'bat'; // 'bat' | 'b' | 'lb'
        const wicket = ev.wicket || null;
        const isNonDelivery = !!(wicket && (wicket.nonDelivery || NON_DELIVERY_WICKETS.has(wicket.how)));

        let batRuns = Math.max(0, ev.batRuns | 0);
        let exRuns = Math.max(0, ev.exRuns | 0);
        let totalRuns = 0;
        let bowlerRuns = 0;
        let legalBall = !isNonDelivery;
        let batterFaced = !isNonDelivery;
        let runsCrossedCount = 0;
        let lab = '';
        let cls = '';
        const wasFreeHit = I.freeHit;

        if (isNonDelivery) {
          totalRuns = 0;
          bowlerRuns = 0;
          legalBall = false;
          batterFaced = false;
          lab = wicket.how === 'mankad' ? 'W(M)' : wicket.how === 'retired out' ? 'ROut' : 'W';
          cls = 'w';
        } else if (ex === 'wd') {
          const baseWd = Math.max(0, rules.wdRun);
          totalRuns = baseWd + exRuns;
          bowlerRuns = totalRuns;
          I.ex.wd += totalRuns;
          bw.wd += 1;
          legalBall = !rules.wdReball;
          batterFaced = false;
          batRuns = 0;
          runsCrossedCount = exRuns;
          lab = 'Wd' + (exRuns ? '+' + exRuns : '');
          cls = 'x';
        } else if (ex === 'nb') {
          const baseNb = Math.max(0, rules.nbRun);
          I.ex.nb += baseNb;
          bw.nb += 1;
          legalBall = !rules.nbReball;
          batterFaced = true;
          if (nbType === 'b') {
            batRuns = 0;
            I.ex.b += exRuns;
            totalRuns = baseNb + exRuns;
            bowlerRuns = baseNb; // Byes on a NB do NOT go against bowler
            runsCrossedCount = exRuns;
            lab = 'Nb' + (exRuns ? '+B' + exRuns : '');
          } else if (nbType === 'lb') {
            batRuns = 0;
            I.ex.lb += exRuns;
            totalRuns = baseNb + exRuns;
            bowlerRuns = baseNb; // Leg-byes on a NB do NOT go against bowler
            runsCrossedCount = exRuns;
            lab = 'Nb' + (exRuns ? '+LB' + exRuns : '');
          } else {
            // Runs off the bat on a No-Ball
            exRuns = 0;
            totalRuns = baseNb + batRuns;
            bowlerRuns = baseNb + batRuns;
            runsCrossedCount = batRuns;
            lab = 'Nb' + (batRuns ? '+' + batRuns : '');
          }
          cls = 'x';
        } else if (ex === 'b' || ex === 'lb') {
          batRuns = 0;
          totalRuns = exRuns;
          bowlerRuns = 0; // Byes / leg-byes do NOT count against bowler
          I.ex[ex] += exRuns;
          runsCrossedCount = exRuns;
          lab = ex.toUpperCase() + exRuns;
          cls = 'x';
        } else {
          // Normal delivery (including normal wicket with runs)
          exRuns = 0;
          totalRuns = batRuns;
          bowlerRuns = batRuns;
          runsCrossedCount = batRuns;
          lab = '' + batRuns;
          cls = batRuns === 4 ? 'f' : batRuns === 6 ? 's' : '';
        }

        // Apply batter stats
        if (batterFaced) {
          bt.b += 1;
          if (batRuns === 0 && !ex) bt.dots += 1;
        }
        bt.r += batRuns;
        if (batRuns === 4 && (!ex || (ex === 'nb' && nbType === 'bat'))) {
          bt.f += 1;
          bw.f += 1;
        }
        if (batRuns === 6 && (!ex || (ex === 'nb' && nbType === 'bat'))) {
          bt.s += 1;
          bw.s += 1;
        }

        // Apply bowler & innings totals
        bw.r += bowlerRuns;
        I.r += totalRuns;
        if (legalBall) {
          I.b += 1;
          I.ol += 1;
          bw.b += 1;
          ovObj.legalBalls += 1;
          if (bowlerRuns === 0 && totalRuns === 0) {
            bw.dots += 1;
          }
        }
        I.orun += bowlerRuns;
        ovObj.runs += totalRuns;
        ovObj.bowlerRuns += bowlerRuns;

        // Update partnership
        if (curPart && curPart.active) {
          curPart.runs += totalRuns;
          if (legalBall) curPart.balls += 1;
          if (I.st === curPart.p1) {
            curPart.p1Runs += batRuns;
            if (batterFaced) curPart.p1Balls += 1;
          } else if (I.st === curPart.p2) {
            curPart.p2Runs += batRuns;
            if (batterFaced) curPart.p2Balls += 1;
          }
          curPart.exRuns += (totalRuns - batRuns);
        }

        // Handle Free Hit state transitions
        if (ex === 'nb' && rules.freeHit) {
          I.freeHit = true;
        } else if (legalBall) {
          I.freeHit = false;
        }
        // Note: on Wide or Non-Delivery wicket, I.freeHit persists unchanged!

        // Handle Wicket (including combined Extra + Wicket!)
        let outPlayer = -1;
        if (wicket) {
          const isNS = wicket.out === 'ns' && I.ns >= 0;
          outPlayer = isNS ? I.ns : I.st;
          I.w += 1;
          ovObj.wkts += 1;
          if (BOWLER_WICKETS.has(wicket.how)) {
            bw.w += 1;
          }
          const outBt = ensureBatter(outPlayer);
          outBt.out = true;
          outBt.rh = false;
          outBt.o = formatDismissal(S, I.bowl, I.bw, wicket);

          const ovStrNow = formatOvers(I.b, bpo);
          const pName = playerName(S, I.bat, outPlayer);
          I.fow.push(`${I.r}-${I.w} (${pName}, ${ovStrNow})`);
          I.fowList.push({
            score: I.r,
            wkt: I.w,
            player: outPlayer,
            name: pName,
            overs: ovStrNow,
            balls: I.b
          });

          if (isNS) I.ns = -1;
          else I.st = -1;

          // Update chip label to show Wicket cleanly
          if (ex) {
            lab = lab + '+W';
          } else if (!isNonDelivery) {
            lab = 'W' + (batRuns ? '+' + batRuns : '');
          }
          cls = 'w';
          closePartnership();
        }

        // Strike rotation after ball
        if (wicket) {
          if (wicket.how === 'run out' || wicket.how === 'mankad') {
            if (wicket.newEnd === 'st' || wicket.newEnd === 'ns') {
              // Ensure empty (-1) slot is at wicket.newEnd, survivor at the other end
              const survivor = I.st >= 0 ? I.st : I.ns;
              if (wicket.newEnd === 'st') {
                I.st = -1;
                I.ns = survivor;
              } else {
                I.st = survivor;
                I.ns = -1;
              }
            } else if (runsCrossedCount % 2 === 1 && !isNonDelivery) {
              const tmp = I.st; I.st = I.ns; I.ns = tmp;
            }
          } else if (wicket.how === 'caught' || wicket.how === 'bowled' || wicket.how === 'lbw' || wicket.how === 'stumped' || wicket.how === 'hit wicket') {
            // ICC Law 18.11 (2022+): New batter takes strike (so -1 stays at st)
            if (I.st >= 0 && I.ns < 0) {
              // Only happens if somehow ns was out
            }
          }
        } else {
          // No wicket: odd runs swap strike (only if two batters are on crease)
          if (runsCrossedCount % 2 === 1 && I.st >= 0 && I.ns >= 0) {
            const tmp = I.st; I.st = I.ns; I.ns = tmp;
          }
        }

        // If lastMan mode and only 1 batter remains, keep them on strike
        if (rules.lastMan && I.st < 0 && I.ns >= 0 && getAvailableBatters(S, I).length === 0) {
          I.st = I.ns; I.ns = -1;
        }

        const overNum = ovObj.num;
        const ballInOver = ovObj.legalBalls;
        const overStr = `${overNum - 1}.${ballInOver}`;

        const ballRec = {
          eventIdx: evIdx,
          overNum,
          ballInOver,
          overStr,
          striker: ev.striker !== undefined ? ev.striker : (outPlayer >= 0 && wicket.out !== 'ns' ? outPlayer : I.st),
          nonStriker: ev.nonStriker !== undefined ? ev.nonStriker : I.ns,
          bowler: I.bw,
          label: lab,
          cls,
          ex,
          nbType,
          batRuns,
          exRuns,
          totalRuns,
          bowlerRuns,
          legalBall,
          freeHit: wasFreeHit,
          wicket: wicket ? Object.assign({}, wicket, { outPlayer }) : null,
          shot: ev.shot || null,
          cumRuns: I.r,
          cumWkts: I.w,
          ts: ev.ts || 0
        };
        ballRec.commentary = buildCommentary(S, I, Object.assign({}, ev, {
          striker: ballRec.striker,
          bowler: ballRec.bowler,
          outPlayer
        }), lab, overStr);

        I.balls.push(ballRec);
        ovObj.balls.push(ballRec);
        ovObj.cumRuns = I.r;
        ovObj.cumWkts = I.w;
        I.ovr.push([lab, cls]);

        // End of over check
        if (legalBall && I.ol >= bpo) {
          // Maiden over only if 0 bowler runs AND a single bowler bowled the full over
          if (I.orun === 0 && ovObj.bowlers.length === 1) {
            bw.m += 1;
            ovObj.maiden = true;
          }
          I.overs.push(ovObj);
          curOver = null;

          // Over-end strike swap (only if not lastMan solo)
          if (I.st >= 0 && I.ns >= 0) {
            const tmp = I.st; I.st = I.ns; I.ns = tmp;
          } else if (I.st < 0 && I.ns >= 0) {
            if (!(rules.lastMan && getAvailableBatters(S, I).length === 0)) {
              const tmp = I.st; I.st = I.ns; I.ns = tmp;
            }
          } else if (I.st >= 0 && I.ns < 0 && !rules.lastMan) {
            const tmp = I.st; I.st = I.ns; I.ns = tmp;
          }

          I.lb = I.bw;
          I.bw = -1;
          I.ol = 0;
          I.orun = 0;
          I.ovr = [];
        }

        checkAutoEnd();
      }
    }

    // Keep partial over visible in I.overs if it has balls (for charts/history)
    if (curOver && curOver.balls.length > 0) {
      curOver.inProgress = true;
      I.overs.push(curOver);
    }

    // If innings done, mark active partnership closed
    if (I.done) {
      closePartnership();
    }
  }

  /**
   * Returns list of [name, index, isRetiredHurt] for batters who can come to the crease.
   */
  function getAvailableBatters(S, I) {
    const team = S.pl[I.bat] || [];
    const out = [];
    for (let i = 0; i < team.length; i++) {
      if (i === I.st || i === I.ns) continue;
      const st = I.bs[i];
      if (!st) {
        out.push({ name: team[i], idx: i, rh: false });
      } else if (st.rh && !st.out) {
        out.push({ name: team[i], idx: i, rh: true });
      }
    }
    return out;
  }

  /**
   * Recomputes all innings and overall match status (`live`, `brk`, `done`).
   */
  function recomputeMatch(S) {
    migrateMatch(S);
    if (S.st === 'setup' || !S.inn.length) return S;

    for (let i = 0; i < S.inn.length; i++) {
      recomputeInnings(S, i);
    }

    if (S.cur >= S.inn.length) S.cur = S.inn.length - 1;
    const I = S.inn[S.cur];

    if (S.resultOverride) {
      S.st = 'done';
      if (I) I.done = true;
      return S;
    }

    if (I && I.done) {
      if (S.cur % 2 === 0) {
        // 1st innings (or 1st innings of a Super Over) ended -> Innings Break
        S.st = 'brk';
      } else {
        // 2nd innings (or 2nd innings of a Super Over) ended -> Match Done
        S.st = 'done';
      }
    } else {
      S.st = 'live';
    }
    return S;
  }

  function startMatch(S) {
    migrateMatch(S);
    const bt = S.ch === 'bat' ? S.toss : 1 - S.toss;
    S.inn = [createInnings(bt)];
    S.cur = 0;
    S.st = 'live';
    S.resultOverride = null;
    recomputeMatch(S);
    return S;
  }

  function startSecondInnings(S) {
    const prev = S.inn[S.cur];
    if (!prev) return S;
    const isSO = !!prev.isSuperOver;
    const nextInn = createInnings(prev.bowl, {
      isSuperOver: isSO,
      maxOvers: isSO ? 1 : 0,
      target: prev.r + 1
    });
    S.inn.push(nextInn);
    S.cur = S.inn.length - 1;
    S.st = 'live';
    recomputeMatch(S);
    return S;
  }

  function startSuperOver(S) {
    if (!S.inn || S.inn.length < 2) return S;
    // Per ICC rules, team that batted SECOND in previous stage bats FIRST in Super Over
    const prevSecond = S.inn[S.inn.length - 1];
    const soInn1 = createInnings(prevSecond.bat, { isSuperOver: true, maxOvers: 1 });
    S.inn.push(soInn1);
    S.cur = S.inn.length - 1;
    S.st = 'live';
    S.resultOverride = null;
    recomputeMatch(S);
    return S;
  }

  function pushEvent(S, ev) {
    const I = S.inn[S.cur];
    if (!I) return null;
    if (ev.type === 'ball') {
      ev.id = 'b_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
      ev.ts = Date.now();
      ev.striker = I.st;
      ev.nonStriker = I.ns;
      ev.bowler = I.bw;
    }
    I.events.push(ev);
    recomputeMatch(S);
    return I.balls.length ? I.balls[I.balls.length - 1] : null;
  }

  /**
   * Unlimited event-sourced Undo — works across the entire match, even crossing innings breaks!
   */
  function undoEvent(S) {
    if (S.st === 'setup' || !S.inn.length) return false;

    // If match was ended by resultOverride (abandoned/no result), undo that first
    if (S.resultOverride) {
      S.resultOverride = null;
      const I = S.inn[S.cur];
      if (I && I.events.length && I.events[I.events.length - 1].type === 'end_innings') {
        I.events.pop();
      }
      recomputeMatch(S);
      return true;
    }

    const I = S.inn[S.cur];
    if (I && I.events && I.events.length > 0) {
      I.events.pop();
      recomputeMatch(S);
      return true;
    }

    // If current innings has 0 events and there is a previous innings, step back to previous innings!
    if (S.cur > 0) {
      S.inn.pop();
      S.cur = S.inn.length - 1;
      const prev = S.inn[S.cur];
      if (prev && prev.events && prev.events.length > 0) {
        // Also undo the final ball/end_innings of previous innings? No: land cleanly at innings break first,
        // or if already at brk, user clicks undo again to undo last ball of prev innings.
        recomputeMatch(S);
        return true;
      }
    }
    return false;
  }

  /**
   * Edit any previously recorded ball event in an innings and recompute the entire match.
   */
  function editBallEvent(S, innIdx, eventIdx, patch) {
    const I = S.inn[innIdx];
    if (!I || !I.events[eventIdx] || I.events[eventIdx].type !== 'ball') return false;
    const ev = I.events[eventIdx];
    Object.assign(ev, patch);
    recomputeMatch(S);
    return true;
  }

  function deleteBallEvent(S, innIdx, eventIdx) {
    const I = S.inn[innIdx];
    if (!I || !I.events[eventIdx]) return false;
    I.events.splice(eventIdx, 1);
    recomputeMatch(S);
    return true;
  }

  /**
   * Apply DLS / Revised Overs / Revised Target.
   */
  function applyDLS(S, opts) {
    const I = S.inn[S.cur];
    if (!I) return S;
    if (opts.overs && opts.overs > 0) {
      if (S.cur === 0) {
        S.ov = opts.overs;
      }
      I.maxOvers = opts.overs;
    }
    if (opts.target !== undefined && opts.target !== null && opts.target > 0 && S.cur % 2 === 1) {
      I.target = opts.target;
    }
    recomputeMatch(S);
    return S;
  }

  function isMatchTied(S) {
    if (S.st !== 'done' || S.resultOverride) return false;
    if (S.inn.length < 2 || S.inn.length % 2 !== 0) return false;
    const a = S.inn[S.inn.length - 2];
    const b = S.inn[S.inn.length - 1];
    const target = getTarget(S, S.inn.length - 1);
    return b.r === (target - 1);
  }

  function getMatchResult(S) {
    if (S.resultOverride && S.resultOverride.text) return S.resultOverride.text;
    if (!S.inn || S.inn.length < 2) return '';
    // Check latest completed pair (supports Super Over!)
    const lastIdx = S.inn.length - 1;
    if (lastIdx % 2 === 0) return '';
    const a = S.inn[lastIdx - 1];
    const b = S.inn[lastIdx];
    const target = getTarget(S, lastIdx);
    const maxW = maxWicketsForInnings(S, b);
    const isSO = !!b.isSuperOver;
    const dlsNote = (b.target && b.target !== a.r + 1) ? ' (DLS)' : '';

    if (b.r >= target) {
      const remW = Math.max(1, maxW - b.w);
      return isSO
        ? `${S.tn[b.bat]} সুপার ওভারে জিতেছে`
        : `${S.tn[b.bat]} ${remW} উইকেটে জিতেছে${dlsNote}`;
    }
    if (b.r < target - 1) {
      const diff = (target - 1) - b.r;
      return isSO
        ? `${S.tn[a.bat]} সুপার ওভারে জিতেছে`
        : `${S.tn[a.bat]} ${diff} রানে জিতেছে${dlsNote}`;
    }
    return isSO ? 'সুপার ওভার টাই!' : 'ম্যাচ টাই';
  }

  function getCurrentRunRate(S, I) {
    const bpo = ballsPerOver(S);
    return I && I.b > 0 ? (I.r * bpo / I.b) : 0;
  }

  function getProjectedScore(S, I) {
    if (!I || I.b <= 0) return null;
    const bpo = ballsPerOver(S);
    const maxOv = inningsMaxOvers(S, I);
    const crr = I.r * bpo / I.b;
    const remOv = Math.max(0, (maxOv * bpo - I.b) / bpo);
    return {
      atCRR: Math.round(I.r + crr * remOv),
      at8: Math.round(I.r + 8 * remOv),
      at10: Math.round(I.r + 10 * remOv),
      at12: Math.round(I.r + 12 * remOv)
    };
  }

  function getLastNOversStats(S, I, nOvers) {
    const n = nOvers || 5;
    if (!I || !I.balls || !I.balls.length) return null;
    const bpo = ballsPerOver(S);
    const maxLegal = n * bpo;
    let legal = 0, runs = 0, wkts = 0;
    for (let i = I.balls.length - 1; i >= 0 && legal < maxLegal; i--) {
      const bl = I.balls[i];
      runs += bl.totalRuns;
      if (bl.wicket) wkts += 1;
      if (bl.legalBall) legal += 1;
    }
    return {
      overs: formatOvers(legal, bpo),
      runs,
      wkts,
      rr: legal > 0 ? (runs * bpo / legal).toFixed(2) : '0.00'
    };
  }

  function getCurrentPartnership(I) {
    if (!I || !I.partnerships || !I.partnerships.length) return null;
    const last = I.partnerships[I.partnerships.length - 1];
    return last && last.active ? last : null;
  }

  /**
   * CricHeroes-style MVP / Player of the Match calculator across all innings.
   */
  function computeMVP(S) {
    if (!S || !S.inn || !S.inn.length) return [];
    const bpo = ballsPerOver(S);
    const map = {};
    const entry = (t, i) => {
      const k = t + ':' + i;
      if (!map[k]) {
        map[k] = {
          team: t,
          idx: i,
          name: playerName(S, t, i),
          teamName: S.tn[t],
          batPts: 0,
          bowlPts: 0,
          fieldPts: 0,
          total: 0,
          summary: []
        };
      }
      return map[k];
    };

    // Only score regular innings (0 and 1) plus super overs if present
    S.inn.forEach((I) => {
      // Batting points
      Object.keys(I.bs).forEach((k) => {
        const i = +k;
        const b = I.bs[k];
        if (!b || (b.b === 0 && b.r === 0 && !b.out)) return;
        const e = entry(I.bat, i);
        let pts = b.r + b.f * 1 + b.s * 2;
        if (b.r >= 100) pts += 30;
        else if (b.r >= 50) pts += 15;
        else if (b.r >= 25) pts += 8;
        if (b.r === 0 && b.out) pts -= 2;
        if (b.b >= 10) {
          const sr = b.r * 100 / b.b;
          if (sr >= 150) pts += 4;
          else if (sr >= 120) pts += 2;
          else if (sr < 70) pts -= 2;
        }
        e.batPts += pts;
        e.summary.push(`${b.r}(${b.b})${b.out ? '' : '*'}`);
      });

      // Bowling points
      Object.keys(I.bo).forEach((k) => {
        const i = +k;
        const bo = I.bo[k];
        if (!bo || bo.b === 0) return;
        const e = entry(I.bowl, i);
        let pts = bo.w * 20 + (bo.dots || 0) * 1 + (bo.m || 0) * 12;
        if (bo.w >= 5) pts += 20;
        else if (bo.w >= 3) pts += 10;
        if (bo.b >= bpo) {
          const eco = bo.r * bpo / bo.b;
          if (eco <= 5) pts += 6;
          else if (eco <= 7) pts += 3;
          else if (eco >= 11) pts -= 3;
        }
        e.bowlPts += pts;
        e.summary.push(`${bo.w}/${bo.r} (${formatOvers(bo.b, bpo)})`);
      });

      // Fielding points from ball log
      (I.balls || []).forEach((bl) => {
        if (!bl.wicket || bl.wicket.fielder === undefined || bl.wicket.fielder < 0) return;
        const e = entry(I.bowl, bl.wicket.fielder);
        if (bl.wicket.how === 'caught') e.fieldPts += 8;
        else if (bl.wicket.how === 'stumped') e.fieldPts += 10;
        else if (bl.wicket.how === 'run out') e.fieldPts += 8;
      });
    });

    const list = Object.values(map).map((e) => {
      e.total = Math.round((e.batPts + e.bowlPts + e.fieldPts) * 10) / 10;
      return e;
    });
    list.sort((a, b) => b.total - a.total);
    return list;
  }

  return {
    DEFAULT_RULES,
    DISMISSAL_LABELS,
    FREE_HIT_ALLOWED,
    BOWLER_WICKETS,
    NON_DELIVERY_WICKETS,
    WAGON_ZONES,
    defaultNames,
    getRules,
    ballsPerOver,
    formatOvers,
    maxBowlerOvers,
    maxWicketsForInnings,
    inningsMaxOvers,
    getTarget,
    createMatch,
    createInnings,
    playerName,
    formatDismissal,
    zoneNameForAngle,
    migrateMatch,
    recomputeInnings,
    recomputeMatch,
    startMatch,
    startSecondInnings,
    startSuperOver,
    pushEvent,
    undoEvent,
    editBallEvent,
    deleteBallEvent,
    applyDLS,
    isMatchTied,
    getMatchResult,
    getCurrentRunRate,
    getProjectedScore,
    getLastNOversStats,
    getCurrentPartnership,
    getAvailableBatters,
    computeMVP
  };
});
