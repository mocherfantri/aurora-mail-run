// Aurora Mail Run — seaplane (chase view) + cockpit dashboard (original code)
window.AM = window.AM || {};

AM.drawPlaneShadow = (ctx, g, cam) => {
  if (!g.plane || g.cam !== 'chase' || g.screen === 'title') return;
  const p = g.plane, ground = Math.max(0, AM.terrainH(p.x, p.z));
  const pr = cam.project(p.x, ground + 0.6, p.z);
  if (!pr) return;
  const fade = AM.clamp(1 - (p.y - ground) / 260, 0, 0.5);
  if (fade <= 0.02) return;
  ctx.fillStyle = 'rgba(2,10,18,' + fade + ')';
  ctx.beginPath(); ctx.ellipse(pr.x, pr.y, Math.max(6, pr.s * 13), Math.max(2, pr.s * 3.4), 0, 0, 7); ctx.fill();
};

AM.drawSeaplane = (ctx, g, W, H) => {
  if (!g.plane || g.cam !== 'chase' || g.screen === 'title') return;
  const p = g.plane, u = W / 1280;
  const cx = W / 2, cy = H * 0.615 - p.pitch * 130 * u;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(p.bank * 0.88); ctx.scale(u, u * (1 - Math.abs(p.pitch) * 0.35));
  const t = g.shotFrozen ? 1.2 : g.time;
  // prop blur disc (seen past the nose)
  ctx.fillStyle = 'rgba(220,235,245,0.13)';
  ctx.beginPath(); ctx.ellipse(0, -104, 104, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(220,235,245,0.30)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -104, 104, 30, 0, 0, 7); ctx.stroke();
  const pa = t * 40;
  ctx.strokeStyle = 'rgba(240,248,255,0.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * 100, -104 + Math.sin(pa) * 28);
  ctx.lineTo(-Math.cos(pa) * 100, -104 - Math.sin(pa) * 28); ctx.stroke();

  // floats + struts
  for (const s of [-1, 1]) {
    ctx.strokeStyle = '#31424f'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(s * 26, 6); ctx.lineTo(s * 80, 52); ctx.moveTo(s * 20, 44); ctx.lineTo(s * 80, 58); ctx.stroke();
    const fg = ctx.createLinearGradient(s * 80 - 16, 0, s * 80 + 16, 0);
    fg.addColorStop(0, '#8fa9b8'); fg.addColorStop(0.5, '#e8f0f2'); fg.addColorStop(1, '#7d99aa');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(s * 80 - 15, -34); ctx.quadraticCurveTo(s * 80, -52, s * 80 + 15, -34);
    ctx.lineTo(s * 80 + 13, 74); ctx.quadraticCurveTo(s * 80, 88, s * 80 - 13, 74);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8453c'; ctx.fillRect(s * 80 - 14, 30, 28, 9);
  }
  // main wing (high wing) with slight dihedral
  for (const s of [-1, 1]) {
    const wg = ctx.createLinearGradient(0, -56, 0, -6);
    wg.addColorStop(0, '#f4ead2'); wg.addColorStop(1, '#c9b489');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(s * 18, -50); ctx.lineTo(s * 196, -66); ctx.quadraticCurveTo(s * 210, -64, s * 208, -50);
    ctx.lineTo(s * 196, -22); ctx.lineTo(s * 20, -14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    // red tip + aileron line
    ctx.fillStyle = '#c8453c';
    ctx.beginPath(); ctx.moveTo(s * 172, -62); ctx.lineTo(s * 196, -66); ctx.quadraticCurveTo(s * 210, -64, s * 208, -50);
    ctx.lineTo(s * 196, -22); ctx.lineTo(s * 174, -26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,0.5)';
    ctx.beginPath(); ctx.moveTo(s * 60, -20); ctx.lineTo(s * 190, -30); ctx.stroke();
    // nav light
    ctx.fillStyle = s < 0 ? '#ff4b3e' : '#2fe07a';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(s * 204, -44, 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    // wing strut
    ctx.strokeStyle = '#31424f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(s * 24, 18); ctx.lineTo(s * 104, -34); ctx.stroke();
  }
  // fuselage (top-down teardrop, nose up-screen)
  const bg = ctx.createLinearGradient(-34, 0, 34, 0);
  bg.addColorStop(0, '#9db4c0'); bg.addColorStop(0.35, '#f6efdb'); bg.addColorStop(0.62, '#efe3c6'); bg.addColorStop(1, '#8ba3b2');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(30, -108, 34, -62);
  ctx.quadraticCurveTo(36, -6, 24, 52);
  ctx.quadraticCurveTo(16, 92, 0, 104);
  ctx.quadraticCurveTo(-16, 92, -24, 52);
  ctx.quadraticCurveTo(-36, -6, -34, -62);
  ctx.quadraticCurveTo(-30, -108, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,60,40,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  // cheatline stripe
  ctx.strokeStyle = '#177e89'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-31, -30); ctx.quadraticCurveTo(-30, 30, -14, 82); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(31, -30); ctx.quadraticCurveTo(30, 30, 14, 82); ctx.stroke();
  // cabin windows (warm)
  ctx.fillStyle = '#ffd98a';
  ctx.shadowColor = '#ffbe55'; ctx.shadowBlur = 10;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(s * 24, -52 + i * 24, 6.5, 9, s * 0.15, 0, 7); ctx.fill();
  }
  // windshield
  ctx.fillStyle = '#bfe3f2';
  ctx.beginPath(); ctx.ellipse(0, -74, 21, 15, 0, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(-7, -79, 8, 5, -0.5, 0, 7); ctx.fill();
  // spinner
  ctx.fillStyle = '#c8453c';
  ctx.beginPath(); ctx.ellipse(0, -112, 10, 14, 0, 0, 7); ctx.fill();
  // tailplane + fin
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#eadfc4';
    ctx.beginPath();
    ctx.moveTo(s * 8, 76); ctx.lineTo(s * 84, 66); ctx.quadraticCurveTo(s * 92, 66, s * 90, 76);
    ctx.lineTo(s * 80, 92); ctx.lineTo(s * 10, 94); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8453c'; ctx.fillRect(s > 0 ? 66 : -88, 68, 22, 22);
  }
  ctx.fillStyle = '#177e89';
  ctx.beginPath();
  ctx.moveTo(0, 34); ctx.quadraticCurveTo(13, 58, 11, 96); ctx.lineTo(-11, 96);
  ctx.quadraticCurveTo(-13, 58, 0, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(0, 66, 7, 0, 7); ctx.fill(); // mail lantern on the fin
  ctx.restore();
};

function gauge(ctx, x, y, r, label, value, frac, unit, color) {
  ctx.save();
  ctx.fillStyle = '#101c26'; ctx.strokeStyle = '#3d5a6e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,120,0.25)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, 7); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? '#ff7a5c' : '#cfe0ea'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16)); ctx.stroke();
  }
  const na = Math.PI * 0.75 + AM.clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color || '#ffd98a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,190,90,0.8)'; ctx.shadowBlur = 7;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * (r - 14), y + Math.sin(na) * (r - 14)); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8f2f8'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#9fc3d8'; ctx.font = '700 ' + Math.round(r * 0.30) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText(label, x, y + r * 0.52);
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 ' + Math.round(r * 0.36) + 'px system-ui, sans-serif';
  ctx.fillText(value, x, y - r * 0.30);
  if (unit) { ctx.fillStyle = '#7fa6ba'; ctx.font = '600 ' + Math.round(r * 0.24) + 'px system-ui, sans-serif'; ctx.fillText(unit, x, y + r * 0.78); }
  ctx.restore();
}

AM.drawCockpit = (ctx, g, W, H) => {
  if (!g.plane || g.cam !== 'cockpit' || g.screen === 'title') return;
  const p = g.plane, u = W / 1280;
  // window frame pillars + top bar
  ctx.fillStyle = '#16232e';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(120 * u, 0); ctx.lineTo(210 * u, H * 0.66); ctx.lineTo(0, H * 0.78); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W - 120 * u, 0); ctx.lineTo(W - 210 * u, H * 0.66); ctx.lineTo(W, H * 0.78); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, 34 * u);
  ctx.fillStyle = '#223645';
  ctx.fillRect(118 * u, 0, 7 * u, H * 0.7); ctx.fillRect(W - 125 * u, 0, 7 * u, H * 0.7);
  // glareshield + panel
  const panelY = H * 0.695;
  const pg = ctx.createLinearGradient(0, panelY, 0, H);
  pg.addColorStop(0, '#24384a'); pg.addColorStop(0.12, '#182836'); pg.addColorStop(1, '#0d1822');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, panelY + 40 * u);
  ctx.quadraticCurveTo(W / 2, panelY - 46 * u, W, panelY + 40 * u);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.35)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, panelY + 40 * u); ctx.quadraticCurveTo(W / 2, panelY - 46 * u, W, panelY + 40 * u); ctx.stroke();
  // gauges row
  const kt = Math.round(p.speed * 1.944), ft = Math.round(p.y * 3.281);
  const hdg = Math.round(((p.heading * 180 / Math.PI) % 360 + 360) % 360);
  const gy = H * 0.865, r = 62 * u;
  gauge(ctx, W * 0.205, gy, r, 'AIRSPEED', String(kt), kt / 180, 'KNOTS', kt < 45 ? '#ff7a5c' : '#ffd98a');
  gauge(ctx, W * 0.355, gy, r, 'ALTITUDE', String(ft), (ft % 1000) / 1000, 'FEET', '#a8e6ff');
  gauge(ctx, W * 0.5, gy - 8 * u, r * 1.08, 'HEADING', String(hdg).padStart(3, '0') + '°', hdg / 360, 'DEGREES', '#b6ffc9');
  gauge(ctx, W * 0.645, gy, r, 'CLIMB', (p.vy >= 0 ? '+' : '') + Math.round(p.vy * 197), 0.5 + p.vy / 22, 'FT/MIN', '#ffd98a');
  gauge(ctx, W * 0.795, gy, r, 'FUEL', Math.round(g.fuel) + '%', g.fuel / 100, 'TANKS', g.fuel < 18 ? '#ff7a5c' : '#ffb37a');
  // throttle quadrant
  const tx = W * 0.905, ty = H * 0.80, th = H * 0.16;
  ctx.fillStyle = '#101c26'; ctx.strokeStyle = '#3d5a6e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(tx - 26 * u, ty - 14 * u, 52 * u, th + 40 * u, 12 * u); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#5a7d94'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.stroke();
  const leverY = ty + th * (1 - p.throttle);
  ctx.fillStyle = '#c8453c'; ctx.shadowColor = 'rgba(255,120,90,0.7)'; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(tx, leverY, 15 * u, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#9fc3d8'; ctx.font = '700 ' + Math.round(15 * u) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THR', tx, ty + th + 24 * u);
  // warning lamps
  const lamp = (x, label, on, col) => {
    ctx.fillStyle = on ? col : '#22313e';
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
    ctx.beginPath(); ctx.roundRect(x - 44 * u, panelY + 6 * u, 88 * u, 27 * u, 7 * u); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#1a1206' : '#5a7488'; ctx.font = '800 ' + Math.round(15 * u) + 'px system-ui, sans-serif';
    ctx.fillText(label, x, panelY + 25 * u);
  };
  lamp(W * 0.40, 'STALL', g.stall && (g.shotFrozen || Math.floor(g.time * 3) % 2 === 0), '#ff5a4e');
  lamp(W * 0.50, 'LOW FUEL', g.fuel < 18, '#ffb340');
  lamp(W * 0.60, 'ON WATER', g.onWater, '#37c8e0');
  // yoke
  ctx.save(); ctx.translate(W / 2, H * 0.985); ctx.rotate(p.bank * 0.7);
  ctx.strokeStyle = '#31424f'; ctx.lineWidth = 15 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 92 * u, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.strokeStyle = '#476275'; ctx.lineWidth = 8 * u;
  ctx.beginPath(); ctx.moveTo(0, 6 * u); ctx.lineTo(0, -52 * u); ctx.stroke();
  ctx.restore();
};
