/**
 * Scrick — Match History, Wagon Wheel, Worm & Manhattan Charts, and MVP UI
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CricketVisuals = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const HIST_KEY = 'cricket_history_v1';
  const MAX_HISTORY = 30;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Multi-Match History Storage ---------- */
  function loadHistory() {
    try {
      const list = JSON.parse(localStorage.getItem(HIST_KEY));
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)));
      return true;
    } catch (e) {
      return false;
    }
  }

  function archiveMatch(S, CE) {
    if (!S || !S.inn || !S.inn.length) return false;
    const totalBalls = S.inn.reduce((acc, I) => acc + (I.balls ? I.balls.length : (I.b || 0)), 0);
    if (totalBalls === 0) return false;

    const list = loadHistory().filter((item) => item.id !== S.id);
    const mvpList = CE.computeMVP(S);
    const topMvp = mvpList.length ? mvpList[0] : null;
    const scores = S.inn.slice(0, 2).map((I) => ({
      team: S.tn[I.bat],
      r: I.r,
      w: I.w,
      ov: CE.formatOvers(I.b, CE.ballsPerOver(S))
    }));

    const entry = {
      id: S.id || ('m_' + Date.now().toString(36)),
      savedAt: Date.now(),
      date: (S.meta && S.meta.date) || new Date().toISOString().slice(0, 10),
      tournament: (S.meta && S.meta.tournament) || '',
      venue: (S.meta && S.meta.venue) || '',
      tn: S.tn.slice(),
      ov: S.ov,
      st: S.st,
      result: CE.getMatchResult(S) || (S.st === 'done' ? 'সমাপ্ত' : 'চলমান'),
      mvp: topMvp ? `${topMvp.name} (${topMvp.total} pts)` : '',
      scores,
      data: JSON.parse(JSON.stringify(S))
    };
    list.unshift(entry);
    return saveHistory(list);
  }

  function deleteHistoryItem(id) {
    const list = loadHistory().filter((x) => x.id !== id);
    return saveHistory(list);
  }

  /* ---------- SVG Worm Chart (Run Progression) ---------- */
  function renderWormSVG(S) {
    const inns = (S.inn || []).slice(0, 2);
    if (!inns.length || !inns.some((I) => I.overs && I.overs.length)) {
      return '<p class="note">ওয়ার্ম চার্ট দেখানোর মতো পর্যাপ্ত ওভার এখনো হয়নি।</p>';
    }
    const W = 360, H = 200, PL = 34, PR = 14, PT = 16, PB = 26;
    const plotW = W - PL - PR, plotH = H - PT - PB;
    const maxOv = Math.max(1, ...inns.map((I) => (I.overs ? I.overs.length : 0)));
    const maxRuns = Math.max(10, ...inns.map((I) => I.r || 0));
    const yMax = Math.ceil(maxRuns / 10) * 10;

    const xOf = (ovNum) => PL + (ovNum / maxOv) * plotW;
    const yOf = (runs) => PT + plotH - (runs / yMax) * plotH;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const val = Math.round((yMax * i) / 4);
      const y = yOf(val);
      grid += `<line x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}" stroke="#E3DFD3" stroke-dasharray="3,3"/>`;
      grid += `<text x="${PL - 5}" y="${y + 4}" text-anchor="end" fill="#68665E" font-size="10">${val}</text>`;
    }
    const step = Math.max(1, Math.ceil(maxOv / 6));
    for (let o = 0; o <= maxOv; o += step) {
      grid += `<text x="${xOf(o)}" y="${H - 6}" text-anchor="middle" fill="#68665E" font-size="10">${o}</text>`;
    }

    const colors = ['#1E40AF', '#15803D'];
    let paths = '', dots = '';
    inns.forEach((I, idx) => {
      if (!I.overs || !I.overs.length) return;
      const pts = [[xOf(0), yOf(0)]];
      I.overs.forEach((o) => {
        const px = xOf(o.num);
        const py = yOf(o.cumRuns);
        pts.push([px, py]);
        if (o.wkts > 0) {
          dots += `<circle cx="${px}" cy="${py}" r="4.5" fill="#B91C1C" stroke="#FFFFFF" stroke-width="1.5"/>`;
        }
      });
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      paths += `<path d="${d}" fill="none" stroke="${colors[idx]}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    });

    const legend = inns.map((I, idx) =>
      `<span><i style="background:${colors[idx]}"></i>${esc(S.tn[I.bat])} (${I.r}/${I.w})</span>`
    ).join('') + `<span><i style="background:#B91C1C;border-radius:50%"></i>উইকেট</span>`;

    return `<div class="chart-box">
      <div class="chart-leg">${legend}</div>
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="ওয়ার্ম চার্ট">${grid}${paths}${dots}</svg>
    </div>`;
  }

  /* ---------- SVG Manhattan Chart (Runs Per Over) ---------- */
  function renderManhattanSVG(S, innIdx) {
    const I = S.inn && S.inn[innIdx];
    if (!I || !I.overs || !I.overs.length) {
      return '<p class="note">ম্যানহাটান চার্ট দেখানোর মতো ওভার এখনো হয়নি।</p>';
    }
    const W = 360, H = 195, PL = 30, PR = 12, PT = 22, PB = 24;
    const plotW = W - PL - PR, plotH = H - PT - PB;
    const overs = I.overs;
    const maxR = Math.max(6, ...overs.map((o) => o.runs));
    const yMax = Math.ceil(maxR / 4) * 4;
    const slotW = plotW / Math.max(1, overs.length);
    const barW = Math.max(6, Math.min(24, slotW * 0.68));
    const color = innIdx % 2 === 0 ? '#1E40AF' : '#15803D';

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const val = Math.round((yMax * i) / 4);
      const y = PT + plotH - (val / yMax) * plotH;
      grid += `<line x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}" stroke="#E3DFD3" stroke-dasharray="3,3"/>`;
      grid += `<text x="${PL - 4}" y="${y + 3}" text-anchor="end" fill="#68665E" font-size="10">${val}</text>`;
    }

    let bars = '';
    overs.forEach((o, idx) => {
      const cx = PL + idx * slotW + slotW / 2;
      const bh = (o.runs / yMax) * plotH;
      const bx = cx - barW / 2;
      const by = PT + plotH - bh;
      bars += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, bh).toFixed(1)}" rx="3" fill="${color}"/>`;
      if (o.runs > 0) {
        bars += `<text x="${cx.toFixed(1)}" y="${Math.max(10, by - 3).toFixed(1)}" text-anchor="middle" fill="#18181B" font-size="9" font-weight="700">${o.runs}</text>`;
      }
      for (let w = 0; w < o.wkts; w++) {
        const wy = Math.max(8, by - 13 - w * 9);
        bars += `<circle cx="${cx.toFixed(1)}" cy="${wy.toFixed(1)}" r="4" fill="#B91C1C"/>`;
      }
      if (overs.length <= 15 || idx % 2 === 0) {
        bars += `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#68665E" font-size="9">${o.num}</text>`;
      }
    });

    return `<div class="chart-box">
      <div class="chart-leg"><span><i style="background:${color}"></i>${esc(S.tn[I.bat])} (প্রতি ওভারে রান)</span><span><i style="background:#B91C1C;border-radius:50%"></i>উইকেট</span></div>
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="ম্যানহাটান চার্ট">${grid}${bars}</svg>
    </div>`;
  }

  /* ---------- Interactive Wagon Wheel Picker & Viewer ---------- */
  function renderWagonPickerSVG(runVal) {
    const labels = [
      { a: 0, t: 'লং-অফ' }, { a: 45, t: 'কভার' }, { a: 90, t: 'পয়েন্ট' }, { a: 135, t: 'থার্ড ম্যান' },
      { a: 180, t: 'ফাইন লেগ' }, { a: 225, t: 'স্কয়ার লেগ' }, { a: 270, t: 'মিড-উইকেট' }, { a: 315, t: 'লং-অন' }
    ];
    let spokes = '', texts = '';
    for (let i = 0; i < 8; i++) {
      const deg = i * 45 + 22.5;
      const rad = (deg * Math.PI) / 180;
      const x2 = 150 + Math.sin(rad) * 136;
      const y2 = 150 + Math.cos(rad) * 136;
      spokes += `<line x1="150" y1="150" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    }
    labels.forEach((lb) => {
      const rad = (lb.a * Math.PI) / 180;
      const x = 150 + Math.sin(rad) * 102;
      const y = 150 + Math.cos(rad) * 102;
      texts += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#f1efe4" font-size="11" font-weight="700" pointer-events="none">${lb.t}</text>`;
    });

    return `<svg id="ww_pick" viewBox="0 0 300 300" style="width:100%;max-width:300px;display:block;margin:0 auto;cursor:crosshair;touch-action:none" data-run="${runVal}">
      <circle cx="150" cy="150" r="142" fill="#1b5e36" stroke="#e3c26b" stroke-width="3"/>
      <circle cx="150" cy="150" r="82" fill="none" stroke="rgba(255,255,255,.3)" stroke-dasharray="4,4"/>
      ${spokes}
      <rect x="142" y="130" width="16" height="40" rx="3" fill="#d9c39b"/>
      <circle cx="150" cy="140" r="4" fill="#e3c26b"/>
      ${texts}
    </svg>`;
  }

  function renderWagonViewerSVG(S, innIdx, batterFilter, runFilter, CE) {
    const I = S.inn && S.inn[innIdx];
    if (!I) return '<p class="note">ডেটা নেই।</p>';
    const balls = (I.balls || []).filter((b) => {
      if (!b.shot || b.shot.angle === undefined || b.batRuns <= 0) return false;
      if (batterFilter >= 0 && b.striker !== batterFilter) return false;
      if (runFilter === '4' && b.batRuns !== 4) return false;
      if (runFilter === '6' && b.batRuns !== 6) return false;
      if (runFilter === '123' && (b.batRuns < 1 || b.batRuns > 3)) return false;
      return true;
    });

    let rays = '';
    const zoneRuns = {};
    balls.forEach((b) => {
      const rad = (b.shot.angle * Math.PI) / 180;
      const dist = Math.max(0.25, Math.min(1, b.shot.dist || (b.batRuns === 6 ? 0.98 : b.batRuns === 4 ? 0.92 : 0.6)));
      const x2 = 150 + Math.sin(rad) * (dist * 136);
      const y2 = 150 + Math.cos(rad) * (dist * 136);
      const col = b.batRuns === 6 ? '#e3c26b' : b.batRuns === 4 ? '#46e083' : '#60a5fa';
      const sw = b.batRuns >= 4 ? 2.6 : 1.7;
      rays += `<line x1="150" y1="145" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="0.9"/>`;
      rays += `<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${b.batRuns >= 4 ? 3.5 : 2.3}" fill="${col}"/>`;
      const zn = CE.zoneNameForAngle(b.shot.angle);
      zoneRuns[zn] = (zoneRuns[zn] || 0) + b.batRuns;
    });

    const totalShotRuns = Object.values(zoneRuns).reduce((a, b) => a + b, 0);
    const topZones = Object.entries(zoneRuns).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const zoneHtml = topZones.length
      ? `<div class="fow-grid" style="margin-top:8px">${topZones.map(([zn, r]) => `<span class="fow-chip"><b>${r}</b> রান · ${esc(zn)} (${Math.round((r * 100) / Math.max(1, totalShotRuns))}%)</span>`).join('')}</div>`
      : '<p class="note" style="text-align:center">এখনো কোনো শটের দিক রেকর্ড হয়নি। স্কোরিং ট্যাবে "🎯 ওয়াগন হুইল" চালু করে রান দিন।</p>';

    return `<div class="chart-box">
      <div class="chart-leg"><span><i style="background:#60a5fa"></i>১-৩ রান</span><span><i style="background:#46e083"></i>৪ রান</span><span><i style="background:#e3c26b"></i>৬ রান</span></div>
      <svg viewBox="0 0 300 300" style="width:100%;max-width:270px;display:block;margin:6px auto" role="img" aria-label="ওয়াগন হুইল">
        <circle cx="150" cy="150" r="142" fill="#174d2c" stroke="#2b4636" stroke-width="3"/>
        <circle cx="150" cy="150" r="82" fill="none" stroke="rgba(255,255,255,.22)" stroke-dasharray="4,4"/>
        <rect x="143" y="132" width="14" height="36" rx="2" fill="#d9c39b"/>
        ${rays}
        <circle cx="150" cy="145" r="3.5" fill="#fff"/>
      </svg>
      ${zoneHtml}
    </div>`;
  }

  /* ---------- MVP Leaderboard Card ---------- */
  function renderMVPHtml(S, CE) {
    const list = CE.computeMVP(S);
    if (!list.length) return '<p class="note">MVP হিসাবের জন্য অন্তত কয়েকটি বল খেলুন।</p>';
    const top = list[0];
    const hero = `<div class="mvp-hero">
      <small>🏆 প্লেয়ার অব দ্য ম্যাচ (MVP)</small>
      <b>${esc(top.name)}</b>
      <div class="mvp-sub">${esc(top.teamName)} · ${esc(top.summary.join(' | '))}</div>
      <div class="mvp-pts">মোট <b>${top.total}</b> পয়েন্ট (ব্যাট ${top.batPts} · বল ${top.bowlPts} · ফিল্ড ${top.fieldPts})</div>
    </div>`;
    const rows = list.slice(0, 8).map((p, idx) =>
      `<div class="tr"><span class="nm"><b>#${idx + 1}</b> ${esc(p.name)} <em>${esc(p.teamName)}${p.summary.length ? ' · ' + esc(p.summary.join(' | ')) : ''}</em></span><b style="width:52px;color:var(--gold)">${p.total}</b></div>`
    ).join('');
    return hero + `<div class="tbl"><div class="th"><span>MVP লিডারবোর্ড</span><b style="width:52px">পয়েন্ট</b></div>${rows}</div>`;
  }

  return {
    HIST_KEY,
    loadHistory,
    saveHistory,
    archiveMatch,
    deleteHistoryItem,
    renderWormSVG,
    renderManhattanSVG,
    renderWagonPickerSVG,
    renderWagonViewerSVG,
    renderMVPHtml
  };
});
