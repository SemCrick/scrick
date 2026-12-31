import { derive } from "./engine.js";
import { NPL_TEAMS } from "./presets.js";

const $ = (s) => document.querySelector(s);
const canvas = $("#view"), ctx = canvas.getContext("2d");
const camVideo = $("#cam");
let stream = null, facing = "environment", portrait = false;
const logoImgs = {};
for (const id of ["royal", "brothers", "triforce"]) {
  const img = new Image();
  img.src = `logos/${id}.png`;
  logoImgs[id] = img;
}
let anim = null; // {text, sub, color, until}
// Broadcast themes (own designs, F&C-style theme switching)
const THEMES = [
  { id: "team", name: "টিম কালার", bg: "rgba(6,16,10,.88)", block: null, accent: null, text: "#fff", sub: "rgba(255,255,255,.82)", gold: "#ffd98a" },
  { id: "icc", name: "ICC Classic", bg: "rgba(8,20,60,.92)", block: "#123a8f", accent: "#ffd21f", text: "#fff", sub: "rgba(255,255,255,.85)", gold: "#ffd98a" },
  { id: "neon", name: "IPL Neon", bg: "rgba(16,4,36,.92)", block: "#5b21b6", accent: "#22d3ee", text: "#fff", sub: "#c4b5fd", gold: "#f0abfc" },
  { id: "sky", name: "Sky Sports", bg: "rgba(240,246,252,.95)", block: "#0b3d91", accent: "#e31837", text: "#0b1f3a", sub: "#33475f", gold: "#b45309" },
  { id: "green", name: "Club Green", bg: "rgba(6,32,18,.92)", block: "#14532d", accent: "#e3c26b", text: "#fff", sub: "rgba(255,255,255,.85)", gold: "#e3c26b" },
  { id: "royal", name: "Royal Purple", bg: "rgba(30,8,58,.92)", block: "#4b1d8f", accent: "#ffd21f", text: "#fff", sub: "#ddd6fe", gold: "#ffd98a" },
  { id: "sunset", name: "Sunset Orange", bg: "rgba(44,16,4,.92)", block: "#c2410c", accent: "#fbbf24", text: "#fff", sub: "#fed7aa", gold: "#fde68a" },
];
let theme = THEMES.find((th) => th.id === (new URLSearchParams(location.search).get("theme") || localStorage.getItem("fs-theme"))) || THEMES[0];
const themeRow = document.querySelector("#themeRow");
THEMES.forEach((th) => {
  const b = document.createElement("button");
  b.textContent = th.name;
  b.className = th.id === theme.id ? "on" : "";
  b.onclick = () => {
    theme = th;
    localStorage.setItem("fs-theme", th.id);
    themeRow.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
  };
  themeRow.appendChild(b);
});
let lastEventCount = -1;
let recorder = null, recChunks = [], replayChunks = [], replayRecorder = null;

// ---------- match state ----------
function demoState() {
  const mk = (tm) => ({ id: tm.id, name: tm.name, short: tm.short, colors: tm.colors,
    players: tm.players.slice(0, 11).map((pl, i) => ({ id: `${tm.id}-${i}`, name: pl.name, pid: pl.pid })) });
  const config = { teams: [mk(NPL_TEAMS[1]), mk(NPL_TEAMS[2])], overs: 16, battingFirst: 0, maxOversPerBowler: 4 };
  const events = [
    { type: "openers", strikerId: "brothers-0", nonStrikerId: "brothers-1" },
    { type: "bowler", playerId: "triforce-3" },
    { type: "ball", batRuns: 1 }, { type: "ball", batRuns: 4 },
    { type: "ball", batRuns: 6 }, { type: "ball", batRuns: 0 },
    { type: "ball", batRuns: 2 },
    { type: "ball", batRuns: 0, wicket: { kind: "bowled" } },
    { type: "new-batter", playerId: "brothers-3" },
    { type: "bowler", playerId: "triforce-4" },
    { type: "ball", batRuns: 1 }, { type: "ball", batRuns: 4 },
  ];
  return { config, events };
}
function loadState() {
  if (new URLSearchParams(location.search).get("demo")) return demoState();
  try {
    const raw = localStorage.getItem("fs-match");
    if (!raw) return null;
    const { config, events } = JSON.parse(raw);
    return config ? { config, events } : null;
  } catch { return null; }
}
let match = loadState();
setInterval(() => {
  const next = loadState();
  if (!next) return;
  if (next.events.length !== lastEventCount) {
    const last = next.events[next.events.length - 1];
    if (lastEventCount >= 0 && last?.type === "ball") {
      if (last.wicket) anim = { text: "WICKET!", color: "#d64545", until: Date.now() + 3200 };
      else if (last.batRuns === 6) anim = { text: "SIX!", color: "#7b2ff7", until: Date.now() + 3200 };
      else if (last.batRuns === 4) anim = { text: "FOUR!", color: "#1c7ed6", until: Date.now() + 3200 };
    }
    lastEventCount = next.events.length;
  }
  match = next;
}, 400);

// ---------- camera ----------
async function startCamera() {
  try {
    stream?.getTracks().forEach((tr) => tr.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: true,
    });
    camVideo.srcObject = stream;
    await camVideo.play();
    $("#btnCam").textContent = "📷 ক্যামেরা চালু আছে";
    startReplayBuffer();
  } catch (e) {
    $("#btnCam").textContent = "📷 ক্যামেরা অনুমতি দিন";
  }
}
$("#btnCam").onclick = startCamera;
$("#btnFlip").onclick = () => {
  facing = facing === "environment" ? "user" : "environment";
  startCamera();
};
$("#btnBroadcast").onclick = () => {
  document.body.classList.toggle("broadcast");
  document.documentElement.requestFullscreen?.().catch(() => {});
};
document.addEventListener("click", (e) => {
  if (document.body.classList.contains("broadcast") && e.target === canvas) {
    document.body.classList.remove("broadcast");
    document.exitFullscreen?.().catch(() => {});
  }
});
function setAspect(p) {
  portrait = p;
  canvas.width = p ? 720 : 1280;
  canvas.height = p ? 1280 : 720;
  $("#btn169").classList.toggle("on", !p);
  $("#btn916").classList.toggle("on", p);
}
$("#btn169").onclick = () => setAspect(false);
$("#btn916").onclick = () => setAspect(true);

// ---------- recording + replay ----------
function mixedStream() {
  const vs = canvas.captureStream(30);
  stream?.getAudioTracks().forEach((tr) => vs.addTrack(tr));
  return vs;
}
$("#btnRec").onclick = () => {
  const btn = $("#btnRec");
  if (recorder?.state === "recording") { recorder.stop(); return; }
  recChunks = [];
  recorder = new MediaRecorder(mixedStream(), { videoBitsPerSecond: 6_000_000 });
  recorder.ondataavailable = (e) => e.data.size && recChunks.push(e.data);
  recorder.onstop = () => {
    btn.classList.remove("on"); btn.textContent = "⏺ রেকর্ড";
    const blob = new Blob(recChunks, { type: recorder.mimeType });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `field-scorer-${Date.now()}.${recorder.mimeType.includes("mp4") ? "mp4" : "webm"}`;
    a.click();
  };
  recorder.start(1000);
  btn.classList.add("on"); btn.textContent = "⏹ রেকর্ডিং চলছে — থামাতে ট্যাপ";
};
function startReplayBuffer() {
  try {
    replayRecorder?.stop();
    replayChunks = [];
    replayRecorder = new MediaRecorder(mixedStream(), { videoBitsPerSecond: 4_000_000 });
    replayRecorder.ondataavailable = (e) => {
      if (e.data.size) { replayChunks.push(e.data); if (replayChunks.length > 14) replayChunks.shift(); }
    };
    replayRecorder.start(1000);
  } catch {}
}
$("#btnReplay").onclick = () => {
  if (!replayChunks.length) return;
  const rv = $("#replayVideo");
  rv.src = URL.createObjectURL(new Blob(replayChunks, { type: replayRecorder.mimeType }));
  rv.style.display = "block";
  rv.play().catch(() => {});
  const hide = () => { rv.style.display = "none"; rv.removeEventListener("ended", hide); };
  rv.addEventListener("ended", hide);
  setTimeout(hide, 12000);
};

// ---------- drawing ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function draw() {
  const W = canvas.width, H = canvas.height;
  // camera cover-fit
  ctx.fillStyle = "#0d1f14"; ctx.fillRect(0, 0, W, H);
  if (camVideo.readyState >= 2) {
    const vw = camVideo.videoWidth, vh = camVideo.videoHeight;
    const scale = Math.max(W / vw, H / vh);
    const dw = vw * scale, dh = vh * scale;
    ctx.drawImage(camVideo, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.font = `600 ${W * 0.03}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText("ক্যামেরা চালু করুন — স্কোরবোর্ড এখানে বসবে", W / 2, H / 2);
    ctx.textAlign = "left";
  }

  const u = W / 1280; // unit
  // LIVE badge + title
  ctx.fillStyle = "#d64545"; rr(24 * u, 22 * u, 104 * u, 42 * u, 10 * u); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = `800 ${26 * u}px system-ui`;
  ctx.fillText("● LIVE", 40 * u, 53 * u);
  const title = $("#inTitle").value.trim();
  if (title) {
    ctx.font = `700 ${24 * u}px system-ui`;
    const tw = ctx.measureText(title).width + 36 * u;
    ctx.fillStyle = "rgba(6,18,10,.72)"; rr(W - tw - 24 * u, 22 * u, tw, 42 * u, 10 * u); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(title, W - tw - 6 * u, 53 * u);
  }

  // sponsor L-corner (rotates every 10s)
  const sponsors = [$("#inSponsor1").value.trim(), $("#inSponsor2").value.trim()].filter(Boolean);
  if (sponsors.length) {
    const sp = sponsors[Math.floor(Date.now() / 10000) % sponsors.length];
    ctx.font = `700 ${23 * u}px system-ui`;
    const sw = Math.min(ctx.measureText(sp).width + 34 * u, W * 0.62);
    const sy = H - (portrait ? 300 : 226) * u;
    ctx.fillStyle = "rgba(6,18,10,.78)"; rr(24 * u, sy, sw, 46 * u, 10 * u); ctx.fill();
    ctx.fillStyle = "#ffd21f"; rr(24 * u, sy, 8 * u, 46 * u, 4 * u); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.save(); ctx.beginPath(); ctx.rect(24 * u, sy, sw, 46 * u); ctx.clip();
    ctx.fillText(sp, 46 * u, sy + 31 * u); ctx.restore();
  }

  // scorebug
  if (match) {
    try {
      const s = derive(match.config, match.events);
      const inn = s.innings[s.innings.length - 1];
      if (inn) drawScorebug(s, inn, W, H, u);
    } catch {}
  } else {
    ctx.fillStyle = "rgba(6,18,10,.8)";
    rr(24 * u, H - 130 * u, W - 48 * u, 106 * u, 16 * u); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `600 ${28 * u}px system-ui`;
    ctx.fillText("স্কোরার পেজে ম্যাচ শুরু করলে স্কোর এখানে আসবে", 48 * u, H - 68 * u);
  }

  // 4/6/wicket animation
  if (anim && Date.now() < anim.until) {
    const left = (anim.until - Date.now()) / 3200;
    const scale = 1 + Math.max(0, left - 0.85) * 2.2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, left * 3);
    ctx.translate(W / 2, H * 0.42);
    ctx.scale(scale, scale);
    ctx.font = `900 ${W * 0.11}px system-ui`;
    ctx.textAlign = "center";
    ctx.lineWidth = 10 * u; ctx.strokeStyle = "rgba(0,0,0,.55)";
    ctx.strokeText(anim.text, 0, 0);
    ctx.fillStyle = anim.color;
    ctx.fillText(anim.text, 0, 0);
    ctx.restore();
    ctx.textAlign = "left";
  }
  requestAnimationFrame(draw);
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function drawScorebug(s, inn, W, H, u) {
  const bt = s.config.teams[inn.battingTeam];
  const ft = s.config.teams[1 - inn.battingTeam];
  const total = inn.runs + (s.penaltyRuns?.[inn.battingTeam] || 0);
  const overs = `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`;
  const crr = inn.legalBalls ? (total * 6 / inn.legalBalls).toFixed(2) : "0.00";
  const name = (team, id) => team.players.find((p) => p.id === id)?.name || "—";
  const block = theme.block || bt.colors?.primary || "#1f5a39";
  const accent = theme.accent || bt.colors?.accent || "#ffd21f";

  const barH = (portrait ? 210 : 138) * u;
  const x0 = 28 * u, x1 = W - 28 * u, y = H - barH - 26 * u;
  const slant = 26 * u;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.55)";
  ctx.shadowBlur = 22 * u;
  ctx.shadowOffsetY = 6 * u;
  // main strip with gradient
  const grad = ctx.createLinearGradient(x0, y, x0, y + barH);
  if (theme.id === "sky") { grad.addColorStop(0, "#ffffff"); grad.addColorStop(1, "#dbe7f5"); }
  else { grad.addColorStop(0, "rgba(22,30,40,.96)"); grad.addColorStop(1, "rgba(6,10,16,.96)"); }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x0 + slant, y); ctx.lineTo(x1, y); ctx.lineTo(x1 - slant, y + barH);
  ctx.lineTo(x0, y + barH); ctx.closePath(); ctx.fill();
  ctx.shadowColor = "transparent";
  // accent top line
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(x0 + slant, y); ctx.lineTo(x1, y); ctx.lineTo(x1 - 4 * u, y + 5 * u);
  ctx.lineTo(x0 + slant - 4 * u, y + 5 * u); ctx.closePath(); ctx.fill();
  ctx.restore();

  // team block (slanted, gradient)
  const blockW = (portrait ? 330 : 480) * u;
  const bg2 = ctx.createLinearGradient(x0, y, x0 + blockW, y + barH);
  bg2.addColorStop(0, shade(block.startsWith("#") ? block : "#1f5a39", 1.25));
  bg2.addColorStop(1, shade(block.startsWith("#") ? block : "#1f5a39", 0.62));
  ctx.fillStyle = bg2;
  ctx.beginPath();
  ctx.moveTo(x0 + slant, y); ctx.lineTo(x0 + blockW, y);
  ctx.lineTo(x0 + blockW - slant, y + barH); ctx.lineTo(x0, y + barH);
  ctx.closePath(); ctx.fill();
  // gloss
  ctx.fillStyle = "rgba(255,255,255,.10)";
  ctx.beginPath();
  ctx.moveTo(x0 + slant, y); ctx.lineTo(x0 + blockW, y);
  ctx.lineTo(x0 + blockW - slant / 2, y + barH * 0.42); ctx.lineTo(x0 + slant / 2, y + barH * 0.42);
  ctx.closePath(); ctx.fill();

  // logo
  const logo = logoImgs[bt.id];
  let tx = x0 + 30 * u;
  if (logo?.complete && logo.naturalWidth) {
    const lh = barH * 0.82, lw = lh * logo.naturalWidth / logo.naturalHeight;
    ctx.drawImage(logo, tx, y + (barH - lh) / 2, lw, lh);
    tx += lw + 16 * u;
  }
  ctx.fillStyle = "#fff";
  ctx.font = `800 ${23 * u}px system-ui`;
  ctx.fillText(`${bt.short}  vs ${ft.short}`, tx, y + 40 * u);
  ctx.font = `900 ${64 * u}px system-ui`;
  ctx.fillText(`${total}/${inn.wickets}`, tx - 2 * u, y + 104 * u);
  ctx.font = `700 ${24 * u}px system-ui`;
  ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.fillText(`${overs} ov  •  CRR ${crr}${inn.freeHit ? "  •  FREE HIT" : ""}`, tx, y + barH - 16 * u);

  // batters (name left, runs/balls right-aligned)
  const mx = x0 + blockW + 34 * u;
  const colR = x0 + blockW + (portrait ? 260 : 360) * u;
  const batRow = (id, star, ry) => {
    if (!id) return;
    const c = inn.batters[id];
    ctx.font = `600 ${29 * u}px system-ui`;
    ctx.fillStyle = theme.text;
    ctx.fillText(name(bt, id) + (star ? " *" : ""), mx, ry);
    ctx.font = `800 ${29 * u}px system-ui`;
    const runs = c ? String(c.runs) : "0";
    ctx.fillText(runs, colR - ctx.measureText(runs).width, ry);
    ctx.font = `600 ${23 * u}px system-ui`;
    ctx.fillStyle = theme.sub;
    ctx.fillText(c ? `(${c.balls})` : "(0)", colR + 10 * u, ry);
  };
  batRow(inn.strikerId, true, y + 52 * u);
  batRow(inn.nonStrikerId, false, y + 96 * u);

  // right side: bowler + this over
  const rx = colR + 110 * u;
  if (inn.bowlerId) {
    const b = inn.bowlers[inn.bowlerId];
    ctx.font = `600 ${26 * u}px system-ui`;
    ctx.fillStyle = theme.gold;
    ctx.fillText(name(ft, inn.bowlerId), rx, y + 52 * u);
    ctx.font = `800 ${26 * u}px system-ui`;
    ctx.fillStyle = theme.text;
    ctx.fillText(`${Math.floor(b.legalBalls / 6)}.${b.legalBalls % 6}-${b.maidens}-${b.runs}-${b.wickets}`,
      rx, y + 90 * u);
  }
  let cx = rx;
  const chipY = y + barH - 42 * u;
  ctx.font = `700 ${21 * u}px system-ui`;
  for (const label of inn.thisOver.slice(-9)) {
    const w = Math.max(36 * u, ctx.measureText(label).width + 18 * u);
    ctx.fillStyle = label === "W" ? "#d64545" : label === "6" ? "#7b2ff7"
      : label === "4" ? "#1c7ed6" : (theme.id === "sky" ? "rgba(11,31,58,.14)" : "rgba(255,255,255,.16)");
    rr(cx, chipY, w, 32 * u, 16 * u); ctx.fill();
    ctx.fillStyle = (theme.id === "sky" && !["W", "4", "6"].includes(label)) ? theme.text : "#fff";
    ctx.fillText(label, cx + 9 * u, chipY + 23 * u);
    cx += w + 7 * u;
  }

  // target / result ribbon
  let ribbon = "";
  if (s.result) ribbon = s.result;
  else if (inn.target) {
    const need = inn.target - total;
    const ballsLeft = (inn.superOver ? 6 : s.config.overs * 6) - inn.legalBalls;
    ribbon = need > 0 ? `${bt.short} need ${need} off ${ballsLeft} balls` : "Target reached";
  }
  if (ribbon) {
    ctx.font = `800 ${25 * u}px system-ui`;
    const rw = ctx.measureText(ribbon).width + 40 * u;
    const ry2 = y - 52 * u;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(x1 - rw, ry2); ctx.lineTo(x1, ry2);
    ctx.lineTo(x1 - slant * 0.7, ry2 + 40 * u); ctx.lineTo(x1 - rw - slant * 0.7, ry2 + 40 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#111";
    ctx.fillText(ribbon, x1 - rw + 8 * u, ry2 + 29 * u);
  }
}
draw();
