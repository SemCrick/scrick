/**
 * Scrick — Pro TV Broadcast Overlays Engine
 * Includes signature Scrick Pro (Pink-Blue) + IPL, Star Sports, CricBD / BPL, ICC T20 WC, and Carbon OTT broadcasts.
 * Renders crisp 1280px-scaled Canvas 2D broadcast lower-thirds, ball-by-ball circular badges,
 * brand LIVE bugs, and on-demand TV popup graphic cards (VS Intro, Partnership, Summary, MVP).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.BroadcastOverlays = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PRO_THEMES = {
    scrick_pro: {
      n: '💖 Scrick প্রো (পিঙ্ক-ব্লু ব্র্যান্ড)',
      pro: true,
      bc: 1,
      bot: 1,
      badge: 'SCRICK PRO',
      teamBg1: '#172d78', teamBg2: '#2563eb', teamTx: '#ffffff',
      scoreBg1: '#ff2e93', scoreBg2: '#c8166c', scoreTx: '#ffffff', scoreSub: '#e0f2fe',
      bodyBg1: '#080e24', bodyBg2: '#111c42', bodyTx: '#ffffff', bodyMu: '#a6bce8',
      bowlBg1: '#0e1d52', bowlBg2: '#1a3488', bowlTx: '#ffffff', bowlMu: '#bae6fd',
      accent: '#ff4da6', accent2: '#38bdf8',
      tickBg1: '#060a1c', tickBg2: '#0e183d', tickHiBg: '#38bdf8', tickHiTx: '#061129', tickTx: '#e2ecff',
      liveBg: '#ff2e93', liveLabelBg: '#0b1640',
      cardBg1: '#080f28', cardBg2: '#152563', cardBorder: '#ff4da6', cardTx: '#ffffff', cardMu: '#bae6fd'
    },
    ipl_pro: {
      n: '🏆 IPL প্রো (নেভি-গোল্ড ৩ডি)',
      pro: true,
      bc: 1,
      bot: 1,
      badge: 'IPL STYLE',
      // Left team wing
      teamBg1: '#0a1650', teamBg2: '#172c85', teamTx: '#ffffff',
      // Center score pod (hero)
      scoreBg1: '#f7c948', scoreBg2: '#d99812', scoreTx: '#0b1026', scoreSub: '#2b2005',
      // Main batters / bowler body
      bodyBg1: '#070d2b', bodyBg2: '#111d52', bodyTx: '#ffffff', bodyMu: '#a8b7e6',
      // Bowler right wing
      bowlBg1: '#0e1b57', bowlBg2: '#1a2f82', bowlTx: '#ffffff', bowlMu: '#b8c6f2',
      // Accent trim & strike arrow
      accent: '#ffcf40', accent2: '#38bdf8',
      // Bottom ticker strip
      tickBg1: '#05091f', tickBg2: '#0c1542', tickHiBg: '#f5b822', tickHiTx: '#0a0f26', tickTx: '#e2e8f0',
      // Top LIVE bug
      liveBg: '#e11d48', liveLabelBg: '#0b1544',
      // Popup card palette
      cardBg1: '#081038', cardBg2: '#142466', cardBorder: '#ffcf40', cardTx: '#ffffff', cardMu: '#b6c5f2'
    },
    starsports_pro: {
      n: '📺 স্টার স্পোর্টস প্রো (সাদা-নীল)',
      pro: true,
      bc: 1,
      bot: 1,
      badge: 'STAR PRO',
      teamBg1: '#0048d1', teamBg2: '#002a82', teamTx: '#ffffff',
      scoreBg1: '#0036a3', scoreBg2: '#001e63', scoreTx: '#ffffff', scoreSub: '#7dd3fc',
      // Crisp TV white batter & bowler panels for ultra readability
      bodyBg1: '#ffffff', bodyBg2: '#edf2f7', bodyTx: '#0b1736', bodyMu: '#475569',
      bowlBg1: '#f1f5f9', bowlBg2: '#dbe4f0', bowlTx: '#0b1736', bowlMu: '#475569',
      accent: '#ff6a00', accent2: '#00d4ff',
      tickBg1: '#061539', tickBg2: '#0b2563', tickHiBg: '#ff6a00', tickHiTx: '#ffffff', tickTx: '#f1f5f9',
      liveBg: '#dc2626', liveLabelBg: '#0038a8',
      cardBg1: '#071b4a', cardBg2: '#0c2d7a', cardBorder: '#00d4ff', cardTx: '#ffffff', cardMu: '#bae6fd'
    },
    cricbd_pro: {
      n: '🇧🇩 ক্রিকবিডি প্রো (গ্রিন-লাল-গোল্ড)',
      pro: true,
      bc: 1,
      bot: 1,
      badge: 'CRICBD',
      teamBg1: '#006a4e', teamBg2: '#004230', teamTx: '#ffffff',
      scoreBg1: '#dc2626', scoreBg2: '#991b1b', scoreTx: '#ffffff', scoreSub: '#fde68a',
      bodyBg1: '#042219', bodyBg2: '#09382a', bodyTx: '#ffffff', bodyMu: '#9dd5be',
      bowlBg1: '#062e22', bowlBg2: '#0d4735', bowlTx: '#ffffff', bowlMu: '#b5e3d0',
      accent: '#f5c542', accent2: '#f42a41',
      tickBg1: '#031711', tickBg2: '#072a20', tickHiBg: '#f5c542', tickHiTx: '#061c14', tickTx: '#e2f4ec',
      liveBg: '#f42a41', liveLabelBg: '#00563f',
      cardBg1: '#04241a', cardBg2: '#0a4734', cardBorder: '#f5c542', cardTx: '#ffffff', cardMu: '#a7f3d0'
    },
    t20wc_pro: {
      n: '🌍 T20 বিশ্বকাপ প্রো (ম্যাজেন্টা-ইন্ডিগো)',
      pro: true,
      bc: 1,
      bot: 1,
      badge: 'T20 WC',
      teamBg1: '#23136e', teamBg2: '#130945', teamTx: '#ffffff',
      scoreBg1: '#f01573', scoreBg2: '#b30c54', scoreTx: '#ffffff', scoreSub: '#fbcfe8',
      bodyBg1: '#140a42', bodyBg2: '#221266', bodyTx: '#ffffff', bodyMu: '#c4b5fd',
      bowlBg1: '#1c0e57', bowlBg2: '#2d1882', bowlTx: '#ffffff', bowlMu: '#ddd6fe',
      accent: '#22d3ee', accent2: '#ff2e88',
      tickBg1: '#0c052b', tickBg2: '#180c4f', tickHiBg: '#22d3ee', tickHiTx: '#0d0630', tickTx: '#f5f3ff',
      liveBg: '#ff1f7a', liveLabelBg: '#1c0e59',
      cardBg1: '#130940', cardBg2: '#29147a', cardBorder: '#22d3ee', cardTx: '#ffffff', cardMu: '#ddd6fe'
    },
    carbon_pro: {
      n: '⚡ কার্বন গোল্ড প্রো (আধুনিক গ্লাস)',
      pro: true,
      bc: 1,
      bot: 1,
      badge: 'OTT PRO',
      teamBg1: '#1d2430', teamBg2: '#11161e', teamTx: '#ffffff',
      scoreBg1: '#10b981', scoreBg2: '#047857', scoreTx: '#ffffff', scoreSub: '#d1fae5',
      bodyBg1: '#0d1117', bodyBg2: '#161c26', bodyTx: '#f8fafc', bodyMu: '#94a3b8',
      bowlBg1: '#131922', bowlBg2: '#1d2533', bowlTx: '#f8fafc', bowlMu: '#94a3b8',
      accent: '#fbbf24', accent2: '#34d399',
      tickBg1: '#080b0f', tickBg2: '#11161e', tickHiBg: '#fbbf24', tickHiTx: '#0d1117', tickTx: '#e2e8f0',
      liveBg: '#ef4444', liveLabelBg: '#171d27',
      cardBg1: '#0c1016', cardBg2: '#1a2230', cardBorder: '#fbbf24', cardTx: '#ffffff', cardMu: '#cbd5e1'
    }
  };

  function grad(g, x1, y1, x2, y2, c1, c2) {
    const gr = g.createLinearGradient(x1, y1, x2, y2);
    gr.addColorStop(0, c1);
    gr.addColorStop(1, c2);
    return gr;
  }

  function roundRectPath(g, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  function slantPoly(g, x, y, w, h, slantL, slantR) {
    g.beginPath();
    g.moveTo(x + slantL, y);
    g.lineTo(x + w + slantR, y);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.closePath();
  }

  function drawAvatar(g, imgGetter, url, x, y, r, fallbackChar, rimColor, bgCol) {
    g.save();
    // Outer metallic rim
    g.beginPath();
    g.arc(x, y, r + 2.5, 0, Math.PI * 2);
    g.fillStyle = rimColor || '#ffffff';
    g.fill();

    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = bgCol || '#ffffff';
    g.fill();
    g.clip();

    const im = url && imgGetter ? imgGetter(url) : null;
    if (im && im.complete && im.width) {
      g.drawImage(im, x - r, y - r, r * 2, r * 2);
    } else {
      g.fillStyle = '#0f172a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${Math.round(r * 0.95)}px 'Tiro Bangla',Georgia,serif`;
      g.fillText(fallbackChar || '', x, y + 1);
    }
    g.restore();
  }

  function drawBallChip(g, x, y, label, cls, isLightBg) {
    const isWide = label.length > 2;
    const w = isWide ? Math.min(54, 24 + label.length * 7) : 28;
    const h = 26;
    let bg = isLightBg ? '#cbd5e1' : 'rgba(255,255,255,0.14)';
    let fg = isLightBg ? '#0f172a' : '#f8fafc';
    let rim = isLightBg ? 'rgba(15,23,42,0.15)' : 'rgba(255,255,255,0.22)';

    if (cls === 'f') { bg = '#16a34a'; fg = '#ffffff'; rim = '#4ade80'; }
    else if (cls === 's') { bg = '#eab308'; fg = '#0b1026'; rim = '#fef08a'; }
    else if (cls === 'w') { bg = '#dc2626'; fg = '#ffffff'; rim = '#fca5a5'; }
    else if (cls === 'x') { bg = '#2563eb'; fg = '#ffffff'; rim = '#93c5fd'; }
    else if (label === '0') { bg = isLightBg ? '#94a3b8' : 'rgba(255,255,255,0.09)'; fg = isLightBg ? '#ffffff' : '#94a3b8'; }

    g.save();
    roundRectPath(g, x, y, w, h, 13);
    g.fillStyle = bg;
    g.fill();
    g.lineWidth = 1.2;
    g.strokeStyle = rim;
    g.stroke();

    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${isWide ? 13 : 15}px 'Barlow Condensed','Tiro Bangla',Georgia,serif`;
    g.fillText(label === '0' ? '•' : label, x + w / 2, y + h / 2 + 1);
    g.restore();
    return w + 5;
  }

  /**
   * Main Pro Broadcast Lower-Third Scorebar (1280px coordinate system, auto-scaled to any canvas).
   */
  function drawProBar(g, w, h, T, ctx) {
    const { S, CE, PH2, LGS, pkey, pic, P, ov, crr, res } = ctx;
    const I = S.inn[S.cur];
    if (!I) return;

    const k = w / 1280;
    const vh = h / k;
    const barW = 1232;
    const barX = 24;
    const mainH = 92;
    const tickH = 34;
    const totalH = mainH + tickH;
    const y = Math.max(8, vh - totalH - 16);

    const bn = S.tn[I.bat] || 'টিম A';
    const wn = S.tn[I.bowl] || 'টিম B';
    const maxOv = CE.inningsMaxOvers(S, I);
    const bpo = CE.ballsPerOver(S);
    const tg = CE.getTarget(S, S.cur);
    const pt = CE.getCurrentPartnership(I);
    const isLightBody = T.bodyBg1 === '#ffffff';

    const tx = (v, x, yy, c, sz, mw, al, wt) => {
      g.fillStyle = c;
      g.textAlign = al || 'left';
      g.textBaseline = 'alphabetic';
      g.font = `${wt || 700} ${sz}px 'Barlow Condensed','Tiro Bangla',Georgia,serif`;
      if (mw) g.fillText(v, x, yy, mw);
      else g.fillText(v, x, yy);
    };

    g.save();
    g.scale(k, k);

    // 1. Soft broadcast drop shadow under the floating bar
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.58)';
    g.shadowBlur = 22;
    g.shadowOffsetY = 8;
    roundRectPath(g, barX, y, barW, totalH, 14);
    g.fillStyle = T.bodyBg1;
    g.fill();
    g.restore();

    // 2. Clip entire floating pill container so angled sections stay razor sharp
    g.save();
    roundRectPath(g, barX, y, barW, totalH, 14);
    g.clip();

    // Main body gradient (batters center section)
    g.fillStyle = grad(g, barX, y, barX, y + mainH, T.bodyBg1, T.bodyBg2);
    g.fillRect(barX, y, barW, mainH);

    // Subtle broadcast sheen on top half of main bar
    g.fillStyle = isLightBody ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.06)';
    g.fillRect(barX, y, barW, mainH * 0.42);

    // Right bowler wing (slanted left edge)
    slantPoly(g, barX + 830, y, barW - 830, mainH, 20, 0);
    g.fillStyle = grad(g, barX + 830, y, barX + barW, y + mainH, T.bowlBg1, T.bowlBg2);
    g.fill();
    // Subtle divider line before bowler wing
    g.beginPath();
    g.moveTo(barX + 850, y);
    g.lineTo(barX + 830, y + mainH);
    g.lineWidth = 2.5;
    g.strokeStyle = T.accent;
    g.stroke();

    // Left Team Crest Wing
    slantPoly(g, barX, y, 224, mainH, 0, 18);
    g.fillStyle = grad(g, barX, y, barX + 230, y + mainH, T.teamBg1, T.teamBg2);
    g.fill();

    // Hero Score Pod (angled parallelogram right beside team crest!)
    slantPoly(g, barX + 220, y, 188, mainH, 18, 18);
    g.fillStyle = grad(g, barX + 220, y, barX + 410, y + mainH, T.scoreBg1, T.scoreBg2);
    g.fill();

    // Accent diagonal slash right after Score Pod
    g.beginPath();
    g.moveTo(barX + 426, y);
    g.lineTo(barX + 408, y + mainH);
    g.lineWidth = 4;
    g.strokeStyle = T.accent2;
    g.stroke();

    // Top metallic accent hairline across entire bar
    g.fillStyle = grad(g, barX, y, barX + barW, y, T.accent, T.accent2);
    g.fillRect(barX, y, barW, 3.5);

    // 3. Left Team Logo + Name + Innings pill
    drawAvatar(g, pic, LGS[bn], barX + 48, y + 46, 30, Array.from(bn)[0] || '', T.accent, '#ffffff');
    tx(bn, barX + 88, y + 44, T.teamTx, 25, 134, 'left', 700);
    // Small opponent vs badge underneath
    tx('vs ' + wn, barX + 88, y + 71, isLightBody ? '#dbeafe' : 'rgba(255,255,255,0.72)', 16, 132, 'left', 500);

    // 4. Hero Score Pod (Runs/Wickets + Overs)
    tx(I.r + '-' + I.w, barX + 322, y + 54, T.scoreTx, 52, 168, 'center', 700);
    tx(`${ov(I.b)} / ${maxOv} ওভার`, barX + 322, y + 81, T.scoreSub, 19, 164, 'center', 700);

    // 5. Center Dual-Batter Section (barX + 438 .. barX + 824)
    const bx = barX + 442;
    ['st', 'ns'].forEach((sl, idx) => {
      const pid = I[sl];
      if (pid < 0) return;
      const b = I.bs[pid] || { r: 0, b: 0 };
      const rowY = y + 12 + idx * 40;
      const isStrike = sl === 'st';

      // Subtle active highlight pill behind striker row
      if (isStrike) {
        roundRectPath(g, bx - 6, rowY - 4, 384, 36, 8);
        g.fillStyle = isLightBody ? 'rgba(0,72,209,0.09)' : 'rgba(255,255,255,0.08)';
        g.fill();
        // Left vertical accent indicator
        roundRectPath(g, bx - 6, rowY + 2, 4, 24, 2);
        g.fillStyle = T.accent;
        g.fill();
      }

      const photoUrl = PH2[pkey(I.bat, pid)];
      let nameX = bx + 18;
      if (isStrike) {
        tx('▶', bx + 3, rowY + 22, T.accent, 15, 16, 'left', 700);
      }
      if (photoUrl) {
        drawAvatar(g, pic, photoUrl, nameX + 14, rowY + 14, 14, '', isStrike ? T.accent : T.bodyMu, '#1e293b');
        nameX += 34;
      }
      tx(P(I.bat, pid), nameX, rowY + 23, isStrike ? T.bodyTx : T.bodyMu, 23, bx + 286 - nameX, 'left', isStrike ? 700 : 600);
      tx(String(b.r), bx + 332, rowY + 24, isStrike ? T.bodyTx : T.bodyMu, 28, 48, 'right', 700);
      tx(`(${b.b})`, bx + 338, rowY + 22, T.bodyMu, 18, 42, 'left', 500);
    });

    // 6. Right Bowler Wing + Circular Ball-by-Ball Badges (barX + 855 .. barX + 1220)
    const rwx = barX + 858;
    const bo = I.bw >= 0 ? (I.bo[I.bw] || { b: 0, r: 0, w: 0 }) : null;
    drawAvatar(g, pic, LGS[wn], barX + barW - 44, y + 46, 28, Array.from(wn)[0] || '', T.accent, '#ffffff');
    if (bo) {
      const bPhoto = PH2[pkey(I.bowl, I.bw)];
      let bnX = rwx;
      if (bPhoto) {
        drawAvatar(g, pic, bPhoto, rwx + 18, y + 30, 17, '', T.accent, '#1e293b');
        bnX += 42;
      }
      tx(P(I.bowl, I.bw), bnX, y + 34, T.bowlTx, 23, 180, 'left', 700);
      tx(`${bo.w}-${bo.r}`, barX + barW - 86, y + 34, T.bowlTx, 27, 80, 'right', 700);
      tx(`(${ov(bo.b)})`, barX + barW - 86, y + 54, T.bowlMu, 17, 70, 'right', 600);
    }

    // Color-coded circular ball-by-ball chips (max last 7 balls of current over)
    let chipX = rwx;
    const chips = (I.ovr || []).slice(-7);
    if (chips.length) {
      chips.forEach(([lab, cls]) => {
        if (chipX < barX + barW - 115) {
          chipX += drawBallChip(g, chipX, y + 58, lab, cls, isLightBody);
        }
      });
    } else {
      tx('নতুন ওভার শুরু', rwx, y + 76, T.bowlMu, 17, 220, 'left', 500);
    }

    // 7. Bottom Broadcast Ticker Strip
    const ty = y + mainH;
    g.fillStyle = grad(g, barX, ty, barX + barW, ty, T.tickBg1, T.tickBg2);
    g.fillRect(barX, ty, barW, tickH);

    // Highlighted Center Status Pill inside Ticker
    let midText = '';
    if (S.st === 'done') {
      midText = '🏆 ' + res();
    } else if (I.freeHit) {
      midText = '⚡ FREE HIT · পরের বলে শুধু রান আউট সম্ভব!';
    } else if (tg) {
      const nd = Math.max(0, tg - I.r);
      const lf = Math.max(0, maxOv * bpo - I.b);
      const rrr = lf > 0 ? (nd * bpo / lf).toFixed(2) : '-';
      midText = `${bn}-এর জয়ের জন্য ${lf} বলে ${nd} রান দরকার · RRR ${rrr}`;
    } else if (pt) {
      midText = `পার্টনারশিপ: ${pt.runs} রান (${pt.balls} বল) · ${wn} বোলিং করছে`;
    } else {
      midText = `${wn} বোলিং করছে${S.meta && S.meta.tournament ? ' · ' + S.meta.tournament : ''}`;
    }

    const pillW = 640;
    const pillX = barX + (barW - pillW) / 2;
    slantPoly(g, pillX, ty, pillW, tickH, 14, 14);
    g.fillStyle = I.freeHit ? '#facc15' : T.tickHiBg;
    g.fill();

    // Left ticker info (Innings / Target / Projected)
    let leftTick = I.isSuperOver ? '⚡ সুপার ওভার' : (tg ? `টার্গেট ${tg}` : (S.meta && S.meta.tournament ? S.meta.tournament : '১ম ইনিংস'));
    tx(leftTick, barX + 148, ty + 23, T.tickTx, 19, 270, 'center', 700);
    // Center highlight text
    tx(midText, barX + barW / 2 + 7, ty + 23, I.freeHit ? '#111827' : T.tickHiTx, 20, pillW - 36, 'center', 700);
    // Right ticker info (CRR + Projected)
    const proj = S.cur % 2 === 0 ? CE.getProjectedScore(S, I) : null;
    const rightTick = proj && S.st === 'live' ? `CRR ${crr(I)} · প্রজেক্টেড ${proj.atCRR}` : `CRR ${crr(I)}`;
    tx(rightTick, barX + barW - 148, ty + 23, T.tickTx, 19, 270, 'center', 700);

    g.restore(); // end floating pill clip

    // 8. Top-Right TV Broadcast LIVE Bug + Optional Top-Left Sponsor Pill (when canvas tall enough)
    if (vh >= 220) {
      const brand = ctx.brand || (typeof window !== 'undefined' && window.SCRICK_BRAND) || {};
      const tourney = (S.meta && S.meta.tournament) ? S.meta.tournament : (brand.liveTag || 'SCRICK LIVE');
      const logoImg = brand.logo && pic ? pic(brand.logo) : null;
      const hasLogo = !!(logoImg && logoImg.complete && logoImg.width);
      const bugY = 20;
      const liveW = 90;
      const logoPad = hasLogo ? 34 : 0;
      const tourW = Math.min(240, Math.max(118, tourney.length * 11 + 28)) + logoPad;
      const bugX = 1280 - 24 - liveW - tourW;

      g.save();
      g.shadowColor = 'rgba(0,0,0,0.48)';
      g.shadowBlur = 14;
      roundRectPath(g, bugX, bugY, liveW + tourW, 40, 10);
      g.fillStyle = T.liveLabelBg;
      g.fill();
      g.restore();

      g.save();
      roundRectPath(g, bugX, bugY, liveW + tourW, 40, 10);
      g.clip();
      g.fillStyle = T.liveBg;
      g.fillRect(bugX, bugY, liveW, 40);
      g.fillStyle = T.liveLabelBg;
      g.fillRect(bugX + liveW, bugY, tourW, 40);
      const trimG = g.createLinearGradient(bugX, 0, bugX + liveW + tourW, 0);
      trimG.addColorStop(0, T.accent);
      trimG.addColorStop(1, T.accent2 || T.accent);
      g.fillStyle = trimG;
      g.fillRect(bugX, bugY + 37, liveW + tourW, 3);
      g.restore();

      // Pulsing white live dot
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(bugX + 20, bugY + 20, 5, 0, Math.PI * 2);
      g.fill();
      tx('LIVE', bugX + 31, bugY + 27, '#ffffff', 22, 54, 'left', 700);
      if (hasLogo) {
        g.save();
        roundRectPath(g, bugX + liveW + 8, bugY + 5, 28, 28, 7);
        g.clip();
        g.drawImage(logoImg, bugX + liveW + 8, bugY + 5, 28, 28);
        g.restore();
      }
      tx(tourney, bugX + liveW + logoPad + (tourW - logoPad) / 2, bugY + 26, '#ffffff', 18, tourW - logoPad - 14, 'center', 700);

      // Optional Top-Left Sponsor / Channel Strip
      const spn = (ctx.sponsor || '').trim();
      if (spn) {
        const spW = Math.min(360, Math.max(150, spn.length * 10 + 34));
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 12;
        roundRectPath(g, 24, bugY, spW, 36, 10);
        g.fillStyle = T.liveLabelBg;
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = T.accent;
        g.stroke();
        g.restore();
        tx(spn, 24 + spW / 2, bugY + 24, '#ffffff', 17, spW - 22, 'center', 700);
      }
    }

    g.restore();
  }

  /**
   * On-Demand TV Broadcast Popup Graphic Cards!
   * Modes: 'vs' (Match Intro), 'part' (Partnership), 'card' (Live Summary), 'mvp' (Player of Match)
   */
  function drawBroadcastPopup(g, w, h, T, mode, ctx) {
    if (!mode) return;
    const { S, CE, LGS, pic, P, ov, crr, res } = ctx;
    const I = S.inn[S.cur];
    if (!I) return;

    const k = w / 1280;
    const vh = h / k;
    const bg1 = T.cardBg1 || '#081038';
    const bg2 = T.cardBg2 || '#142466';
    const border = T.cardBorder || T.accent || '#ffcf40';
    const txtC = T.cardTx || '#ffffff';
    const muC = T.cardMu || '#cbd5e1';

    const tx = (v, x, yy, c, sz, mw, al, wt) => {
      g.fillStyle = c;
      g.textAlign = al || 'left';
      g.textBaseline = 'alphabetic';
      g.font = `${wt || 700} ${sz}px 'Barlow Condensed','Tiro Bangla',Georgia,serif`;
      if (mw) g.fillText(v, x, yy, mw);
      else g.fillText(v, x, yy);
    };

    g.save();
    g.scale(k, k);

    if (mode === 'vs') {
      const cw = 820, ch = 260, cx = (1280 - cw) / 2, cy = Math.max(40, (vh - ch) / 2 - 40);
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
      roundRectPath(g, cx, cy, cw, ch, 20);
      g.fillStyle = grad(g, cx, cy, cx + cw, cy + ch, bg1, bg2);
      g.fill();
      g.lineWidth = 3; g.strokeStyle = border; g.stroke();
      g.restore();

      // Header strip
      roundRectPath(g, cx + 210, cy - 18, 400, 36, 18);
      g.fillStyle = border; g.fill();
      const title = (S.meta && S.meta.tournament) ? S.meta.tournament : 'LIVE CRICKET MATCH';
      tx(title, 640, cy + 7, '#0b1026', 20, 370, 'center', 700);

      // Team 1 & Team 2 crests
      drawAvatar(g, pic, LGS[S.tn[0]], cx + 145, cy + 125, 56, Array.from(S.tn[0])[0], border, '#ffffff');
      drawAvatar(g, pic, LGS[S.tn[1]], cx + cw - 145, cy + 125, 56, Array.from(S.tn[1])[0], border, '#ffffff');
      tx(S.tn[0], cx + 145, cy + 212, txtC, 26, 230, 'center', 700);
      tx(S.tn[1], cx + cw - 145, cy + 212, txtC, 26, 230, 'center', 700);

      // Center VS badge
      g.beginPath(); g.arc(640, cy + 115, 38, 0, Math.PI * 2);
      g.fillStyle = T.liveBg || '#e11d48'; g.fill();
      g.lineWidth = 3; g.strokeStyle = border; g.stroke();
      tx('VS', 640, cy + 127, '#ffffff', 34, 60, 'center', 700);

      const tossTxt = `${S.tn[S.toss]} টস জিতে ${S.ch === 'bat' ? 'ব্যাটিং' : 'বোলিং'} নিয়েছে · ${S.ov} ওভার`;
      tx(tossTxt, 640, cy + 185, muC, 19, 340, 'center', 600);
      if (S.meta && S.meta.venue) {
        tx('📍 ' + S.meta.venue, 640, cy + 236, border, 18, 520, 'center', 600);
      }
    } else if (mode === 'part') {
      const pt = CE.getCurrentPartnership(I) || (I.partnerships && I.partnerships[I.partnerships.length - 1]);
      if (pt) {
        const cw = 720, ch = 136, cx = (1280 - cw) / 2, cy = Math.max(30, vh - 305);
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 22;
        roundRectPath(g, cx, cy, cw, ch, 16);
        g.fillStyle = grad(g, cx, cy, cx + cw, cy + ch, bg1, bg2);
        g.fill();
        g.lineWidth = 2.5; g.strokeStyle = border; g.stroke();
        g.restore();

        tx(`🤝 ${pt.wktNum}ম উইকেট পার্টনারশিপ`, cx + cw / 2, cy + 32, border, 21, 500, 'center', 700);
        tx(`${pt.runs} রান (${pt.balls} বল)`, cx + cw / 2, cy + 72, txtC, 38, 300, 'center', 700);

        tx(`${P(I.bat, pt.p1)}  ${pt.p1Runs}(${pt.p1Balls})`, cx + 28, cy + 70, txtC, 22, 210, 'left', 700);
        tx(`${P(I.bat, pt.p2)}  ${pt.p2Runs}(${pt.p2Balls})`, cx + cw - 28, cy + 70, txtC, 22, 210, 'right', 700);

        // Proportional split bar
        const barX = cx + 28, barW = cw - 56, barY = cy + 96, barH = 14;
        const tot = Math.max(1, pt.runs);
        const w1 = (pt.p1Runs / tot) * barW;
        const w2 = (pt.p2Runs / tot) * barW;
        roundRectPath(g, barX, barY, barW, barH, 7);
        g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill();
        g.fillStyle = '#22c55e'; g.fillRect(barX, barY, w1, barH);
        g.fillStyle = border; g.fillRect(barX + barW - w2, barY, w2, barH);
      }
    } else if (mode === 'card') {
      const cw = 880, ch = 320, cx = (1280 - cw) / 2, cy = Math.max(30, (vh - ch) / 2 - 45);
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 28;
      roundRectPath(g, cx, cy, cw, ch, 18);
      g.fillStyle = grad(g, cx, cy, cx + cw, cy + ch, bg1, bg2);
      g.fill();
      g.lineWidth = 2.5; g.strokeStyle = border; g.stroke();
      g.restore();

      // Header bar
      roundRectPath(g, cx, cy, cw, 54, 18);
      g.fillStyle = border; g.fill();
      g.fillRect(cx, cy + 30, cw, 24);
      tx(`${S.tn[I.bat]} · ইনিংস সামারি`, cx + 26, cy + 36, '#0b1026', 26, 460, 'left', 700);
      tx(`${I.r}/${I.w} (${ov(I.b)} ওভার) · CRR ${crr(I)}`, cx + cw - 26, cy + 36, '#0b1026', 26, 360, 'right', 700);

      // Top 4 Batters (left column)
      tx('শীর্ষ ব্যাটসম্যান', cx + 26, cy + 88, border, 19, 300, 'left', 700);
      const topBat = I.ord.map((i) => ({ i, b: I.bs[i] })).sort((a, b) => b.b.r - a.b.r).slice(0, 4);
      topBat.forEach((x, idx) => {
        const ry = cy + 124 + idx * 42;
        tx(P(I.bat, x.i) + (x.b.out ? '' : '*'), cx + 26, ry, txtC, 22, 240, 'left', 700);
        tx(`${x.b.r} (${x.b.b})`, cx + 400, ry, border, 24, 120, 'right', 700);
      });

      // Divider
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(cx + 432, cy + 72, 2, 225);

      // Top 4 Bowlers (right column)
      tx('শীর্ষ বোলার', cx + 458, cy + 88, border, 19, 300, 'left', 700);
      const topBowl = Object.keys(I.bo).map((i) => ({ i: +i, b: I.bo[i] })).sort((a, b) => b.b.w - a.b.w || a.b.r - b.b.r).slice(0, 4);
      topBowl.forEach((x, idx) => {
        const ry = cy + 124 + idx * 42;
        tx(P(I.bowl, x.i), cx + 458, ry, txtC, 22, 230, 'left', 700);
        tx(`${x.b.w}/${x.b.r} (${ov(x.b.b)})`, cx + cw - 26, ry, muC, 23, 150, 'right', 700);
      });
    } else if (mode === 'mvp') {
      const mvps = CE.computeMVP(S);
      const top = mvps[0];
      if (top) {
        const cw = 720, ch = 165, cx = (1280 - cw) / 2, cy = Math.max(30, vh - 335);
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 24;
        roundRectPath(g, cx, cy, cw, ch, 18);
        g.fillStyle = grad(g, cx, cy, cx + cw, cy + ch, bg1, bg2);
        g.fill();
        g.lineWidth = 3; g.strokeStyle = border; g.stroke();
        g.restore();

        tx('🏆 প্লেয়ার অব দ্য ম্যাচ (MVP)', cx + cw / 2, cy + 36, border, 22, 460, 'center', 700);
        tx(top.name, cx + cw / 2, cy + 84, txtC, 42, 620, 'center', 700);
        tx(`${top.teamName} · ${top.summary.join(' | ')}`, cx + cw / 2, cy + 118, muC, 21, 640, 'center', 600);
        tx(`মোট ${top.total} পয়েন্ট · ${S.st === 'done' ? res() : 'লাইভ লিডার'}`, cx + cw / 2, cy + 148, border, 19, 640, 'center', 700);
      }
    }

    g.restore();
  }

  return {
    PRO_THEMES,
    drawProBar,
    drawBroadcastPopup
  };
});
