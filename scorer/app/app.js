import { derive, oversText, effectiveTotal } from "./engine.js";
import { NPL_TEAMS } from "./presets.js";
import { THEMES, GRAPHICS, loadCtrl, saveCtrl, activeTrigger } from "./overlay.js?v=2";
import { cloudConfigured, getApiKey, setApiKey, onAuth, getUser, signInGoogle,
  signInEmail, signOutCloud, publishRoom, subscribeRoom, listPublicRooms,
  onSyncStatus } from "./cloud.js?v=1";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const KEY = "scrick_v1";

const T = {
  bn: { title: "Scrick", newMatch: "নতুন ম্যাচ", team1: "টিম ১", team2: "টিম ২",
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
    endInnings: "ইনিংস শেষ করুন", newMatchBtn: "হোমে ফিরুন (ম্যাচ সেভ থাকবে)",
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
    overlay: "ওভারলে", ovGraphics: "গ্রাফিক্স", ovTheme: "থিম", ovPP: "পাওয়ার প্লে",
    ovToggles: "চালু / বন্ধ", ovShowNow: "এখন দেখাও (লাইভ স্ক্রিনে ~৮ সেকেন্ড)",
    ovScorebug: "স্কোরবাগ", ovTicker: "টিকার (স্ক্রলিং লেখা)", ovSponsor: "স্পন্সর ব্যানার",
    ovTitle: "টুর্নামেন্ট টাইটেল", ovAutoCeleb: "অটো সেলিব্রেশন (৪/৬/উইকেট)",
    ovTickerText: "টিকারের লেখা", ovTitleText: "টুর্নামেন্টের নাম",
    ovSponsor1: "স্পন্সর ১", ovSponsor2: "স্পন্সর ২ (খালি রাখলে একটাই)",
    ovCommentator: "কমেন্টেটরের নাম", ovVenue: "ভেন্যু", ovBall: "বলের ধরন",
    ovPointsEdit: "পয়েন্টস টেবিল (এডিটযোগ্য)", ovOn: "চলছে — বন্ধ করতে আবার চাপুন",
    ovNote: "ক্যামেরা পেজ খোলা থাকলে এই কন্ট্রোল সরাসরি লাইভ স্ক্রিনে কাজ করবে।",
    ovPPOn: "পাওয়ার প্লে চালু", ovPPOvers: "পাওয়ার প্লে ওভার সংখ্যা", ovPPType: "ধরন",
    ovPPNote: "কারেন্ট ওভার পাওয়ার প্লের মধ্যে থাকলে স্কোরবাগে PP ব্যাজ দেখাবে।",
    free: "FREE", pro: "PRO", cameraPage: "ক্যামেরা পেজ খুলুন",
  },
  en: { title: "Scrick Scorer", newMatch: "New match", team1: "Team 1", team2: "Team 2",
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
    endInnings: "End innings", newMatchBtn: "Back home (match stays saved)",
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
    overlay: "Overlay", ovGraphics: "Graphics", ovTheme: "Theme", ovPP: "Power Play",
    ovToggles: "On / off", ovShowNow: "Show now (on live screen ~8s)",
    ovScorebug: "Scorebug", ovTicker: "Ticker (scrolling text)", ovSponsor: "Sponsor banner",
    ovTitle: "Tournament title", ovAutoCeleb: "Auto celebration (4/6/wicket)",
    ovTickerText: "Ticker text", ovTitleText: "Tournament name",
    ovSponsor1: "Sponsor 1", ovSponsor2: "Sponsor 2 (blank = one only)",
    ovCommentator: "Commentator name", ovVenue: "Venue", ovBall: "Ball type",
    ovPointsEdit: "Points table (editable)", ovOn: "Showing — tap again to hide",
    ovNote: "With the camera page open, these controls act on the live screen directly.",
    ovPPOn: "Power play on", ovPPOvers: "Power play overs", ovPPType: "Type",
    ovPPNote: "The scorebug shows a PP badge while the current over is inside the power play.",
    free: "FREE", pro: "PRO", cameraPage: "Open camera page",
  },
};

let lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("scrick_lang") || "bn";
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

function save() { localStorage.setItem(KEY, JSON.stringify({ config, events })); syncActiveMatch(); queuePublish(); }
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
  return `<div class="topbar"><b><img class="tlogo" src="brand-logo.png" alt="Scrick"></b>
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
  config = { teams, overs: d.overs, battingFirst, maxOversPerBowler: d.bowlerLimit,
    toss: { winner: d.toss, decision: d.decision } };
  registerMatch({ title: "NPL", venue: "", ballType: "leather", tournamentId: null }, config);
  view = "scorer"; render();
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
  return `<div class="topbar"><button data-a="home" aria-label="home">⌂</button><b><img class="tlogo" src="brand-logo.png" alt="Scrick"></b>
      <button data-a="lang">${lang === "bn" ? "EN" : "বাং"}</button>
      <button data-a="overlay">📺 ${L.overlay}</button>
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
  return `<div class="topbar"><button data-a="home" aria-label="home">⌂</button><b>🏏 ${L.scorecard}</b>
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
    const isLegal = e.type === "ball" && e.extra !== "wide" && e.extra !== "noball";
    const overNo = Math.floor((inn.legalBalls - (isLegal ? 1 : 0)) / 6) + 1;
    const ballTxt = isLegal ? `${Math.floor((inn.legalBalls - 1) / 6)}.${(inn.legalBalls - 1) % 6 + 1}` : `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`;
    const label = inn.thisOver[inn.thisOver.length - 1] || (e.type === "dead-ball" ? "DB" : "");
    rows.push(`<div class="row"><span class="nm">${ballTxt} ${esc(label)}</span>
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
    <button data-a="overlay">📺 ${L.overlay}</button>
    <button data-a="camera">🎥 ${lang === "bn" ? "ক্যামেরা ওভারলে" : "Camera overlay"}</button>
    <button data-a="copy">📋 ${L.copySummary}</button>
    <button data-a="dls-open">🌧 ${sT().dls}</button>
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


// ---- Overlay Control Panel (ধাপ A) ----
let ctrl = loadCtrl();
let ovTab = "graphics";
const saveOv = () => { saveCtrl(ctrl); queuePublish(); };

// Mini replica of each theme's real scorebug layout (not just colours).
function themePv(th) {
  const [bg, block, acc] = th.pv;
  const t = (x, y, txt, size = 11, fill = "#fff", anchor = "start", weight = 800) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="system-ui">BRO ${txt}</text>`;
  const sc = (x, y, size = 17, fill = "#fff", anchor = "start") =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${fill}" text-anchor="${anchor}" font-family="system-ui">128/4</text>`;
  const dots = (x, y, fill = "rgba(255,255,255,.35)") =>
    [0, 1, 2, 3].map((i) => `<circle cx="${x + i * 13}" cy="${y}" r="5" fill="${i === 2 ? "#1c7ed6" : fill}"/>`).join("");
  const bat = (x, y, fill = "rgba(255,255,255,.75)") =>
    `<rect x="${x}" y="${y}" width="52" height="6" rx="3" fill="${fill}"/><rect x="${x}" y="${y + 11}" width="42" height="6" rx="3" fill="${fill}"/>`;
  let inner = "";
  switch (th.layout) {
    case "slant":
      inner = `<polygon points="14,30 200,30 192,58 6,58" fill="#141c26"/><polygon points="14,30 96,30 88,58 6,58" fill="${block}"/>
        <rect x="6" y="28" width="194" height="3" fill="${acc}"/>${sc(24, 52, 16)}${bat(108, 38)}${dots(162, 50)}`; break;
    case "compact":
      inner = `<rect x="6" y="34" width="194" height="24" rx="3" fill="#0a1a42"/><rect x="6" y="34" width="82" height="24" fill="${block}"/>
        <rect x="6" y="34" width="194" height="3" fill="${acc}"/>${sc(16, 53, 15)}${bat(98, 41)}${dots(168, 47)}`; break;
    case "pod":
      inner = `<polygon points="10,34 58,34 54,58 6,58" fill="${block}"/><rect x="70" y="34" width="76" height="24" fill="#0a1230"/>
        <polygon points="150,34 200,34 196,58 146,58" fill="${block}"/>
        <polygon points="60,24 78,24 74,58 56,58" fill="${acc}"/>${sc(67, 48, 13, "#fff", "middle")}${bat(84, 41)}${dots(168, 50)}`; break;
    case "prime":
      inner = `<rect x="6" y="30" width="76" height="28" fill="${block}"/><rect x="82" y="30" width="70" height="28" fill="#ffffff"/>
        <rect x="152" y="30" width="48" height="28" fill="#e2e8f0"/><rect x="6" y="55" width="194" height="3" fill="${acc}"/>
        ${sc(14, 52, 16)}${bat(92, 38, "rgba(11,23,54,.4)")}${dots(166, 48, "rgba(11,23,54,.25)")}`; break;
    case "ribbon":
      inner = `<rect x="0" y="32" width="206" height="32" fill="#06301f"/><rect x="0" y="32" width="206" height="3" fill="${acc}"/>
        <polygon points="0,32 86,32 72,64 0,64" fill="#dc2626"/>${sc(12, 56, 16)}${bat(96, 42)}${dots(168, 52)}`; break;
    case "vs":
      inner = `<polygon points="12,22 92,22 78,46 6,46" fill="${block}"/><polygon points="128,22 194,22 200,46 114,46" fill="#334155"/>
        <polygon points="103,16 119,34 103,52 87,34" fill="#1c0a3e" stroke="${acc}" stroke-width="2"/>
        <text x="103" y="39" font-size="11" font-weight="900" fill="${acc}" text-anchor="middle" font-family="system-ui">VS</text>
        ${sc(18, 42, 15)}<rect x="6" y="50" width="194" height="12" rx="3" fill="#0a041c"/>${bat(14, 53)}${dots(168, 56)}`; break;
    case "glass":
      inner = `<rect x="10" y="30" width="186" height="28" rx="14" fill="rgba(20,28,38,.9)" stroke="rgba(255,255,255,.4)"/>
        <circle cx="30" cy="44" r="11" fill="${block}" stroke="${acc}" stroke-width="2"/>${sc(50, 51, 15)}${bat(104, 38)}${dots(168, 47)}`; break;
    case "neon":
      inner = `<rect x="8" y="28" width="190" height="32" rx="7" fill="#0a0220" stroke="${acc}" stroke-width="2"/>
        <rect x="12" y="32" width="182" height="24" rx="5" fill="none" stroke="#f0abfc"/>
        ${sc(20, 52, 16)}${bat(92, 40)}${dots(166, 49)}`; break;
    case "goldframe":
      inner = `<rect x="24" y="20" width="158" height="42" rx="5" fill="#181202" stroke="${acc}" stroke-width="2"/>
        <rect x="29" y="25" width="148" height="32" rx="4" fill="none" stroke="${acc}" opacity=".5"/>
        ${sc(103, 46, 17, "#fffbeb", "middle")}${bat(40, 50)}${dots(150, 54)}`; break;
    case "card":
      inner = `<rect x="122" y="4" width="76" height="58" rx="8" fill="#042c38"/><rect x="122" y="4" width="76" height="4" fill="${acc}"/>
        ${sc(132, 34, 16)}${bat(132, 42)}${dots(140, 57)}`; break;
    case "diagonal":
      inner = `<polygon points="12,28 200,28 206,60 6,60" fill="#1e0c04"/>
        <polygon points="12,28 92,28 78,60 6,60" fill="${block}"/>
        ${[0, 7, 14].map((o) => `<polygon points="${88 + o},28 ${93 + o},28 ${79 + o},60 ${74 + o},60" fill="${acc}"/>`).join("")}
        ${sc(18, 54, 16)}${bat(118, 40)}${dots(172, 52)}`; break;
    case "hero":
      inner = `<rect x="6" y="34" width="58" height="26" rx="5" fill="#2a080a"/>
        <rect x="70" y="24" width="66" height="36" rx="7" fill="${block}" stroke="${acc}" stroke-width="2"/>
        <rect x="142" y="34" width="58" height="26" rx="5" fill="#2a080a"/>
        ${sc(103, 50, 17, "#fff", "middle")}${bat(14, 42)}${dots(158, 50)}`; break;
    default:
      inner = `<rect x="6" y="30" width="194" height="28" fill="${block}"/>${sc(16, 52)}`;
  }
  return `<svg viewBox="0 0 206 64" preserveAspectRatio="none" aria-hidden="true">
    <rect width="206" height="64" fill="${bg}"/>${inner}</svg>`;
}

function overlaySheet() {
  const L = t();
  const act = activeTrigger(ctrl);
  const tg = (key, label) => `<div class="ov-row"><span>${label}</span>
    <button class="ov-switch ${ctrl.toggles[key] ? "on" : ""}" data-a="ov-toggle" data-v="${key}"
      aria-label="${label}"><i></i></button></div>`;
  const field = (key, label) => `<label>${label}</label>
    <input data-ov="${key}" value="${esc(ctrl[key] || "")}">`;
  let body = "";
  if (ovTab === "graphics") {
    body = `<h2>${L.ovToggles}</h2>
      ${tg("scorebug", L.ovScorebug)}${tg("ticker", L.ovTicker)}
      ${tg("sponsor", L.ovSponsor)}${tg("title", L.ovTitle)}
      ${tg("autoCeleb", L.ovAutoCeleb)}
      <h2>${L.ovShowNow}</h2>
      <div class="ov-grid">${GRAPHICS.map((g) =>
        `<button class="${act?.id === g.id ? "on" : ""}" data-a="ov-trigger" data-v="${g.id}">
          <span class="ov-ico">${g.icon}</span>${lang === "bn" ? g.bn : g.en}</button>`).join("")}</div>
      ${act ? `<p class="note" style="color:var(--gold)">● ${L.ovOn}</p>` : ""}
      ${field("tickerText", L.ovTickerText)}
      ${field("titleText", L.ovTitleText)}
      ${field("sponsor1", L.ovSponsor1)}
      ${field("sponsor2", L.ovSponsor2)}
      ${field("commentator", L.ovCommentator)}
      ${field("venue", L.ovVenue)}
      <label>${L.ovBall}</label>
      <div class="seg">${[["tennis", lang === "bn" ? "টেনিস" : "Tennis"],
        ["leather", lang === "bn" ? "লেদার" : "Leather"],
        ["other", lang === "bn" ? "অন্য" : "Other"]].map(([k, label]) =>
        `<button class="${ctrl.ballType === k ? "on" : ""}" data-a="ov-ball" data-v="${k}">${label}</button>`).join("")}</div>
      <h2>${L.ovPointsEdit}</h2>
      ${ctrl.points.map((r, i) => `<div class="ov-points">
        <input data-pt="${i}:team" value="${esc(r.team)}" aria-label="team">
        <input data-pt="${i}:played" type="number" value="${r.played}" aria-label="played">
        <input data-pt="${i}:won" type="number" value="${r.won}" aria-label="won">
        <input data-pt="${i}:pts" type="number" value="${r.pts}" aria-label="pts">
        <input data-pt="${i}:nrr" value="${esc(r.nrr)}" aria-label="nrr"></div>`).join("")}
      <p class="note">${lang === "bn" ? "কলাম: টিম · ম্যাচ · জয় · পয়েন্ট · NRR" : "Columns: Team · Played · Won · Pts · NRR"}</p>`;
  } else if (ovTab === "theme") {
    body = `<div class="ov-themes">${THEMES.map((th) =>
      `<button class="${ctrl.theme === th.id ? "on" : ""}" data-a="ov-theme" data-v="${th.id}">
        <span class="ov-pv">${themePv(th)}
          <em>${th.pro ? L.pro : L.free}</em></span>
        <span class="ov-tname">${lang === "bn" ? th.name : th.nameEn}</span></button>`).join("")}</div>
      <p class="note">${lang === "bn"
        ? "PRO থিম এখন শুধু চিহ্নিত — লক করা হয়নি, সব থিমই ব্যবহার করা যাবে।"
        : "PRO themes are only marked for now — nothing is locked, every theme works."}</p>`;
  } else {
    const pp = ctrl.powerplay;
    body = `<div class="ov-row"><span>${L.ovPPOn}</span>
        <button class="ov-switch ${pp.on ? "on" : ""}" data-a="ov-pp-on" aria-label="${L.ovPPOn}"><i></i></button></div>
      <label>${L.ovPPOvers}</label>
      <div class="seg">${[2, 3, 4, 5, 6].map((n) =>
        `<button class="${pp.overs === n ? "on" : ""}" data-a="ov-pp-overs" data-v="${n}">${n}</button>`).join("")}</div>
      <label>${L.ovPPType}</label>
      <div class="seg">${[["mandatory", lang === "bn" ? "বাধ্যতামূলক" : "Mandatory"],
        ["batting", lang === "bn" ? "ব্যাটিং" : "Batting"],
        ["bowling", lang === "bn" ? "বোলিং" : "Bowling"]].map(([k, label]) =>
        `<button class="${pp.type === k ? "on" : ""}" data-a="ov-pp-type" data-v="${k}">${label}</button>`).join("")}</div>
      <p class="note">${L.ovPPNote}</p>`;
  }
  sheet(`📺 ${L.overlay}`, `
    <div class="seg ov-tabs">
      <button class="${ovTab === "graphics" ? "on" : ""}" data-a="ov-tab" data-v="graphics">${L.ovGraphics}</button>
      <button class="${ovTab === "theme" ? "on" : ""}" data-a="ov-tab" data-v="theme">${L.ovTheme}</button>
      <button class="${ovTab === "pp" ? "on" : ""}" data-a="ov-tab" data-v="pp">${L.ovPP}</button>
    </div>
    ${body}
    <button class="go" data-a="camera">🎥 ${L.cameraPage}</button>
    <p class="note">${L.ovNote}</p>
    <button class="pick" style="text-align:center;margin-top:8px" data-a="close">${L.close}</button>`);
}


// ---- ধাপ B: অ্যাপ কাঠামো (Feed/Premium/+/My Cricket/Account) ----
// ডেটা: scrick_v2 (টুর্নামেন্ট/টিম/ম্যাচ তালিকা)। চলতি ম্যাচ আগের মতোই
// scrick_v1-এ থাকে (ক্যামেরা পেজ ও পুরনো ডেটা অক্ষত), v2-তে মিরর হয়।
const DB_KEY = "scrick_v2";
let db = { tournaments: [], teams: [], matches: [], activeId: null, seq: 1 };
try { const raw = JSON.parse(localStorage.getItem(DB_KEY)); if (raw?.matches) db = raw; } catch {}
const saveDb = () => { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { toast("⚠ Storage full"); } };
const uid = (p) => `${p}${Date.now().toString(36)}${(db.seq++).toString(36)}`;

const S = {
  bn: { feed: "Feed", premium: "Premium", myCricket: "My Cricket", account: "Account",
    liveNow: "লাইভ ম্যাচ", myLive: "আমার লাইভ ম্যাচ", quickActions: "Quick Actions",
    tournaments: "টুর্নামেন্ট", recent: "সাম্প্রতিক ম্যাচ", noMatches: "এখনো কোনো ম্যাচ নাই — + চেপে শুরু করুন",
    noTournaments: "এখনো কোনো টুর্নামেন্ট নাই", localNote: "Guest মোডে এই ফোনের ম্যাচ; লগইন করলে পাবলিক লাইভ + দুই ফোন সিঙ্ক।",
    quickMatch: "Quick Match", quickMatchSub: "টুর্নামেন্ট ছাড়া, শুধু ২ টিমের নামেই শুরু",
    tournMatch: "Tournament Match", tournMatchSub: "টুর্নামেন্টের ভেতরে ম্যাচ",
    createTourn: "Create Tournament", createTournSub: "নতুন টুর্নামেন্ট বানান",
    createTeam: "Create Team", createTeamSub: "টুর্নামেন্টের ভেতরে টিম",
    nplMatch: "NPL প্রিসেট ম্যাচ", nplMatchSub: "৩ টিম, ৪৫ প্লেয়ার তৈরি",
    titleOpt: "ম্যাচের টাইটেল (ঐচ্ছিক)", venue: "ভেন্যু", oversSide: "প্রতি ইনিংসে ওভার",
    playersSide: "প্রতি টিমে প্লেয়ার", ballType: "বলের ধরন", tennis: "টেনিস", leather: "লেদার", other: "অন্য",
    teamName: "টিমের নাম *", shortName: "শর্ট নাম", squadOpt: "স্কোয়াড (ঐচ্ছিক, প্রতি লাইনে একজন)",
    squadNote: "স্কোয়াড না লিখলে প্লেয়ার অটো তৈরি হবে।", presetPick: "প্রিসেট / টুর্নামেন্ট টিম থেকে নিন",
    none: "— নিজে লিখুন —", startScoring: "🏏 স্কোরিং শুরু করুন", saveUpcoming: "পরে খেলবো (Upcoming সেভ)",
    needNames: "দুই টিমের নামই লাগবে, আলাদা নাম দিন",
    matches: "Matches", teams: "Teams", standings: "Standings", searchPh: "টিম / টুর্নামেন্ট খুঁজুন…",
    live: "LIVE", upcoming: "Upcoming", finished: "শেষ", all: "সব",
    showInFeed: "Feed-এ লাইভ দেখাও", addMatch: "＋ নতুন ম্যাচ", addTeam: "＋ টিম যোগ করুন",
    tournName: "টুর্নামেন্টের নাম *", banner: "ব্যানার ছবি (ঐচ্ছিক)", create: "তৈরি করুন",
    needTournName: "টুর্নামেন্টের নাম লাগবে", needTeamName: "টিমের নাম লাগবে",
    pickTourn: "টুর্নামেন্ট বাছাই করুন", noTournYet: "আগে একটা টুর্নামেন্ট বানান",
    players: "প্লেয়ার", played: "ম্যাচ", won: "জয়", lost: "হার", pts: "পয়েন্ট", nrr: "NRR",
    noStandings: "ম্যাচ শেষ হলে পয়েন্টস টেবিল এখানে আসবে",
    premiumTitle: "Premium পাস", premiumSub: "প্রফেশনাল ব্রডকাস্ট লুকের জন্য — শীঘ্রই আসছে",
    freeCol: "Free", proCol: "Premium", comingSoon: "শীঘ্রই আসছে — দাম ঠিক হলে এখানেই জানাবো",
    notifyMe: "আসলে জানাবেন", language: "ভাষা", themePref: "ওভারলে থিম",
    exportData: "ডেটা এক্সপোর্ট (JSON)", importData: "ডেটা ইমপোর্ট", wipe: "সব ডেটা মুছে ফেলুন",
    wipeQ: "সব ম্যাচ, টুর্নামেন্ট আর সেটিংস মুছে যাবে। নিশ্চিত?", yesWipe: "হ্যাঁ, মুছে ফেলুন",
    imported: "ডেটা ইমপোর্ট হয়েছে", badFile: "ফাইলটা ঠিক নাই",
    dls: "DLS ক্যালকুলেটর", dlsNote: "সরলীকৃত হিসাব — অফিসিয়াল DLS টেবিল নয়। বৃষ্টির ম্যাচে আনুমানিক টার্গেটের জন্য।",
    team1Score: "টিম ১-এর স্কোর", oversAvail1: "টিম ১ পেয়েছিল (ওভার)", oversAvail2: "টিম ২ পাবে (ওভার)",
    oversLeft: "এখন বাকি ওভার (পার স্কোরের জন্য)", wktsLost: "উইকেট পড়েছে",
    calc: "হিসাব করুন", revisedTarget: "রিভাইজড টার্গেট", parScore: "এখনকার পার স্কোর",
    applyTarget: "এই টার্গেট ম্যাচে বসান", targetSet: "টার্গেট বসানো হয়েছে",
    home: "হোম", deleteQ: "মুছে ফেলবেন?", yes: "হ্যাঁ", back: "← ফিরুন",
    vs: "বনাম", overs: "ওভার", accountNote: "লগইন করলে দুই ফোন সিঙ্ক আর পাবলিক Feed চালু হবে। লগইন ছাড়াও সব চলবে।",
    version: "Scrick Scorer",
  },
  en: { feed: "Feed", premium: "Premium", myCricket: "My Cricket", account: "Account",
    liveNow: "Live matches", myLive: "My live matches", quickActions: "Quick Actions",
    tournaments: "Tournaments", recent: "Recent matches", noMatches: "No matches yet — tap + to start",
    noTournaments: "No tournaments yet", localNote: "Guest mode shows this phone's matches; log in for public live + two-phone sync.",
    quickMatch: "Quick Match", quickMatchSub: "No tournament — just two team names",
    tournMatch: "Tournament Match", tournMatchSub: "Match inside a tournament",
    createTourn: "Create Tournament", createTournSub: "Start a new tournament",
    createTeam: "Create Team", createTeamSub: "Team inside a tournament",
    nplMatch: "NPL preset match", nplMatchSub: "3 teams, 45 players ready",
    titleOpt: "Match title (optional)", venue: "Venue", oversSide: "Overs per innings",
    playersSide: "Players per side", ballType: "Ball type", tennis: "Tennis", leather: "Leather", other: "Other",
    teamName: "Team name *", shortName: "Short name", squadOpt: "Squad (optional, one per line)",
    squadNote: "Leave squad blank and players are generated automatically.", presetPick: "Pick preset / tournament team",
    none: "— type my own —", startScoring: "🏏 Start scoring", saveUpcoming: "Save as upcoming",
    needNames: "Both team names are required and must differ",
    matches: "Matches", teams: "Teams", standings: "Standings", searchPh: "Search teams / tournaments…",
    live: "LIVE", upcoming: "Upcoming", finished: "Finished", all: "All",
    showInFeed: "Show live in Feed", addMatch: "＋ New match", addTeam: "＋ Add team",
    tournName: "Tournament name *", banner: "Banner image (optional)", create: "Create",
    needTournName: "Tournament name is required", needTeamName: "Team name is required",
    pickTourn: "Select tournament", noTournYet: "Create a tournament first",
    players: "players", played: "P", won: "W", lost: "L", pts: "Pts", nrr: "NRR",
    noStandings: "Points table appears after matches finish",
    premiumTitle: "Premium pass", premiumSub: "For a professional broadcast look — coming soon",
    freeCol: "Free", proCol: "Premium", comingSoon: "Coming soon — pricing will be announced here",
    notifyMe: "Notify me", language: "Language", themePref: "Overlay theme",
    exportData: "Export data (JSON)", importData: "Import data", wipe: "Delete all data",
    wipeQ: "All matches, tournaments and settings will be deleted. Sure?", yesWipe: "Yes, delete all",
    imported: "Data imported", badFile: "That file is not valid",
    dls: "DLS calculator", dlsNote: "Simplified estimate — not the official DLS table. For rain-shortened matches.",
    team1Score: "Team 1 score", oversAvail1: "Team 1 had (overs)", oversAvail2: "Team 2 gets (overs)",
    oversLeft: "Overs left now (for par score)", wktsLost: "Wickets lost",
    calc: "Calculate", revisedTarget: "Revised target", parScore: "Par score now",
    applyTarget: "Apply this target to the match", targetSet: "Target applied",
    home: "Home", deleteQ: "Delete this?", yes: "Yes", back: "← Back",
    vs: "vs", overs: "overs", accountNote: "Log in for two-phone sync and the public feed. Everything also works without login.",
    version: "Scrick Scorer — Step C (login + sync)",
  },
};
const sT = () => S[lang];
const ballLabel = (b) => ({ tennis: sT().tennis, leather: sT().leather, other: sT().other }[b] || b || "");

let view = "feed"; // feed|premium|mycricket|account|scorer|setup|quick|tourn-form|tourn|team-form
let myTab = "matches", searchQ = "";
let curTournId = null, tournTab = "matches", tournFilter = "all";

function syncActiveMatch() {
  if (!config) return;
  let rec = db.matches.find((m) => m.id === db.activeId);
  if (!rec) {
    rec = { id: uid("m"), title: "", venue: "", ballType: "leather", tournamentId: null,
      createdAt: Date.now(), started: true, config, events };
    db.matches.unshift(rec); db.activeId = rec.id;
  } else { rec.config = config; rec.events = events; rec.updatedAt = Date.now(); }
  saveDb();
}
function registerMatch(meta, cfg, started = true) {
  const rec = { id: uid("m"), createdAt: Date.now(), started, config: cfg, events: [], ...meta };
  db.matches.unshift(rec); db.activeId = rec.id;
  config = cfg; events = []; tab = "scoring";
  save(); saveDb();
  return rec;
}
function openMatch(id) {
  const rec = db.matches.find((m) => m.id === id);
  if (!rec) return;
  config = rec.config; events = rec.events || []; db.activeId = id;
  rec.started = true; saveDb();
  localStorage.setItem(KEY, JSON.stringify({ config, events }));
  tab = "scoring"; view = "scorer"; render();
}
function matchState(rec) {
  try { return derive(rec.config, rec.events || []); } catch { return null; }
}
function matchStatus(rec, s) {
  if (s?.phase === "done") return "finished";
  if (rec.started || (rec.events || []).length) return "live";
  return "upcoming";
}
function inningsLine(rec, s) {
  if (!s) return "";
  return s.innings.filter((i) => !i.superOver).map((inn) =>
    `${esc(rec.config.teams[inn.battingTeam].short || rec.config.teams[inn.battingTeam].name)} ${effectiveTotal(s, inn)}/${inn.wickets} (${oversText(inn.legalBalls)})`
  ).join(" · ");
}
function matchCardHtml(rec) {
  const L = sT(), s = matchState(rec), st = matchStatus(rec, s);
  const [a, b] = rec.config.teams;
  const tourn = db.tournaments.find((x) => x.id === rec.tournamentId);
  const badge = st === "live" ? `<span class="badge-live">● ${L.live}</span>`
    : st === "upcoming" ? `<span class="badge-up">${L.upcoming}</span>`
    : `<span class="badge-done">${L.finished}</span>`;
  return `<div class="mcard" data-a="open-match" data-v="${rec.id}" role="button" tabindex="0">
    <div class="mcard-top">${badge}<span class="mcard-meta">${rec.config.overs} ${L.overs}${rec.ballType ? " · " + ballLabel(rec.ballType) : ""}${tourn ? " · " + esc(tourn.name) : ""}</span>
      <button class="icon-btn" data-a="del-match" data-v="${rec.id}" aria-label="delete">🗑</button></div>
    <div class="mcard-teams"><span class="tchip" style="background:${a.colors?.primary || "#333"}">${esc((a.short || a.name).slice(0, 10))}</span>
      <b>${esc(a.name)}</b><span class="vs">${L.vs}</span>
      <span class="tchip" style="background:${b.colors?.primary || "#333"}">${esc((b.short || b.name).slice(0, 10))}</span>
      <b>${esc(b.name)}</b></div>
    ${inningsLine(rec, s) ? `<div class="mcard-score">${inningsLine(rec, s)}</div>` : ""}
    ${s?.result ? `<div class="mcard-result">🏆 ${esc(s.result)}</div>` : ""}
    ${rec.title || rec.venue ? `<div class="note">${esc([rec.title, rec.venue].filter(Boolean).join(" · "))}</div>` : ""}
  </div>`;
}
function tournCardHtml(tr) {
  const ms = db.matches.filter((m) => m.tournamentId === tr.id);
  const ts = db.teams.filter((x) => x.tournamentId === tr.id);
  return `<div class="mcard" data-a="tourn-open" data-v="${tr.id}" role="button" tabindex="0">
    ${tr.banner ? `<img class="tourn-banner" src="${tr.banner}" alt="">` : ""}
    <div class="mcard-teams"><b>🏆 ${esc(tr.name)}</b></div>
    <div class="note">${ts.length} ${sT().teams} · ${ms.length} ${sT().matches} · ${tr.overs} ${sT().overs} · ${ballLabel(tr.ballType)}${tr.venue ? " · " + esc(tr.venue) : ""}</div>
  </div>`;
}
function standings(tid) {
  const rows = new Map();
  const row = (name) => {
    const k = name.trim().toLowerCase();
    if (!rows.has(k)) rows.set(k, { name, p: 0, w: 0, l: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0 });
    return rows.get(k);
  };
  db.teams.filter((x) => x.tournamentId === tid).forEach((x) => row(x.name));
  for (const rec of db.matches.filter((m) => m.tournamentId === tid)) {
    const s = matchState(rec);
    if (!s || s.phase !== "done") continue;
    const inns = s.innings.filter((i) => !i.superOver);
    if (inns.length < 2) continue;
    const quota = rec.config.overs * 6;
    const sides = inns.map((inn) => {
      const maxW = Math.min(10, rec.config.teams[inn.battingTeam].players.length - 1);
      return { team: inn.battingTeam, runs: effectiveTotal(s, inn),
        balls: inn.wickets >= maxW ? quota : Math.min(inn.legalBalls, quota) };
    });
    const r0 = row(rec.config.teams[0].name), r1 = row(rec.config.teams[1].name);
    r0.p++; r1.p++;
    for (const sd of sides) {
      const mine = sd.team === 0 ? r0 : r1, opp = sd.team === 0 ? r1 : r0;
      mine.rf += sd.runs; mine.bf += sd.balls; opp.ra += sd.runs; opp.ba += sd.balls;
    }
    if (s.winner === 0) { r0.w++; r0.pts += 2; r1.l++; }
    else if (s.winner === 1) { r1.w++; r1.pts += 2; r0.l++; }
    else { r0.pts += 1; r1.pts += 1; }
  }
  return [...rows.values()].map((r) => ({ ...r,
    nrr: (r.bf ? r.rf / (r.bf / 6) : 0) - (r.ba ? r.ra / (r.ba / 6) : 0) }))
    .sort((a, b) => b.pts - a.pts || b.nrr - a.nrr || b.w - a.w);
}

function bottomNavHtml() {
  const L = sT();
  const item = (v, icon, label) =>
    `<button class="${view === v ? "on" : ""}" data-a="nav" data-v="${v}"><span>${icon}</span>${label}</button>`;
  return `<nav class="bottomnav">
    ${item("feed", "🏠", L.feed)}${item("premium", "👑", L.premium)}
    <button class="fab" data-a="plus" aria-label="create">＋</button>
    ${item("mycricket", "🏏", L.myCricket)}${item("account", "👤", L.account)}
  </nav>`;
}
function shellHtml(content) {
  return `<div class="shell">${content}</div>${bottomNavHtml()}`;
}
function topBarHtml(title) {
  return `<div class="topbar"><b>${title}</b>
    <button data-a="lang">${lang === "bn" ? "EN" : "বাং"}</button></div>`;
}

function feedHtml() {
  const L = sT();
  const feedVisible = (rec) => {
    const tr = db.tournaments.find((x) => x.id === rec.tournamentId);
    return !tr || tr.showInFeed !== false;
  };
  const live = db.matches.filter((m) => matchStatus(m, matchState(m)) === "live" && feedVisible(m));
  const recent = db.matches.filter((m) => matchStatus(m, matchState(m)) !== "live").slice(0, 6);
  const tile = (a, icon, label, sub) =>
    `<button class="tile" data-a="${a}"><span class="tile-ico">${icon}</span><b>${label}</b><small>${sub}</small></button>`;
  return shellHtml(`${topBarHtml('<img class="tlogo" src="brand-logo.png" alt="Scrick">')}
  <div class="pad shell-pad">
    <div class="hero"><div class="hero-t">${lang === "bn" ? "মাঠের ক্রিকেট, লাইভ!" : "Grassroots cricket, live!"}</div>
      <div class="hero-s">${L.localNote}</div></div>
    ${publicFeedHtml()}
    <h2>${L.liveNow}</h2>
    ${live.length ? live.map(matchCardHtml).join("") : `<p class="note">${L.noMatches}</p>`}
    <h2>${L.quickActions}</h2>
    <div class="tiles">
      ${tile("qa-quick", "⚡", L.quickMatch, L.quickMatchSub)}
      ${tile("qa-tourn", "🏆", L.createTourn, L.createTournSub)}
      ${tile("qa-team", "👥", L.createTeam, L.createTeamSub)}
      ${tile("qa-npl", "🇧🇩", L.nplMatch, L.nplMatchSub)}
    </div>
    <h2>${L.tournaments}</h2>
    ${db.tournaments.length ? db.tournaments.map(tournCardHtml).join("") : `<p class="note">${L.noTournaments}</p>`}
    ${recent.length ? `<h2>${L.recent}</h2>${recent.map(matchCardHtml).join("")}` : ""}
  </div>`);
}

function myCricketHtml() {
  const L = sT(), q = searchQ.trim().toLowerCase();
  const matchQ = (txt) => !q || txt.toLowerCase().includes(q);
  let body = "";
  if (myTab === "matches") {
    const list = db.matches.filter((m) => matchQ(
      [m.title, m.config.teams[0].name, m.config.teams[1].name].join(" ")));
    body = list.length ? list.map(matchCardHtml).join("") : `<p class="note">${L.noMatches}</p>`;
  } else if (myTab === "tournaments") {
    const list = db.tournaments.filter((x) => matchQ(x.name));
    body = list.length ? list.map(tournCardHtml).join("") : `<p class="note">${L.noTournaments}</p>`;
  } else {
    const list = db.teams.filter((x) => matchQ(x.name));
    body = list.length ? list.map((x) => {
      const tr = db.tournaments.find((y) => y.id === x.tournamentId);
      return `<div class="mcard"><div class="mcard-teams">
        <span class="tchip" style="background:${x.colors?.primary || "#333"}">${esc((x.short || x.name).slice(0, 10))}</span>
        <b>${esc(x.name)}</b>
        <button class="icon-btn" data-a="del-team" data-v="${x.id}" aria-label="delete">🗑</button></div>
        <div class="note">${(x.players || []).length} ${L.players}${tr ? " · " + esc(tr.name) : ""}</div></div>`;
    }).join("") : `<p class="note">${L.noTournaments}</p>`;
  }
  return shellHtml(`${topBarHtml("🏏 " + L.myCricket)}
  <div class="pad shell-pad">
    <div class="seg">${[["matches", L.matches], ["tournaments", L.tournaments], ["teams", L.teams]]
      .map(([v, label]) => `<button class="${myTab === v ? "on" : ""}" data-a="my-tab" data-v="${v}">${label}</button>`).join("")}</div>
    <input data-search="1" placeholder="${L.searchPh}" value="${esc(searchQ)}" style="margin-top:10px">
    <div style="margin-top:12px">${body}</div>
  </div>`);
}

function premiumHtml() {
  const L = sT();
  const rows = lang === "bn" ? [
    ["বল-বাই-বল স্কোরিং", "✓", "✓"], ["ক্যামেরা ওভারলে + স্কোরবাগ", "✓", "✓"],
    ["ফ্রি থিম (৬টা)", "✓", "✓"], ["PRO থিম (সব)", "—", "✓"],
    ["সব ব্রডকাস্ট গ্রাফিক", "✓", "✓"], ["স্পন্সর/টিকার কাস্টমাইজ", "✓", "✓"],
    ["অগ্রাধিকার সাপোর্ট", "—", "✓"],
  ] : [
    ["Ball-by-ball scoring", "✓", "✓"], ["Camera overlay + scorebug", "✓", "✓"],
    ["Free themes (6)", "✓", "✓"], ["PRO themes (all)", "—", "✓"],
    ["All broadcast graphics", "✓", "✓"], ["Sponsor/ticker customise", "✓", "✓"],
    ["Priority support", "—", "✓"],
  ];
  return shellHtml(`${topBarHtml("👑 " + L.premium)}
  <div class="pad shell-pad">
    <div class="hero hero-pro"><div class="hero-t">👑 ${L.premiumTitle}</div>
      <div class="hero-s">${L.premiumSub}</div></div>
    <div class="panel" style="margin:12px 0 0">
      <div class="row head"><span class="nm"></span><span class="num" style="width:64px">${L.freeCol}</span><span class="num" style="width:64px">${L.proCol}</span></div>
      ${rows.map(([f, a, b]) => `<div class="row"><span class="nm">${f}</span>
        <span class="num" style="width:64px">${a}</span><span class="num" style="width:64px;color:var(--gold)"><b>${b}</b></span></div>`).join("")}
    </div>
    <p class="note" style="margin-top:14px">${L.comingSoon}</p>
    <button class="go" data-a="premium-notify">🔔 ${L.notifyMe}</button>
  </div>`);
}

function accountHtml() {
  const L = sT();
  ctrl = loadCtrl();
  return shellHtml(`${topBarHtml("👤 " + L.account)}
  <div class="pad shell-pad">
    <p class="note">${L.accountNote}</p>
    ${accountCloudHtml()}
    <label>${L.language}</label>
    <div class="seg">
      <button class="${lang === "bn" ? "on" : ""}" data-a="acc-lang" data-v="bn">বাংলা</button>
      <button class="${lang === "en" ? "on" : ""}" data-a="acc-lang" data-v="en">English</button></div>
    <label>${L.themePref}</label>
    <select data-ch="acc-theme">${THEMES.map((th) =>
      `<option value="${th.id}" ${ctrl.theme === th.id ? "selected" : ""}>${lang === "bn" ? th.name : th.nameEn}${th.pro ? " (PRO)" : ""}</option>`).join("")}</select>
    <label>${L.dls}</label>
    <button class="pick" data-a="dls-open">🌧 ${L.dls}</button>
    <label>${lang === "bn" ? "ডেটা" : "Data"}</label>
    <div class="menu">
      <button data-a="acc-export">⬇ ${L.exportData}</button>
      <button data-a="acc-import">⬆ ${L.importData}</button>
      <button data-a="acc-wipe" style="color:#ff9a8c">🗑 ${L.wipe}</button>
    </div>
    <input type="file" id="import-file" accept="application/json" hidden>
    <p class="note" style="margin-top:18px">${L.version}<br>${db.matches.length} ${L.matches} · ${db.tournaments.length} ${L.tournaments} · ${db.teams.length} ${L.teams}</p>
  </div>`);
}

// ---- Quick Match form ----
let qf = null;
function resetQf(tournamentId = null) {
  const tr = db.tournaments.find((x) => x.id === tournamentId);
  qf = { tournamentId, title: "", venue: tr?.venue || "", overs: tr?.overs || 10,
    players: 11, ballType: tr?.ballType || "tennis", toss: 0, decision: "bat",
    teams: [{ name: "", short: "", squad: "", preset: "" }, { name: "", short: "", squad: "", preset: "" }] };
}
function presetOptions(tournamentId) {
  const L = sT();
  const tournTeams = db.teams.filter((x) => x.tournamentId === tournamentId)
    .map((x) => ({ v: "team:" + x.id, label: x.name }));
  const npl = NPL_TEAMS.map((x) => ({ v: "npl:" + x.id, label: "NPL · " + x.name }));
  return [{ v: "", label: L.none }, ...tournTeams, ...npl];
}
function quickHtml() {
  const L = sT(), f = qf;
  const tr = db.tournaments.find((x) => x.id === f.tournamentId);
  const chipRow = (vals, cur, action) => `<div class="seg seg-wrap">${vals.map((v) =>
    `<button class="${cur === v ? "on" : ""}" data-a="${action}" data-v="${v}">${v}</button>`).join("")}</div>`;
  const teamBlock = (i) => `<div class="form-card"><h2>${i === 0 ? t().team1 : t().team2}</h2>
    <label>${L.presetPick}</label>
    <select data-ch="qf-preset" data-w="${i}">${presetOptions(f.tournamentId).map((o) =>
      `<option value="${o.v}" ${f.teams[i].preset === o.v ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>
    <label>${L.teamName}</label>
    <input data-qf="name${i}" value="${esc(f.teams[i].name)}" placeholder="${i === 0 ? "Brothers Warriors" : "Royal Strikers"}">
    <label>${L.shortName}</label>
    <input data-qf="short${i}" value="${esc(f.teams[i].short)}" placeholder="${i === 0 ? "BROTHERS" : "ROYAL"}">
    <label>${L.squadOpt}</label>
    <textarea data-qf="squad${i}" rows="4" placeholder="${lang === "bn" ? "আবিদ আলী\nএল আই সামাদ" : "Player one\nPlayer two"}">${esc(f.teams[i].squad)}</textarea>
  </div>`;
  return shellHtml(`${topBarHtml("⚡ " + (tr ? L.tournMatch : L.quickMatch))}
  <div class="pad shell-pad">
    ${tr ? `<p class="note">🏆 ${esc(tr.name)}</p>` : ""}
    <label>${L.titleOpt}</label><input data-qf="title" value="${esc(f.title)}">
    <label>${L.venue}</label><input data-qf="venue" value="${esc(f.venue)}">
    <label>${L.oversSide}</label>
    ${chipRow([6, 8, 10, 12, 15, 20, 30, 50], f.overs, "qf-overs")}
    <input type="number" min="1" max="50" value="${f.overs}" data-qf="oversCustom" style="margin-top:6px">
    <label>${L.playersSide}</label>
    ${chipRow([5, 6, 7, 8, 9, 10, 11], f.players, "qf-players")}
    <label>${L.ballType}</label>
    <div class="seg">${[["tennis", L.tennis], ["leather", L.leather], ["other", L.other]]
      .map(([v, label]) => `<button class="${f.ballType === v ? "on" : ""}" data-a="qf-ball" data-v="${v}">${label}</button>`).join("")}</div>
    ${teamBlock(0)}${teamBlock(1)}
    <p class="note">${L.squadNote}</p>
    <label>${t().tossWon}</label>
    <div class="seg">${[0, 1].map((i) =>
      `<button class="${f.toss === i ? "on" : ""}" data-a="qf-toss" data-v="${i}">${esc(f.teams[i].short || f.teams[i].name || (i === 0 ? t().team1 : t().team2))}</button>`).join("")}</div>
    <label>${t().decision}</label>
    <div class="seg">
      <button class="${f.decision === "bat" ? "on" : ""}" data-a="qf-dec" data-v="bat">${t().bat}</button>
      <button class="${f.decision === "bowl" ? "on" : ""}" data-a="qf-dec" data-v="bowl">${t().bowl}</button></div>
    <button class="go" data-a="qf-start">${L.startScoring}</button>
    <button class="pick" style="text-align:center;margin-top:8px" data-a="qf-upcoming">${L.saveUpcoming}</button>
    <button class="pick" style="text-align:center" data-a="nav" data-v="feed">${L.back}</button>
  </div>`);
}
function buildQuickTeams() {
  const colors = [{ primary: "#1f5a39", accent: "#e3c26b" }, { primary: "#4b1d8f", accent: "#ffd21f" }];
  return qf.teams.map((tm, i) => {
    const name = tm.name.trim();
    const short = (tm.short.trim() || name.split(/\s+/).map((w) => w[0]).join("").slice(0, 8)).toUpperCase();
    let players = tm.squad.split("\n").map((x) => x.trim()).filter(Boolean)
      .map((n, j) => ({ id: `q${i}-${j}`, name: n, pid: "" }));
    if (tm.preset.startsWith("npl:")) {
      const preset = NPL_TEAMS.find((x) => x.id === tm.preset.slice(4));
      if (preset) players = preset.players.slice(0, Math.max(qf.players, players.length || qf.players))
        .map((pl, j) => ({ id: `${preset.id}-${j}`, name: pl.name, pid: pl.pid }));
    }
    while (players.length < qf.players) {
      const j = players.length;
      players.push({ id: `q${i}-${j}`, name: lang === "bn" ? `${short} প্লেয়ার ${j + 1}` : `${short} Player ${j + 1}`, pid: "" });
    }
    const preset = tm.preset.startsWith("npl:") ? NPL_TEAMS.find((x) => x.id === tm.preset.slice(4)) : null;
    return { id: preset?.id || `quick-${i}-${Date.now().toString(36)}`, name, short,
      colors: preset?.colors || colors[i], players,
      captainId: players[0]?.id, keeperId: players[1]?.id };
  });
}
function startQuick(upcoming = false) {
  const [a, b] = qf.teams;
  if (!a.name.trim() || !b.name.trim() ||
      a.name.trim().toLowerCase() === b.name.trim().toLowerCase()) return toast(sT().needNames);
  const teams = buildQuickTeams();
  const battingFirst = qf.decision === "bat" ? qf.toss : 1 - qf.toss;
  const cfg = { teams, overs: qf.overs, battingFirst,
    maxOversPerBowler: Math.max(1, Math.ceil(qf.overs / 5)),
    toss: { winner: qf.toss, decision: qf.decision } };
  registerMatch({ title: qf.title.trim(), venue: qf.venue.trim(), ballType: qf.ballType,
    tournamentId: qf.tournamentId }, cfg, !upcoming);
  if (upcoming) { view = qf.tournamentId ? "tourn" : "mycricket"; toast(sT().upcoming + " ✓"); }
  else view = "scorer";
  render();
}

// ---- Tournament + Team forms/pages ----
let tf = null, teamForm = null;
function tournFormHtml() {
  const L = sT();
  return shellHtml(`${topBarHtml("🏆 " + L.createTourn)}
  <div class="pad shell-pad">
    <label>${L.tournName}</label><input data-tf="name" value="${esc(tf.name)}" placeholder="NPL Season 15">
    <label>${L.venue}</label><input data-tf="venue" value="${esc(tf.venue)}">
    <label>${L.oversSide}</label>
    <div class="seg seg-wrap">${[6, 8, 10, 12, 15, 20, 30, 50].map((v) =>
      `<button class="${tf.overs === v ? "on" : ""}" data-a="tf-overs" data-v="${v}">${v}</button>`).join("")}</div>
    <label>${L.ballType}</label>
    <div class="seg">${[["tennis", L.tennis], ["leather", L.leather], ["other", L.other]]
      .map(([v, label]) => `<button class="${tf.ballType === v ? "on" : ""}" data-a="tf-ball" data-v="${v}">${label}</button>`).join("")}</div>
    <label>${L.banner}</label>
    <input type="file" accept="image/*" data-ch="tf-banner">
    ${tf.banner ? `<img class="tourn-banner" src="${tf.banner}" alt="" style="margin-top:8px">` : ""}
    <button class="go" data-a="tf-create">${L.create}</button>
    <button class="pick" style="text-align:center;margin-top:8px" data-a="nav" data-v="feed">${L.back}</button>
  </div>`);
}
function teamFormHtml() {
  const L = sT();
  const swatches = ["#1f5a39", "#4b1d8f", "#d6336c", "#e8590c", "#0b3d91", "#b91c1c", "#0e7490", "#92400e"];
  return shellHtml(`${topBarHtml("👥 " + L.createTeam)}
  <div class="pad shell-pad">
    ${db.tournaments.length ? `
    <label>${L.pickTourn}</label>
    <select data-ch="teamf-tourn">${db.tournaments.map((x) =>
      `<option value="${x.id}" ${teamForm.tournamentId === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
    <label>${L.teamName}</label><input data-teamf="name" value="${esc(teamForm.name)}">
    <label>${L.shortName}</label><input data-teamf="short" value="${esc(teamForm.short)}">
    <label>${lang === "bn" ? "টিমের রং" : "Team colour"}</label>
    <div class="seg">${swatches.map((c) =>
      `<button class="${teamForm.color === c ? "on" : ""}" data-a="teamf-color" data-v="${c}" style="background:${c};min-height:44px" aria-label="${c}"></button>`).join("")}</div>
    <label>${L.squadOpt}</label>
    <textarea data-teamf="squad" rows="6">${esc(teamForm.squad)}</textarea>
    <p class="note">${L.squadNote}</p>
    <button class="go" data-a="teamf-create">${L.create}</button>`
    : `<p class="note">${L.noTournYet}</p>
       <button class="go" data-a="qa-tourn">${L.createTourn}</button>`}
    <button class="pick" style="text-align:center;margin-top:8px" data-a="nav" data-v="feed">${L.back}</button>
  </div>`);
}
function tournHtml() {
  const L = sT();
  const tr = db.tournaments.find((x) => x.id === curTournId);
  if (!tr) { view = "feed"; return feedHtml(); }
  let body = "";
  if (tournTab === "matches") {
    const list = db.matches.filter((m) => m.tournamentId === tr.id)
      .filter((m) => tournFilter === "all" || matchStatus(m, matchState(m)) === tournFilter);
    body = `<div class="seg seg-wrap" style="margin-bottom:10px">${[["all", L.all], ["live", L.live],
      ["upcoming", L.upcoming], ["finished", L.finished]]
      .map(([v, label]) => `<button class="${tournFilter === v ? "on" : ""}" data-a="tourn-filter" data-v="${v}">${label}</button>`).join("")}</div>
      ${list.length ? list.map(matchCardHtml).join("") : `<p class="note">${L.noMatches}</p>`}
      <button class="go" data-a="tourn-add-match">${L.addMatch}</button>`;
  } else if (tournTab === "teams") {
    const list = db.teams.filter((x) => x.tournamentId === tr.id);
    body = `${list.length ? list.map((x) => `<div class="mcard"><div class="mcard-teams">
        <span class="tchip" style="background:${x.colors?.primary || "#333"}">${esc((x.short || x.name).slice(0, 10))}</span>
        <b>${esc(x.name)}</b>
        <button class="icon-btn" data-a="del-team" data-v="${x.id}" aria-label="delete">🗑</button></div>
        <div class="note">${(x.players || []).length} ${L.players}${(x.players || []).length ? ": " + esc(x.players.map((p) => p.name).join(", ")) : ""}</div></div>`).join("")
      : `<p class="note">${L.noTournaments}</p>`}
      <button class="go" data-a="tourn-add-team">${L.addTeam}</button>`;
  } else {
    const rows = standings(tr.id);
    body = rows.some((r) => r.p > 0) ? `<div class="panel" style="margin:0">
      <div class="row head"><span class="nm">${sT().teams}</span><span class="num">${L.played}</span>
        <span class="num">${L.won}</span><span class="num">${L.lost}</span>
        <span class="num">${L.pts}</span><span class="num" style="width:64px">${L.nrr}</span></div>
      ${rows.map((r, i) => `<div class="row ${i === 0 ? "on" : ""}"><span class="nm">${i + 1}. ${esc(r.name)}</span>
        <span class="num">${r.p}</span><span class="num">${r.w}</span><span class="num">${r.l}</span>
        <span class="num"><b>${r.pts}</b></span>
        <span class="num" style="width:64px">${r.nrr >= 0 ? "+" : ""}${r.nrr.toFixed(3)}</span></div>`).join("")}
      </div>` : `<p class="note">${L.noStandings}</p>`;
  }
  return shellHtml(`${topBarHtml("🏆 " + esc(tr.name))}
  <div class="pad shell-pad">
    ${tr.banner ? `<img class="tourn-banner" src="${tr.banner}" alt="">` : ""}
    <p class="note">${tr.overs} ${L.overs} · ${ballLabel(tr.ballType)}${tr.venue ? " · " + esc(tr.venue) : ""}</p>
    <div class="ov-row"><span>${L.showInFeed}</span>
      <button class="ov-switch ${tr.showInFeed !== false ? "on" : ""}" data-a="tourn-feed-toggle" aria-label="${L.showInFeed}"><i></i></button></div>
    <div class="seg" style="margin:10px 0">${[["matches", L.matches], ["teams", L.teams], ["standings", L.standings]]
      .map(([v, label]) => `<button class="${tournTab === v ? "on" : ""}" data-a="tourn-tab" data-v="${v}">${label}</button>`).join("")}</div>
    ${body}
    <button class="pick" style="text-align:center;margin-top:12px" data-a="nav" data-v="mycricket">${L.back}</button>
  </div>`);
}

// ---- DLS (সরলীকৃত) ----
let dls = { score1: "", overs1: 20, overs2: 12, oversLeft: 6, wkts: 3, result: null };
function dlsResource(oversLeft, wktsLost) {
  const base = 100 * (1 - Math.exp(-Math.max(0, oversLeft) / 28)) / (1 - Math.exp(-50 / 28));
  const wicketFactor = [1, .93, .85, .75, .63, .5, .37, .25, .15, .07, 0][Math.min(10, Math.max(0, wktsLost))];
  return base * wicketFactor;
}
function dlsSheet() {
  const L = sT();
  const field = (k, label, min, max) => `<label>${label}</label>
    <input type="number" min="${min}" max="${max}" data-dls="${k}" value="${dls[k]}">`;
  sheet("🌧 " + L.dls, `
    ${field("score1", L.team1Score, 0, 999)}
    ${field("overs1", L.oversAvail1, 1, 50)}
    ${field("overs2", L.oversAvail2, 1, 50)}
    ${field("oversLeft", L.oversLeft, 0, 50)}
    ${field("wkts", L.wktsLost, 0, 10)}
    <button class="go" data-a="dls-calc">${L.calc}</button>
    ${dls.result ? `<div class="result" style="margin:14px 0 0">${L.revisedTarget}: ${dls.result.target}<br>
      <small>${L.parScore}: ${dls.result.par}</small></div>
      ${config ? `<button class="go" data-a="dls-apply">🎯 ${L.applyTarget} (${dls.result.target})</button>` : ""}` : ""}
    <p class="note">${L.dlsNote}</p>
    <button class="pick" style="text-align:center;margin-top:8px" data-a="close">${t().close}</button>`);
}
function plusSheet() {
  const L = sT();
  const item = (a, icon, label, sub) =>
    `<button class="plus-item" data-a="${a}"><span class="tile-ico">${icon}</span><span><b>${label}</b><br><small>${sub}</small></span></button>`;
  sheet("＋ " + (lang === "bn" ? "তৈরি করুন" : "Create"), `<div class="menu">
    ${item("qa-quick", "⚡", L.quickMatch, L.quickMatchSub)}
    ${item("qa-tourn-match", "🏏", L.tournMatch, L.tournMatchSub)}
    ${item("qa-tourn", "🏆", L.createTourn, L.createTournSub)}
    ${item("qa-team", "👥", L.createTeam, L.createTeamSub)}
    <button class="pick" style="text-align:center" data-a="close">${t().close}</button></div>`);
}
function confirmSheet(msg, action, v) {
  sheet(msg, `<button class="go" style="background:var(--red);color:#fff" data-a="${action}" data-v="${v || ""}">${sT().yes}</button>
    <button class="pick" style="text-align:center;margin-top:8px" data-a="close">${t().close}</button>`);
}


// ---- ধাপ C: লগইন + দুই ফোন সিঙ্ক + পাবলিক Feed ----
const C = {
  bn: { guest: "Guest মোড — লগইন ছাড়া সব ফিচার এই ফোনেই চলবে।",
    login: "লগইন", google: "Google দিয়ে লগইন", email: "ইমেইল", password: "পাসওয়ার্ড",
    emailLogin: "ইমেইলে লগইন", emailCreate: "নতুন অ্যাকাউন্ট বানান", signOut: "সাইন আউট",
    plan: "প্ল্যান", freePlan: "Free", loggedIn: "লগইন করা আছে",
    apiKeyNote: "Firebase apiKey একবার বসান (Scrick repo-র firebase-applet-config.json থেকে)। এটা পাবলিক আইডেন্টিফায়ার, গোপন নয় — এই ফোনেই সেভ থাকবে।",
    apiKeySave: "apiKey সেভ করুন", apiKeySet: "apiKey বসানো আছে ✓",
    sync: "দুই ফোন সিঙ্ক (Room)", roomNote: "লগইন করে Room চালু করলে স্কোর + ওভারলে কন্ট্রোল ক্লাউডে যাবে। ক্যামেরা ফোনে camera.html খুলে এই ৮ সংখ্যার কোড বসালেই লাইভ স্কোর আসবে। দর্শক লিংকও একই কোডে।",
    roomOn: "Room চালু করুন", roomOff: "Room বন্ধ করুন", roomCode: "Room কোড",
    copyCam: "ক্যামেরা লিংক কপি", copyView: "দর্শক লিংক কপি", needLogin: "আগে লগইন করুন",
    needMatch: "আগে একটা ম্যাচ শুরু করুন", copied2: "লিংক কপি হয়েছে",
    stOnline: "🟢 সিঙ্ক চলছে", stOffline: "🟡 অফলাইন — নেট ফিরলে পাঠাবে", stError: "🔴 সিঙ্ক ব্যর্থ — আবার চেষ্টা হবে", stOff: "⚪ সিঙ্ক বন্ধ",
    pending: "অপেক্ষমাণ", publicFeed: "পাবলিক লাইভ (ক্লাউড)", feedLoginNote: "লগইন করলে পাবলিক লাইভ ম্যাচ এখানে আসবে।",
    feedEmpty: "এখন পাবলিক লাইভ ম্যাচ নাই", feedErr: "পাবলিক Feed এখন পড়া যাচ্ছে না (Firestore rules আপডেট বাকি)। নিজের ম্যাচ নিচে আছে।",
    viewer: "দর্শক", liveTab: "Live", cardTab: "Scorecard", infoTab: "Info",
    waiting: "ম্যাচের ডেটার অপেক্ষায়… কোড ঠিক আছে কিনা দেখুন।", roleNote: "দর্শক মোড — শুধু দেখা যাবে, স্কোর বদলানো যাবে না।",
    loginFail: "লগইন হয়নি", noKey: "আগে apiKey বসান (Account পেজে)" },
  en: { guest: "Guest mode — everything works on this phone without login.",
    login: "Login", google: "Continue with Google", email: "Email", password: "Password",
    emailLogin: "Log in with email", emailCreate: "Create account", signOut: "Sign out",
    plan: "Plan", freePlan: "Free", loggedIn: "Logged in",
    apiKeyNote: "Paste the Firebase apiKey once (from firebase-applet-config.json in the Scrick repo). It is a public identifier, not a secret — saved on this phone only.",
    apiKeySave: "Save apiKey", apiKeySet: "apiKey saved ✓",
    sync: "Two-phone sync (Room)", roomNote: "Log in and turn the Room on to send score + overlay control to the cloud. On the camera phone open camera.html and enter this 8-digit code. The viewer link uses the same code.",
    roomOn: "Turn Room on", roomOff: "Turn Room off", roomCode: "Room code",
    copyCam: "Copy camera link", copyView: "Copy viewer link", needLogin: "Log in first",
    needMatch: "Start a match first", copied2: "Link copied",
    stOnline: "🟢 Syncing", stOffline: "🟡 Offline — will send when back", stError: "🔴 Sync failed — will retry", stOff: "⚪ Sync off",
    pending: "pending", publicFeed: "Public live (cloud)", feedLoginNote: "Log in to see public live matches here.",
    feedEmpty: "No public live matches now", feedErr: "Public feed cannot be read yet (Firestore rules update pending). Your matches are below.",
    viewer: "Viewer", liveTab: "Live", cardTab: "Scorecard", infoTab: "Info",
    waiting: "Waiting for match data… check the code.", roleNote: "Viewer mode — read only, scoring is locked.",
    loginFail: "Login failed", noKey: "Paste the apiKey first (Account page)" },
};
const cT = () => C[lang];
let cloudUser = null, syncStat = { state: "off", pending: 0 };
let room = null;
try { room = JSON.parse(localStorage.getItem("sk-room")); } catch {}
const saveRoom = () => room ? localStorage.setItem("sk-room", JSON.stringify(room))
                            : localStorage.removeItem("sk-room");
let publicRooms = null, publicErr = false;
let viewerRoom = null, viewerData = null, viewerTab = "live", viewerUnsub = null;

function roomPayload() {
  const rec = db.matches.find((m) => m.id === db.activeId);
  const s = config ? state() : null;
  return { v: 1, kind: "scrick-scorer",
    match: config ? { config, events } : null,
    ctrl: loadCtrl(),
    meta: { title: rec?.title || "", venue: rec?.venue || "",
      ballType: rec?.ballType || "", tournamentId: rec?.tournamentId || null,
      teams: config ? config.teams.map((x) => x.name) : [],
      status: s ? (s.phase === "done" ? "finished" : "live") : "upcoming",
      result: s?.result || "", updatedAt: Date.now() } };
}
let publishTimer = null;
function queuePublish() {
  if (!room?.on || !cloudUser || !config) return;
  clearTimeout(publishTimer);
  publishTimer = setTimeout(() => {
    publishRoom(room.code, roomPayload(), true).catch(() => {});
  }, 600);
}
function syncBadgeHtml() {
  const L = cT();
  const txt = { online: L.stOnline, offline: L.stOffline, error: L.stError, off: L.stOff }[syncStat.state];
  return `<p class="note">${txt}${syncStat.pending ? ` · ${syncStat.pending} ${L.pending}` : ""}</p>`;
}
function accountCloudHtml() {
  const L = cT();
  let h = `<label>${L.login}</label>`;
  if (cloudUser) {
    h += `<div class="panel" style="margin:0"><div class="row"><span class="nm">👤 ${esc(cloudUser.displayName || cloudUser.email || "")}<br><small>${esc(cloudUser.email || "")}</small></span>
      <span class="num" style="width:auto">${L.plan}: <b>${L.freePlan}</b></span></div></div>
      <button class="pick" data-a="cloud-signout" style="margin-top:8px">${L.signOut}</button>`;
  } else {
    h += `<p class="note">${L.guest}</p>
      <button class="go" data-a="cloud-google">🔐 ${L.google}</button>
      <input id="cl-email" type="email" placeholder="${L.email}" autocomplete="email" style="margin-top:10px">
      <input id="cl-pass" type="password" placeholder="${L.password}" autocomplete="current-password" style="margin-top:8px">
      <div class="seg" style="margin-top:8px">
        <button data-a="cloud-email">${L.emailLogin}</button>
        <button data-a="cloud-email-create">${L.emailCreate}</button></div>`;
  }
  if (!cloudConfigured()) {
    h += `<label>Firebase apiKey</label><p class="note">${L.apiKeyNote}</p>
      <input id="cl-apikey" placeholder="AIza…" autocomplete="off">
      <button class="pick" data-a="cloud-apikey" style="margin-top:8px">${L.apiKeySave}</button>`;
  }
  h += `<label>${L.sync}</label><p class="note">${L.roomNote}</p>${syncBadgeHtml()}`;
  if (room?.on) {
    h += `<div class="result" style="margin:8px 0">${L.roomCode}: ${room.code}</div>
      <div class="seg"><button data-a="room-copy-cam">🎥 ${L.copyCam}</button>
      <button data-a="room-copy-view">👀 ${L.copyView}</button></div>
      <button class="pick" data-a="room-off" style="margin-top:8px;color:#ff9a8c">${L.roomOff}</button>`;
  } else {
    h += `<button class="go" data-a="room-on">📡 ${L.roomOn}</button>`;
  }
  return h;
}
function publicFeedHtml() {
  const L = cT();
  let body;
  if (!cloudUser) body = `<p class="note">${L.feedLoginNote}</p>`;
  else if (publicErr) body = `<p class="note">${L.feedErr}</p>`;
  else if (!publicRooms) body = `<p class="note">…</p>`;
  else if (!publicRooms.length) body = `<p class="note">${L.feedEmpty}</p>`;
  else body = publicRooms.map((r) => {
    const m = r.payload.meta || {};
    return `<div class="mcard" data-a="open-viewer" data-v="${r.roomId}" role="button" tabindex="0">
      <div class="mcard-top"><span class="badge-live">● ${sT().live}</span>
      <span class="mcard-meta">${esc(m.title || m.venue || "")}</span></div>
      <div class="mcard-teams"><b>${esc((m.teams || []).join(" " + sT().vs + " "))}</b></div>
      ${m.result ? `<div class="mcard-result">🏆 ${esc(m.result)}</div>` : ""}</div>`;
  }).join("");
  return `<h2>${L.publicFeed}</h2>${body}`;
}
async function refreshPublicFeed() {
  if (!cloudUser || !cloudConfigured()) return;
  try { publicRooms = await listPublicRooms(); publicErr = false; }
  catch { publicErr = true; publicRooms = null; }
  if (view === "feed") render();
}
function viewerHtml() {
  const L = cT();
  const head = `${topBarHtml("👀 " + L.viewer + (viewerRoom ? " · " + viewerRoom : ""))}`;
  if (!viewerData?.payload?.match) {
    return shellHtml(`${head}<div class="pad shell-pad"><p class="note">${L.waiting}</p>
      ${!cloudConfigured() ? `<p class="note">${L.noKey}</p>` : ""}
      <button class="pick" data-a="nav" data-v="feed">${sT().back}</button></div>`);
  }
  const { config: vc, events: ve } = viewerData.payload.match;
  const meta = viewerData.payload.meta || {};
  let vs = null;
  try { vs = derive(vc, ve || []); } catch {}
  const seg = `<div class="seg">${[["live", L.liveTab], ["card", L.cardTab], ["info", L.infoTab]]
    .map(([v, label]) => `<button class="${viewerTab === v ? "on" : ""}" data-a="viewer-tab" data-v="${v}">${label}</button>`).join("")}</div>`;
  let body = "";
  if (viewerTab === "info" || !vs) {
    body = `<div class="panel" style="margin:12px 0 0">
      <div class="row"><span class="nm">${esc(vc.teams[0].name)} ${sT().vs} ${esc(vc.teams[1].name)}</span></div>
      <div class="row"><span class="nm">${vc.overs} ${sT().overs}${meta.venue ? " · " + esc(meta.venue) : ""}${meta.title ? " · " + esc(meta.title) : ""}</span></div>
      ${vs?.result ? `<div class="row"><span class="nm">🏆 ${esc(vs.result)}</span></div>` : ""}
      </div><p class="note">${L.roleNote}</p>`;
  } else {
    const rec = { config: vc, events: ve || [] };
    const inn = vs.innings[vs.innings.length - 1];
    const batTeam = vc.teams[inn.battingTeam];
    const nameOf = (id) => vc.teams.flatMap((x) => x.players).find((p) => p.id === id)?.name || "";
    const batRows = Object.entries(inn.batters).map(([id, b]) =>
      `<div class="row"><span class="nm">${esc(nameOf(id))}${id === inn.strikerId ? " *" : ""}</span>
       <span class="num" style="width:auto">${b.runs} (${b.balls})</span></div>`).join("");
    const bowlRows = Object.entries(inn.bowlers).map(([id, b]) =>
      `<div class="row"><span class="nm">${esc(nameOf(id))}</span>
       <span class="num" style="width:auto">${oversText(b.legalBalls)}-${b.maidens}-${b.runs}-${b.wickets}</span></div>`).join("");
    body = `<div class="hero" style="margin-top:12px"><div class="hero-t">${esc(batTeam.short || batTeam.name)} ${effectiveTotal(vs, inn)}/${inn.wickets} (${oversText(inn.legalBalls)})</div>
      <div class="hero-s">${esc(inningsLine(rec, vs))}${vs.result ? " · 🏆 " + esc(vs.result) : ""}</div></div>
      ${viewerTab === "live" ? `<div class="panel" style="margin:12px 0 0">${batRows || ""}</div>` :
        `<h2>${t().batting}</h2><div class="panel" style="margin:0">${batRows}</div>
         <h2>${t().bowler}</h2><div class="panel" style="margin:0">${bowlRows}</div>`}
      <p class="note">${L.roleNote}</p>`;
  }
  return shellHtml(`${head}<div class="pad shell-pad">${seg}${body}
    <button class="pick" data-a="nav" data-v="feed" style="margin-top:10px">${sT().back}</button></div>`);
}
async function openViewer(code) {
  viewerRoom = code; viewerData = null; viewerTab = "live"; view = "viewer"; render();
  if (viewerUnsub) { try { viewerUnsub(); } catch {} viewerUnsub = null; }
  try {
    viewerUnsub = await subscribeRoom(code, (d) => {
      viewerData = d;
      if (view === "viewer") render();
    }, () => {});
  } catch { /* apiKey না থাকলে waiting স্ক্রিনে নোট দেখাবে */ }
}

// ---- render + actions ----
function render() {
  closeSheet();
  if (view === "scorer") {
    if (!config) { view = "feed"; }
    else {
      const s = state();
      $("#app").innerHTML = tab === "card" ? scorecardHtml(s) : scoringHtml(s);
      maybePrompt(s);
      return;
    }
  }
  $("#app").innerHTML =
    view === "premium" ? premiumHtml() :
    view === "mycricket" ? myCricketHtml() :
    view === "account" ? accountHtml() :
    view === "setup" ? shellHtml(setupHtml()) :
    view === "quick" ? quickHtml() :
    view === "tourn-form" ? tournFormHtml() :
    view === "team-form" ? teamFormHtml() :
    view === "tourn" ? tournHtml() :
    view === "viewer" ? viewerHtml() : feedHtml();
  window.scrollTo(0, 0);
}

document.addEventListener("input", (e) => {
  if (e.target.dataset.ov) { ctrl[e.target.dataset.ov] = e.target.value; saveOv(); return; }
  if (e.target.dataset.pt) {
    const [i, k] = e.target.dataset.pt.split(":");
    ctrl.points[+i][k] = ["played", "won", "pts"].includes(k) ? +e.target.value || 0 : e.target.value;
    saveOv(); return;
  }
  if (e.target.dataset.search) {
    searchQ = e.target.value;
    const pos = e.target.selectionStart; render();
    const el = document.querySelector("[data-search]");
    el?.focus(); el?.setSelectionRange(pos, pos); return;
  }
  if (e.target.dataset.qf) {
    const k = e.target.dataset.qf;
    if (k === "oversCustom") qf.overs = Math.max(1, Math.min(50, +e.target.value || 10));
    else if (/^(name|short|squad)[01]$/.test(k)) qf.teams[+k.slice(-1)][k.slice(0, -1)] = e.target.value;
    else qf[k] = e.target.value;
    return;
  }
  if (e.target.dataset.tf) { tf[e.target.dataset.tf] = e.target.value; return; }
  if (e.target.dataset.teamf) { teamForm[e.target.dataset.teamf] = e.target.value; return; }
  if (e.target.dataset.dls) { dls[e.target.dataset.dls] = +e.target.value || 0; return; }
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
      localStorage.setItem("scrick_lang", lang); render(); break;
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
    case "overlay": ctrl = loadCtrl(); overlaySheet(); break;
    case "ov-tab": ovTab = v; overlaySheet(); break;
    case "ov-toggle": ctrl.toggles[v] = !ctrl.toggles[v]; saveOv(); overlaySheet(); break;
    case "ov-trigger": {
      const act = activeTrigger(ctrl);
      ctrl.trigger = act?.id === v ? null : { id: v, at: Date.now() };
      saveOv(); overlaySheet(); break;
    }
    case "ov-ball": ctrl.ballType = v; saveOv(); overlaySheet(); break;
    case "ov-theme": ctrl.theme = v; saveOv(); overlaySheet(); break;
    case "ov-pp-on": ctrl.powerplay.on = !ctrl.powerplay.on; saveOv(); overlaySheet(); break;
    case "ov-pp-overs": ctrl.powerplay.overs = +v; saveOv(); overlaySheet(); break;
    case "ov-pp-type": ctrl.powerplay.type = v; saveOv(); overlaySheet(); break;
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
    case "home": view = "feed"; render(); break;
    case "nav": view = v; render(); break;
    case "plus": plusSheet(); break;
    case "qa-quick": resetQf(null); view = "quick"; render(); break;
    case "qa-tourn-match": {
      if (!db.tournaments.length) { toast(sT().noTournYet); tf = { name: "", venue: "", overs: 16, ballType: "leather", banner: "" }; view = "tourn-form"; }
      else { resetQf(db.tournaments[0].id); view = "quick"; }
      render(); break;
    }
    case "qa-tourn": tf = { name: "", venue: "", overs: 16, ballType: "leather", banner: "" }; view = "tourn-form"; render(); break;
    case "qa-team":
      teamForm = { tournamentId: curTournId || db.tournaments[0]?.id || null, name: "", short: "", squad: "", color: "#1f5a39" };
      view = "team-form"; render(); break;
    case "qa-npl": view = "setup"; render(); break;
    case "open-match": openMatch(v); break;
    case "del-match": confirmSheet(sT().deleteQ, "del-match-yes", v); break;
    case "del-match-yes": {
      db.matches = db.matches.filter((m) => m.id !== v);
      if (db.activeId === v) { db.activeId = null; config = null; events = []; localStorage.removeItem(KEY); }
      saveDb(); render(); break;
    }
    case "del-team": confirmSheet(sT().deleteQ, "del-team-yes", v); break;
    case "del-team-yes": db.teams = db.teams.filter((x) => x.id !== v); saveDb(); render(); break;
    case "my-tab": myTab = v; render(); break;
    case "tourn-open": curTournId = v; tournTab = "matches"; tournFilter = "all"; view = "tourn"; render(); break;
    case "tourn-tab": tournTab = v; render(); break;
    case "tourn-filter": tournFilter = v; render(); break;
    case "tourn-feed-toggle": {
      const tr = db.tournaments.find((x) => x.id === curTournId);
      if (tr) { tr.showInFeed = tr.showInFeed === false; saveDb(); }
      render(); break;
    }
    case "tourn-add-match": resetQf(curTournId); view = "quick"; render(); break;
    case "tourn-add-team":
      teamForm = { tournamentId: curTournId, name: "", short: "", squad: "", color: "#1f5a39" };
      view = "team-form"; render(); break;
    case "qf-overs": qf.overs = +v; render(); break;
    case "qf-players": qf.players = +v; render(); break;
    case "qf-ball": qf.ballType = v; render(); break;
    case "qf-toss": qf.toss = +v; render(); break;
    case "qf-dec": qf.decision = v; render(); break;
    case "qf-start": startQuick(false); break;
    case "qf-upcoming": startQuick(true); break;
    case "tf-overs": tf.overs = +v; render(); break;
    case "tf-ball": tf.ballType = v; render(); break;
    case "tf-create": {
      if (!tf.name.trim()) { toast(sT().needTournName); break; }
      const tr = { id: uid("t"), name: tf.name.trim(), venue: tf.venue.trim(),
        overs: tf.overs, ballType: tf.ballType, banner: tf.banner || "", showInFeed: true, createdAt: Date.now() };
      db.tournaments.unshift(tr); saveDb();
      curTournId = tr.id; tournTab = "teams"; view = "tourn"; render(); break;
    }
    case "teamf-color": teamForm.color = v; render(); break;
    case "teamf-create": {
      if (!teamForm.name.trim()) { toast(sT().needTeamName); break; }
      const squad = teamForm.squad.split("\n").map((x) => x.trim()).filter(Boolean)
        .map((n, j) => ({ id: `tm-${j}`, name: n, pid: "" }));
      db.teams.unshift({ id: uid("tm"), tournamentId: teamForm.tournamentId,
        name: teamForm.name.trim(),
        short: (teamForm.short.trim() || teamForm.name.trim().slice(0, 8)).toUpperCase(),
        colors: { primary: teamForm.color, accent: "#e3c26b" }, players: squad });
      saveDb();
      curTournId = teamForm.tournamentId; tournTab = "teams"; view = "tourn"; render(); break;
    }
    case "premium-notify": toast(sT().comingSoon); break;
    case "acc-lang":
      lang = v; localStorage.setItem("scrick_lang", lang); render(); break;
    case "acc-export": {
      const data = JSON.stringify({ app: "scrick-scorer", version: 2, exportedAt: new Date().toISOString(),
        db, active: config ? { config, events } : null,
        lang, overlay: localStorage.getItem("sk-overlay-ctrl") }, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = "scrick-scorer-backup.json"; a.click();
      URL.revokeObjectURL(a.href); break;
    }
    case "acc-import": $("#import-file")?.click(); break;
    case "acc-wipe": confirmSheet(sT().wipeQ, "wipe-yes", ""); break;
    case "wipe-yes":
      ["scrick_v1", "scrick_v2", "sk-overlay-ctrl"].forEach((k) => localStorage.removeItem(k));
      db = { tournaments: [], teams: [], matches: [], activeId: null, seq: 1 };
      config = null; events = []; view = "feed"; render(); break;
    case "dls-open": dlsSheet(); break;
    case "dls-calc": {
      const r1 = dlsResource(dls.overs1, 0), r2 = dlsResource(dls.overs2, 0);
      const target = Math.floor((+dls.score1 || 0) * r2 / r1) + 1;
      const rLeft = dlsResource(dls.oversLeft, dls.wkts);
      const par = Math.max(0, Math.round(target - 1 - ((+dls.score1 || 0) * rLeft / r1)));
      dls.result = { target, par }; dlsSheet(); break;
    }
    case "dls-apply":
      if (config && dls.result) { closeSheet(); push({ type: "revise-target", target: dls.result.target }); toast(sT().targetSet); }
      break;

    case "cloud-google":
      if (!cloudConfigured()) { toast(cT().noKey); break; }
      signInGoogle().then(() => { toast("✓ " + cT().loggedIn); render(); refreshPublicFeed(); })
        .catch((e) => toast(cT().loginFail + ": " + (e.code || e.message)));
      break;
    case "cloud-email": case "cloud-email-create": {
      if (!cloudConfigured()) { toast(cT().noKey); break; }
      const em = $("#cl-email")?.value.trim(), pw = $("#cl-pass")?.value;
      if (!em || !pw) { toast(cT().email + " / " + cT().password); break; }
      signInEmail(em, pw, a === "cloud-email-create")
        .then(() => { toast("✓ " + cT().loggedIn); render(); refreshPublicFeed(); })
        .catch((e) => toast(cT().loginFail + ": " + (e.code || e.message)));
      break;
    }
    case "cloud-signout":
      signOutCloud().then(() => { publicRooms = null; render(); }); break;
    case "cloud-apikey": {
      const k = $("#cl-apikey")?.value || "";
      if (!k.trim()) break;
      setApiKey(k); toast("✓"); location.reload(); break;
    }
    case "room-on": {
      if (!cloudConfigured()) { toast(cT().noKey); break; }
      if (!cloudUser) { toast(cT().needLogin); break; }
      if (!config) { toast(cT().needMatch); break; }
      room = { code: String(Math.floor(10000000 + Math.random() * 90000000)), on: true };
      saveRoom(); render();
      publishRoom(room.code, roomPayload(), true)
        .then(() => toast("📡 " + room.code))
        .catch((e) => toast(cT().loginFail + ": " + (e.code || e.message)));
      break;
    }
    case "room-off": room = null; saveRoom(); render(); break;
    case "room-copy-cam": case "room-copy-view": {
      const link = location.origin + location.pathname.replace(/[^/]*$/, "") +
        (a === "room-copy-cam" ? "camera.html?room=" : "?match=") + room.code;
      navigator.clipboard?.writeText(link).then(() => toast(cT().copied2));
      break;
    }
    case "open-viewer": openViewer(v); break;
    case "viewer-tab": viewerTab = v; render(); break;
    case "new-match":
      closeSheet(); view = "feed"; render(); break;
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
document.addEventListener("change", (e) => {
  const ch = e.target.dataset.ch;
  if (ch === "qf-preset") {
    const i = +e.target.dataset.w, val = e.target.value;
    qf.teams[i].preset = val;
    if (val.startsWith("npl:")) {
      const p = NPL_TEAMS.find((x) => x.id === val.slice(4));
      if (p) { qf.teams[i].name = p.name; qf.teams[i].short = p.short;
        qf.teams[i].squad = p.players.map((pl) => pl.name).join("\n"); }
    } else if (val.startsWith("team:")) {
      const tm = db.teams.find((x) => x.id === val.slice(5));
      if (tm) { qf.teams[i].name = tm.name; qf.teams[i].short = tm.short || "";
        qf.teams[i].squad = (tm.players || []).map((pl) => pl.name).join("\n"); }
    }
    render(); return;
  }
  if (ch === "teamf-tourn") { teamForm.tournamentId = e.target.value; return; }
  if (ch === "acc-theme") { ctrl = loadCtrl(); ctrl.theme = e.target.value; saveCtrl(ctrl); toast("✓"); return; }
  if (ch === "tf-banner") {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900000) { toast(lang === "bn" ? "ছবিটা বেশি বড় (সর্বোচ্চ ~৯০০KB)" : "Image too large (max ~900KB)"); return; }
    const reader = new FileReader();
    reader.onload = () => { tf.banner = reader.result; render(); };
    reader.readAsDataURL(file);
    return;
  }
  if (e.target.id === "import-file") {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const data = JSON.parse(txt);
        if (!data.db?.matches) throw new Error("bad");
        db = data.db; saveDb();
        if (data.active?.config) {
          config = data.active.config; events = data.active.events || [];
          localStorage.setItem(KEY, JSON.stringify({ config, events }));
        }
        if (data.overlay) localStorage.setItem("sk-overlay-ctrl", data.overlay);
        toast(sT().imported); view = "feed"; render();
      } catch { toast(sT().badFile); }
    });
  }
});

// পুরনো চলতি ম্যাচ (v1) v2 তালিকায় মিরর — ডেটা নষ্ট হয় না।
if (config) syncActiveMatch();
const qp = new URLSearchParams(location.search);
if (qp.has("demo")) view = "scorer";
if (qp.get("view")) view = qp.get("view");
if (qp.get("mytab")) myTab = qp.get("mytab");
if (qp.get("tourn") === "first" && db.tournaments[0]) {
  curTournId = db.tournaments[0].id; view = "tourn";
  if (qp.get("tournTab")) tournTab = qp.get("tournTab");
}
if (view === "quick" && !qf) resetQf(null);
if (view === "tourn-form" && !tf) tf = { name: "", venue: "", overs: 16, ballType: "leather", banner: "" };
if (view === "team-form" && !teamForm)
  teamForm = { tournamentId: db.tournaments[0]?.id || null, name: "", short: "", squad: "", color: "#1f5a39" };
onAuth((u) => {
  const was = !!cloudUser;
  cloudUser = u;
  if (u && room?.on) queuePublish();
  if (u && !was) refreshPublicFeed();
  if (view === "account" || view === "feed") render();
});
onSyncStatus((st) => { syncStat = st; if (view === "account") render(); });
render();
if (qp.get("match")) openViewer(qp.get("match"));
if (qp.get("ov")) { ovTab = qp.get("ov"); ctrl = loadCtrl(); overlaySheet(); }
