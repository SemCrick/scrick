// Broadcast graphics renderer (ধাপ A) — own clean-room designs, canvas-drawn.
// Each graphic: measure height, then draw inside a slanted-header panel.
import { derive, oversText, effectiveTotal } from "./engine.js";

const FONT = (w, px) => `${w} ${px}px system-ui,"Noto Sans Bengali",sans-serif`;

export function drawGraphic(ctx, g) {
  const { id, s, inn, ctrl, theme, W, H, u, portrait, logoImgs, events } = g;
  const bt = s.config.teams[inn.battingTeam];
  const ft = s.config.teams[1 - inn.battingTeam];
  const accent = theme.accent || bt.colors?.accent || "#ffd21f";
  const block = theme.block || bt.colors?.primary || "#1f5a39";
  const name = (team, pid) => team.players.find((p) => p.id === pid)?.name || "—";
  const pidOf = (team, pid) => team.players.find((p) => p.id === pid)?.pid || "";
  const total = effectiveTotal(s, inn);
  const crr = inn.legalBalls ? (total * 6 / inn.legalBalls).toFixed(2) : "0.00";

  const panelW = Math.min(W * (portrait ? 0.94 : 0.84), 1080 * u);
  const px = (W - panelW) / 2;
  const headH = 74 * u, footH = 40 * u, pad = 34 * u;

  // Card framing follows the theme family — shape/header/alignment differ,
  // not only colour (Boss 2027-01-01).
  const fam = theme.layout || "slant";
  function panel(title, sub, bodyH, drawBody) {
    const narrow = fam === "card";
    const pw = narrow ? panelW * 0.82 : panelW;
    const px0 = narrow ? W - pw - 36 * u : px;
    const ph = headH + bodyH + footH;
    const py = Math.max(90 * u, (H - ph) / 2 - 30 * u);
    const slant = 22 * u;
    const shape = () => {
      ctx.beginPath();
      if (["slant", "pod", "diagonal"].includes(fam)) {
        ctx.moveTo(px0 + slant, py); ctx.lineTo(px0 + pw, py);
        ctx.lineTo(px0 + pw - slant, py + ph); ctx.lineTo(px0, py + ph);
      } else if (["glass", "neon"].includes(fam)) {
        ctx.roundRect(px0, py, pw, ph, 30 * u);
      } else if (fam === "ribbon") {
        ctx.moveTo(px0, py + 16 * u); ctx.lineTo(px0 + pw * 0.55, py + 16 * u);
        ctx.lineTo(px0 + pw * 0.55 + 34 * u, py); ctx.lineTo(px0 + pw, py);
        ctx.lineTo(px0 + pw, py + ph); ctx.lineTo(px0, py + ph);
      } else {
        ctx.rect(px0, py, pw, ph); // prime/compact/vs/hero/goldframe/card: square
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.shadowColor = fam === "neon" ? accent : "rgba(0,0,0,.6)";
    ctx.shadowBlur = (fam === "neon" ? 26 : 30) * u; ctx.shadowOffsetY = 10 * u;
    const grad = ctx.createLinearGradient(px0, py, px0, py + ph);
    if (theme.light) { grad.addColorStop(0, "rgba(255,255,255,.97)"); grad.addColorStop(1, "rgba(219,231,245,.97)"); }
    else if (fam === "glass") { grad.addColorStop(0, "rgba(22,28,38,.86)"); grad.addColorStop(1, "rgba(10,14,20,.86)"); }
    else { grad.addColorStop(0, "rgba(20,28,38,.97)"); grad.addColorStop(1, "rgba(6,10,16,.97)"); }
    ctx.fillStyle = grad; shape(); ctx.fill();
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0;
    shape(); ctx.clip();
    // header, per family
    const hg = ctx.createLinearGradient(px0, py, px0 + pw, py + headH);
    hg.addColorStop(0, shade(block, 1.3)); hg.addColorStop(1, shade(block, 0.6));
    if (fam === "vs" || fam === "hero") {
      // split header: batting colour left, fielding colour right, diagonal seam
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(px0 + pw * 0.56, py);
      ctx.lineTo(px0 + pw * 0.44, py + headH); ctx.lineTo(px0, py + headH); ctx.closePath(); ctx.fill();
      const hg2 = ctx.createLinearGradient(px0 + pw * 0.44, py, px0 + pw, py + headH);
      const fb = ft.colors?.primary || "#334155";
      hg2.addColorStop(0, shade(fb, 1.25)); hg2.addColorStop(1, shade(fb, 0.6));
      ctx.fillStyle = hg2;
      ctx.beginPath(); ctx.moveTo(px0 + pw * 0.56, py); ctx.lineTo(px0 + pw, py);
      ctx.lineTo(px0 + pw, py + headH); ctx.lineTo(px0 + pw * 0.44, py + headH); ctx.closePath(); ctx.fill();
    } else if (fam === "prime" || fam === "compact") {
      ctx.fillStyle = theme.light ? "#ffffff" : "rgba(255,255,255,.05)";
      ctx.fillRect(px0, py, pw, headH);
      ctx.fillStyle = block; ctx.fillRect(px0, py, 14 * u, headH); // left colour bar
    } else if (fam === "goldframe") {
      ctx.fillStyle = "rgba(245,158,11,.10)"; ctx.fillRect(px0, py, pw, headH);
    } else {
      ctx.fillStyle = hg; ctx.fillRect(px0, py, pw, headH);
      ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(px0, py, pw, headH * 0.45);
    }
    ctx.fillStyle = accent; ctx.fillRect(px0, py + headH, pw, 5 * u);
    const headText = (fam === "prime" || fam === "compact") && theme.light ? "#0b1736"
      : fam === "goldframe" ? "#fde68a" : "#fff";
    ctx.font = FONT(900, 36 * u); ctx.fillStyle = headText;
    if (fam === "goldframe" || fam === "vs" || fam === "hero") {
      ctx.textAlign = "center";
      ctx.fillText(fam === "goldframe" ? `✦ ${title} ✦` : title, px0 + pw / 2, py + 50 * u);
      ctx.textAlign = "left";
    } else {
      ctx.fillText(title, px0 + pad + (fam === "prime" || fam === "compact" ? 16 * u : 0), py + 50 * u);
    }
    if (sub) {
      ctx.font = FONT(700, 25 * u);
      ctx.fillStyle = (fam === "prime" || fam === "compact") && theme.light ? "#475569" : "rgba(255,255,255,.92)";
      ctx.fillText(sub, px0 + pw - pad - ctx.measureText(sub).width, py + 48 * u);
    }
    drawBody(px0 + pad, py + headH + 18 * u, pw - pad * 2);
    // footer
    ctx.fillStyle = theme.light ? "rgba(11,61,145,.1)" : "rgba(255,255,255,.06)";
    ctx.fillRect(px0, py + ph - footH, pw, footH);
    ctx.font = FONT(600, 20 * u); ctx.fillStyle = theme.sub;
    ctx.fillText(ctrl.titleText || "", px0 + pad, py + ph - 14 * u);
    const live = "● LIVE";
    ctx.font = FONT(800, 20 * u); ctx.fillStyle = "#ff5a4e";
    ctx.fillText(live, px0 + pw - pad - ctx.measureText(live).width, py + ph - 14 * u);
    ctx.restore();
    // frame strokes drawn after clip restore
    if (fam === "goldframe") {
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3.5 * u;
      ctx.strokeRect(px0 + 6 * u, py + 6 * u, pw - 12 * u, ph - 12 * u);
      ctx.strokeStyle = "rgba(245,158,11,.45)"; ctx.lineWidth = 1.5 * u;
      ctx.strokeRect(px0 + 14 * u, py + 14 * u, pw - 28 * u, ph - 28 * u);
    } else if (fam === "neon" || fam === "glass") {
      ctx.strokeStyle = fam === "neon" ? accent : "rgba(255,255,255,.3)";
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath(); ctx.roundRect(px0 + 2 * u, py + 2 * u, pw - 4 * u, ph - 4 * u, 28 * u); ctx.stroke();
    } else if (fam === "card") {
      ctx.fillStyle = accent; ctx.fillRect(px0, py, pw, 10 * u);
    }
  }
  const rowH = 44 * u;
  function rows(x, y, w, list, head) {
    let cy = y;
    if (head) {
      ctx.font = FONT(700, 21 * u); ctx.fillStyle = theme.sub;
      head.forEach(([txt, fx, align]) => {
        const tw = ctx.measureText(txt).width;
        ctx.fillText(txt, align === "r" ? x + w * fx - tw : x + w * fx, cy + 26 * u);
      });
      cy += 38 * u;
    }
    list.forEach((cells, i) => {
      if (i % 2 === 0) {
        ctx.fillStyle = theme.light ? "rgba(11,61,145,.06)" : "rgba(255,255,255,.05)";
        ctx.fillRect(x - 12 * u, cy, w + 24 * u, rowH);
      }
      cells.forEach(([txt, fx, align, bold, color]) => {
        ctx.font = FONT(bold ? 800 : 600, 27 * u);
        ctx.fillStyle = color || theme.text;
        const tw = ctx.measureText(String(txt)).width;
        ctx.fillText(String(txt), align === "r" ? x + w * fx - tw : x + w * fx, cy + 31 * u);
      });
      cy += rowH;
    });
    return cy - y;
  }
  const note = (x, y, w, txt) => {
    ctx.font = FONT(600, 22 * u); ctx.fillStyle = theme.sub;
    ctx.fillText(txt, x, y + 28 * u);
  };
  const logo = (team, x, y, h) => {
    const img = logoImgs[team.id];
    if (img?.complete && img.naturalWidth) {
      const w = h * img.naturalWidth / img.naturalHeight;
      ctx.drawImage(img, x, y, w, h);
      return w;
    }
    return 0;
  };
  const topBat = (innx) => innx.battingOrder
    .map((pid) => ({ pid, c: innx.batters[pid] }))
    .sort((a, b) => b.c.runs - a.c.runs)[0];
  const topBowl = (innx) => Object.values(innx.bowlers)
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];

  switch (id) {
    case "intro": {
      panel("MATCH CENTRE", `${s.config.overs} overs`, 300 * u, (x, y, w) => {
        const cy = y + 130 * u, half = w / 2;
        [s.config.teams[0], s.config.teams[1]].forEach((tm, i) => {
          const cx = x + half * i + half / 2;
          const lw = logo(tm, cx - 75 * u, cy - 110 * u, 150 * u);
          if (!lw) {
            ctx.fillStyle = tm.colors?.primary || "#333";
            ctx.beginPath(); ctx.arc(cx, cy - 35 * u, 62 * u, 0, 7); ctx.fill();
            ctx.fillStyle = "#fff"; ctx.font = FONT(900, 40 * u); ctx.textAlign = "center";
            ctx.fillText(tm.short.slice(0, 2), cx, cy - 20 * u); ctx.textAlign = "left";
          }
          ctx.fillStyle = theme.text; ctx.font = FONT(800, 30 * u); ctx.textAlign = "center";
          wrapCenter(tm.name, cx, cy + 88 * u, half - 30 * u, 34 * u);
          ctx.textAlign = "left";
        });
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(x + half, cy - 35 * u, 44 * u, 0, 7); ctx.fill();
        ctx.fillStyle = "#111"; ctx.font = FONT(900, 36 * u); ctx.textAlign = "center";
        ctx.fillText("VS", x + half, cy - 22 * u); ctx.textAlign = "left";
        ctx.font = FONT(600, 24 * u); ctx.fillStyle = theme.sub; ctx.textAlign = "center";
        ctx.fillText(ctrl.venue || "", x + half, y + 282 * u); ctx.textAlign = "left";
      });
      break;
    }
    case "batting": {
      const list = inn.battingOrder.map((pid) => {
        const c = inn.batters[pid];
        const out = c.dismissal || (c.retiredHurt ? "retired hurt" : "not out");
        return [[`${name(bt, pid)}${pid === inn.strikerId ? " *" : ""}`, 0],
          [out.length > 26 ? out.slice(0, 26) + "…" : out, 0.44, "l", false, theme.sub],
          [c.runs, 0.78, "r", true], [c.balls, 0.87, "r"],
          [`${c.fours}/${c.sixes}`, 1, "r"]];
      });
      const yet = bt.players.filter((p) => !inn.batters[p.id]).map((p) => p.name).join(", ");
      const e = inn.extras;
      panel(`${bt.short} — BATTING`, `${total}/${inn.wickets} (${oversText(inn.legalBalls)} ov)`,
        38 * u + list.length * rowH + 96 * u, (x, y, w) => {
          const used = rows(x, y, w, list,
            [["Batter", 0], ["", 0.44], ["R", 0.78, "r"], ["B", 0.87, "r"], ["4s/6s", 1, "r"]]);
          note(x, y + used + 4 * u, w,
            `Extras ${e.wide + e.noball + e.bye + e.legbye} (Wd ${e.wide} Nb ${e.noball} B ${e.bye} Lb ${e.legbye})   CRR ${crr}`);
          if (yet) note(x, y + used + 40 * u, w, `Yet to bat: ${yet.slice(0, 72)}`);
        });
      break;
    }
    case "bowling": {
      const list = Object.values(inn.bowlers).map((b) => [
        [name(ft, b.playerId), 0],
        [oversText(b.legalBalls), 0.58, "r"], [b.maidens, 0.68, "r"],
        [b.runs, 0.79, "r"], [b.wickets, 0.89, "r", true],
        [b.legalBalls ? (b.runs * 6 / b.legalBalls).toFixed(1) : "-", 1, "r"]]);
      panel(`${ft.short} — BOWLING`, `${bt.short} ${total}/${inn.wickets}`,
        38 * u + Math.max(1, list.length) * rowH + 30 * u, (x, y, w) => {
          if (list.length) rows(x, y, w, list,
            [["Bowler", 0], ["O", 0.58, "r"], ["M", 0.68, "r"], ["R", 0.79, "r"], ["W", 0.89, "r"], ["Econ", 1, "r"]]);
          else note(x, y, w, "—");
        });
      break;
    }
    case "summary": {
      const lines = [];
      s.innings.forEach((innx, i) => {
        const t = s.config.teams[innx.battingTeam];
        const tb = topBat(innx), tw = topBowl(innx);
        lines.push({ main: `${t.name}`, score: `${effectiveTotal(s, innx)}/${innx.wickets} (${oversText(innx.legalBalls)} ov)`,
          sub: [tb ? `${name(t, tb.pid)} ${tb.c.runs}(${tb.c.balls})` : "",
            tw ? `${name(s.config.teams[1 - innx.battingTeam], tw.playerId)} ${tw.wickets}/${tw.runs}` : ""]
            .filter(Boolean).join("   •   ") });
      });
      panel("MATCH SUMMARY", s.result ? "RESULT" : "LIVE",
        lines.length * 104 * u + 70 * u, (x, y, w) => {
          let cy = y;
          lines.forEach((ln) => {
            ctx.font = FONT(800, 30 * u); ctx.fillStyle = theme.text;
            ctx.fillText(ln.main, x, cy + 34 * u);
            ctx.font = FONT(900, 34 * u); ctx.fillStyle = accent;
            const sw = ctx.measureText(ln.score).width;
            ctx.fillText(ln.score, x + w - sw, cy + 34 * u);
            ctx.font = FONT(600, 24 * u); ctx.fillStyle = theme.sub;
            ctx.fillText(ln.sub, x, cy + 72 * u);
            cy += 104 * u;
          });
          ctx.font = FONT(800, 28 * u); ctx.fillStyle = theme.gold;
          ctx.fillText(s.result || statusLine(), x, cy + 36 * u);
        });
      break;
    }
    case "striker": {
      const pid = inn.strikerId;
      const c = pid ? inn.batters[pid] : null;
      panel("ON STRIKE", bt.short, 250 * u, (x, y, w) => {
        if (!c) { note(x, y, w, "—"); return; }
        ctx.font = FONT(900, 52 * u); ctx.fillStyle = theme.text;
        ctx.fillText(name(bt, pid), x, y + 58 * u);
        ctx.font = FONT(700, 24 * u); ctx.fillStyle = theme.gold;
        ctx.fillText(pidOf(bt, pid), x, y + 94 * u);
        const tiles = [[`${c.runs}`, "RUNS"], [`${c.balls}`, "BALLS"],
          [`${c.fours}`, "FOURS"], [`${c.sixes}`, "SIXES"],
          [c.balls ? (c.runs * 100 / c.balls).toFixed(1) : "-", "STRIKE RATE"]];
        const tw = w / tiles.length;
        tiles.forEach(([v, l], i) => {
          const tx = x + tw * i;
          ctx.fillStyle = theme.light ? "rgba(11,61,145,.08)" : "rgba(255,255,255,.06)";
          ctx.beginPath(); ctx.roundRect(tx + 4 * u, y + 120 * u, tw - 8 * u, 104 * u, 12 * u); ctx.fill();
          ctx.fillStyle = accent; ctx.fillRect(tx + 4 * u, y + 120 * u, tw - 8 * u, 4 * u);
          ctx.font = FONT(900, 44 * u); ctx.fillStyle = theme.text; ctx.textAlign = "center";
          ctx.fillText(v, tx + tw / 2, y + 178 * u);
          ctx.font = FONT(700, 18 * u); ctx.fillStyle = theme.sub;
          ctx.fillText(l, tx + tw / 2, y + 208 * u);
          ctx.textAlign = "left";
        });
      });
      break;
    }
    case "wagon": {
      // Honest run chart: shot direction is not recorded, so show balls by runs.
      const dist = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 6: 0 };
      let faced = 0;
      events.forEach((e, i) => {
        if (e.type !== "ball" || e.extra === "wide") return;
        let before;
        try { before = derive(s.config, events.slice(0, i)); } catch { return; }
        const bi = before.innings[before.innings.length - 1];
        if (before.innings.length !== s.innings.length) return;
        if (bi.strikerId !== inn.strikerId) return;
        faced++;
        const r = e.batRuns || 0;
        if (dist[r] !== undefined) dist[r]++;
      });
      panel("RUN CHART", inn.strikerId ? name(bt, inn.strikerId) : "",
        330 * u, (x, y, w) => {
          const cx = x + w * 0.3, cy = y + 165 * u, R = 112 * u;
          ctx.strokeStyle = theme.light ? "rgba(11,61,145,.35)" : "rgba(255,255,255,.3)";
          ctx.lineWidth = 2 * u;
          [1, 0.66, 0.33].forEach((f) => {
            ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, 7); ctx.stroke();
          });
          const keys = [0, 1, 2, 3, 4, 6];
          const max = Math.max(1, ...keys.map((k) => dist[k]));
          const cols = ["#9db3a5", "#7ee2a8", "#4f7fb5", "#c4b5fd", "#1c7ed6", "#7b2ff7"];
          keys.forEach((k, i) => {
            const ang = -Math.PI / 2 + i * (Math.PI * 2 / 6);
            const len = 26 * u + (R - 26 * u) * (dist[k] / max);
            ctx.strokeStyle = cols[i]; ctx.lineWidth = 13 * u; ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * 20 * u, cy + Math.sin(ang) * 20 * u);
            ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
            ctx.stroke();
            ctx.fillStyle = cols[i]; ctx.font = FONT(800, 24 * u); ctx.textAlign = "center";
            ctx.fillText(`${k} × ${dist[k]}`,
              cx + Math.cos(ang) * (R + 34 * u), cy + Math.sin(ang) * (R + 34 * u) + 8 * u);
            ctx.textAlign = "left";
          });
          const lx = x + w * 0.62;
          ctx.font = FONT(700, 26 * u); ctx.fillStyle = theme.text;
          ctx.fillText(`Balls faced: ${faced}`, lx, y + 70 * u);
          ctx.fillText(`Dot balls: ${dist[0]}${faced ? ` (${Math.round(dist[0] * 100 / faced)}%)` : ""}`, lx, y + 116 * u);
          ctx.fillText(`Boundaries: ${dist[4] + dist[6]}`, lx, y + 162 * u);
          ctx.font = FONT(600, 21 * u); ctx.fillStyle = theme.sub;
          wrapLeft("শটের দিক রেকর্ড হয় না — তাই দিক না বানিয়ে রান অনুযায়ী বলের হিসাব দেখানো হচ্ছে।",
            lx, y + 214 * u, w * 0.36, 28 * u);
        });
      break;
    }
    case "manhattan": {
      const perInn = s.innings.map((innx, ii) => {
        const overs = {};
        events.forEach((e, i) => {
          if (e.type !== "ball") return;
          let st;
          try { st = derive(s.config, events.slice(0, i + 1)); } catch { return; }
          if (st.innings.length !== ii + 1) return;
          const ix = st.innings[ii];
          const overNo = Math.floor(Math.max(0, ix.legalBalls - 1) / 6) + 1;
          overs[overNo] = { total: effectiveTotal(st, ix), wkts: ix.wickets };
        });
        const nums = Object.keys(overs).map(Number).sort((a, b) => a - b);
        return nums.map((n, idx) => ({
          over: n,
          runs: overs[n].total - (idx ? overs[nums[idx - 1]].total : 0),
          wkts: overs[n].wkts - (idx ? overs[nums[idx - 1]].wkts : 0),
        }));
      });
      panel("MANHATTAN", "runs / over", s.innings.length * 190 * u + 30 * u, (x, y, w) => {
        let cy = y;
        perInn.forEach((overs, ii) => {
          const tm = s.config.teams[s.innings[ii].battingTeam];
          ctx.font = FONT(800, 25 * u); ctx.fillStyle = theme.text;
          ctx.fillText(tm.short, x, cy + 28 * u);
          const max = Math.max(10, ...overs.map((o) => o.runs));
          const bw = Math.min(64 * u, (w - 130 * u) / Math.max(1, overs.length));
          overs.forEach((o, i) => {
            const bx = x + 130 * u + i * bw;
            const bh = Math.max(5 * u, o.runs / max * 104 * u);
            ctx.fillStyle = o.runs >= 15 ? "#7b2ff7" : o.runs >= 10 ? "#1c7ed6"
              : (tm.colors?.primary || block);
            ctx.beginPath();
            ctx.roundRect(bx + 3 * u, cy + 140 * u - bh, bw - 6 * u, bh, 5 * u);
            ctx.fill();
            ctx.font = FONT(700, 19 * u); ctx.fillStyle = theme.sub; ctx.textAlign = "center";
            ctx.fillText(String(o.runs), bx + bw / 2, cy + 132 * u - bh);
            ctx.fillText(String(o.over), bx + bw / 2, cy + 166 * u);
            if (o.wkts) {
              ctx.fillStyle = "#ff5a4e";
              ctx.beginPath(); ctx.arc(bx + bw / 2 + 22 * u, cy + 124 * u - bh, 9 * u, 0, 7); ctx.fill();
              ctx.fillStyle = "#fff"; ctx.font = FONT(800, 15 * u);
              ctx.fillText(String(o.wkts), bx + bw / 2 + 22 * u, cy + 129 * u - bh);
            }
            ctx.textAlign = "left";
          });
          cy += 190 * u;
        });
      });
      break;
    }
    case "partnership": {
      const parts = [];
      let prev = 0;
      inn.fallOfWickets.forEach((f, i) => {
        parts.push({ n: i + 1, runs: f.score - prev, label: name(bt, f.playerId) });
        prev = f.score;
      });
      if (inn.strikerId && inn.nonStrikerId)
        parts.push({ n: parts.length + 1, runs: total - prev,
          label: `${name(bt, inn.strikerId)} + ${name(bt, inn.nonStrikerId)} *` });
      panel(`${bt.short} — PARTNERSHIPS`, `${total}/${inn.wickets}`,
        Math.max(1, parts.length) * 52 * u + 30 * u, (x, y, w) => {
          const max = Math.max(10, ...parts.map((p) => p.runs));
          parts.forEach((p, i) => {
            const cy = y + i * 52 * u;
            ctx.font = FONT(600, 24 * u); ctx.fillStyle = theme.text;
            ctx.fillText(`${p.n}. ${p.label}`.slice(0, 44), x, cy + 32 * u);
            const bx = x + w * 0.52, bw = w * 0.38 * (p.runs / max);
            ctx.fillStyle = bt.colors?.primary || block;
            ctx.beginPath(); ctx.roundRect(bx, cy + 8 * u, Math.max(6 * u, bw), 30 * u, 7 * u); ctx.fill();
            ctx.font = FONT(800, 26 * u); ctx.fillStyle = accent;
            ctx.fillText(String(p.runs), bx + Math.max(6 * u, bw) + 12 * u, cy + 32 * u);
          });
          if (!parts.length) note(x, y, w, "—");
        });
      break;
    }
    case "points": {
      const list = [...ctrl.points]
        .sort((a, b) => b.pts - a.pts || parseFloat(b.nrr) - parseFloat(a.nrr))
        .map((r, i) => [[`${i + 1}.  ${r.team}`, 0], [r.played, 0.55, "r"],
          [r.won, 0.66, "r"], [r.pts, 0.78, "r", true, accent], [r.nrr, 1, "r"]]);
      panel("POINTS TABLE", ctrl.titleText?.split("•")[0]?.trim() || "",
        38 * u + list.length * rowH + 30 * u, (x, y, w) => {
          rows(x, y, w, list,
            [["Team", 0], ["P", 0.55, "r"], ["W", 0.66, "r"], ["Pts", 0.78, "r"], ["NRR", 1, "r"]]);
        });
      break;
    }
    case "xi": {
      const maxRows = Math.max(s.config.teams[0].players.length, s.config.teams[1].players.length);
      panel("PLAYING XI", `${s.config.overs} overs`, 54 * u + maxRows * 40 * u + 20 * u, (x, y, w) => {
        s.config.teams.forEach((tm, ti) => {
          const cx = x + (w / 2) * ti;
          const lw = logo(tm, cx, y, 44 * u);
          ctx.font = FONT(800, 26 * u); ctx.fillStyle = theme.text;
          ctx.fillText(tm.short, cx + lw + 12 * u, y + 32 * u);
          tm.players.forEach((p, i) => {
            const cy = y + 54 * u + i * 40 * u;
            if (i % 2 === 0) {
              ctx.fillStyle = theme.light ? "rgba(11,61,145,.06)" : "rgba(255,255,255,.05)";
              ctx.fillRect(cx - 8 * u, cy, w / 2 - 16 * u, 40 * u);
            }
            ctx.font = FONT(600, 23 * u); ctx.fillStyle = theme.text;
            const mark = (tm.captainId === p.id ? " (C)" : "") + (tm.keeperId === p.id ? " (WK)" : "");
            ctx.fillText(`${i + 1}. ${p.name}${mark}`, cx, cy + 28 * u);
            if (p.pid) {
              ctx.font = FONT(700, 20 * u); ctx.fillStyle = theme.gold;
              const tw = ctx.measureText(p.pid).width;
              ctx.fillText(p.pid, cx + w / 2 - 24 * u - tw, cy + 28 * u);
            }
          });
        });
      });
      break;
    }
    case "toss": {
      const toss = s.config.toss;
      const winner = toss ? s.config.teams[toss.winner] : bt;
      panel("TOSS", "", 240 * u, (x, y, w) => {
        const lw = logo(winner, x + w / 2 - 70 * u, y + 6 * u, 140 * u);
        ctx.textAlign = "center";
        ctx.font = FONT(900, 44 * u); ctx.fillStyle = theme.text;
        ctx.fillText(winner.name, x + w / 2, y + (lw ? 196 : 110) * u);
        ctx.font = FONT(700, 30 * u); ctx.fillStyle = accent;
        ctx.fillText(toss
          ? `won the toss & chose to ${toss.decision === "bat" ? "BAT" : "BOWL"} first`
          : `${bt.name} batting first`,
          x + w / 2, y + (lw ? 238 : 160) * u);
        ctx.textAlign = "left";
      });
      break;
    }
    case "break": {
      const first = s.innings[0];
      const ftm = s.config.teams[first.battingTeam];
      const target = s.revisedTarget ?? effectiveTotal(s, first) + 1;
      panel(s.innings.length >= 2 && !s.result ? "INNINGS BREAK" : "INNINGS",
        "", 260 * u, (x, y, w) => {
          ctx.textAlign = "center";
          ctx.font = FONT(800, 32 * u); ctx.fillStyle = theme.text;
          ctx.fillText(ftm.name, x + w / 2, y + 48 * u);
          ctx.font = FONT(900, 84 * u); ctx.fillStyle = accent;
          ctx.fillText(`${effectiveTotal(s, first)}/${first.wickets}`, x + w / 2, y + 140 * u);
          ctx.font = FONT(700, 28 * u); ctx.fillStyle = theme.sub;
          ctx.fillText(`(${oversText(first.legalBalls)} overs)`, x + w / 2, y + 184 * u);
          ctx.font = FONT(800, 32 * u); ctx.fillStyle = theme.gold;
          ctx.fillText(s.result || `${s.config.teams[1 - first.battingTeam].short} need ${target} to win`,
            x + w / 2, y + 238 * u);
          ctx.textAlign = "left";
        });
      break;
    }
    case "result": {
      panel("MATCH RESULT", "", 250 * u, (x, y, w) => {
        ctx.textAlign = "center";
        ctx.font = FONT(900, 46 * u); ctx.fillStyle = accent;
        wrapCenter(s.result || statusLine(), x + w / 2, y + 80 * u, w - 60 * u, 54 * u);
        ctx.font = FONT(700, 28 * u); ctx.fillStyle = theme.text;
        const lines = s.innings.map((innx) =>
          `${s.config.teams[innx.battingTeam].short} ${effectiveTotal(s, innx)}/${innx.wickets} (${oversText(innx.legalBalls)})`);
        ctx.fillText(lines.join("   •   "), x + w / 2, y + 210 * u);
        ctx.textAlign = "left";
      });
      break;
    }
    case "target": {
      panel("TARGET", "", 260 * u, (x, y, w) => {
        ctx.textAlign = "center";
        if (s.innings.length >= 2 || inn.target) {
          const target = s.revisedTarget ?? inn.target
            ?? effectiveTotal(s, s.innings[0]) + 1;
          const need = Math.max(0, target - total);
          const ballsLeft = (inn.superOver ? 6 : s.config.overs * 6) - inn.legalBalls;
          ctx.font = FONT(800, 34 * u); ctx.fillStyle = theme.text;
          ctx.fillText(`${bt.name} need`, x + w / 2, y + 52 * u);
          ctx.font = FONT(900, 96 * u); ctx.fillStyle = accent;
          ctx.fillText(`${need}`, x + w / 2, y + 152 * u);
          ctx.font = FONT(700, 30 * u); ctx.fillStyle = theme.sub;
          ctx.fillText(`off ${ballsLeft} balls  •  Target ${target}  •  RRR ${ballsLeft ? (need * 6 / ballsLeft).toFixed(2) : "-"}`,
            x + w / 2, y + 212 * u);
        } else {
          ctx.font = FONT(800, 34 * u); ctx.fillStyle = theme.text;
          ctx.fillText(`${bt.name} batting first`, x + w / 2, y + 60 * u);
          ctx.font = FONT(900, 84 * u); ctx.fillStyle = accent;
          ctx.fillText(`${total}/${inn.wickets}`, x + w / 2, y + 156 * u);
          ctx.font = FONT(700, 28 * u); ctx.fillStyle = theme.sub;
          ctx.fillText(`${oversText(inn.legalBalls)} overs  •  CRR ${crr}`, x + w / 2, y + 212 * u);
        }
        ctx.textAlign = "left";
      });
      break;
    }
    case "conditions": {
      const pp = ctrl.powerplay;
      const list = [
        [["Format", 0, "l", false, theme.sub], [`${s.config.overs} overs per side`, 1, "r", true]],
        [["Ball", 0, "l", false, theme.sub],
          [{ tennis: "Tennis ball", leather: "Leather ball", other: "Other" }[ctrl.ballType] || "Tennis ball", 1, "r", true]],
        [["Power play", 0, "l", false, theme.sub],
          [pp.on ? `First ${pp.overs} overs (${pp.type})` : "Off", 1, "r", true]],
        [["Venue", 0, "l", false, theme.sub], [(ctrl.venue || "—").slice(0, 40), 1, "r", true]],
        [["Toss", 0, "l", false, theme.sub],
          [s.config.toss
            ? `${s.config.teams[s.config.toss.winner].short} — ${s.config.toss.decision === "bat" ? "bat" : "bowl"} first`
            : `${bt.short} batting first`, 1, "r", true]],
      ];
      panel("PLAYING CONDITIONS", "", list.length * rowH + 30 * u, (x, y, w) => rows(x, y, w, list));
      break;
    }
    case "commentator": {
      // lower-third nameplate (no full panel)
      const bw = Math.min(W * 0.72, 860 * u), bh = 104 * u;
      const bx = 36 * u, by = H - bh - (portrait ? 330 : 210) * u;
      const slant = 26 * u;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 22 * u; ctx.shadowOffsetY = 6 * u;
      const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
      grad.addColorStop(0, shade(block, 1.25)); grad.addColorStop(0.55, "rgba(8,12,18,.96)");
      grad.addColorStop(1, "rgba(8,12,18,.92)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx + slant, by); ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw - slant, by + bh); ctx.lineTo(bx, by + bh);
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = accent; ctx.fillRect(bx + slant, by, bw - slant, 5 * u);
      ctx.font = FONT(800, 22 * u); ctx.fillStyle = accent;
      ctx.fillText("🎙 COMMENTARY", bx + 40 * u, by + 38 * u);
      ctx.font = FONT(900, 40 * u); ctx.fillStyle = "#fff";
      ctx.fillText(ctrl.commentator || "—", bx + 40 * u, by + 84 * u);
      ctx.restore();
      break;
    }
  }

  function statusLine() {
    if (s.result) return s.result;
    if (s.innings.length >= 2) {
      const target = s.revisedTarget ?? inn.target ?? effectiveTotal(s, s.innings[0]) + 1;
      const need = target - total;
      const ballsLeft = (inn.superOver ? 6 : s.config.overs * 6) - inn.legalBalls;
      return need > 0 ? `${bt.short} need ${need} off ${ballsLeft} balls` : "Target reached";
    }
    return `${bt.short} ${total}/${inn.wickets} (${oversText(inn.legalBalls)} ov) • CRR ${crr}`;
  }
  function wrapCenter(txt, cx, y, maxW, lh) {
    const words = String(txt).split(" ");
    let line = "", cy = y;
    for (const word of words) {
      if (ctx.measureText(line + " " + word).width > maxW && line) {
        ctx.fillText(line, cx, cy); cy += lh; line = word;
      } else line = line ? line + " " + word : word;
    }
    if (line) ctx.fillText(line, cx, cy);
    return cy;
  }
  function wrapLeft(txt, x, y, maxW, lh) {
    const words = String(txt).split(" ");
    let line = "", cy = y;
    for (const word of words) {
      if (ctx.measureText(line + " " + word).width > maxW && line) {
        ctx.fillText(line, x, cy); cy += lh; line = word;
      } else line = line ? line + " " + word : word;
    }
    if (line) ctx.fillText(line, x, cy);
  }
}

function shade(hex, f) {
  if (!hex?.startsWith("#")) return hex || "#1f5a39";
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}
