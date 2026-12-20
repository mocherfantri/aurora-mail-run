// Aurora Mail Run — HUD, minimap, target marker, screens (original code)
window.AM = window.AM || {};
const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
AM.fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
AM.objLabel = o => !o ? 'Contract complete'
  : o.kind === 'gate' ? 'Fly through the lantern gate'
  : o.kind === 'drop' ? 'Drop a crate (X) on the ' + o.label
  : 'Land gently on the buoy water lane';

function panel(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r || 14);
  ctx.fillStyle = 'rgba(7,20,34,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color; ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function compass(ctx, g, W, u) {
  const p = g.plane; if (!p) return;
  const hdg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  const w = 460 * u, x = W / 2 - w / 2, y = 14 * u, h = 46 * u;
  panel(ctx, x, y, w, h, 10 * u);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 8 * u); ctx.clip();
  const pxPerDeg = w / 110;
  for (let d = -75; d <= 75; d += 5) {
    let deg = Math.round((hdg + d) / 5) * 5;
    const off = ((deg - hdg + 540) % 360) - 180;
    const sx = W / 2 + off * pxPerDeg;
    const norm = ((deg % 360) + 360) % 360;
    const major = norm % 45 === 0, mid = norm % 15 === 0;
    ctx.strokeStyle = major ? '#ffd98a' : 'rgba(190,220,240,0.55)'; ctx.lineWidth = major ? 2.4 : 1.3;
    ctx.beginPath(); ctx.moveTo(sx, y + h - 6 * u); ctx.lineTo(sx, y + h - (major ? 20 : mid ? 15 : 10) * u); ctx.stroke();
    if (major && Math.abs(off) < 52) {
      const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[norm];
      text(ctx, label, sx, y + 21 * u, 17 * u, norm === 0 ? '#ff9d7a' : '#eaf4fb', 'center', 800);
    } else if (norm % 30 === 0) text(ctx, String(norm / 10).padStart(2, '0'), sx, y + 20 * u, 13 * u, '#a9c8dc', 'center', 600);
  }
  ctx.restore();
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.moveTo(W / 2 - 8 * u, y + h + 1); ctx.lineTo(W / 2 + 8 * u, y + h + 1); ctx.lineTo(W / 2, y + h + 12 * u); ctx.closePath(); ctx.fill();
  panel(ctx, W / 2 - 42 * u, y + h + 12 * u, 84 * u, 30 * u, 8 * u);
  text(ctx, String(Math.round(hdg)).padStart(3, '0') + '°', W / 2, y + h + 34 * u, 20 * u, '#ffe9bd', 'center', 800);
}

function tape(ctx, x, y, w, h, value, step, unit, label, u, dangerBelow) {
  panel(ctx, x, y, w, h, 10 * u);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8 * u); ctx.clip();
  const pxPer = h / (step * 6);
  const base = Math.round(value / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    if (v < 0) continue;
    const sy = y + h / 2 - (v - value) * pxPer;
    ctx.strokeStyle = 'rgba(190,220,240,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + w - 16 * u, sy); ctx.lineTo(x + w - 6 * u, sy); ctx.stroke();
    text(ctx, String(v), x + w - 21 * u, sy + 5 * u, 14.5 * u, '#cfe4f2', 'right', 600);
  }
  ctx.restore();
  const danger = dangerBelow !== undefined && value < dangerBelow;
  ctx.fillStyle = danger ? '#c23a2e' : '#ffb340';
  ctx.beginPath(); ctx.roundRect(x - 4 * u, y + h / 2 - 19 * u, w + 8 * u, 38 * u, 8 * u); ctx.fill();
  text(ctx, String(Math.round(value)), x + w / 2 - 8 * u, y + h / 2 + 8 * u, 23 * u, '#1c1408', 'center', 900);
  text(ctx, unit, x + w - 6 * u, y + h / 2 + 7 * u, 12 * u, '#1c1408', 'right', 800);
  text(ctx, label, x + w / 2, y - 8 * u, 13 * u, '#a9c8dc', 'center', 800);
}

function bars(ctx, g, W, H, u) {
  const x = 18 * u, w = 218 * u; let y = H - 128 * u;
  panel(ctx, x - 8 * u, y - 12 * u, w + 16 * u, 122 * u, 12 * u);
  const row = (label, frac, col, val) => {
    text(ctx, label, x, y + 13 * u, 13.5 * u, '#a9c8dc', 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath(); ctx.roundRect(x + 58 * u, y, w - 108 * u, 15 * u, 6 * u); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(x + 58 * u, y, Math.max(4, (w - 108 * u) * AM.clamp(frac, 0, 1)), 15 * u, 6 * u); ctx.fill();
    text(ctx, val, x + w, y + 13 * u, 14 * u, '#ffe9bd', 'right', 800);
    y += 30 * u;
  };
  row('THR', g.plane.throttle, '#37c8e0', Math.round(g.plane.throttle * 100) + '%');
  row('FUEL', g.fuel / 100, g.fuel < 18 ? '#ff5a4e' : '#ffb340', Math.round(g.fuel) + '%');
  row('HULL', g.hull / 100, g.hull < 35 ? '#ff5a4e' : '#5ad68f', Math.round(g.hull) + '%');
  text(ctx, 'CRATES', x, y + 13 * u, 13.5 * u, '#a9c8dc', 'left', 800);
  for (let i = 0; i < g.cratesLeft; i++) {
    const bx = x + 66 * u + i * 26 * u;
    ctx.fillStyle = '#a9743f'; ctx.fillRect(bx, y - 2 * u, 19 * u, 19 * u);
    ctx.strokeStyle = '#e8c898'; ctx.lineWidth = 1.6; ctx.strokeRect(bx, y - 2 * u, 19 * u, 19 * u);
    ctx.beginPath(); ctx.moveTo(bx, y - 2 * u); ctx.lineTo(bx + 19 * u, y + 17 * u); ctx.stroke();
  }
  if (g.cratesLeft === 0) text(ctx, 'none left', x + 66 * u, y + 13 * u, 14 * u, '#ff9d7a', 'left', 700);
}

function minimap(ctx, g, W, H, u) {
  const w = 132 * u, h = 192 * u, x = 18 * u, y = 82 * u;
  panel(ctx, x, y, w, h, 12 * u);
  text(ctx, 'FJORD', x + w / 2, y + 20 * u, 13 * u, '#a9c8dc', 'center', 800);
  const mx = wx => x + w / 2 + wx / 560 * (w / 2 - 8 * u);
  const mz = wz => y + 28 * u + (420 - wz) / 4400 * (h - 40 * u);
  // channel
  ctx.fillStyle = 'rgba(55,160,200,0.35)';
  ctx.beginPath();
  for (let z = 420; z >= -3980; z -= 160) { const px = mx(-AM.channelHalf(z)); z === 420 ? ctx.moveTo(px, mz(z)) : ctx.lineTo(px, mz(z)); }
  for (let z = -3980; z <= 420; z += 160) ctx.lineTo(mx(AM.channelHalf(z)), mz(z));
  ctx.closePath(); ctx.fill();
  // lane
  ctx.fillStyle = '#37e0c8'; ctx.fillRect(mx(-30), mz(AM.LANE.zFar), mx(30) - mx(-30), mz(AM.LANE.zNear) - mz(AM.LANE.zFar));
  for (const v of AM.VILLAGES) { ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(mx(v.x), mz(v.z), 3.4 * u, 0, 7); ctx.fill(); }
  g.objectives.forEach((o, i) => {
    ctx.fillStyle = o.done ? '#5ad68f' : i === g.objIdx ? '#ffb340' : 'rgba(160,210,240,0.75)';
    ctx.beginPath(); ctx.arc(mx(o.x), mz(o.z), (i === g.objIdx ? 5 : 3.4) * u, 0, 7); ctx.fill();
  });
  const p = g.plane;
  ctx.save(); ctx.translate(mx(p.x), mz(p.z)); ctx.rotate(p.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -8 * u); ctx.lineTo(5.5 * u, 6 * u); ctx.lineTo(0, 3 * u); ctx.lineTo(-5.5 * u, 6 * u); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'N ↑', x + w - 22 * u, y + 20 * u, 12.5 * u, '#ffd98a', 'center', 800);
}

function missionCard(ctx, g, W, u) {
  const w = 316 * u, x = W - w - 18 * u, y = 14 * u;
  panel(ctx, x, y, w, 148 * u, 12 * u);
  const c = AM.CONTRACTS[g.contractIdx];
  text(ctx, 'CONTRACT ' + c.id + ' · ' + c.name.toUpperCase(), x + 16 * u, y + 28 * u, 16.5 * u, '#ffd98a', 'left', 900);
  const o = AM.currentObj(g);
  // wrap objective label
  const words = AM.objLabel(o).split(' '); let line = '', ly = y + 54 * u;
  ctx.font = '700 ' + 16.5 * u + 'px ' + FONT;
  for (const wd of words) {
    if (ctx.measureText(line + wd).width > w - 32 * u) { text(ctx, line, x + 16 * u, ly, 16.5 * u, '#eaf4fb', 'left', 700); ly += 21 * u; line = ''; }
    line += wd + ' ';
  }
  text(ctx, line.trim(), x + 16 * u, ly, 16.5 * u, '#eaf4fb', 'left', 700);
  // pips
  let px = x + 16 * u; const py = y + 104 * u;
  g.objectives.forEach((ob, i) => {
    const col = ob.done ? '#5ad68f' : ob.missed ? '#ff5a4e' : i === g.objIdx ? '#ffb340' : 'rgba(170,205,230,0.4)';
    ctx.fillStyle = col;
    if (ob.kind === 'gate') { ctx.beginPath(); ctx.arc(px + 7 * u, py, 7 * u, 0, 7); ctx.fill(); }
    else if (ob.kind === 'drop') ctx.fillRect(px, py - 7 * u, 14 * u, 14 * u);
    else { ctx.beginPath(); ctx.moveTo(px + 7 * u, py - 8 * u); ctx.lineTo(px + 14 * u, py + 7 * u); ctx.lineTo(px, py + 7 * u); ctx.closePath(); ctx.fill(); }
    px += 24 * u;
  });
  text(ctx, 'SCORE ' + (g.carryScore + g.score), x + 16 * u, y + 136 * u, 17 * u, '#ffe9bd', 'left', 900);
  text(ctx, '⏱ ' + AM.fmtTime(g.timer) + ' / par ' + AM.fmtTime(c.par), x + w - 16 * u, y + 136 * u, 15.5 * u, '#a9c8dc', 'right', 700);
  if (Math.abs(g.windNow || 0) > 1)
    text(ctx, 'WIND ' + (g.windNow > 0 ? '→ east ' : '← west ') + Math.abs(g.windNow).toFixed(0) + ' m/s', x + w - 16 * u, y + 28 * u, 13.5 * u, '#8fd8ff', 'right', 800);
}

function targetMarker(ctx, g, cam, W, H, u) {
  const o = AM.currentObj(g); if (!o || g.screen !== 'flying') return;
  const ty = o.kind === 'gate' ? o.y : o.kind === 'land' ? 14 : 10;
  const c = cam.toCam(o.x, ty, o.z);
  const dist = Math.round(Math.hypot(o.x - g.plane.x, o.z - g.plane.z));
  let sx, sy, off = false;
  if (c.z > 4) { sx = W / 2 + c.x / c.z * cam.focal; sy = H / 2 - c.y / c.z * cam.focal; }
  else { sx = W / 2 - Math.sign(c.x || 1) * W * 0.42; sy = H * 0.72; off = true; }
  const m = 64 * u;
  if (sx < m || sx > W - m || sy < m + 40 * u || sy > H - m) off = true;
  sx = AM.clamp(sx, m, W - m); sy = AM.clamp(sy, m + 46 * u, H - m);
  const col = o.kind === 'gate' ? '#ffb340' : o.kind === 'drop' ? '#ff8a66' : '#37e0c8';
  const pulse = 1 + 0.14 * Math.sin((g.shotFrozen ? 1.4 : g.time) * 5);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = col; ctx.lineWidth = 3.2 * u; ctx.shadowColor = col; ctx.shadowBlur = 10;
  const r = 15 * u * pulse; ctx.strokeRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42);
  ctx.restore();
  if (off) { // edge arrow toward target
    const ang = Math.atan2(sy - H / 2, sx - W / 2);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(30 * u, 0); ctx.lineTo(16 * u, -9 * u); ctx.lineTo(16 * u, 9 * u); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const label = (o.kind === 'gate' ? 'GATE' : o.kind === 'drop' ? 'DROP' : 'LAND') + ' ' + dist + 'm';
  ctx.font = '800 ' + 14.5 * u + 'px ' + FONT;
  const tw = ctx.measureText(label).width + 18 * u;
  panel(ctx, sx - tw / 2, sy + 20 * u, tw, 25 * u, 7 * u);
  text(ctx, label, sx, sy + 38 * u, 14.5 * u, '#ffe9bd', 'center', 800);
}

AM.drawHUD = (ctx, g, cam, W, H) => {
  if (!g.plane || g.screen === 'title') return;
  const u = W / 1280, p = g.plane;
  compass(ctx, g, W, u);
  tape(ctx, 18 * u, H * 0.425, 92 * u, H * 0.245, p.speed * 1.944, 10, 'KT', 'SPEED', u, 45);
  tape(ctx, W - 110 * u, H * 0.425, 92 * u, H * 0.245, Math.max(0, p.y * 3.281), 100, 'FT', 'ALTITUDE', u);
  // vertical speed readout under altitude tape
  panel(ctx, W - 110 * u, H * 0.662, 92 * u, 34 * u, 8 * u);
  text(ctx, (p.vy >= 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(p.vy * 197)), W - 64 * u, H * 0.662 + 23 * u, 15.5 * u, p.vy < -4.6 ? '#ff9d7a' : '#cfe4f2', 'center', 800);
  minimap(ctx, g, W, H, u);
  missionCard(ctx, g, W, u);
  if (g.cam === 'cockpit') {
    panel(ctx, 126 * u, H * 0.60, 150 * u, 62 * u, 10 * u);
    text(ctx, 'HULL ' + Math.round(g.hull) + '%', 142 * u, H * 0.60 + 26 * u, 15.5 * u, g.hull < 35 ? '#ff9d7a' : '#b6ffc9', 'left', 800);
    text(ctx, 'CRATES ' + g.cratesLeft, 142 * u, H * 0.60 + 50 * u, 15.5 * u, '#ffe9bd', 'left', 800);
  } else bars(ctx, g, W, H, u);
  targetMarker(ctx, g, cam, W, H, u);
  // centre reticle + attitude ticks
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-p.bank * 0.55);
  ctx.strokeStyle = 'rgba(190,240,220,0.85)'; ctx.lineWidth = 2.4 * u;
  const off = p.pitch * 260 * u;
  ctx.beginPath();
  ctx.moveTo(-120 * u, off); ctx.lineTo(-42 * u, off); ctx.lineTo(-30 * u, off + 12 * u);
  ctx.moveTo(120 * u, off); ctx.lineTo(42 * u, off); ctx.lineTo(30 * u, off + 12 * u);
  ctx.stroke(); ctx.restore();
  ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 2.6 * u;
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 9 * u, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffe9bd'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 2.6 * u, 0, 7); ctx.fill();
  if (g.stall && g.screen === 'flying') {
    if (g.shotFrozen || Math.floor(g.time * 2.6) % 2 === 0) {
      ctx.fillStyle = 'rgba(194,58,46,0.92)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 96 * u, H * 0.235, 192 * u, 44 * u, 10 * u); ctx.fill();
      text(ctx, '⚠ STALL', W / 2, H * 0.235 + 31 * u, 26 * u, '#fff2e8', 'center', 900);
    }
  }
  if (g.msgT > 0 && g.msg) {
    ctx.font = '800 ' + 21 * u + 'px ' + FONT;
    const tw = ctx.measureText(g.msg).width + 44 * u;
    const msgY = g.cam === 'cockpit' ? H * 0.625 : H * 0.845;
    panel(ctx, W / 2 - tw / 2, msgY, tw, 42 * u, 11 * u);
    text(ctx, g.msg, W / 2, msgY + 29 * u, 21 * u, '#ffe9bd', 'center', 800);
  }
  text(ctx, '←→ bank · ↑↓ climb/dive · W/S throttle · SPACE brake · X drop · C camera · P pause · R restart · M sound',
    W / 2, H - 12 * u, 14.5 * u, 'rgba(205,228,242,0.82)', 'center', 600);
  if (g.paused) {
    ctx.fillStyle = 'rgba(4,12,22,0.55)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2, 54 * u, '#ffe9bd', 'center', 900);
    text(ctx, 'Press P to resume · R to restart contract', W / 2, H / 2 + 40 * u, 19 * u, '#cfe4f2', 'center', 600);
  }
};

// ---------- screens ----------
AM.titleCards = (W, H) => {
  const u = W / 1280, cw = 356 * u, ch = 196 * u, gap = 26 * u;
  const x0 = W / 2 - (cw * 3 + gap * 2) / 2, y = H * 0.565;
  return [0, 1, 2].map(i => ({ x: x0 + i * (cw + gap), y, w: cw, h: ch }));
};
AM.drawTitle = (ctx, g, W, H) => {
  const u = W / 1280;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(4,12,24,0.42)'); grad.addColorStop(0.55, 'rgba(4,12,24,0.18)'); grad.addColorStop(1, 'rgba(4,12,24,0.72)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  text(ctx, '✉  A U R O R A   M A I L   R U N', W / 2, H * 0.155, 62 * u, '#ffe9bd', 'center', 900);
  text(ctx, 'Night post by seaplane through an Arctic fjord — lantern gates, supply drops, water landings.',
    W / 2, H * 0.205, 20.5 * u, '#d7ecf7', 'center', 600);
  text(ctx, 'Choose a contract  (keys 1–3 or click)', W / 2, H * 0.525, 18 * u, '#ffd98a', 'center', 800);
  const cards = AM.titleCards(W, H);
  AM.CONTRACTS.forEach((c, i) => {
    const r = cards[i], locked = i + 1 > g.unlocked;
    ctx.save(); ctx.globalAlpha = locked ? 0.62 : 1;
    panel(ctx, r.x, r.y, r.w, r.h, 16 * u);
    ctx.fillStyle = i === 0 ? '#ffb340' : i === 1 ? '#37c8e0' : '#ff8a66';
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, 9 * u, 4 * u); ctx.fill();
    text(ctx, 'CONTRACT ' + c.id, r.x + 22 * u, r.y + 42 * u, 15 * u, '#a9c8dc', 'left', 800);
    text(ctx, c.name, r.x + 22 * u, r.y + 78 * u, 31 * u, '#ffe9bd', 'left', 900);
    text(ctx, c.sub, r.x + 22 * u, r.y + 106 * u, 16.5 * u, '#cfe4f2', 'left', 600);
    const gates = c.objectives.filter(o => o.kind === 'gate').length;
    const drops = c.objectives.filter(o => o.kind === 'drop').length;
    text(ctx, '◎ ' + gates + ' gates    ▣ ' + drops + ' drops    ⛽ ' + c.fuel + '%', r.x + 22 * u, r.y + 140 * u, 16.5 * u, '#eaf4fb', 'left', 700);
    text(ctx, c.wind === 0 ? 'Calm air' : 'Wind ' + Math.abs(c.wind) + ' m/s' + (c.gust > 3 ? ' + gusts' : ''), r.x + 22 * u, r.y + 166 * u, 15.5 * u, '#8fd8ff', 'left', 700);
    if (locked) text(ctx, '🔒 finish contract ' + i + ' to unlock', r.x + r.w - 20 * u, r.y + 166 * u, 14.5 * u, '#ffb37a', 'right', 700);
    else text(ctx, '▶ FLY', r.x + r.w - 20 * u, r.y + 166 * u, 17 * u, '#5ad68f', 'right', 900);
    ctx.restore();
  });
  if (g.carryScore > 0) text(ctx, 'Campaign score so far: ' + g.carryScore, W / 2, H * 0.885, 18 * u, '#ffe9bd', 'center', 800);
  text(ctx, '←→ bank · ↑ climb · ↓ dive · W/S throttle · SPACE air brake · X drop crate · hold mouse to steer · C cockpit · P pause',
    W / 2, H - 16 * u, 15.5 * u, 'rgba(215,236,247,0.9)', 'center', 600);
};

function bigPanel(ctx, W, H, u, w, h) {
  ctx.fillStyle = 'rgba(4,12,22,0.45)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 20 * u);
  return { x, y, w, h };
}
AM.drawBriefing = (ctx, g, W, H) => {
  const u = W / 1280, c = AM.CONTRACTS[g.contractIdx];
  const r = bigPanel(ctx, W, H, u, 760 * u, 430 * u);
  text(ctx, 'CONTRACT ' + c.id + ' — ' + c.name.toUpperCase(), W / 2, r.y + 58 * u, 34 * u, '#ffe9bd', 'center', 900);
  text(ctx, c.sub, W / 2, r.y + 92 * u, 18 * u, '#8fd8ff', 'center', 700);
  // wrap brief
  const words = c.brief.split(' '); let line = '', ly = r.y + 132 * u;
  ctx.font = '600 ' + 18.5 * u + 'px ' + FONT;
  for (const wd of words) {
    if (ctx.measureText(line + wd).width > r.w - 90 * u) { text(ctx, line.trim(), W / 2, ly, 18.5 * u, '#eaf4fb', 'center', 600); ly += 27 * u; line = ''; }
    line += wd + ' ';
  }
  text(ctx, line.trim(), W / 2, ly, 18.5 * u, '#eaf4fb', 'center', 600);
  const gates = c.objectives.filter(o => o.kind === 'gate').length;
  const drops = c.objectives.filter(o => o.kind === 'drop').length;
  text(ctx, '◎ ' + gates + ' lantern gates      ▣ ' + drops + ' supply drops (+1 spare crate)      ▼ water landing',
    W / 2, ly + 48 * u, 17.5 * u, '#ffd98a', 'center', 800);
  text(ctx, 'Fuel ' + c.fuel + '%   ·   Par ' + AM.fmtTime(c.par) + '   ·   ' + (c.wind === 0 ? 'Calm air' : 'Crosswind ' + Math.abs(c.wind) + ' m/s' + (c.gust > 3 ? ' with gusts' : '')),
    W / 2, ly + 80 * u, 16.5 * u, '#a9c8dc', 'center', 700);
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.roundRect(W / 2 - 170 * u, r.y + r.h - 82 * u, 340 * u, 54 * u, 13 * u); ctx.fill();
  text(ctx, '▶  LAUNCH  (ENTER)', W / 2, r.y + r.h - 47 * u, 22 * u, '#1c1408', 'center', 900);
  AM._launchRect = { x: W / 2 - 170 * u, y: r.y + r.h - 82 * u, w: 340 * u, h: 54 * u };
};

AM.drawEnd = (ctx, g, W, H) => {
  const u = W / 1280;
  if (g.screen === 'crashed') {
    const r = bigPanel(ctx, W, H, u, 680 * u, 360 * u);
    text(ctx, '💥  DOWN IN THE FJORD', W / 2, r.y + 72 * u, 38 * u, '#ff9d7a', 'center', 900);
    text(ctx, g.result.reason, W / 2, r.y + 118 * u, 20 * u, '#eaf4fb', 'center', 600);
    text(ctx, 'Score ' + g.result.score + '   ·   Time ' + AM.fmtTime(g.result.time), W / 2, r.y + 166 * u, 19 * u, '#ffd98a', 'center', 800);
    text(ctx, 'The mail must go through. Press R to fly the contract again,', W / 2, r.y + 226 * u, 17.5 * u, '#cfe4f2', 'center', 600);
    text(ctx, 'or ESC for the contract board.', W / 2, r.y + 254 * u, 17.5 * u, '#cfe4f2', 'center', 600);
    ctx.fillStyle = '#ffb340';
    ctx.beginPath(); ctx.roundRect(W / 2 - 160 * u, r.y + r.h - 78 * u, 320 * u, 50 * u, 12 * u); ctx.fill();
    text(ctx, '↻  RETRY  (R)', W / 2, r.y + r.h - 45 * u, 21 * u, '#1c1408', 'center', 900);
    AM._retryRect = { x: W / 2 - 160 * u, y: r.y + r.h - 78 * u, w: 320 * u, h: 50 * u };
  } else if (g.screen === 'complete' || g.screen === 'campaign') {
    const camp = g.screen === 'campaign';
    const r = bigPanel(ctx, W, H, u, 720 * u, 410 * u);
    text(ctx, camp ? '🏆  ALL MAIL DELIVERED!' : '✉  CONTRACT COMPLETE', W / 2, r.y + 66 * u, 37 * u, '#ffe9bd', 'center', 900);
    text(ctx, g.result.greaser ? 'A greaser landing — the Lysvik harbourmaster applauds.' : 'Safely on the water at Lysvik.',
      W / 2, r.y + 106 * u, 18.5 * u, '#cfe4f2', 'center', 600);
    const rows = [
      ['Landing', '+' + g.result.landingPts],
      ['Time ' + AM.fmtTime(g.result.time) + ' (par ' + AM.fmtTime(g.result.par) + ')', g.result.parBonus ? '+' + g.result.parBonus : '—'],
      ['Contract score', String(g.result.score)],
      ['Campaign total', String(g.result.carry)],
    ];
    rows.forEach((row, i) => {
      const yy = r.y + 158 * u + i * 38 * u;
      text(ctx, row[0], r.x + 90 * u, yy, 19 * u, i >= 2 ? '#ffd98a' : '#eaf4fb', 'left', i >= 2 ? 900 : 600);
      text(ctx, row[1], r.x + r.w - 90 * u, yy, 19 * u, i >= 2 ? '#ffe9bd' : '#cfe4f2', 'right', 800);
    });
    ctx.fillStyle = '#ffb340';
    ctx.beginPath(); ctx.roundRect(W / 2 - 200 * u, r.y + r.h - 80 * u, 400 * u, 52 * u, 12 * u); ctx.fill();
    text(ctx, camp ? '▶  BACK TO CONTRACTS  (ENTER)' : '▶  NEXT CONTRACT  (ENTER)', W / 2, r.y + r.h - 46 * u, 20 * u, '#1c1408', 'center', 900);
    AM._nextRect = { x: W / 2 - 200 * u, y: r.y + r.h - 80 * u, w: 400 * u, h: 52 * u };
  }
};
