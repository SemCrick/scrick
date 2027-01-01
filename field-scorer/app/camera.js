import { derive } from "./engine.js";
import { NPL_TEAMS } from "./presets.js";
import { THEMES, themeById, loadCtrl, saveCtrl, activeTrigger, TRIGGER_MS } from "./overlay.js?v=2";
import { drawGraphic } from "./graphics.js?v=2";
import { drawScorebug } from "./scorebug.js?v=1";
import { subscribeRoom, cloudConfigured } from "./cloud.js?v=1";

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
let ctrl = loadCtrl();
const urlTheme = new URLSearchParams(location.search).get("theme");
if (urlTheme) { ctrl.theme = urlTheme; saveCtrl(ctrl); }
const gfxParam = new URLSearchParams(location.search).get("gfx");
if (gfxParam) { ctrl.trigger = { id: gfxParam, at: Date.now() }; }
let theme = themeById(ctrl.theme);
const themeRow = document.querySelector("#themeRow");
THEMES.forEach((th) => {
  const b = document.createElement("button");
  b.textContent = th.name;
  b.className = th.id === theme.id ? "on" : "";
  b.onclick = () => {
    theme = th;
    ctrl.theme = th.id; saveCtrl(ctrl);
    themeRow.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
  };
  themeRow.appendChild(b);
});
let lastEventCount = -1;
let recorder = null, recChunks = [], replayChunks = [], replayRecorder = null;

// ---------- match state ----------
function demoState() {
  const mk = (tm) => ({ id: tm.id, name: tm.name, short: tm.short, colors: tm.colors,
    captainId: `${tm.id}-${tm.players.findIndex((pl) => pl.pid === tm.captainPid)}`,
    keeperId: `${tm.id}-0`,
    players: tm.players.slice(0, 11).map((pl, i) => ({ id: `${tm.id}-${i}`, name: pl.name, pid: pl.pid })) });
  const config = { teams: [mk(NPL_TEAMS[1]), mk(NPL_TEAMS[2])], overs: 16, battingFirst: 0,
    maxOversPerBowler: 4, toss: { winner: 0, decision: "bat" } };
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
    { type: "ball", batRuns: 0 }, { type: "ball", batRuns: 2 },
    { type: "ball", batRuns: 6 }, { type: "ball", batRuns: 1 },
    { type: "bowler", playerId: "triforce-5" },
    { type: "ball", batRuns: 4 }, { type: "ball", batRuns: 1 },
    { type: "ball", extra: "wide" }, { type: "ball", batRuns: 2 },
  ];
  return { config, events };
}
function loadState() {
  if (new URLSearchParams(location.search).get("demo")) return demoState();
  try {
    const raw = localStorage.getItem("field_scorer_v1") || localStorage.getItem("fs-match");
    if (!raw) return null;
    const { config, events } = JSON.parse(raw);
    return config ? { config, events } : null;
  } catch { return null; }
}
let match = loadState();
let remoteMatch = null, remoteCtrl = null, roomUnsub = null;
async function joinRoom(code) {
  const st = document.querySelector("#roomStatus");
  if (!/^\d{8}$/.test(code)) { st.textContent = "⚠ ৮ সংখ্যার কোড দিন।"; return; }
  if (!cloudConfigured()) {
    st.textContent = "⚠ আগে স্কোরার পেজের Account-এ Firebase apiKey বসান (একবার, এই ফোনে)।";
    return;
  }
  st.textContent = "📡 Room " + code + " — সংযোগ হচ্ছে…";
  try {
    if (roomUnsub) roomUnsub();
    roomUnsub = await subscribeRoom(code, (d) => {
      if (!d?.payload?.match) { st.textContent = "🟡 Room " + code + " — ডেটার অপেক্ষায়…"; return; }
      remoteMatch = d.payload.match;
      if (d.payload.ctrl) remoteCtrl = d.payload.ctrl;
      st.textContent = "🟢 Room " + code + " লাইভ — স্কোর আসছে স্কোরার ফোন থেকে।";
    }, (e) => { st.textContent = "🔴 Room সংযোগ ব্যর্থ: " + (e.code || e.message); });
    localStorage.setItem("fs-room-code", code);
  } catch (e) {
    st.textContent = "🔴 Room সংযোগ ব্যর্থ: " + (e.code || e.message);
  }
}
document.querySelector("#btnRoom").onclick = () =>
  joinRoom(document.querySelector("#inRoom").value.trim());
{
  const qpRoom = new URLSearchParams(location.search).get("room") ||
    localStorage.getItem("fs-room-code");
  if (qpRoom) {
    document.querySelector("#inRoom").value = qpRoom;
    if (new URLSearchParams(location.search).get("room")) joinRoom(qpRoom);
  }
}
setInterval(() => {
  const nextCtrl = remoteCtrl || loadCtrl();
  if (!gfxParam) ctrl = nextCtrl; else { const tr = ctrl.trigger; ctrl = nextCtrl; ctrl.trigger = tr; }
  theme = themeById(ctrl.theme);
  themeRow.querySelectorAll("button").forEach((x, i) =>
    x.classList.toggle("on", THEMES[i].id === theme.id));
  syncInputs();
  const next = remoteMatch || loadState();
  if (!next) return;
  if (next.events.length !== lastEventCount) {
    const last = next.events[next.events.length - 1];
    if (lastEventCount >= 0 && last?.type === "ball" && ctrl.toggles.autoCeleb) {
      if (last.wicket) anim = { text: "WICKET!", color: "#d64545", until: Date.now() + 3200 };
      else if (last.batRuns === 6) anim = { text: "SIX!", color: "#7b2ff7", until: Date.now() + 3200 };
      else if (last.batRuns === 4) anim = { text: "FOUR!", color: "#1c7ed6", until: Date.now() + 3200 };
    }
    lastEventCount = next.events.length;
  }
  match = next;
}, 400);

// ---------- overlay ctrl inputs ----------
function syncInputs() {
  const map = [["#inTitle", "titleText"], ["#inSponsor1", "sponsor1"], ["#inSponsor2", "sponsor2"]];
  for (const [sel, key] of map) {
    const el = $(sel);
    if (document.activeElement !== el && el.value !== (ctrl[key] || "")) el.value = ctrl[key] || "";
  }
}
for (const [sel, key] of [["#inTitle", "titleText"], ["#inSponsor1", "sponsor1"], ["#inSponsor2", "sponsor2"]]) {
  $(sel).addEventListener("input", (e) => { ctrl[key] = e.target.value; saveCtrl(ctrl); });
}
syncInputs();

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
if (new URLSearchParams(location.search).get("aspect") === "916") setAspect(true);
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
  const title = ctrl.toggles.title ? (ctrl.titleText || "").trim() : "";
  if (title) {
    ctx.font = `700 ${24 * u}px system-ui`;
    const tw = ctx.measureText(title).width + 36 * u;
    ctx.fillStyle = "rgba(6,18,10,.72)"; rr(W - tw - 24 * u, 22 * u, tw, 42 * u, 10 * u); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(title, W - tw - 6 * u, 53 * u);
  }

  // sponsor L-corner (rotates every 10s)
  const sponsors = ctrl.toggles.sponsor && !activeTrigger(ctrl)
    ? [ctrl.sponsor1?.trim(), ctrl.sponsor2?.trim()].filter(Boolean) : [];
  if (sponsors.length) {
    const sp = sponsors[Math.floor(Date.now() / 10000) % sponsors.length];
    ctx.font = `700 ${23 * u}px system-ui`;
    const sw = Math.min(ctx.measureText(sp).width + 34 * u, W * 0.62);
    const sy = H - (portrait ? 300 : 226) * u - (ctrl.toggles.ticker ? 52 * u : 0) - (ctrl.powerplay.on ? 48 * u : 0);
    ctx.fillStyle = "rgba(6,18,10,.78)"; rr(24 * u, sy, sw, 46 * u, 10 * u); ctx.fill();
    ctx.fillStyle = "#ffd21f"; rr(24 * u, sy, 8 * u, 46 * u, 4 * u); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.save(); ctx.beginPath(); ctx.rect(24 * u, sy, sw, 46 * u); ctx.clip();
    ctx.fillText(sp, 46 * u, sy + 31 * u); ctx.restore();
  }

  // scorebug
  let derived = null;
  if (match) {
    try {
      derived = derive(match.config, match.events);
      const inn = derived.innings[derived.innings.length - 1];
      if (inn && ctrl.toggles.scorebug) drawBug(derived, inn, W, H, u);
    } catch {}
  } else if (ctrl.toggles.scorebug) {
    ctx.fillStyle = "rgba(6,18,10,.8)";
    rr(24 * u, H - 130 * u, W - 48 * u, 106 * u, 16 * u); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `600 ${28 * u}px system-ui`;
    ctx.fillText("স্কোরার পেজে ম্যাচ শুরু করলে স্কোর এখানে আসবে", 48 * u, H - 68 * u);
  }

  // ticker (scrolling strip at the very bottom)
  if (ctrl.toggles.ticker && ctrl.tickerText?.trim()) {
    const th = 46 * u, ty = H - th;
    ctx.fillStyle = "rgba(6,10,16,.94)"; ctx.fillRect(0, ty, W, th);
    ctx.fillStyle = theme.accent || "#ffd21f"; ctx.fillRect(0, ty, W, 4 * u);
    ctx.font = `700 ${25 * u}px system-ui,"Noto Sans Bengali",sans-serif`;
    const txt = ctrl.tickerText.trim() + "   •   ";
    const tw = ctx.measureText(txt).width;
    const off = (Date.now() / 28) % tw;
    ctx.fillStyle = "#fff";
    for (let x = -off; x < W; x += tw) ctx.fillText(txt, x, ty + 33 * u);
  }

  // triggered broadcast graphic (auto-hides after TRIGGER_MS)
  const trig = activeTrigger(ctrl);
  if (trig && derived) {
    const inn = derived.innings[derived.innings.length - 1];
    if (inn) {
      const age = Date.now() - trig.at;
      const inP = Math.min(1, age / 420);
      const outP = Math.min(1, Math.max(0, (TRIGGER_MS - age) / 450));
      const ease = 1 - Math.pow(1 - inP, 3);
      ctx.save();
      ctx.globalAlpha = Math.min(ease, outP);
      ctx.translate(0, (1 - ease) * 46 * u);
      try {
        drawGraphic(ctx, { id: trig.id, s: derived, inn, ctrl, theme,
          W, H, u, portrait, logoImgs, events: match.events });
      } catch (e) { /* graphic data not ready yet */ }
      ctx.restore();
    }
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

function drawBug(s, inn, W, H, u) {
  const bt = s.config.teams[inn.battingTeam];
  const ft = s.config.teams[1 - inn.battingTeam];
  const total = inn.runs + (s.penaltyRuns?.[inn.battingTeam] || 0);
  const name = (team, id) => team.players.find((p) => p.id === id)?.name || "—";
  const bat = (id, star) => id ? { name: name(bt, id), star,
    runs: inn.batters[id]?.runs ?? 0, balls: inn.batters[id]?.balls ?? 0 } : null;
  const pp = ctrl.powerplay;
  let ribbon = "";
  if (s.result) ribbon = s.result;
  else if (inn.target) {
    const need = inn.target - total;
    const ballsLeft = (inn.superOver ? 6 : s.config.overs * 6) - inn.legalBalls;
    ribbon = need > 0 ? `${bt.short} need ${need} off ${ballsLeft} balls` : "Target reached";
  }
  drawScorebug(ctx, {
    W, H, u, portrait, theme, ctrl, bt, ft, logoImgs,
    total, wickets: inn.wickets,
    overs: `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`,
    crr: inn.legalBalls ? (total * 6 / inn.legalBalls).toFixed(2) : "0.00",
    batters: [bat(inn.strikerId, true), bat(inn.nonStrikerId, false)],
    bowler: inn.bowlerId ? { name: name(ft, inn.bowlerId),
      fig: (() => { const b = inn.bowlers[inn.bowlerId];
        return `${Math.floor(b.legalBalls / 6)}.${b.legalBalls % 6}-${b.maidens}-${b.runs}-${b.wickets}`; })() } : null,
    balls: inn.thisOver, ribbon,
    freeHit: !!inn.freeHit,
    ppLive: !!(pp.on && Math.floor(inn.legalBalls / 6) < pp.overs && !inn.complete),
  });
}
draw();
