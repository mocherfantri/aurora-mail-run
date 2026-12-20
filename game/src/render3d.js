// Aurora Mail Run — pseudo-3D fjord renderer on Canvas 2D (original code)
window.AM = window.AM || {};

AM.makeCamera = (g, W, H) => {
  const p = g.plane;
  let pos, heading, pitch, roll;
  if (g.screen === 'title' || !p) {
    const t = g.shotFrozen ? 0.6 : g.time * 0.02;
    pos = { x: -46 + Math.sin(t) * 26, y: 122, z: -520 };
    heading = 0.17; pitch = -0.05; roll = 0;
  } else if (g.cam === 'cockpit') {
    pos = { x: p.x + Math.sin(p.heading) * 2.5, y: p.y + 1.6, z: p.z - Math.cos(p.heading) * 2.5 };
    heading = p.heading; pitch = p.pitch * 0.92; roll = p.bank;
  } else {
    const back = 27, up = 8.5;
    pos = {
      x: p.x - Math.sin(p.heading) * back,
      y: p.y + up - Math.sin(p.pitch) * 6,
      z: p.z + Math.cos(p.heading) * back,
    };
    heading = p.heading; pitch = p.pitch * 0.62 - 0.045; roll = p.bank * 0.55;
  }
  if (g.shake > 0.02 && !g.shotFrozen) {
    pos.x += (Math.random() - 0.5) * g.shake * 1.6;
    pos.y += (Math.random() - 0.5) * g.shake * 1.6;
  }
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const fwd = { x: Math.sin(heading) * cp, y: sp, z: -Math.cos(heading) * cp };
  let right = { x: -fwd.z, y: 0, z: fwd.x };
  const rl = Math.hypot(right.x, right.z) || 1; right.x /= rl; right.z /= rl;
  let up = {
    x: right.y * fwd.z - right.z * fwd.y,
    y: right.z * fwd.x - right.x * fwd.z,
    z: right.x * fwd.y - right.y * fwd.x,
  };
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const r2 = { x: right.x * cr - up.x * sr, y: right.y * cr - up.y * sr, z: right.z * cr - up.z * sr };
  const u2 = { x: up.x * cr + right.x * sr, y: up.y * cr + right.y * sr, z: up.z * cr + right.z * sr };
  const focal = H * 0.92;
  const cam = { pos, heading, pitch, roll, fwd, right: r2, up: u2, focal, W, H };
  cam.toCam = (x, y, z) => {
    const dx = x - pos.x, dy = y - pos.y, dz = z - pos.z;
    return {
      x: dx * r2.x + dy * r2.y + dz * r2.z,
      y: dx * u2.x + dy * u2.y + dz * u2.z,
      z: dx * fwd.x + dy * fwd.y + dz * fwd.z,
    };
  };
  cam.project = (x, y, z) => {
    const c = cam.toCam(x, y, z);
    if (c.z < 3) return null;
    return { x: W / 2 + c.x / c.z * focal, y: H / 2 - c.y / c.z * focal, z: c.z, s: focal / c.z };
  };
  // polygon with near-plane clipping, returns screen points or null
  cam.poly = pts => {
    let cs = pts.map(p => cam.toCam(p[0], p[1], p[2]));
    const out = [];
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i], b = cs[(i + 1) % cs.length];
      if (a.z >= 5) out.push(a);
      if ((a.z >= 5) !== (b.z >= 5)) {
        const t = (5 - a.z) / (b.z - a.z);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: 5 });
      }
    }
    if (out.length < 3) return null;
    return out.map(c => ({ x: W / 2 + c.x / c.z * focal, y: H / 2 - c.y / c.z * focal, z: c.z }));
  };
  return cam;
};

function fillPoly(ctx, pts, color) {
  if (!pts) return;
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
}
function mixColor(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}

function drawSky(ctx, g, cam, W, H) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.75);
  grad.addColorStop(0, '#050d1f'); grad.addColorStop(0.45, '#0a1e38');
  grad.addColorStop(0.78, '#14354d'); grad.addColorStop(1, '#1b4a5a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // stars (parallax with heading)
  const rnd = AM.rng(777);
  ctx.fillStyle = '#dfefff';
  for (let i = 0; i < 210; i++) {
    let sx = (rnd() * W - cam.heading * 260) % W; if (sx < 0) sx += W;
    const sy = rnd() * H * 0.52, tw = 0.35 + rnd() * 0.65;
    ctx.globalAlpha = tw * (g.shotFrozen ? 0.9 : 0.65 + 0.35 * Math.sin(g.time * 2 + i));
    ctx.fillRect(sx, sy, rnd() < 0.12 ? 2.2 : 1.3, 1.3);
  }
  ctx.globalAlpha = 1;
  // moon
  let mx = (W * 0.82 - cam.heading * 300) % (W + 200); if (mx < -100) mx += W + 200;
  const my = H * 0.13;
  const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
  mg.addColorStop(0, 'rgba(235,244,255,0.95)'); mg.addColorStop(0.22, 'rgba(200,225,255,0.35)'); mg.addColorStop(1, 'rgba(200,225,255,0)');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 90, 0, 7); ctx.fill();
  ctx.fillStyle = '#eef5ff'; ctx.beginPath(); ctx.arc(mx, my, 21, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(180,200,225,0.5)';
  [[-6, -4, 4], [7, 6, 3], [3, -9, 2.6]].forEach(c => { ctx.beginPath(); ctx.arc(mx + c[0], my + c[1], c[2], 0, 7); ctx.fill(); });
  // aurora ribbons
  const t = g.shotFrozen ? 2.2 : g.time;
  const ribbons = [
    { y: 0.10, amp: 46, col: '64,255,170', a: 0.34, sp: 0.16 },
    { y: 0.17, amp: 60, col: '46,230,205', a: 0.26, sp: 0.11 },
    { y: 0.25, amp: 52, col: '150,110,255', a: 0.16, sp: 0.08 },
  ];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const rb of ribbons) {
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 24) {
      const yy = H * rb.y + Math.sin(x * 0.0042 + t * rb.sp * 6 - cam.heading * 1.4) * rb.amp
        + Math.sin(x * 0.011 - t * rb.sp * 4) * rb.amp * 0.35;
      x === -40 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    for (let x = W + 40; x >= -40; x -= 24) {
      const yy = H * rb.y + 95 + Math.sin(x * 0.0042 + t * rb.sp * 6 - cam.heading * 1.4) * rb.amp;
      ctx.lineTo(x, yy);
    }
    ctx.closePath();
    const ag = ctx.createLinearGradient(0, H * rb.y - 30, 0, H * rb.y + 150);
    ag.addColorStop(0, 'rgba(' + rb.col + ',0)');
    ag.addColorStop(0.35, 'rgba(' + rb.col + ',' + rb.a + ')');
    ag.addColorStop(1, 'rgba(' + rb.col + ',0)');
    ctx.fillStyle = ag; ctx.fill();
    // rays
    ctx.strokeStyle = 'rgba(' + rb.col + ',' + rb.a * 0.28 + ')'; ctx.lineWidth = 9;
    for (let x = 0; x <= W; x += 64) {
      const yy = H * rb.y + Math.sin(x * 0.0042 + t * rb.sp * 6 - cam.heading * 1.4) * rb.amp;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 14, yy + 105); ctx.stroke();
    }
  }
  ctx.restore();
}

const COLS = [-1700, -1100, -720, -480, -340, -230, -130, -55, 0, 55, 130, 230, 340, 480, 720, 1100, 1700];
function drawTerrain(ctx, g, cam, W, H) {
  const zTop = Math.min(760, cam.pos.z + 320), zBot = Math.max(-4800, cam.pos.z - 2900);
  const rows = [];
  for (let z = zTop; z >= zBot; z -= 125) rows.push(z);
  const quads = [];
  for (let r = 0; r < rows.length - 1; r++) {
    const z1 = rows[r], z2 = rows[r + 1];
    for (let ci = 0; ci < COLS.length - 1; ci++) {
      const x1 = COLS[ci], x2 = COLS[ci + 1];
      const h = [AM.terrainH(x1, z1), AM.terrainH(x2, z1), AM.terrainH(x2, z2), AM.terrainH(x1, z2)];
      const depth = cam.toCam((x1 + x2) / 2, 0, (z1 + z2) / 2).z;
      if (depth < -160) continue;
      quads.push({ x1, x2, z1, z2, h, depth });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const q of quads) {
    const pts = cam.poly([[q.x1, q.h[0], q.z1], [q.x2, q.h[1], q.z1], [q.x2, q.h[2], q.z2], [q.x1, q.h[3], q.z2]]);
    if (!pts) continue;
    const hAvg = (q.h[0] + q.h[1] + q.h[2] + q.h[3]) / 4;
    const hMax = Math.max(...q.h);
    let color;
    if (hMax < 1.5) {
      const v = AM.hash(q.x1, q.z1) * 0.5 + 0.5;
      color = mixColor('#0a2c42', '#11425e', v * 0.75);
    } else {
      const slope = Math.min(1, Math.abs(q.h[1] - q.h[0]) / 130);
      color = mixColor('#1d2f42', '#33506a', 1 - slope);
      if (hAvg > 170) color = mixColor('#33506a', '#8fb0c6', AM.clamp((hAvg - 170) / 280, 0, 0.85));
      const shade = 0.90 + AM.hash(q.x2, q.z2) * 0.18;
      color = color.replace(/[\d.]+(?=[,)])/g, m => Math.round(parseFloat(m) * shade));
    }
    fillPoly(ctx, pts, color);
  }
  // aurora + moonlight shimmer on the water
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const rnd = AM.rng(99);
  for (let i = 0; i < 90; i++) {
    const z = cam.pos.z - 60 - rnd() * 1500, x = (rnd() - 0.5) * 430;
    const pr = cam.project(x, 0.4, z); if (!pr) continue;
    const wdt = Math.max(2, pr.s * (6 + rnd() * 22));
    ctx.fillStyle = rnd() < 0.62 ? 'rgba(80,255,190,0.13)' : 'rgba(190,225,255,0.15)';
    ctx.fillRect(pr.x - wdt / 2, pr.y, wdt, Math.max(1, pr.s * 0.55));
  }
  ctx.restore();
}

function drawLane(ctx, g, cam) {
  const L = AM.LANE;
  const pts = cam.poly([[-L.halfW, 0.35, L.zNear], [L.halfW, 0.35, L.zNear], [L.halfW, 0.35, L.zFar], [-L.halfW, 0.35, L.zFar]]);
  fillPoly(ctx, pts, 'rgba(70,220,200,0.16)');
  // centre dashes
  for (let z = L.zNear - 20; z > L.zFar; z -= 90) {
    const d = cam.poly([[-2.2, 0.4, z], [2.2, 0.4, z], [2.2, 0.4, z - 42], [-2.2, 0.4, z - 42]]);
    fillPoly(ctx, d, 'rgba(220,255,245,0.5)');
  }
  // threshold bar
  for (let i = 0; i < 5; i++) {
    const x1 = -L.halfW + i * (L.halfW * 2 / 5) + 2, x2 = -L.halfW + (i + 1) * (L.halfW * 2 / 5) - 2;
    const th = cam.poly([[x1, 0.45, L.zNear], [x2, 0.45, L.zNear], [x2, 0.45, L.zNear - 9], [x1, 0.45, L.zNear - 9]]);
    fillPoly(ctx, th, 'rgba(255,215,110,0.85)');
  }
}

function drawVillageProps(ctx, g, cam, W, H) {
  const items = [];
  for (const hs of AM.houses) { const pr = cam.project(hs.x, 0, hs.z); if (pr && pr.z < 2400) items.push({ z: pr.z, kind: 'house', hs, pr }); }
  for (const tr of AM.pines) { const pr = cam.project(tr.x, AM.terrainH(tr.x, tr.z), tr.z); if (pr && pr.z < 1500) items.push({ z: pr.z, kind: 'pine', tr, pr }); }
  for (const b of AM.buoys) { const pr = cam.project(b.x, 0, b.z); if (pr && pr.z < 2000) items.push({ z: pr.z, kind: 'buoy', b, pr }); }
  items.sort((a, b) => b.z - a.z);
  const t = g.shotFrozen ? 1.4 : g.time;
  for (const it of items) {
    const { pr } = it;
    if (pr.x < -160 || pr.x > W + 160 || pr.y < -120 || pr.y > H + 160) continue;
    if (it.kind === 'pine') {
      const hgt = it.tr.s * pr.s, wdt = hgt * 0.42;
      ctx.fillStyle = '#12312a';
      ctx.beginPath(); ctx.moveTo(pr.x, pr.y - hgt); ctx.lineTo(pr.x - wdt / 2, pr.y); ctx.lineTo(pr.x + wdt / 2, pr.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(220,238,248,0.75)';
      ctx.beginPath(); ctx.moveTo(pr.x, pr.y - hgt); ctx.lineTo(pr.x - wdt * 0.18, pr.y - hgt * 0.72); ctx.lineTo(pr.x + wdt * 0.18, pr.y - hgt * 0.72); ctx.closePath(); ctx.fill();
    } else if (it.kind === 'buoy') {
      const r = Math.max(2.2, pr.s * 1.7), pulse = 0.65 + 0.35 * Math.sin(t * 3 + it.b.z * 0.05);
      ctx.fillStyle = it.b.c; ctx.globalAlpha = pulse;
      ctx.beginPath(); ctx.arc(pr.x, pr.y - r, r, 0, 7); ctx.fill();
      ctx.globalAlpha = pulse * 0.35; ctx.fillRect(pr.x - r * 0.5, pr.y, r, r * 3.2);
      ctx.globalAlpha = 1;
    } else {
      const hs = it.hs, wdt = hs.w * pr.s, hgt = hs.h * pr.s;
      if (wdt < 2) { ctx.fillStyle = 'rgba(255,190,110,0.9)'; ctx.fillRect(pr.x - 1, pr.y - 2, 2, 2); continue; }
      // stilts + reflection
      ctx.fillStyle = 'rgba(255,180,100,0.16)'; ctx.fillRect(pr.x - wdt * 0.4, pr.y, wdt * 0.8, hgt * 0.9);
      ctx.fillStyle = hs.seed < 0.5 ? '#5a3b33' : hs.seed < 0.8 ? '#47586b' : '#6b4a3a';
      ctx.fillRect(pr.x - wdt / 2, pr.y - hgt, wdt, hgt);
      ctx.fillStyle = '#e8f1f7'; // snowy roof
      ctx.beginPath(); ctx.moveTo(pr.x - wdt * 0.58, pr.y - hgt); ctx.lineTo(pr.x, pr.y - hgt - hgt * 0.42); ctx.lineTo(pr.x + wdt * 0.58, pr.y - hgt); ctx.closePath(); ctx.fill();
      // warm windows
      const cols = Math.max(1, Math.floor(wdt / 9)), rowsN = Math.max(1, Math.floor(hgt / 11));
      for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rowsN; ry++) {
        if (AM.hash(hs.x + cx * 7, hs.z + ry * 13) < 0.35) continue;
        ctx.fillStyle = 'rgba(255,' + Math.round(185 + hs.warm * 40) + ',105,0.95)';
        const ww = Math.max(1.4, wdt / cols * 0.42), wh = Math.max(1.6, hgt / rowsN * 0.45);
        ctx.fillRect(pr.x - wdt / 2 + (cx + 0.3) * wdt / cols, pr.y - hgt + (ry + 0.3) * hgt / rowsN, ww, wh);
      }
    }
  }
  // lighthouse + rotating beam
  const lh = AM.LIGHTHOUSE, base = cam.project(lh.x, 0, lh.z), top = cam.project(lh.x, 44, lh.z);
  if (base && top && base.z < 2600) {
    const wdt = Math.max(3, 9 * base.s);
    for (let i = 0; i < 5; i++) {
      const y1 = base.y + (top.y - base.y) * i / 5, y2 = base.y + (top.y - base.y) * (i + 1) / 5;
      const w1 = wdt * (1 - i * 0.09);
      ctx.fillStyle = i % 2 ? '#dfe9f2' : '#c8453c';
      ctx.beginPath(); ctx.moveTo(base.x - w1 / 2, y1); ctx.lineTo(base.x + w1 / 2, y1);
      ctx.lineTo(base.x + w1 * 0.46, y2); ctx.lineTo(base.x - w1 * 0.46, y2); ctx.closePath(); ctx.fill();
    }
    const lampR = Math.max(2.5, 4.5 * base.s);
    const lg = ctx.createRadialGradient(top.x, top.y, 1, top.x, top.y, lampR * 7);
    lg.addColorStop(0, 'rgba(255,240,190,0.95)'); lg.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(top.x, top.y, lampR * 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(top.x, top.y, lampR, 0, 7); ctx.fill();
    const ang = (g.shotFrozen ? 0.9 : g.time * 0.55);
    const ex = lh.x + Math.cos(ang) * 520, ez = lh.z + Math.sin(ang) * 520;
    const beamEnd = cam.project(ex, 6, ez);
    if (beamEnd) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,238,180,0.10)';
      ctx.beginPath(); ctx.moveTo(top.x, top.y);
      ctx.lineTo(beamEnd.x, beamEnd.y - 26 * beamEnd.s); ctx.lineTo(beamEnd.x, beamEnd.y + 26 * beamEnd.s);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
}

function ringPoints(o, r, y, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pts.push([o.x + Math.cos(a) * r, (y === null ? o.y + Math.sin(a) * r : y), o.z + (y === null ? 0 : Math.sin(a) * r)]); }
  return pts;
}

function drawObjectives(ctx, g, cam, W, H) {
  const t = g.shotFrozen ? 1.4 : g.time;
  g.objectives.forEach((o, idx) => {
    const isNext = idx === g.objIdx && g.screen !== 'title';
    if (o.kind === 'gate') {
      const c = cam.project(o.x, o.y, o.z);
      if (!c || c.z > (isNext ? 2600 : 1500)) return;
      const pts = ringPoints(o, o.r, null, 44).map(p => cam.project(p[0], p[1], p[2]));
      if (pts.some(p => !p)) return;
      const col = o.done ? '90,230,160' : isNext ? '255,190,80' : '110,210,255';
      const alpha = o.done ? 0.3 : isNext ? 0.95 : 0.34;
      if (isNext) {
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
        ctx.fillStyle = 'rgba(255,190,80,' + (0.07 + 0.04 * Math.sin(t * 4)) + ')'; ctx.fill();
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(' + col + ',' + alpha + ')';
      ctx.lineWidth = AM.clamp(c.s * 1.5, 1.6, 7);
      ctx.shadowColor = 'rgba(' + col + ',0.9)'; ctx.shadowBlur = isNext ? 16 : 7;
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
      ctx.restore();
      // lanterns around the ring
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + (isNext ? t * 0.25 : 0);
        const lp = cam.project(o.x + Math.cos(a) * o.r, o.y + Math.sin(a) * o.r, o.z);
        if (!lp) continue;
        const r = AM.clamp(lp.s * 2.1, 1.8, 9);
        ctx.fillStyle = 'rgba(' + col + ',' + alpha + ')';
        ctx.beginPath(); ctx.arc(lp.x, lp.y, r, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,250,230,' + alpha + ')';
        ctx.beginPath(); ctx.arc(lp.x, lp.y, r * 0.45, 0, 7); ctx.fill();
      }
      if (isNext) drawPillar(ctx, cam, o.x, o.y - o.r, o.z, '255,190,80');
    } else if (o.kind === 'drop') {
      const c = cam.project(o.x, 0, o.z);
      if (!c || c.z > 2600) return;
      [1, 0.66, 0.33].forEach((f, i) => {
        const pts = ringPoints(o, o.r * f, 0.5, 36).map(p => cam.project(p[0], p[1], p[2]));
        if (pts.some(p => !p)) return;
        ctx.strokeStyle = o.done ? 'rgba(90,230,160,0.4)' : isNext ? 'rgba(255,120,90,' + (0.95 - i * 0.2) + ')' : 'rgba(255,150,120,0.4)';
        ctx.lineWidth = AM.clamp(c.s * 1.3, 1.4, 5);
        ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
      });
      // supply raft
      const raft = cam.poly([[o.x - 12, 1.2, o.z - 9], [o.x + 12, 1.2, o.z - 9], [o.x + 12, 1.2, o.z + 9], [o.x - 12, 1.2, o.z + 9]]);
      fillPoly(ctx, raft, '#7a5a3d');
      if (isNext) drawPillar(ctx, cam, o.x, 0, o.z, '255,120,90');
    } else if (o.kind === 'land' && isNext) {
      drawPillar(ctx, cam, 0, 0, AM.LANE.zNear - 60, '90,255,215');
    }
  });
  // crates under parachutes
  for (const cr of g.crates) {
    const pr = cam.project(cr.x, cr.y, cr.z); if (!pr) continue;
    const s = pr.s;
    if (!cr.landed) {
      ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = Math.max(1, s * 0.22);
      ctx.beginPath(); ctx.arc(pr.x, pr.y - 7 * s, 6.5 * s, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(255,150,70,0.9)';
      ctx.beginPath(); ctx.arc(pr.x, pr.y - 7 * s, 6.5 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pr.x - 6.5 * s, pr.y - 7 * s); ctx.lineTo(pr.x, pr.y - 1.5 * s);
      ctx.moveTo(pr.x + 6.5 * s, pr.y - 7 * s); ctx.lineTo(pr.x, pr.y - 1.5 * s); ctx.stroke();
    }
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(pr.x - 2.2 * s, pr.y - 2.2 * s, 4.4 * s, 4.4 * s);
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = Math.max(1, s * 0.3);
    ctx.strokeRect(pr.x - 2.2 * s, pr.y - 2.2 * s, 4.4 * s, 4.4 * s);
    ctx.beginPath(); ctx.moveTo(pr.x - 2.2 * s, pr.y - 2.2 * s); ctx.lineTo(pr.x + 2.2 * s, pr.y + 2.2 * s); ctx.stroke();
  }
  // particles
  for (const pt of g.particles) {
    const pr = cam.project(pt.x, pt.y, pt.z); if (!pr) continue;
    ctx.globalAlpha = Math.min(1, pt.life * 1.6); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(1.2, pt.size * pr.s * 0.5), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawPillar(ctx, cam, x, y0, z, col) {
  const a = cam.project(x, y0, z), b = cam.project(x, y0 + 190, z);
  if (!a || !b) return;
  const grad = ctx.createLinearGradient(0, a.y, 0, b.y);
  grad.addColorStop(0, 'rgba(' + col + ',0.34)'); grad.addColorStop(1, 'rgba(' + col + ',0)');
  ctx.fillStyle = grad;
  const w = Math.max(3, a.s * 5);
  ctx.fillRect(a.x - w / 2, b.y, w, a.y - b.y);
}

AM.drawWorld = (ctx, g, cam, W, H) => {
  drawSky(ctx, g, cam, W, H);
  drawTerrain(ctx, g, cam, W, H);
  drawLane(ctx, g, cam);
  drawVillageProps(ctx, g, cam, W, H);
  drawObjectives(ctx, g, cam, W, H);
};
