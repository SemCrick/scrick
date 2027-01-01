// Scorebug renderer — 12 themes, each with its own layout geometry.
// Boss 2027-01-01: themes must differ in design, not only colour.
// Layout families adapted from Boss's own Scrick repo design families
// (segmented pod, white TV panels, glass OTT) + CricPulse-style variety.
// Clean-room own code. Every layout shows: both teams, score/overs, CRR,
// both batters, bowler figures, this-over balls, chase/result ribbon,
// FREE HIT / POWER PLAY badge, team logo.
const F = (w, px) => `${w} ${px}px system-ui,"Noto Sans Bengali",sans-serif`;

export function drawScorebug(ctx, d) {
  const { W, H, u, portrait, theme: t, ctrl, bt, ft, logoImgs } = d;
  const block = t.block || bt.colors?.primary || "#1f5a39";
  const accent = t.accent || bt.colors?.accent || "#ffd21f";
  const block2 = ft.colors?.primary || "#334155";
  const tickOff = ctrl.toggles.ticker ? 52 * u : 0;
  const base = H - 24 * u - tickOff; // bottom edge available to the bug
  const m = W * 0.022;               // side margin
  const hb = portrait ? 1.28 : 1;    // taller bars in 9:16

  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const poly = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  const grad = (x1, y1, x2, y2, c1, c2) => { const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; };
  const shade = (hex, f) => {
    if (!hex?.startsWith("#")) return hex;
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.min(255, Math.max(0, Math.round(v * f)));
    return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
  };
  const trunc = (txt, maxW) => {
    txt = String(txt ?? "");
    if (ctx.measureText(txt).width <= maxW) return txt;
    while (txt.length > 1 && ctx.measureText(txt + "…").width > maxW) txt = txt.slice(0, -1);
    return txt + "…";
  };
  const text = (txt, x, y, font, color, maxW) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "left";
    ctx.fillText(maxW ? trunc(txt, maxW) : txt, x, y);
  };
  const textR = (txt, x, y, font, color) => {
    ctx.font = font; ctx.fillStyle = color;
    ctx.fillText(txt, x - ctx.measureText(txt).width, y);
  };
  const textC = (txt, x, y, font, color, maxW) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "center";
    ctx.fillText(maxW ? trunc(txt, maxW) : txt, x, y); ctx.textAlign = "left";
  };
  const logo = (team, x, y, h) => {
    const img = logoImgs[team.id];
    if (img?.complete && img.naturalWidth) {
      const w = h * img.naturalWidth / img.naturalHeight;
      ctx.drawImage(img, x, y, w, h); return w;
    }
    ctx.fillStyle = team.colors?.primary || "#333";
    ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h / 2, 0, 7); ctx.fill();
    textC(team.short.slice(0, 2), x + h / 2, y + h / 2 + h * 0.16, F(900, h * 0.36), "#fff");
    return h;
  };
  const shadow = (blur = 22) => { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = blur * u; ctx.shadowOffsetY = 6 * u; };
  const noShadow = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };

  const score = `${d.total}/${d.wickets}`;
  const ovCrr = `${d.overs} ov • CRR ${d.crr}`;
  const batLine = (b) => b ? `${b.name}${b.star ? " *" : ""}` : "—";
  const batFig = (b) => b ? `${b.runs} (${b.balls})` : "";
  const bowlFig = d.bowler ? d.bowler.fig : "";

  function chips(x, y, maxW, alignRight = false, light = false) {
    ctx.font = F(700, 21 * u);
    const labels = d.balls.slice(-9);
    const widths = labels.map((l) => Math.max(36 * u, ctx.measureText(l).width + 18 * u));
    let totalW = widths.reduce((a, b) => a + b + 7 * u, -7 * u);
    let cx = alignRight ? x - totalW : x;
    labels.forEach((label, i) => {
      const w = widths[i];
      if (cx + w > x + (alignRight ? 0 : maxW) && !alignRight) return;
      ctx.fillStyle = label === "W" ? "#d64545" : label === "6" ? "#7b2ff7"
        : label === "4" ? "#1c7ed6" : light ? "rgba(11,23,54,.12)" : "rgba(255,255,255,.16)";
      rr(cx, y, w, 32 * u, 16 * u); ctx.fill();
      const tc = light && !["W", "4", "6"].includes(label) ? t.text : "#fff";
      textC(label, cx + w / 2, y + 23 * u, F(700, 21 * u), tc);
      cx += w + 7 * u;
    });
    return totalW;
  }
  // FREE HIT / POWER PLAY badge; returns width drawn (0 if none)
  function badge(x, y, alignRight = false) {
    const label = d.freeHit ? "FREE HIT" : d.ppLive ? "POWER PLAY" : "";
    if (!label) return 0;
    ctx.font = F(900, 20 * u);
    const w = ctx.measureText(label).width + 26 * u;
    const bx = alignRight ? x - w : x;
    ctx.fillStyle = d.freeHit ? "#d64545" : "#f59e0b";
    poly([[bx + 10 * u, y], [bx + w, y], [bx + w - 10 * u, y + 34 * u], [bx, y + 34 * u]]); ctx.fill();
    textC(label, bx + w / 2, y + 24 * u, F(900, 20 * u), d.freeHit ? "#fff" : "#111");
    return w;
  }
  function ribbonTab(xRight, y, bg = accent, fg = "#111") {
    if (!d.ribbon) return;
    ctx.font = F(800, 25 * u);
    const w = ctx.measureText(d.ribbon).width + 42 * u;
    ctx.fillStyle = bg;
    poly([[xRight - w, y], [xRight, y], [xRight - 18 * u, y + 40 * u], [xRight - w - 18 * u, y + 40 * u]]); ctx.fill();
    text(d.ribbon, xRight - w + 10 * u, y + 29 * u, F(800, 25 * u), fg);
  }
  function batterRows(x, y, w, color = t.text, sub = t.sub, size = 29) {
    d.batters.forEach((b, i) => {
      const ry = y + i * (size + 15) * u;
      text(batLine(b), x, ry, F(600, size * u), color, w - 130 * u);
      textR(batFig(b), x + w, ry, F(800, size * u), color);
    });
  }

  const L = t.layout;
  ctx.save();

  if (L === "slant") {
    // (ক) slanted two-row bar, team block left
    const barH = 138 * hb * u, x0 = m, x1 = W - m, y = base - barH, sl = 26 * u;
    shadow(); ctx.fillStyle = grad(x0, y, x0, y + barH, "rgba(22,30,40,.96)", "rgba(6,10,16,.96)");
    poly([[x0 + sl, y], [x1, y], [x1 - sl, y + barH], [x0, y + barH]]); ctx.fill(); noShadow();
    ctx.fillStyle = accent;
    poly([[x0 + sl, y], [x1, y], [x1 - 4 * u, y + 5 * u], [x0 + sl - 4 * u, y + 5 * u]]); ctx.fill();
    const bw = W * (portrait ? 0.46 : 0.375);
    ctx.fillStyle = grad(x0, y, x0 + bw, y + barH, shade(block, 1.25), shade(block, 0.62));
    poly([[x0 + sl, y], [x0 + bw, y], [x0 + bw - sl, y + barH], [x0, y + barH]]); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.10)";
    poly([[x0 + sl, y], [x0 + bw, y], [x0 + bw - sl / 2, y + barH * 0.42], [x0 + sl / 2, y + barH * 0.42]]); ctx.fill();
    let tx = x0 + 30 * u;
    tx += logo(bt, tx, y + barH * 0.09, barH * 0.82) + 16 * u;
    text(`${bt.short} vs ${ft.short}`, tx, y + 40 * u, F(800, 23 * u), "#fff");
    text(score, tx - 2 * u, y + 104 * u, F(900, 64 * u), "#fff");
    text(ovCrr, tx, y + barH - 14 * u, F(700, 24 * u), "rgba(255,255,255,.92)");
    badge(x0 + sl, y - 38 * u);
    ribbonTab(x1, y - 52 * u);
    const mx = x0 + bw + 34 * u, mw = W * 0.27;
    batterRows(mx, y + 52 * u, mw);
    const rx = mx + mw + 36 * u;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 52 * u, F(600, 26 * u), t.gold, x1 - rx - 20 * u);
      text(bowlFig, rx, y + 90 * u, F(800, 26 * u), t.text);
    }
    chips(rx, y + barH - 42 * u, x1 - rx - 16 * u);
  }

  else if (L === "compact") {
    // (খ) slim one-piece TV bar, square logo block, everything in two tight rows
    const barH = 96 * hb * u, x0 = m, x1 = W - m, y = base - barH;
    shadow(); ctx.fillStyle = grad(x0, y, x0, y + barH, "rgba(10,24,66,.97)", "rgba(5,12,38,.97)");
    rr(x0, y, x1 - x0, barH, 8 * u); ctx.fill(); noShadow();
    ctx.fillStyle = accent; ctx.fillRect(x0, y, x1 - x0, 5 * u);
    const bw = W * 0.30;
    ctx.fillStyle = grad(x0, y, x0 + bw, y, shade(block, 1.2), shade(block, 0.7));
    ctx.fillRect(x0, y + 5 * u, bw, barH - 5 * u);
    let tx = x0 + 18 * u;
    tx += logo(bt, tx, y + barH * 0.12, barH * 0.76) + 14 * u;
    text(`${bt.short} v ${ft.short}`, tx, y + 34 * u, F(800, 22 * u), "#fff");
    text(score, tx, y + barH - 18 * u, F(900, 46 * u), "#fff");
    text(ovCrr, tx + ctx.measureText(score).width + 18 * u, y + barH - 22 * u, F(700, 22 * u), "#ffe9a8");
    badge(x1, y - 40 * u, true);
    const mx = x0 + bw + 28 * u, mw = W * 0.30;
    batterRows(mx, y + 38 * u, mw, t.text, t.sub, 25);
    const rx = mx + mw + 30 * u;
    if (d.bowler) text(`${d.bowler.name}  ${bowlFig}`, rx, y + 38 * u, F(700, 24 * u), t.gold, x1 - rx - 16 * u);
    chips(rx, y + barH - 44 * u, x1 - rx - 16 * u);
    if (d.ribbon) text(d.ribbon, mx, y - 14 * u, F(800, 24 * u), "#fff");
  }

  else if (L === "pod") {
    // Scrick Pro: segmented wings + raised centre score pod (repo family)
    const barH = 118 * hb * u, y = base - barH, x0 = m, x1 = W - m;
    const wingW = W * 0.23, podW = W * 0.19, bowlW = W * 0.24;
    const bodyX = x0 + wingW + podW, bodyW = x1 - bowlW - bodyX;
    shadow();
    ctx.fillStyle = grad(x0, y, x0, y + barH, shade(block, 1.15), shade(block, 0.65));
    poly([[x0 + 18 * u, y], [x0 + wingW + 18 * u, y], [x0 + wingW, y + barH], [x0, y + barH]]); ctx.fill();
    ctx.fillStyle = grad(bodyX, y, bodyX, y + barH, "rgba(10,18,48,.97)", "rgba(6,10,32,.97)");
    ctx.fillRect(bodyX, y, bodyW, barH);
    ctx.fillStyle = grad(x1 - bowlW, y, x1, y + barH, shade(block, 0.85), shade(block, 0.5));
    poly([[x1 - bowlW, y], [x1, y], [x1 - 18 * u, y + barH], [x1 - bowlW - 18 * u, y + barH]]); ctx.fill();
    noShadow();
    // raised pod
    const podY = y - 26 * u, podH = barH + 26 * u;
    shadow(18);
    ctx.fillStyle = grad(x0 + wingW, podY, x0 + wingW + podW, podY + podH, "#ff2e93", "#c8166c");
    poly([[x0 + wingW + 16 * u, podY], [x0 + wingW + podW + 16 * u, podY],
          [x0 + wingW + podW, podY + podH], [x0 + wingW, podY + podH]]); ctx.fill(); noShadow();
    let tx = x0 + 26 * u;
    tx += logo(bt, tx, y + barH * 0.20, barH * 0.60) + 12 * u;
    text(bt.short, tx, y + 52 * u, F(900, 27 * u), "#fff", x0 + wingW - tx + 10 * u);
    text(`vs ${ft.short}`, tx, y + 88 * u, F(700, 23 * u), "#bae6fd");
    textC(score, x0 + wingW + podW / 2 + 8 * u, podY + 74 * u, F(900, 58 * u), "#fff");
    textC(ovCrr, x0 + wingW + podW / 2 + 8 * u, podY + podH - 18 * u, F(700, 22 * u), "#e0f2fe");
    batterRows(bodyX + 30 * u, y + 50 * u, bodyW - 56 * u, t.text, t.sub, 27);
    const rx = x1 - bowlW + 26 * u;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 44 * u, F(700, 25 * u), "#bae6fd", bowlW - 52 * u);
      text(bowlFig, rx, y + 74 * u, F(900, 26 * u), "#fff");
    }
    chips(rx, y + barH - 36 * u, bowlW - 44 * u);
    badge(x0 + 18 * u, podY - 42 * u);
    ribbonTab(x1, y - 52 * u, "#38bdf8", "#061129");
  }

  else if (L === "prime") {
    // Prime Broadcast: white TV panels, blue block, orange trim, square corners
    const barH = 124 * hb * u, x0 = m, x1 = W - m, y = base - barH;
    const bw = W * 0.32, bowlW = W * 0.26, midX = x0 + bw, midW = x1 - bowlW - midX;
    shadow();
    ctx.fillStyle = grad(x0, y, x0 + bw, y + barH, "#0048d1", "#002a82");
    ctx.fillRect(x0, y, bw, barH);
    ctx.fillStyle = grad(midX, y, midX, y + barH, "#ffffff", "#edf2f7");
    ctx.fillRect(midX, y, midW, barH);
    ctx.fillStyle = grad(x1 - bowlW, y, x1, y + barH, "#f1f5f9", "#dbe4f0");
    ctx.fillRect(x1 - bowlW, y, bowlW, barH);
    noShadow();
    ctx.fillStyle = accent; ctx.fillRect(x0, y + barH - 7 * u, x1 - x0, 7 * u);
    let tx = x0 + 20 * u;
    tx += logo(bt, tx, y + barH * 0.12, barH * 0.7) + 14 * u;
    text(`${bt.short} v ${ft.short}`, tx, y + 38 * u, F(800, 23 * u), "#fff");
    text(score, tx, y + 90 * u, F(900, 54 * u), "#fff");
    text(ovCrr, tx, y + barH - 20 * u, F(700, 21 * u), "#7dd3fc");
    batterRows(midX + 26 * u, y + 50 * u, midW - 50 * u, t.text, t.sub, 27);
    const rx = x1 - bowlW + 24 * u;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 44 * u, F(700, 25 * u), "#0036a3", bowlW - 44 * u);
      text(bowlFig, rx, y + 76 * u, F(900, 26 * u), t.text);
    }
    chips(rx, y + barH - 40 * u, bowlW - 40 * u, false, true);
    badge(x0, y - 40 * u);
    ribbonTab(x1, y - 52 * u, accent, "#fff");
  }

  else if (L === "ribbon") {
    // (ঘ) full-bleed bottom strip, red score block with diagonal cut
    const barH = 116 * hb * u, y = base - barH + 24 * u; // touches bottom edge
    ctx.fillStyle = grad(0, y, 0, y + barH, "rgba(6,46,32,.97)", "rgba(3,26,18,.97)");
    ctx.fillRect(0, y, W, barH);
    ctx.fillStyle = accent; ctx.fillRect(0, y, W, 6 * u);
    const bw = W * 0.34;
    ctx.fillStyle = grad(0, y, bw, y + barH, "#dc2626", "#991b1b");
    poly([[0, y], [bw, y], [bw - 56 * u, y + barH], [0, y + barH]]); ctx.fill();
    let tx = 26 * u;
    tx += logo(bt, tx, y + barH * 0.13, barH * 0.74) + 14 * u;
    text(`${bt.short} vs ${ft.short}`, tx, y + 40 * u, F(800, 23 * u), "#fff");
    text(score, tx, y + 94 * u, F(900, 54 * u), "#fff");
    text(ovCrr, tx + ctx.measureText(score).width + 14 * u, y + 94 * u, F(700, 21 * u), "#fde68a");
    const mx = bw + 28 * u, mw = W * 0.28;
    batterRows(mx, y + 48 * u, mw, t.text, t.sub, 27);
    const rx = mx + mw + 30 * u;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 44 * u, F(700, 25 * u), t.gold, W - rx - 24 * u);
      text(bowlFig, rx, y + 72 * u, F(900, 25 * u), "#fff");
    }
    chips(rx, y + barH - 38 * u, W - rx - 20 * u);
    badge(26 * u, y - 42 * u);
    ribbonTab(W - 24 * u, y - 54 * u);
  }

  else if (L === "vs") {
    // (ঙ) two team panels facing a centre diamond, info strip below
    const stripH = 52 * u, panH = 104 * hb * u, y = base - stripH - panH - 8 * u;
    const x0 = m, x1 = W - m, half = (x1 - x0) / 2;
    shadow();
    ctx.fillStyle = grad(x0, y, x0 + half, y + panH, shade(block, 1.25), shade(block, 0.6));
    poly([[x0 + 20 * u, y], [x0 + half - 44 * u, y], [x0 + half - 84 * u, y + panH], [x0, y + panH]]); ctx.fill();
    ctx.fillStyle = grad(x1 - half, y, x1, y + panH, shade(block2, 1.15), shade(block2, 0.55));
    poly([[x1 - half + 84 * u, y], [x1 - 20 * u, y], [x1, y + panH], [x1 - half + 44 * u, y + panH]]); ctx.fill();
    noShadow();
    let tx = x0 + 30 * u;
    tx += logo(bt, tx, y + panH * 0.12, panH * 0.76) + 14 * u;
    text(bt.short, tx, y + 42 * u, F(900, 30 * u), "#fff");
    text(score, tx, y + panH - 20 * u, F(900, 56 * u), "#fff");
    const rLogoW = logo(ft, x1 - 30 * u - panH * 0.76, y + panH * 0.12, panH * 0.76);
    textR(ft.short, x1 - 44 * u - rLogoW, y + 42 * u, F(900, 30 * u), "#fff");
    textR(d.bowler ? bowlFig : "—", x1 - 44 * u - rLogoW, y + panH - 12 * u, F(900, 32 * u), "#fff");
    textR(d.bowler ? d.bowler.name : "", x1 - 44 * u - rLogoW, y + 64 * u, F(600, 20 * u), "rgba(255,255,255,.9)");
    // centre diamond
    const cx = W / 2, cy = y + panH / 2, dr = 62 * u;
    shadow(16); ctx.fillStyle = grad(cx, cy - dr, cx, cy + dr, "#2a1052", "#12062a");
    poly([[cx, cy - dr], [cx + dr, cy], [cx, cy + dr], [cx - dr, cy]]); ctx.fill(); noShadow();
    ctx.strokeStyle = accent; ctx.lineWidth = 3 * u;
    poly([[cx, cy - dr], [cx + dr, cy], [cx, cy + dr], [cx - dr, cy]]); ctx.stroke();
    textC("VS", cx, cy - 4 * u, F(900, 34 * u), accent);
    textC(ovCrr, cx, cy + 28 * u, F(700, 19 * u), "#fff");
    // bottom info strip
    const sy = y + panH + 8 * u;
    ctx.fillStyle = "rgba(10,4,28,.94)"; rr(x0, sy, x1 - x0, stripH, 10 * u); ctx.fill();
    ctx.fillStyle = accent; ctx.fillRect(x0, sy, x1 - x0, 4 * u);
    const btxt = d.batters.map((b) => `${batLine(b)} ${batFig(b)}`).join("   •   ");
    text(btxt, x0 + 24 * u, sy + 36 * u, F(700, 25 * u), "#fff", (x1 - x0) * 0.62);
    chips(x1 - 24 * u, sy + 11 * u, 0, true);
    badge(x0 + 20 * u, y - 40 * u);
    if (d.ribbon) textC(d.ribbon, cx, y - 16 * u, F(800, 25 * u), "#fff");
  }

  else if (L === "glass") {
    // (চ) floating glass capsule, circular logo, divider columns
    const barH = 108 * hb * u, x0 = m + 10 * u, x1 = W - m - 10 * u, y = base - barH;
    shadow(26);
    ctx.fillStyle = "rgba(13,17,23,.78)"; rr(x0, y, x1 - x0, barH, barH / 2); ctx.fill(); noShadow();
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2 * u;
    rr(x0 + 2 * u, y + 2 * u, x1 - x0 - 4 * u, barH - 4 * u, barH / 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.07)";
    rr(x0 + 14 * u, y + 8 * u, x1 - x0 - 28 * u, barH * 0.42, barH * 0.21); ctx.fill();
    const lr = barH * 0.38;
    ctx.save(); ctx.beginPath(); ctx.arc(x0 + barH / 2, y + barH / 2, lr, 0, 7); ctx.clip();
    logo(bt, x0 + barH / 2 - lr, y + barH / 2 - lr, lr * 2); ctx.restore();
    ctx.strokeStyle = accent; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.arc(x0 + barH / 2, y + barH / 2, lr, 0, 7); ctx.stroke();
    let tx = x0 + barH + 18 * u;
    text(`${bt.short} v ${ft.short}`, tx, y + 36 * u, F(800, 22 * u), t.sub);
    text(score, tx, y + barH - 24 * u, F(900, 52 * u), "#fff");
    text(ovCrr, tx + ctx.measureText(score).width + 16 * u, y + barH - 28 * u, F(700, 22 * u), "#34d399");
    const div = (x) => { ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(x, y + 18 * u, 2 * u, barH - 36 * u); };
    const mx = x0 + W * 0.40; div(mx - 22 * u);
    batterRows(mx, y + 44 * u, W * 0.27, t.text, t.sub, 26);
    const rx = x0 + W * 0.71; div(rx - 22 * u);
    if (d.bowler) text(`${d.bowler.name}  ${bowlFig}`, rx, y + 40 * u, F(700, 22 * u), t.gold, x1 - rx - 30 * u);
    chips(rx, y + barH - 48 * u, x1 - rx - 30 * u);
    badge(x0 + 30 * u, y - 40 * u);
    if (d.ribbon) textC(d.ribbon, W / 2, y - 16 * u, F(800, 25 * u), "#fff");
  }

  else if (L === "neon") {
    // (জ) neon outline, corner brackets, glowing score
    const barH = 124 * hb * u, x0 = m, x1 = W - m, y = base - barH;
    ctx.fillStyle = "rgba(10,2,28,.88)"; rr(x0, y, x1 - x0, barH, 18 * u); ctx.fill();
    ctx.save();
    ctx.shadowColor = accent; ctx.shadowBlur = 18 * u;
    ctx.strokeStyle = accent; ctx.lineWidth = 3 * u;
    rr(x0, y, x1 - x0, barH, 18 * u); ctx.stroke();
    ctx.shadowColor = "#f0abfc";
    ctx.strokeStyle = "rgba(240,171,252,.8)"; ctx.lineWidth = 2 * u;
    rr(x0 + 7 * u, y + 7 * u, x1 - x0 - 14 * u, barH - 14 * u, 13 * u); ctx.stroke();
    ctx.restore();
    // corner brackets
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 4 * u;
    const br = 26 * u;
    [[x0 - 6 * u, y - 6 * u, 1, 1], [x1 + 6 * u, y - 6 * u, -1, 1],
     [x0 - 6 * u, y + barH + 6 * u, 1, -1], [x1 + 6 * u, y + barH + 6 * u, -1, -1]].forEach(([cx, cy, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(cx + br * sx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + br * sy); ctx.stroke();
    });
    let tx = x0 + 30 * u;
    tx += logo(bt, tx, y + barH * 0.14, barH * 0.72) + 16 * u;
    text(`${bt.short} vs ${ft.short}`, tx, y + 40 * u, F(800, 23 * u), "#c4b5fd");
    ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 16 * u;
    text(score, tx, y + 92 * u, `900 ${54 * u}px ui-monospace,monospace`, "#fff"); ctx.restore();
    text(ovCrr, tx, y + barH - 18 * u, F(700, 21 * u), accent);
    const mx = x0 + W * 0.40;
    batterRows(mx, y + 50 * u, W * 0.27, t.text, t.sub, 27);
    const rx = x0 + W * 0.71;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 46 * u, F(700, 25 * u), t.gold, x1 - rx - 28 * u);
      text(bowlFig, rx, y + 76 * u, F(900, 25 * u), "#fff");
    }
    chips(rx, y + barH - 40 * u, x1 - rx - 24 * u);
    badge(x0 + 24 * u, y - 44 * u);
    ribbonTab(x1, y - 56 * u, accent, "#0d0630");
  }

  else if (L === "goldframe") {
    // (ঝ) centred panel, double gold frame, corner ornaments
    const pw = W * (portrait ? 0.94 : 0.80), x0 = (W - pw) / 2, x1 = x0 + pw;
    const barH = 150 * hb * u, y = base - barH;
    shadow(26);
    ctx.fillStyle = grad(x0, y, x0, y + barH, "rgba(34,26,4,.96)", "rgba(16,12,2,.96)");
    rr(x0, y, pw, barH, 14 * u); ctx.fill(); noShadow();
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3.5 * u; rr(x0 + 5 * u, y + 5 * u, pw - 10 * u, barH - 10 * u, 11 * u); ctx.stroke();
    ctx.strokeStyle = "rgba(245,158,11,.45)"; ctx.lineWidth = 1.5 * u; rr(x0 + 13 * u, y + 13 * u, pw - 26 * u, barH - 26 * u, 8 * u); ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    [[x0 + 5 * u, y + 5 * u], [x1 - 5 * u, y + 5 * u], [x0 + 5 * u, y + barH - 5 * u], [x1 - 5 * u, y + barH - 5 * u]]
      .forEach(([cx, cy]) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); ctx.fillRect(-7 * u, -7 * u, 14 * u, 14 * u); ctx.restore(); });
    textC(`${bt.short}  ✦  ${ft.short}`, W / 2, y + 40 * u, F(800, 24 * u), "#fde68a");
    logo(bt, x0 + 34 * u, y + 44 * u, 74 * u);
    logo(ft, x1 - 34 * u - 74 * u, y + 44 * u, 74 * u);
    textC(score, W / 2, y + 102 * u, F(900, 62 * u), "#fffbeb");
    textC(ovCrr, W / 2, y + barH - 40 * u, F(700, 22 * u), "#fbbf24");
    const btxt = d.batters.map((b) => `${batLine(b)} ${batFig(b)}`).join("   •   ");
    textC(btxt, W / 2 + 30 * u, y + barH - 14 * u, F(700, 21 * u), "#fff", pw * 0.42);
    if (d.bowler) text(`${d.bowler.name} ${bowlFig}`, x0 + 28 * u, y + barH - 14 * u, F(700, 20 * u), "#fde68a", pw * 0.24);
    chips(x1 - 30 * u, y + barH - 44 * u, 0, true);
    badge(W / 2 - 70 * u, y - 42 * u);
    if (d.ribbon) textC(d.ribbon, W / 2, y - 16 * u, F(800, 25 * u), "#fde68a");
  }

  else if (L === "card") {
    // (গ) floating vertical card, bottom-right
    const cw = W * (portrait ? 0.72 : 0.34), x1 = W - m, x0 = x1 - cw;
    const ch = 308 * u, y = base - ch;
    shadow(26);
    ctx.fillStyle = grad(x0, y, x0, y + ch, "rgba(4,44,56,.96)", "rgba(2,24,32,.96)");
    rr(x0, y, cw, ch, 22 * u); ctx.fill(); noShadow();
    ctx.fillStyle = accent; rr(x0, y, cw, 10 * u, 5 * u); ctx.fill();
    let tx = x0 + 24 * u;
    tx += logo(bt, tx, y + 24 * u, 62 * u) + 14 * u;
    text(bt.short, tx, y + 52 * u, F(900, 28 * u), "#fff", cw - 130 * u);
    text(`vs ${ft.short}`, tx, y + 82 * u, F(700, 22 * u), t.sub);
    logo(ft, x1 - 24 * u - 52 * u, y + 28 * u, 52 * u);
    text(score, x0 + 24 * u, y + 152 * u, F(900, 64 * u), "#fff");
    text(ovCrr, x0 + 24 * u + ctx.measureText(score).width + 16 * u, y + 152 * u, F(700, 23 * u), accent);
    ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fillRect(x0 + 24 * u, y + 170 * u, cw - 48 * u, 2 * u);
    batterRows(x0 + 24 * u, y + 204 * u, cw - 48 * u, t.text, t.sub, 26);
    if (d.bowler) text(`${d.bowler.name}  ${bowlFig}`, x0 + 24 * u, y + 268 * u, F(700, 24 * u), t.gold, cw - 48 * u);
    chips(x0 + 24 * u, y + ch - 42 * u, cw - 48 * u);
    badge(x0 + 24 * u, y - 42 * u);
    if (d.ribbon) textR(d.ribbon, x1, y - 16 * u, F(800, 24 * u), "#fff");
  }

  else if (L === "diagonal") {
    // (ঞ) diagonal team-colour split with slash stripes
    const barH = 130 * hb * u, x0 = m, x1 = W - m, y = base - barH;
    const split = x0 + W * 0.42;
    shadow();
    ctx.fillStyle = grad(split, y, x1, y + barH, "rgba(30,12,4,.96)", "rgba(16,6,2,.96)");
    poly([[split - 70 * u, y], [x1 - 20 * u, y], [x1, y + barH], [split - 20 * u, y + barH]]); ctx.fill();
    ctx.fillStyle = grad(x0, y, split, y + barH, shade(block, 1.3), shade(block, 0.6));
    poly([[x0 + 20 * u, y], [split - 40 * u, y], [split - 90 * u, y + barH], [x0, y + barH]]); ctx.fill();
    noShadow();
    // slash stripes on the seam
    ctx.fillStyle = accent;
    [-26, -8, 10].forEach((off) => {
      poly([[split - 56 * u + off * u, y], [split - 46 * u + off * u, y],
            [split - 96 * u + off * u, y + barH], [split - 106 * u + off * u, y + barH]]); ctx.fill();
    });
    let tx = x0 + 32 * u;
    tx += logo(bt, tx, y + barH * 0.13, barH * 0.74) + 14 * u;
    text(`${bt.short} vs ${ft.short}`, tx, y + 42 * u, F(800, 23 * u), "#fff");
    text(score, tx, y + 102 * u, F(900, 58 * u), "#fff");
    text(ovCrr, tx, y + barH - 14 * u, F(700, 22 * u), "#fed7aa");
    const mx = split + 6 * u, mw = W * 0.27;
    batterRows(mx, y + 50 * u, mw, t.text, t.sub, 27);
    const rx = mx + mw + 28 * u;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 46 * u, F(700, 25 * u), t.gold, x1 - rx - 24 * u);
      text(bowlFig, rx, y + 78 * u, F(900, 25 * u), "#fff");
    }
    chips(rx, y + barH - 40 * u, x1 - rx - 20 * u);
    badge(x0 + 24 * u, y - 42 * u);
    ribbonTab(x1, y - 54 * u);
  }

  else if (L === "hero") {
    // (ট) three floating blocks — batters | huge score | bowler
    const panH = 132 * hb * u, y = base - panH;
    const cx0 = W * 0.335, cx1 = W * 0.665;
    shadow();
    ctx.fillStyle = "rgba(24,4,6,.92)"; rr(m, y + 18 * u, cx0 - m - 14 * u, panH - 18 * u, 16 * u); ctx.fill();
    ctx.fillStyle = "rgba(24,4,6,.92)"; rr(cx1 + 14 * u, y + 18 * u, W - m - cx1 - 14 * u, panH - 18 * u, 16 * u); ctx.fill();
    ctx.fillStyle = grad(cx0, y, cx0, y + panH, shade(block, 1.3), shade(block, 0.6));
    rr(cx0, y, cx1 - cx0, panH, 20 * u); ctx.fill();
    noShadow();
    ctx.strokeStyle = accent; ctx.lineWidth = 3 * u; rr(cx0, y, cx1 - cx0, panH, 20 * u); ctx.stroke();
    logo(bt, cx0 + 22 * u, y + 18 * u, 54 * u);
    logo(ft, cx1 - 22 * u - 54 * u, y + 18 * u, 54 * u);
    textC(`${bt.short} vs ${ft.short}`, W / 2, y + 44 * u, F(800, 23 * u), "#fff");
    textC(score, W / 2, y + 106 * u, F(900, 66 * u), "#fff");
    textC(ovCrr, W / 2, y + panH - 14 * u, F(700, 22 * u), "#fde68a");
    batterRows(m + 24 * u, y + 62 * u, cx0 - m - 62 * u, t.text, t.sub, 26);
    const rx = cx1 + 38 * u;
    if (d.bowler) {
      text(d.bowler.name, rx, y + 62 * u, F(700, 25 * u), t.gold, W - m - rx - 20 * u);
      text(bowlFig, rx, y + 88 * u, F(900, 25 * u), "#fff");
    }
    chips(rx, y + panH - 38 * u, W - m - rx - 16 * u);
    badge(cx0 + 20 * u, y - 42 * u);
    if (d.ribbon) textC(d.ribbon, W / 2, y - 16 * u, F(800, 25 * u), "#fff");
  }

  ctx.restore();
}
