import { derive, oversText, effectiveTotal } from "./engine.js";
import { NPL_TEAMS } from "./presets.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const KEY = "field_scorer_v1";

const T = {
  bn: { title: "ফিল্ড স্কোরার", newMatch: "নতুন ম্যাচ", team1: "টিম ১", team2: "টিম ২",
    overs: "মোট ওভার", tossWon: "টস জিতেছে", decision: "সিদ্ধান্ত", bat: "ব্যাটিং", bowl: "বোলিং",
    playingXI: "প্লেয়িং XI বাছাই", start: "ম্যাচ শুরু করুন", custom: "নিজের টিম লিখুন",
    customNote: "প্রতি লাইনে একজন প্লেয়ার। প্রথম লাইনে টিমের নাম।",
    batting: "ব্যাটিং", innings: "ইনিংস", crr: "CRR", target: "টার্গেট", need: "দরকার",
    runs: "রান", balls: "বলে", rrr: "RRR", freeHit: "FREE HIT",
    batter: "ব্যাটসম্যান", bowler: "বোলার", thisOver: "এই ওভার", noBallYet: "এই ওভারে এখনো বল হয়নি",
    scoring: "স্কোরিং", scorecard: "স্কোরকার্ড", undo: "Undo", menu: "মেনু",
    pickBatter: "নতুন ব্যাটসম্যান বাছাই করুন", pickBowler: "নতুন বোলার বাছাই করুন",
    openers: "ওপেনার বাছাই করুন", striker: "স্ট্রাইকার", nonStriker: "নন-স্ট্রাইকার",
    wicket: "উইকেট", confirmOut: "আউট নিশ্চিত করুন", whoOut: "কে আউট?", fielder: "ফিল্ডার",
    runsCompleted: "আউটের আগে দৌড়ানো রান",
    wideQ: "ওয়াইড: অতিরিক্ত কত রান দৌড়েছে?", noballQ: "নো-বল: ব্যাট থেকে কত রান?",
    byeQ: "বাই: কত রান?", legbyeQ: "লেগ-বাই: কত রান?",
    extraNote: "অটোমেটিক ১ এক্সট্রা রান যোগ হবে, বল গণনা হবে না।",
    inningsBreak: "ইনিংস শেষ", startNext: "পরের ইনিংস শুরু করুন",
    superOver: "সুপার ওভার শুরু করুন", matchDone: "ম্যাচ শেষ",
    copySummary: "স্কোর সামারি কপি", copied: "কপি হয়েছে",
    retireHurt: "রিটায়ার্ড হার্ট", penalty: "পেনাল্টি রান (+৫ ব্যাটিং টিমকে)",
    endInnings: "ইনিংস শেষ করুন", newMatchBtn: "নতুন ম্যাচ শুরু (বর্তমান মুছে যাবে)",
    extras: "এক্সট্রা", total: "মোট", yetToBat: "ব্যাট করেনি", fow: "উইকেট পতন",
    notOut: "নট আউট", retiredHurt: "রিটায়ার্ড হার্ট", close: "বন্ধ করুন",
    swapEnds: "⇄ স্ট্রাইক বদল", changeBowler: "বোলার বদল", deadBall: "ডেড বল",
    ballType: "বলের ধরন", legalBall: "সাধারণ বল",
    newBatterEnd: "নতুন ব্যাটসম্যান কোন প্রান্তে যাবে?", onStrike: "স্ট্রাইকে", nonStrike: "নন-স্ট্রাইকে",
    editLast: "শেষ বল সংশোধন", commentary: "বল-বাই-বল", projected: "প্রজেক্টেড",
    captain: "ক্যাপ্টেন", keeper: "উইকেটকিপার", bowlerLimit: "বোলার প্রতি সর্বোচ্চ ওভার",
    playersPerSide: "প্রতি টিমে প্লেয়ার", partnership: "পার্টনারশিপ", manhattan: "ওভারপ্রতি রান",
    overDone: "ওভার শেষ", customTeams: "নিজের টিম লিখুন", presetTeams: "NPL প্রিসেট টিম",
    xiCount: (n) => `${n}/11 জন বাছাই হয়েছে`,
    needXI: "দুই টিমেই ১১ জন করে বাছাই করুন",
  },
  en: { title: "Field Scorer", newMatch: "New match", team1: "Team 1", team2: "Team 2",
    overs: "Total overs", tossWon: "Toss won by", decision: "Decision", bat: "Bat", bowl: "Bowl",
    playingXI: "Select Playing XI", start: "Start match", custom: "Write your own teams",
    customNote: "One player per line. Team name on the first line.",
    batting: "batting", innings: "Innings", crr: "CRR", target: "Target", need: "need",
    runs: "runs", balls: "balls", rrr: "RRR", freeHit: "FREE HIT",
    batter: "Batter", bowler: "Bowler", thisOver: "This over", noBallYet: "No ball yet this over",
    scoring: "Scoring", scorecard: "Scorecard", undo: "Undo", menu: "Menu",
    pickBatter: "Select new batter", pickBowler: "Select new bowler",
    openers: "Select openers", striker: "Striker", nonStriker: "Non-striker",
    wicket: "Wicket", confirmOut: "Confirm out", whoOut: "Who is out?", fielder: "Fielder",
    runsCompleted: "Runs completed before out",
    wideQ: "Wide: how many extra runs run?", noballQ: "No-ball: runs off the bat?",
    byeQ: "Bye: how many runs?", legbyeQ: "Leg-bye: how many runs?",
    extraNote: "1 extra run is added automatically; ball does not count.",
    inningsBreak: "Innings complete", startNext: "Start next innings",
    superOver: "Start super over", matchDone: "Match complete",
    copySummary: "Copy score summary", copied: "Copied",
    retireHurt: "Retired hurt", penalty: "Penalty runs (+5 to batting team)",
    endInnings: "End innings", newMatchBtn: "Start new match (erases current)",
    extras: "Extras", total: "Total", yetToBat: "Yet to bat", fow: "Fall of wickets",
    notOut: "not out", retiredHurt: "retired hurt", close: "Close",
    swapEnds: "⇄ Swap strike", changeBowler: "Change bowler", deadBall: "Dead ball",
    ballType: "Ball type", legalBall: "Legal ball",
    newBatterEnd: "New batter goes to which end?", onStrike: "On strike", nonStrike: "Non-striker",
    editLast: "Correct last ball", commentary: "Ball by ball", projected: "Projected",
    captain: "Captain", keeper: "Wicketkeeper", bowlerLimit: "Max overs per bowler",
    playersPerSide: "Players per side", partnership: "Partnership", manhattan: "Runs per over",
    overDone: "Over complete", customTeams: "Write your own teams", presetTeams: "NPL preset teams",
    xiCount: (n) => `${n}/11 selected`,
    needXI: "Select 11 players for each team",
  },
};

let lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("field_scorer_lang") || "bn";
const t = () => T[lang];

// ---- persistent state: config + event log only ----
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
let config = saved?.config || null;
let events = saved?.events || [];
let tab = "scoring";
// setup draft
let draft = { t1: 1, t2: 2, overs: 16, toss: 0, decision: "bat", custom: false,
  xi: [new Set(), new Set()], customText: ["টিম A\n", "টিম B\n"],
  captain: [null, null], keeper: [null, null], bowlerLimit: 4, xiSize: 11 };
function resetDraftXI() {
  draft.xi = [draft.t1, draft.t2].map((ti) =>
    new Set(NPL_TEAMS[ti].players.slice(0, draft.xiSize).map((_, i) => i)));
  draft.captain = [draft.t1, draft.t2].map((ti) =>
    NPL_TEAMS[ti].players.findIndex((pl) => pl.pid === NPL_TEAMS[ti].captainPid));
  draft.keeper = [0, 0];
}
resetDraftXI();

function save() { localStorage.setItem(KEY, JSON.stringify({ config, events })); }
function state() { return config ? derive(config, events) : null; }
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toast.x); toast.x = setTimeout(() => (el.hidden = true), 2200);
}
function push(ev) {
  try {
    const before = config && events.length ? derive(config, events) : null;
    const after = derive(config, [...events, ev]); // validate before committing
    events.push(ev); save(); render();
    if (before && ev.type === "ball") {
      const bInn = before.innings[before.innings.length - 1];
      const aInn = after.innings[after.innings.length - 1];
      const L = t();
      // batter milestones
      for (const [id, c] of Object.entries(aInn.batters)) {
        const prev = bInn.batters[id]?.runs ?? 0;
        for (const m of [50, 100, 150]) {
          if (prev < m && c.runs >= m)
            toast(`🎉 ${playerName(after, aInn.battingTeam, id)} ${m}! (${c.runs}/${c.balls})`);
        }
      }
      // team milestones
      const bt2 = effectiveTotal(before, bInn), at2 = effectiveTotal(after, aInn);
      for (const m of [50, 100, 150, 200]) {
        if (bt2 < m && at2 >= m) toast(`🎉 ${teamOf(after, aInn.battingTeam).short} ${m} ${L.runs}!`);
      }
      // over summary
      if (aInn.legalBalls > 0 && aInn.legalBalls % 6 === 0 &&
          Math.floor(bInn.legalBalls / 6) < Math.floor(aInn.legalBalls / 6)) {
        toast(`${L.overDone}: ${oversText(aInn.legalBalls)} ${lang === "bn" ? "ওভার" : "ov"} — ${at2}/${aInn.wickets}`);
      }
    }
  } catch (e) { toast(e.message.replace(/^event \d+ \([^)]+\): /, "")); }
}
function undo() {
  if (!events.length) return;
  events.pop(); save(); render();
}

// ---- sheets ----
function sheet(title, bodyHtml) {
  $("#sheet").innerHTML = `<h3>${esc(title)}</h3>${bodyHtml}`;
  $("#sheet-wrap").hidden = false;
}
function closeSheet() { $("#sheet-wrap").hidden = true; }
$("#sheet-wrap").addEventListener("click", (e) => {
  if (e.target.id === "sheet-wrap") closeSheet();
});

const teamOf = (s, idx) => s.config.teams[idx];
const playerName = (s, teamIdx, id) =>
  teamOf(s, teamIdx).players.find((p) => p.id === id)?.name || id;
const pidOf = (s, teamIdx, id) =>
  teamOf(s, teamIdx).players.find((p) => p.id === id)?.pid || "";
const roleMark = (s, teamIdx, id) => {
  const tm = teamOf(s, teamIdx);
  return (tm.captainId === id ? " (C)" : "") + (tm.keeperId === id ? " (WK)" : "");
};

// ---- setup screen ----
function setupHtml() {
  const d = draft, L = t();
  const teamSeg = (which, val) => `<div class="seg">${NPL_TEAMS.map((tm, i) =>
    `<button class="${val === i ? "on" : ""}" data-a="draft-team" data-w="${which}" data-v="${i}">${esc(tm.short)}</button>`).join("")}</div>`;
  const xiBlock = (which, ti) => {
    const tm = NPL_TEAMS[ti];
    const sel = (kind, val) => `<select data-f="${kind}${which}">${tm.players.map((pl, i) =>
      `<option value="${i}" ${val === i ? "selected" : ""}>${esc(pl.name)}${pl.pid ? " " + pl.pid : ""}</option>`).join("")}</select>`;
    return `<h2>${esc(tm.name)} — ${L.playingXI}</h2><div class="note">${d.xi[which].size}/${d.xiSize}</div>
    <label>${L.captain} (C)</label>${sel("captain", d.captain[which])}
    <label>${L.keeper} (WK)</label>${sel("keeper", d.keeper[which])}
    <div class="xi-grid">${tm.players.map((pl, i) =>
      `<button class="${d.xi[which].has(i) ? "on" : ""}" data-a="draft-xi" data-w="${which}" data-v="${i}">${d.xi[which].has(i) ? "✓ " : ""}${esc(pl.name)}${pl.pid ? `<small>${pl.pid}</small>` : ""}</button>`).join("")}</div>`;
  };
  return `<div class="topbar"><b>🏏 ${L.title}</b>
    <button data-a="lang">${lang === "bn" ? "EN" : "বাং"}</button></div>
  <div class="pad"><h1>${L.newMatch}</h1>
    <div class="seg">
      <button class="${!d.custom ? "on" : ""}" data-a="draft-custom" data-v="0">${L.presetTeams}</button>
      <button class="${d.custom ? "on" : ""}" data-a="draft-custom" data-v="1">${L.customTeams}</button></div>
    ${d.custom ? `
    <label>${L.team1}</label><textarea data-f="custom0" rows="8">${esc(d.customText[0])}</textarea>
    <label>${L.team2}</label><textarea data-f="custom1" rows="8">${esc(d.customText[1])}</textarea>
    <p class="note">${L.customNote}</p>` : `
    <label>${L.team1}</label>${teamSeg(0, d.t1)}
    <label>${L.team2}</label>${teamSeg(1, d.t2)}`}
    <label>${L.overs}</label>
    <div class="seg">${[10, 16, 20].map((o) =>
      `<button class="${d.overs === o ? "on" : ""}" data-a="draft-overs" data-v="${o}">${o}</button>`).join("")}
      <input type="number" min="1" max="50" value="${d.overs}" data-f="overs" style="flex:1"></div>
    <label>${L.tossWon}</label>
    <div class="seg">${[0, 1].map((i) =>
      `<button class="${d.toss === i ? "on" : ""}" data-a="draft-toss" data-v="${i}">${esc(NPL_TEAMS[i === 0 ? d.t1 : d.t2].short)}</button>`).join("")}</div>
    <label>${L.decision}</label>
    <div class="seg">
      <button class="${d.decision === "bat" ? "on" : ""}" data-a="draft-dec" data-v="bat">${L.bat}</button>
      <button class="${d.decision === "bowl" ? "on" : ""}" data-a="draft-dec" data-v="bowl">${L.bowl}</button></div>
    <label>${L.playersPerSide}</label>
    <div class="seg">${[8, 11, 15].map((n) =>
      `<button class="${d.xiSize === n ? "on" : ""}" data-a="draft-xisize" data-v="${n}">${n}</button>`).join("")}</div>
    <label>${L.bowlerLimit}</label>
    <div class="seg">${[2, 3, 4, 5].map((n) =>
      `<button class="${d.bowlerLimit === n ? "on" : ""}" data-a="draft-blimit" data-v="${n}">${n}</button>`).join("")}</div>
    ${d.custom ? "" : xiBlock(0, d.t1) + xiBlock(1, d.t2)}
    <button class="go" data-a="start">${L.start}</button>
  </div>`;
}

function startMatch() {
  const d = draft;
  let teams;
  if (d.custom) {
    const parse = (txt, id) => {
      const lines = txt.split("\n").map((x) => x.trim()).filter(Boolean);
      return { id, name: lines[0] || id, short: (lines[0] || id).toUpperCase(),
        colors: { primary: id === "custom-a" ? "#1f5a39" : "#4b1d8f", accent: "#e3c26b" },
        players: lines.slice(1).map((name, i) => ({ id: `${id}-${i}`, name, pid: "" })) };
    };
    teams = [parse(d.customText[0], "custom-a"), parse(d.customText[1], "custom-b")];
    if (teams.some((tm) => tm.players.length < 5)) return toast(t().needXI);
    teams.forEach((tm) => { tm.captainId = tm.players[0].id; tm.keeperId = tm.players[1]?.id; });
  } else {
    if (d.xi[0].size !== d.xiSize || d.xi[1].size !== d.xiSize) return toast(t().needXI);
    const mkTeam = (which, ti) => {
      const tm = NPL_TEAMS[ti];
      const players = [...d.xi[which]].sort((a, b) => a - b).map((i) => ({
        id: `${tm.id}-${i}`, name: tm.players[i].name, pid: tm.players[i].pid }));
      return { id: tm.id, name: tm.name, short: tm.short, colors: tm.colors, players,
        captainId: `${tm.id}-${d.captain[which]}`, keeperId: `${tm.id}-${d.keeper[which]}` };
    };
    teams = [mkTeam(0, d.t1), mkTeam(1, d.t2)];
  }
  const battingFirst = d.decision === "bat" ? d.toss : 1 - d.toss;
  config = { teams, overs: d.overs, battingFirst, maxOversPerBowler: d.bowlerLimit };
  events = []; tab = "scoring"; save(); render();
}

// ---- scoring screen ----
function chipClass(label) {
  if (label.includes("W")) return "w";
  if (label === "4") return "f";
  if (label === "6") return "s";
  if (/^(Wd|Nb|B|Lb)/.test(label)) return "x";
  return "";
}

function scoringHtml(s) {
  const L = t();
  const inn = s.innings[s.innings.length - 1];
  const batTeam = teamOf(s, inn.battingTeam);
  const accent = batTeam.colors?.primary || "#e3c26b";
  const total = effectiveTotal(s, inn);
  const crr = inn.legalBalls ? (total * 6 / inn.legalBalls).toFixed(2) : "0.00";
  let chase = "";
  if (s.innings.length >= 2 && !inn.complete) {
    const target = s.revisedTarget ?? effectiveTotal(s, s.innings[0]) + 1;
    const need = target - total;
    const ballsLeft = (inn.superOver ? 6 : s.config.overs * 6) - inn.legalBalls;
    if (need > 0) chase = `<div class="chase">${L.target} ${target}: ${L.need} ${need} ${L.runs}, ${ballsLeft} ${L.balls}. ${L.rrr} ${ballsLeft ? (need * 6 / ballsLeft).toFixed(2) : "-"}</div>`;
  }
  const batterRow = (id, onStrike) => {
    if (!id) return `<div class="row"><span class="nm">—</span></div>`;
    const c = inn.batters[id];
    return `<div class="row ${onStrike ? "on" : ""}"><span class="nm">${onStrike ? "● " : ""}${esc(playerName(s, inn.battingTeam, id))}${roleMark(s, inn.battingTeam, id)}${pidOf(s, inn.battingTeam, id) ? ` <small style="color:var(--gold)">${pidOf(s, inn.battingTeam, id)}</small>` : ""}</span>
      <span class="num"><b>${c.runs}</b></span><span class="num">${c.balls}</span>
      <span class="num">${c.fours}</span><span class="num">${c.sixes}</span></div>`;
  };
  const bowlerCard = inn.bowlerId ? inn.bowlers[inn.bowlerId] : null;
  const keypad = `
    ${[0,1,2,3].map((v) => `<button data-a="run" data-v="${v}">${v}</button>`).join("")}
    <button class="f" data-a="run" data-v="4">4</button>
    <button data-a="run" data-v="5">5</button>
    <button class="s" data-a="run" data-v="6">6</button>
    <button data-a="run" data-v="7">7</button>
    <button class="x" data-a="extra" data-v="wide">WD</button>
    <button class="x" data-a="extra" data-v="noball">NB</button>
    <button class="x" data-a="extra" data-v="bye">B</button>
    <button class="x" data-a="extra" data-v="legbye">LB</button>
    <button class="w" data-a="wicket">W</button>
    <button class="u" data-a="undo">↶ ${L.undo}</button>`;
  return `<div class="topbar"><b>🏏 ${L.title}</b>
      <button data-a="lang">${lang === "bn" ? "EN" : "বাং"}</button>
      <button data-a="menu">⚙ ${L.menu}</button></div>
    <div class="score-head" style="--accent:${accent}">
      <div class="team">${esc(batTeam.name)} · ${L.innings} ${s.innings.length}${inn.freeHit ? `<span class="freehit">${L.freeHit}</span>` : ""}</div>
      <div class="big">${total}<i>/${inn.wickets}</i></div>
      <div class="meta"><span><b>${oversText(inn.legalBalls)}</b>/${inn.superOver ? 1 : s.config.overs} ${lang === "bn" ? "ওভার" : "ov"}</span>
      <span>${L.crr} <b>${crr}</b></span>
      ${inn.legalBalls >= 6 && !inn.complete ? `<span>${L.projected} <b>${Math.round(total + (total / inn.legalBalls) * ((inn.superOver ? 6 : s.config.overs * 6) - inn.legalBalls))}</b></span>` : ""}
      </div>${chase}
    </div>
    <div class="panel">
      <div class="row head"><span class="nm">${L.batter}</span><span class="num">R</span><span class="num">B</span><span class="num">4s</span><span class="num">6s</span></div>
      ${batterRow(inn.strikerId, true)}${batterRow(inn.nonStrikerId, false)}
      <div class="row"><button data-a="swap" style="flex:1;min-height:40px">${L.swapEnds}</button></div>
    </div>
    <div class="panel">
      <div class="row head"><span class="nm">${L.bowler}</span><span class="num">O</span><span class="num">M</span><span class="num">R</span><span class="num">W</span></div>
      <div class="row"><span class="nm">${inn.bowlerId ? esc(playerName(s, 1 - inn.battingTeam, inn.bowlerId)) : "—"}</span>
      <span class="num">${bowlerCard ? oversText(bowlerCard.legalBalls) : "-"}</span>
      <span class="num">${bowlerCard?.maidens ?? "-"}</span>
      <span class="num">${bowlerCard?.runs ?? "-"}</span>
      <span class="num"><b>${bowlerCard?.wickets ?? "-"}</b></span></div>
    </div>
    <div class="over-chips">${inn.thisOver.length
      ? inn.thisOver.map((l) => `<span class="${chipClass(l)}">${esc(l)}</span>`).join("")
      : `<span class="note" style="background:none">${L.noBallYet}</span>`}</div>
    <div class="keypad">${keypad}</div>
    <div class="tabs">
      <button class="${tab === "scoring" ? "on" : ""}" data-a="tab" data-v="scoring">${L.scoring}</button>
      <button class="${tab === "card" ? "on" : ""}" data-a="tab" data-v="card">${L.scorecard}</button>
    </div>`;
}

function scorecardHtml(s) {
  const L = t();
  const blocks = s.innings.map((inn, idx) => {
    const bt = inn.battingTeam, ft = 1 - bt;
    const yet = teamOf(s, bt).players.filter((pl) => !inn.batters[pl.id]);
    const e = inn.extras;
    return `<h2>${esc(teamOf(s, bt).name)} — ${effectiveTotal(s, inn)}/${inn.wickets} (${oversText(inn.legalBalls)})</h2>
    <div class="panel" style="margin:0">
      ${inn.battingOrder.map((id) => { const c = inn.batters[id];
        return `<div class="row"><span class="nm">${esc(playerName(s, bt, id))}${roleMark(s, bt, id)}<br><small style="color:var(--muted)">${esc(c.dismissal || (c.retiredHurt ? L.retiredHurt : L.notOut))}</small></span>
        <span class="num"><b>${c.runs}</b></span><span class="num">${c.balls}</span>
        <span class="num">${c.fours}</span><span class="num">${c.sixes}</span>
        <span class="num">${c.balls ? (c.runs * 100 / c.balls).toFixed(0) : "-"}</span></div>`; }).join("")}
      <div class="row"><span class="nm">${L.extras} <small style="color:var(--muted)">Wd ${e.wide}, Nb ${e.noball}, B ${e.bye}, Lb ${e.legbye}</small></span>
        <span class="num"><b>${e.wide + e.noball + e.bye + e.legbye}</b></span></div>
    </div>
    <p class="note">${L.yetToBat}: ${yet.length ? esc(yet.map((pl) => pl.name).join(", ")) : "—"}</p>
    <p class="note">${L.fow}: ${inn.fallOfWickets.length
      ? esc(inn.fallOfWickets.map((f) => `${f.score}-${f.wicket} (${playerName(s, bt, f.playerId)}, ${f.over})`).join(", ")) : "—"}</p>
    <div class="panel" style="margin:0">
      ${Object.values(inn.bowlers).map((b) =>
        `<div class="row"><span class="nm">${esc(playerName(s, ft, b.playerId))}</span>
        <span class="num">${oversText(b.legalBalls)}</span><span class="num">${b.maidens}</span>
        <span class="num">${b.runs}</span><span class="num"><b>${b.wickets}</b></span>
        <span class="num">${b.legalBalls ? (b.runs * 6 / b.legalBalls).toFixed(1) : "-"}</span></div>`).join("")}
    </div>`;
  }).join("");
  return `<div class="topbar"><b>🏏 ${L.scorecard}</b>
      <button data-a="lang">${lang === "bn" ? "EN" : "বাং"}</button></div>
    <div class="pad">${s.result ? `<div class="result" style="margin:0 0 8px">${esc(s.result)}</div>` : ""}${blocks}
    ${commentaryHtml(s)}
    <button class="go" data-a="copy">${L.copySummary}</button></div>
    <div class="tabs">
      <button class="${tab === "scoring" ? "on" : ""}" data-a="tab" data-v="scoring">${L.scoring}</button>
      <button class="${tab === "card" ? "on" : ""}" data-a="tab" data-v="card">${L.scorecard}</button>
    </div>`;
}

function commentaryHtml(s) {
  const L = t();
  const rows = [];
  const manhattan = {};
  events.forEach((e, i) => {
    if (e.type !== "ball" && e.type !== "dead-ball") return;
    let st;
    try { st = derive(config, events.slice(0, i + 1)); } catch { return; }
    const inn = st.innings[st.innings.length - 1];
    const overNo = Math.floor((inn.legalBalls - (e.type === "ball" && e.extra !== "wide" && e.extra !== "noball" ? 1 : 0)) / 6) + 1;
    const label = inn.thisOver[inn.thisOver.length - 1] || (e.type === "dead-ball" ? "DB" : "");
    rows.push(`<div class="row"><span class="nm">${overNo}.${inn.legalBalls % 6 || (e.type === "ball" && !e.extra ? 6 : inn.legalBalls % 6)} ${esc(label)}</span>
      <span class="num" style="width:90px"><b>${effectiveTotal(st, inn)}/${inn.wickets}</b></span></div>`);
    const key = `${st.innings.length}-${overNo}`;
    manhattan[key] = effectiveTotal(st, inn);
  });
  if (!rows.length) return "";
  // Manhattan: runs per completed/current over, per innings
  const oversByInn = {};
  events.forEach((e, i) => {
    if (e.type !== "ball") return;
    let st;
    try { st = derive(config, events.slice(0, i + 1)); } catch { return; }
    const inn = st.innings[st.innings.length - 1];
    const overNo = Math.floor(Math.max(0, inn.legalBalls - 1) / 6) + 1;
    oversByInn[st.innings.length] = oversByInn[st.innings.length] || {};
    oversByInn[st.innings.length][overNo] = effectiveTotal(st, inn);
  });
  let manhattanHtml = "";
  for (const [innNo, overs] of Object.entries(oversByInn)) {
    const nums = Object.keys(overs).map(Number).sort((a, b) => a - b);
    const perOver = nums.map((n, idx) => overs[n] - (idx ? overs[nums[idx - 1]] : 0));
    const max = Math.max(...perOver, 1);
    manhattanHtml += `<h2>${L.manhattan} — ${L.innings} ${innNo}</h2>
      <div class="panel" style="margin:0"><div style="display:flex;align-items:flex-end;gap:4px;height:90px">
      ${perOver.map((r, idx) => `<div style="flex:1;text-align:center">
        <div style="font-size:11px;color:var(--muted)">${r}</div>
        <div style="background:var(--green);border-radius:4px 4px 0 0;height:${Math.max(4, r / max * 60)}px"></div>
        <div style="font-size:11px;color:var(--muted)">${nums[idx]}</div></div>`).join("")}
      </div></div>`;
  }
  // Partnerships from fall-of-wickets scores
  let partnershipHtml = "";
  s.innings.forEach((inn, idx) => {
    const bt = inn.battingTeam;
    const parts = [];
    let prevScore = 0;
    inn.fallOfWickets.forEach((f, i) => {
      parts.push({ n: i + 1, runs: f.score - prevScore, out: playerName(s, bt, f.playerId) });
      prevScore = f.score;
    });
    if (inn.strikerId && inn.nonStrikerId) {
      parts.push({ n: parts.length + 1, runs: effectiveTotal(s, inn) - prevScore,
        out: `${playerName(s, bt, inn.strikerId)} + ${playerName(s, bt, inn.nonStrikerId)} *` });
    }
    if (parts.length) {
      partnershipHtml += `<h2>${L.partnership} — ${L.innings} ${idx + 1}</h2>
        <div class="panel" style="margin:0">${parts.map((pt) =>
          `<div class="row"><span class="nm">${pt.n}. ${esc(pt.out)}</span>
           <span class="num" style="width:70px"><b>${pt.runs}</b> ${L.runs}</span></div>`).join("")}</div>`;
    }
  });
  return manhattanHtml + partnershipHtml +
    `<h2>${L.commentary}</h2><div class="panel" style="margin:0">${rows.reverse().join("")}</div>`;
}

function summaryText(s) {
  let out = `🏏 ${s.config.teams[0].name} vs ${s.config.teams[1].name} (${s.config.overs} overs)\n`;
  s.innings.forEach((inn, i) => {
    out += `\n${i + 1}. ${teamOf(s, inn.battingTeam).name} ${effectiveTotal(s, inn)}/${inn.wickets} (${oversText(inn.legalBalls)} ov)\n`;
    out += inn.battingOrder.map((id) => {
      const c = inn.batters[id];
      return `• ${playerName(s, inn.battingTeam, id)} ${c.runs}(${c.balls})${c.dismissal ? "" : "*"}`;
    }).join("\n") + "\n";
    out += "Bowling: " + Object.values(inn.bowlers).map((b) =>
      `${playerName(s, 1 - inn.battingTeam, b.playerId)} ${oversText(b.legalBalls)}-${b.maidens}-${b.runs}-${b.wickets}`).join(", ") + "\n";
  });
  if (s.result) out += `\n🏆 ${s.result}`;
  return out;
}

// ---- pickers (auto-open when needed) ----
function maybePrompt(s) {
  if (!s || tab !== "scoring") return;
  const L = t();
  const inn = s.innings[s.innings.length - 1];
  if (s.phase === "done") return;
  if (s.phase === "super-over-break") {
    sheet(L.inningsBreak, `<p>${esc(s.result || "")}</p>
      <button class="go" data-a="super-over">${L.superOver}</button>`);
    return;
  }
  if (s.phase === "break") {
    sheet(L.inningsBreak, `<p>${esc(teamOf(s, inn.battingTeam).name)}: <b>${effectiveTotal(s, inn)}/${inn.wickets}</b> (${oversText(inn.legalBalls)})</p>
      <button class="go" data-a="next-innings">${L.startNext}</button>
      <button class="pick" style="text-align:center;margin-top:8px" data-a="undo">↶ ${L.undo}</button>`);
    return;
  }
  if (!inn.strikerId && !inn.nonStrikerId && inn.battingOrder.length === 0) {
    // openers
    const bt = inn.battingTeam;
    sheet(L.openers, teamOf(s, bt).players.map((pl) =>
      `<button class="pick" data-a="opener" data-v="${pl.id}">${esc(pl.name)}${pl.pid ? `<small>${pl.pid}</small>` : ""}</button>`).join(""));
    return;
  }
  if (!inn.strikerId || !inn.nonStrikerId) {
    const bt = inn.battingTeam;
    const available = teamOf(s, bt).players.filter((pl) => {
      const c = inn.batters[pl.id];
      return !c || c.retiredHurt;
    });
    const vacantEnd = !inn.strikerId ? "striker" : "nonStriker";
    if (!newBatterEnd) newBatterEnd = vacantEnd;
    sheet(L.pickBatter, `<label>${L.newBatterEnd}</label>
      <div class="seg" style="margin-bottom:12px">
        <button class="${newBatterEnd === "striker" ? "on" : ""}" data-a="nb-end" data-v="striker">${L.onStrike}</button>
        <button class="${newBatterEnd === "nonStriker" ? "on" : ""}" data-a="nb-end" data-v="nonStriker">${L.nonStrike}</button>
      </div>` + available.map((pl) =>
      `<button class="pick" data-a="new-batter" data-v="${pl.id}">${esc(pl.name)}${pl.pid ? `<small>${pl.pid}</small>` : ""}</button>`).join(""));
    return;
  }
  if (!inn.bowlerId) {
    const ft = 1 - inn.battingTeam;
    const limit = inn.superOver ? 1 : (s.config.maxOversPerBowler ?? Math.ceil(s.config.overs / 5));
    sheet(L.pickBowler, teamOf(s, ft).players.map((pl) => {
      const c = inn.bowlers[pl.id];
      const ineligible = pl.id === inn.lastBowlerId || (c && c.legalBalls >= limit * 6);
      return `<button class="pick" data-a="bowler" data-v="${pl.id}" ${ineligible ? "disabled" : ""}>${esc(pl.name)}${pl.pid ? `<small>${pl.pid}</small>` : ""}<small style="margin-right:8px">${c ? `${oversText(c.legalBalls)}/${limit} ov, ${c.runs}r, ${c.wickets}w` : ""}</small></button>`;
    }).join(""));
  }
}

let openerPick = null;
let newBatterEnd = null;
function extraSheet(kind) {
  const L = t();
  const q = { wide: L.wideQ, noball: L.noballQ, bye: L.byeQ, legbye: L.legbyeQ }[kind];
  const vs = kind === "wide" ? [0,1,2,3,4] : kind === "noball" ? [0,1,2,3,4,6] : [1,2,3,4];
  sheet(q, `<div class="grid3">${vs.map((v) =>
    `<button data-a="extra-ball" data-k="${kind}" data-v="${v}">${kind === "wide" || kind === "noball" ? (v ? "+" + v : kind === "wide" ? "WD" : "NB") : v}</button>`).join("")}</div>
    ${kind === "wide" || kind === "noball" ? `<p class="note">${L.extraNote}</p>` : ""}
    <div class="menu">
      ${kind === "wide" ? `<button data-a="extra-wicket" data-k="wide" data-v="stumped">🧤 Stumped (wide)</button>` : ""}
      <button data-a="extra-wicket" data-k="${kind}" data-v="run-out">🏃 Run out</button>
    </div>`);
}

let wk = { kind: "bowled", ballType: "legal" };
function wicketSheet() {
  const s = state(), L = t();
  const inn = s.innings[s.innings.length - 1];
  const kinds = [["bowled","Bowled"],["caught","Caught"],["lbw","LBW"],["run-out","Run out"],
    ["stumped","Stumped"],["hit-wicket","Hit wicket"]];
  const ballTypes = [["legal", L.legalBall],["wide","Wide"],["noball","No-ball"],
    ["bye","Bye"],["legbye","Leg-bye"]];
  const ft = 1 - inn.battingTeam;
  const needFielder = ["caught","stumped","run-out"].includes(wk.kind);
  const needRuns = wk.kind === "run-out" || wk.ballType === "bye" || wk.ballType === "legbye";
  sheet(L.wicket, `
    <label>${L.ballType}</label>
    <div class="seg" style="flex-wrap:wrap">${ballTypes.map(([k, label]) =>
      `<button class="${wk.ballType === k ? "on" : ""}" data-a="wk-balltype" data-v="${k}">${label}</button>`).join("")}</div>
    <label>${L.wicket}</label>
    <div class="grid3">${kinds.map(([k, label]) =>
      `<button class="${wk.kind === k ? "on" : ""}" data-a="wk-kind" data-v="${k}" style="font-size:16px">${label}</button>`).join("")}</div>
    ${needFielder ? `<label>${L.fielder}</label><select id="wk-fielder">${teamOf(s, ft).players.map((pl) =>
      `<option value="${pl.id}">${esc(pl.name)}</option>`).join("")}</select>` : ""}
    ${wk.kind === "run-out" ? `
      <label>${L.whoOut}</label><select id="wk-out">
        <option value="${inn.strikerId}">${L.striker}: ${esc(playerName(s, inn.battingTeam, inn.strikerId))}</option>
        <option value="${inn.nonStrikerId}">${L.nonStriker}: ${esc(playerName(s, inn.battingTeam, inn.nonStrikerId))}</option></select>` : ""}
    ${needRuns ? `<label>${L.runsCompleted}</label><select id="wk-runs">${[0,1,2,3,4].map((v) => `<option>${v}</option>`).join("")}</select>` : ""}
    <button class="go" style="background:var(--red);color:#fff" data-a="wk-confirm">${L.confirmOut}</button>`);
}

function menuSheet() {
  const L = t();
  sheet(L.menu, `<div class="menu">
    <button data-a="camera">🎥 ${lang === "bn" ? "ক্যামেরা ওভারলে" : "Camera overlay"}</button>
    <button data-a="copy">📋 ${L.copySummary}</button>
    <button data-a="swap">⇄ ${L.swapEnds}</button>
    <button data-a="change-bowler">🎳 ${L.changeBowler}</button>
    <button data-a="dead-ball">⏸ ${L.deadBall}</button>
    <button data-a="edit-last">✏️ ${L.editLast}</button>
    <button data-a="retire">🩹 ${L.retireHurt} (${L.striker})</button>
    <button data-a="penalty">⚖️ ${L.penalty}</button>
    <button data-a="end-innings">⏹ ${L.endInnings}</button>
    <button data-a="undo">↶ ${L.undo}</button>
    <button data-a="new-match" style="color:#ff9a8c">🗑 ${L.newMatchBtn}</button>
    <button data-a="close">${L.close}</button></div>`);
}

// ---- render + actions ----
function render() {
  closeSheet();
  if (!config) { $("#app").innerHTML = setupHtml(); return; }
  const s = state();
  $("#app").innerHTML = tab === "card" ? scorecardHtml(s) : scoringHtml(s);
  maybePrompt(s);
}

document.addEventListener("input", (e) => {
  const f = e.target.dataset.f;
  if (f === "overs") draft.overs = Math.max(1, Math.min(50, +e.target.value || 16));
  else if (f?.startsWith("captain")) draft.captain[+f.slice(7)] = +e.target.value;
  else if (f?.startsWith("keeper")) draft.keeper[+f.slice(6)] = +e.target.value;
  else if (f?.startsWith("custom")) draft.customText[+f.slice(6)] = e.target.value;
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a, v = b.dataset.v;
  switch (a) {
    case "lang":
      lang = lang === "bn" ? "en" : "bn";
      localStorage.setItem("field_scorer_lang", lang); render(); break;
    case "draft-team":
      draft[+b.dataset.w === 0 ? "t1" : "t2"] = +v; resetDraftXI(); render(); break;
    case "draft-overs": draft.overs = +v; render(); break;
    case "draft-custom": draft.custom = v === "1"; render(); break;
    case "draft-xisize": draft.xiSize = +v; resetDraftXI(); render(); break;
    case "draft-blimit": draft.bowlerLimit = +v; render(); break;
    case "draft-toss": draft.toss = +v; render(); break;
    case "draft-dec": draft.decision = v; render(); break;
    case "draft-xi": {
      const set = draft.xi[+b.dataset.w];
      set.has(+v) ? set.delete(+v) : set.add(+v); render(); break;
    }
    case "start": startMatch(); break;
    case "tab": tab = v; render(); break;
    case "run": push({ type: "ball", batRuns: +v }); break;
    case "extra": extraSheet(v); break;
    case "extra-ball":
      closeSheet();
      push({ type: "ball", extra: b.dataset.k,
        ...(b.dataset.k === "noball" ? { batRuns: +v } : { extraRuns: +v }) });
      break;
    case "wicket": wk = { kind: "bowled", ballType: "legal" }; wicketSheet(); break;
    case "wk-kind": wk.kind = v; wicketSheet(); break;
    case "wk-balltype": wk.ballType = v; wicketSheet(); break;
    case "extra-wicket":
      wk = { kind: v, ballType: b.dataset.k }; wicketSheet(); break;
    case "wk-confirm": {
      const fielder = $("#wk-fielder")?.value;
      const out = $("#wk-out")?.value;
      const runs = +($("#wk-runs")?.value || 0);
      closeSheet();
      const ev = { type: "ball",
        wicket: { kind: wk.kind, ...(out ? { outBatterId: out } : {}),
          ...(fielder ? { fielderId: fielder } : {}) } };
      if (wk.ballType === "legal") ev.batRuns = wk.kind === "run-out" ? runs : 0;
      else if (wk.ballType === "noball") { ev.extra = "noball"; ev.batRuns = wk.kind === "run-out" ? runs : 0; }
      else { ev.extra = wk.ballType; ev.extraRuns = wk.kind === "run-out" ? runs : 0; }
      push(ev);
      break;
    }
    case "opener":
      if (!openerPick) { openerPick = v; toast(t().nonStriker); }
      else { const first = openerPick; openerPick = null; closeSheet();
        push({ type: "openers", strikerId: first, nonStrikerId: v }); }
      break;
    case "nb-end": newBatterEnd = v; render(); break;
    case "new-batter": {
      const end = newBatterEnd; newBatterEnd = null; closeSheet();
      push({ type: "new-batter", playerId: v, ...(end ? { end } : {}) });
      break;
    }
    case "swap": push({ type: "swap-ends" }); break;
    case "bowler": closeSheet(); push({ type: "bowler", playerId: v }); break;
    case "next-innings": {
      const s = state();
      const prev = s.innings[s.innings.length - 1];
      closeSheet();
      push({ type: "start-innings", battingTeam: 1 - prev.battingTeam });
      break;
    }
    case "super-over": {
      closeSheet();
      push({ type: "start-super-over", battingFirst: state().innings[1].battingTeam });
      break;
    }
    case "menu": menuSheet(); break;
    case "close": closeSheet(); break;
    case "camera": location.href = "camera.html"; break;
    case "copy":
      navigator.clipboard?.writeText(summaryText(state())).then(() => toast(t().copied));
      closeSheet(); break;
    case "retire": {
      const s = state(); const inn = s.innings[s.innings.length - 1];
      closeSheet();
      if (inn.strikerId) push({ type: "retire", batterId: inn.strikerId, kind: "hurt" });
      break;
    }
    case "penalty": closeSheet(); push({ type: "penalty", runs: 5, awardedTo: "batting" }); break;
    case "dead-ball": closeSheet(); push({ type: "dead-ball" }); break;
    case "change-bowler": {
      const s2 = state(); const inn2 = s2.innings[s2.innings.length - 1];
      const ft2 = 1 - inn2.battingTeam;
      sheet(t().changeBowler, teamOf(s2, ft2).players.map((pl) =>
        `<button class="pick" data-a="bowler-change" data-v="${pl.id}" ${pl.id === inn2.bowlerId ? "disabled" : ""}>${esc(pl.name)}</button>`).join(""));
      break;
    }
    case "bowler-change": closeSheet(); push({ type: "change-bowler", playerId: v }); break;
    case "edit-last": {
      const lastBallIdx = events.map((e, i) => [e, i]).filter(([e]) => e.type === "ball").pop();
      if (!lastBallIdx) { toast("—"); break; }
      sheet(t().editLast, `<div class="grid3">${[0,1,2,3,4,5,6].map((r) =>
        `<button data-a="edit-last-runs" data-v="${r}">${r}</button>`).join("")}</div>
        <p class="note">${lang === "bn" ? "শেষ বলের রান বদলে দিন — পুরো স্কোরকার্ড আবার হিসাব হবে।" : "Change the last ball's runs — the whole scorecard recalculates."}</p>`);
      break;
    }
    case "edit-last-runs": {
      const idx = events.map((e, i) => [e, i]).filter(([e]) => e.type === "ball").pop()[1];
      const old = events[idx];
      const edited = { ...old, batRuns: +v };
      if (edited.extra === "wide" || edited.extra === "bye" || edited.extra === "legbye") {
        edited.extraRuns = +v; edited.batRuns = 0;
      }
      try {
        const trial = [...events]; trial[idx] = edited;
        derive(config, trial);
        events = trial; save(); closeSheet(); render();
      } catch (err) { toast(err.message.replace(/^event \d+ \([^)]+\): /, "")); }
      break;
    }
    case "end-innings": closeSheet(); push({ type: "end-innings" }); break;
    case "undo": closeSheet(); undo(); break;
    case "new-match":
      config = null; events = []; localStorage.removeItem(KEY);
      resetDraftXI(); closeSheet(); render(); break;
  }
});

// ?demo — seeded sample match for preview/QA screenshots only.
if (new URLSearchParams(location.search).has("demo") && !config) {
  draft.xi = [new Set(NPL_TEAMS[1].players.slice(0, 11).map((_, i) => i)),
              new Set(NPL_TEAMS[2].players.slice(0, 11).map((_, i) => i))];
  draft.t1 = 1; draft.t2 = 2; draft.toss = 0; draft.decision = "bat"; draft.overs = 16;
  startMatch();
  const bt = config.teams[0].players, ft = config.teams[1].players;
  events = [
    { type: "openers", strikerId: bt[5].id, nonStrikerId: bt[1].id },
    { type: "bowler", playerId: ft[2].id },
    { type: "ball", batRuns: 4 }, { type: "ball", batRuns: 1 },
    { type: "ball", extra: "wide" }, { type: "ball", batRuns: 6 },
    { type: "ball", batRuns: 1 }, { type: "ball", batRuns: 2 },
    { type: "ball", wicket: { kind: "caught", fielderId: ft[0].id } },
    { type: "new-batter", playerId: bt[3].id },
    { type: "bowler", playerId: ft[3].id },
    { type: "ball", batRuns: 1 }, { type: "ball", batRuns: 4 },
  ];
  save();
}
render();
