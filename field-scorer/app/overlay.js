// Overlay control state — shared by scorer panel (index) and camera page.
// Clean-room own design. State lives in localStorage; camera polls it.
export const CTRL_KEY = "fs-overlay-ctrl";

// 12 themes, each with its OWN layout geometry (not just colours).
// layout drives app/scorebug.js; family drives graphics-card framing.
export const THEMES = [
  { id: "team", name: "টিম কালার", nameEn: "Team Colour", pro: false, layout: "slant",
    bg: "rgba(6,16,10,.88)", block: null, accent: null, text: "#fff", sub: "rgba(255,255,255,.82)", gold: "#ffd98a",
    pv: ["#101820", "#d6336c", "#ffd21f"] },
  { id: "icc", name: "Classic TV Bar", nameEn: "Classic TV Bar", pro: false, layout: "compact",
    bg: "rgba(8,20,60,.94)", block: "#123a8f", accent: "#ffd21f", text: "#fff", sub: "rgba(255,255,255,.85)", gold: "#ffd98a",
    pv: ["#08143c", "#123a8f", "#ffd21f"] },
  { id: "green", name: "বাংলা লিগ", nameEn: "Bangla League", pro: false, layout: "ribbon",
    bg: "rgba(4,34,24,.94)", block: "#006a4e", accent: "#f5c542", text: "#fff", sub: "#9dd5be", gold: "#f5c542",
    pv: ["#042219", "#006a4e", "#dc2626"] },
  { id: "crimson", name: "Stadium Hero", nameEn: "Stadium Hero", pro: false, layout: "hero",
    bg: "rgba(36,4,8,.93)", block: "#b91c1c", accent: "#fbbf24", text: "#fff", sub: "#fecaca", gold: "#fde68a",
    pv: ["#240408", "#b91c1c", "#fbbf24"] },
  { id: "ocean", name: "Ocean Card", nameEn: "Ocean Card", pro: false, layout: "card",
    bg: "rgba(2,32,40,.94)", block: "#0e7490", accent: "#2dd4bf", text: "#fff", sub: "#a5f3fc", gold: "#99f6e4",
    pv: ["#022028", "#0e7490", "#2dd4bf"] },
  { id: "carbon", name: "Carbon Glass", nameEn: "Carbon Glass", pro: false, layout: "glass",
    bg: "rgba(13,17,23,.82)", block: "#1d2430", accent: "#fbbf24", text: "#f8fafc", sub: "#94a3b8", gold: "#fbbf24",
    pv: ["#0d1117", "#1d2430", "#10b981"] },
  { id: "pink", name: "Scrick Pro", nameEn: "Scrick Pro", pro: true, layout: "pod",
    bg: "rgba(8,14,36,.95)", block: "#172d78", accent: "#ff4da6", text: "#fff", sub: "#a6bce8", gold: "#38bdf8",
    pv: ["#080e24", "#2563eb", "#ff2e93"] },
  { id: "neon", name: "Neon League", nameEn: "Neon League", pro: true, layout: "neon",
    bg: "rgba(16,4,36,.90)", block: "#5b21b6", accent: "#22d3ee", text: "#fff", sub: "#c4b5fd", gold: "#f0abfc",
    pv: ["#100424", "#5b21b6", "#22d3ee"] },
  { id: "sky", name: "Prime Broadcast", nameEn: "Prime Broadcast", pro: true, layout: "prime", light: true,
    bg: "rgba(255,255,255,.97)", block: "#0048d1", accent: "#ff6a00", text: "#0b1736", sub: "#475569", gold: "#b45309",
    pv: ["#ffffff", "#0048d1", "#ff6a00"] },
  { id: "royal", name: "Royal VS", nameEn: "Royal VS", pro: true, layout: "vs",
    bg: "rgba(20,6,44,.94)", block: "#4b1d8f", accent: "#ffd21f", text: "#fff", sub: "#ddd6fe", gold: "#ffd98a",
    pv: ["#14062c", "#4b1d8f", "#ffd21f"] },
  { id: "sunset", name: "Sunset Split", nameEn: "Sunset Split", pro: true, layout: "diagonal",
    bg: "rgba(44,16,4,.93)", block: "#c2410c", accent: "#fbbf24", text: "#fff", sub: "#fed7aa", gold: "#fde68a",
    pv: ["#2c1004", "#c2410c", "#fbbf24"] },
  { id: "champion", name: "Champion Gold", nameEn: "Champion Gold", pro: true, layout: "goldframe",
    bg: "rgba(24,18,2,.95)", block: "#92400e", accent: "#f59e0b", text: "#fffbeb", sub: "#fde68a", gold: "#fbbf24",
    pv: ["#181202", "#92400e", "#f59e0b"] },
];
export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

export const GRAPHICS = [
  { id: "intro", bn: "টিম vs টিম ইন্ট্রো", en: "Team vs Team intro", icon: "⚔️" },
  { id: "batting", bn: "ব্যাটিং স্কোরকার্ড", en: "Batting scorecard", icon: "🏏" },
  { id: "bowling", bn: "বোলিং স্কোরকার্ড", en: "Bowling scorecard", icon: "🎳" },
  { id: "summary", bn: "ম্যাচ সামারি", en: "Match summary", icon: "📋" },
  { id: "striker", bn: "স্ট্রাইকার স্ট্যাট", en: "Striker stats", icon: "⭐" },
  { id: "wagon", bn: "রান চার্ট (ওয়াগন)", en: "Run chart (wagon)", icon: "🎯" },
  { id: "manhattan", bn: "ম্যানহাটান", en: "Manhattan", icon: "📊" },
  { id: "partnership", bn: "পার্টনারশিপ", en: "Partnerships", icon: "🤝" },
  { id: "points", bn: "পয়েন্টস টেবিল", en: "Points table", icon: "🏆" },
  { id: "xi", bn: "Playing XI (দুই টিম)", en: "Playing XI (both)", icon: "👥" },
  { id: "toss", bn: "টস রেজাল্ট", en: "Toss result", icon: "🪙" },
  { id: "break", bn: "ইনিংস ব্রেক", en: "Innings break", icon: "⏸" },
  { id: "result", bn: "ম্যাচ রেজাল্ট", en: "Match result", icon: "🥇" },
  { id: "target", bn: "টার্গেট", en: "Target", icon: "🎯" },
  { id: "conditions", bn: "প্লেয়িং কন্ডিশন", en: "Playing conditions", icon: "🌤️" },
  { id: "commentator", bn: "কমেন্টেটর নেমপ্লেট", en: "Commentator plate", icon: "🎙" },
];

export const defaultCtrl = () => ({
  toggles: { scorebug: true, ticker: false, sponsor: true, title: true, autoCeleb: true },
  tickerText: "Noshiorpur Premier League • Season 15 • লাইভ স্কোর দেখুন www.NPL2010.vercel.app",
  titleText: "Noshiorpur Premier League • Season 15",
  sponsor1: "Abdullah Al Noman — LIVE STREAM SPONSOR • USA",
  sponsor2: "",
  commentator: "এল আই সামাদ — MEDIA MASTERMIND",
  venue: "নশিওরপুর প্রাইমারি স্কুলের পিছনের মাঠ",
  ballType: "tennis",
  trigger: null, // {id, at}
  theme: localStorage.getItem("fs-theme") || "team",
  powerplay: { on: false, overs: 4, type: "mandatory" },
  points: [
    { team: "ROYAL", played: 3, won: 3, pts: 6, nrr: "+2.261" },
    { team: "BROTHERS", played: 3, won: 1, pts: 2, nrr: "-1.000" },
    { team: "TRIFORCE", played: 2, won: 0, pts: 0, nrr: "-1.844" },
  ],
});

export function loadCtrl() {
  const d = defaultCtrl();
  try {
    const raw = JSON.parse(localStorage.getItem(CTRL_KEY));
    if (!raw) return d;
    return {
      ...d, ...raw,
      toggles: { ...d.toggles, ...(raw.toggles || {}) },
      powerplay: { ...d.powerplay, ...(raw.powerplay || {}) },
      points: Array.isArray(raw.points) && raw.points.length ? raw.points : d.points,
    };
  } catch { return d; }
}
export function saveCtrl(ctrl) {
  localStorage.setItem(CTRL_KEY, JSON.stringify(ctrl));
  if (ctrl.theme) localStorage.setItem("fs-theme", ctrl.theme);
}
export const TRIGGER_MS = 8000;
export const activeTrigger = (ctrl) =>
  ctrl.trigger && Date.now() - ctrl.trigger.at < TRIGGER_MS ? ctrl.trigger : null;
