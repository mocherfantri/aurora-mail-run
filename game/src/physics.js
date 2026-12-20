// Aurora Mail Run — flight model, objectives, crates, landing (original code)
window.AM = window.AM || {};

AM.newGame = () => ({
  screen: 'title',           // title | briefing | flying | crashed | complete | campaign
  contractIdx: 0, unlocked: 1, carryScore: 0,
  cam: 'chase', paused: false, muted: false, time: 0, msg: '', msgT: 0,
  plane: null, objectives: [], objIdx: 0, crates: [], particles: [],
  score: 0, timer: 0, fuel: 100, hull: 100, stall: false, onWater: false,
  result: null, shake: 0, flash: 0,
});

AM.startContract = (g, idx) => {
  const c = AM.CONTRACTS[idx];
  g.contractIdx = idx;
  g.plane = { x: 0, y: 125, z: 260, heading: 0, pitch: 0.02, bank: 0, speed: 44, vy: 0, throttle: 0.68 };
  g.objectives = c.objectives.map(o => ({ ...o, done: false, missed: false, prevSide: null }));
  g.objIdx = 0; g.crates = []; g.particles = [];
  g.score = 0; g.timer = 0; g.fuel = c.fuel; g.hull = 100;
  g.stall = false; g.onWater = false; g.result = null; g.paused = false; g.shake = 0; g.fuelWarned = false; g.windNow = 0;
  g.cratesLeft = c.objectives.filter(o => o.kind === 'drop').length + 1; // one spare
  g.screen = 'briefing';
  AM.say(g, c.name + ' — press ENTER to launch');
};
AM.say = (g, text, secs) => { g.msg = text; g.msgT = secs || 3.2; };
AM.currentObj = g => g.objectives[g.objIdx] || null;

function completeObjective(g, points, label) {
  const o = AM.currentObj(g); if (o) o.done = true;
  g.score += points; g.objIdx++;
  AM.say(g, label + '  +' + points);
  const n = AM.currentObj(g);
  if (n) setTimeout(() => {}, 0);
}

AM.dropCrate = g => {
  if (g.screen !== 'flying' || g.cratesLeft <= 0) return false;
  const p = g.plane, o = AM.currentObj(g);
  g.cratesLeft--;
  g.crates.push({
    x: p.x, y: p.y - 2, z: p.z,
    vx: Math.sin(p.heading) * p.speed, vy: p.vy - 1, vz: -Math.cos(p.heading) * p.speed,
    spin: 0, landed: false, forObj: o && o.kind === 'drop' ? g.objIdx : -1,
  });
  AM.audio && AM.audio.thud(0.25);
  return true;
};

function stepCrates(g, dt) {
  for (const cr of g.crates) {
    if (cr.landed) continue;
    cr.vy -= 9.8 * dt;
    cr.vx *= (1 - 0.35 * dt); cr.vz *= (1 - 0.35 * dt); // parachute drag
    if (cr.vy < -11) cr.vy = -11;
    cr.x += cr.vx * dt; cr.y += cr.vy * dt; cr.z += cr.vz * dt; cr.spin += dt * 1.4;
    const ground = Math.max(0, AM.terrainH(cr.x, cr.z));
    if (cr.y <= ground + 1) {
      cr.y = ground + 1; cr.landed = true;
      AM.splash(g, cr.x, cr.y, cr.z, ground === 0 ? '#bfe9ff' : '#ffd9a0');
      AM.audio && AM.audio.splash();
      const o = AM.currentObj(g);
      if (o && o.kind === 'drop' && cr.forObj === g.objIdx) {
        const d = Math.hypot(cr.x - o.x, cr.z - o.z);
        if (d <= o.r) {
          const pts = Math.round(AM.SCORE.dropMax * (1 - d / o.r) + 150);
          AM.audio && AM.audio.chime(true);
          completeObjective(g, pts, d < o.r * 0.25 ? 'BULLSEYE DROP!' : 'Supply drop delivered');
        } else {
          AM.say(g, 'Drop missed the raft by ' + Math.round(d - o.r) + ' m — ' + g.cratesLeft + ' crate(s) left', 4);
          AM.audio && AM.audio.buzz();
          if (g.cratesLeft <= 0) { // no crates: objective fails, move on with no points
            o.missed = true; g.objIdx++; AM.say(g, 'No crates left — contract continues', 4);
          }
        }
      }
    }
  }
}

AM.splash = (g, x, y, z, color) => {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 9;
    g.particles.push({ x, y, z, vx: Math.cos(a) * s, vy: 5 + Math.random() * 9, vz: Math.sin(a) * s, life: 0.9, color, size: 2.4 });
  }
};

function crash(g, reason) {
  g.screen = 'crashed'; g.result = { reason, score: g.score, time: g.timer };
  g.shake = 1; AM.audio && AM.audio.crash();
  AM.splash(g, g.plane.x, Math.max(1, g.plane.y), g.plane.z, '#ffb37a');
}

function finishContract(g, landingPts, greaser) {
  const c = AM.CONTRACTS[g.contractIdx];
  const parBonus = g.timer < c.par ? Math.round(AM.SCORE.parBonus * (1 - g.timer / c.par)) : 0;
  g.score += landingPts + parBonus;
  g.carryScore += g.score;
  g.unlocked = Math.max(g.unlocked, Math.min(3, g.contractIdx + 2));
  g.result = { score: g.score, carry: g.carryScore, time: g.timer, par: c.par, parBonus, greaser, landingPts };
  g.screen = g.contractIdx === 2 ? 'campaign' : 'complete';
  AM.audio && AM.audio.fanfare();
}

function touchdown(g) {
  const p = g.plane, L = AM.LANE;
  const inLane = Math.abs(p.x - L.x) <= L.halfW && p.z <= L.zNear + 30 && p.z >= L.zFar - 30;
  const align = Math.abs(AM.wrapAngle(p.heading)) < 0.38 || Math.abs(Math.abs(AM.wrapAngle(p.heading)) - Math.PI) < 0.38;
  const gentle = p.vy > -4.6, level = Math.abs(p.bank) < 0.22, slow = p.speed < 40;
  const o = AM.currentObj(g);
  if (inLane && o && o.kind === 'land') {
    if (align && gentle && level && slow) {
      const greaser = p.vy > -1.8 && Math.abs(p.bank) < 0.09;
      const pts = AM.SCORE.land + (greaser ? AM.SCORE.greaser : 0) + Math.round(Math.max(0, 40 - p.speed) * 6);
      o.done = true; g.objIdx++;
      AM.say(g, greaser ? 'GREASER! Silk on the water' : 'Touchdown on the lane');
      finishContract(g, pts, greaser);
      return;
    }
    if (!gentle || !level || p.speed > 52) { crash(g, !level ? 'Wingtip caught the water on the lane' : 'Slammed onto the lane too hard'); return; }
    AM.say(g, 'Rough arrival — hull scraped. Go around and retry the lane', 4);
    g.hull -= 22; p.y = 6; p.vy = 3; p.speed = Math.max(p.speed, 30);
    if (g.hull <= 0) crash(g, 'Hull gave out on the water');
    return;
  }
  // open water: gentle + level + slow = float (can take off again)
  if (gentle && level && p.speed < 46) {
    if (!g.onWater) { AM.say(g, inLane ? 'On the lane — finish the contract objectives first' : 'Floating. Throttle up to take off again', 3.6); AM.audio && AM.audio.splash(); }
    g.onWater = true; p.y = 1.6; p.vy = 0; p.pitch *= 0.8; p.bank *= 0.8;
    p.speed = Math.max(0, p.speed - 14 * 0.016);
    return;
  }
  crash(g, !level ? 'Cartwheeled on the fjord' : 'Hit the water too fast');
}

AM.step = (g, input, dt) => {
  g.time += dt;
  if (g.msgT > 0) g.msgT -= dt;
  for (const pt of g.particles) { pt.life -= dt; pt.vy -= 12 * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt; }
  g.particles = g.particles.filter(p => p.life > 0);
  if (g.screen !== 'flying' || g.paused) return;
  const p = g.plane, c = AM.CONTRACTS[g.contractIdx];
  g.timer += dt;

  // --- controls
  if (input.throttleUp) p.throttle = AM.clamp(p.throttle + 0.55 * dt, 0, 1);
  if (input.throttleDown) p.throttle = AM.clamp(p.throttle - 0.55 * dt, 0, 1);
  let bankT = 0, pitchT = 0;
  if (input.left) bankT -= 0.85;
  if (input.right) bankT += 0.85;
  if (input.climb) pitchT += 0.32;
  if (input.descend) pitchT -= 0.24;
  if (input.mouseSteer) { bankT = AM.clamp(input.mouseDX * 1.6, -0.95, 0.95); pitchT = AM.clamp(-input.mouseDY * 0.7, -0.38, 0.38); }
  p.bank = AM.lerp(p.bank, bankT, Math.min(1, dt * 4.2));
  p.pitch = AM.lerp(p.pitch, pitchT, Math.min(1, dt * 2.6));

  // --- fuel & engine
  const engine = g.fuel > 0 ? p.throttle : 0;
  if (g.fuel > 0) g.fuel = Math.max(0, g.fuel - dt * (0.22 + p.throttle * 0.85));
  if (g.fuel <= 0 && !g.fuelWarned) { g.fuelWarned = true; AM.say(g, 'TANKS DRY — you are a glider now', 4.5); AM.audio && AM.audio.buzz(); }

  // --- speed / stall
  const targetSpeed = 16 + engine * 58 - Math.sin(p.pitch) * 26 - (input.brake ? 22 : 0);
  p.speed = AM.lerp(p.speed, Math.max(9, targetSpeed), Math.min(1, dt * (input.brake ? 1.6 : 0.55)));
  g.stall = p.speed < 23 && !g.onWater;
  if (g.stall) { p.pitch = AM.lerp(p.pitch, -0.3, dt * 1.8); g.shake = Math.max(g.shake, 0.35); }

  // --- motion
  const turnRate = Math.tan(AM.clamp(p.bank, -1, 1)) * 12.2 / Math.max(18, p.speed);
  p.heading = AM.wrapAngle(p.heading + turnRate * dt);
  let vy = Math.sin(p.pitch) * p.speed * 0.6 - (g.stall ? 7.5 : 1.1) - (engine < 0.15 && !g.onWater ? 2.2 : 0);
  if (g.onWater) vy = p.speed > 30 && p.pitch > 0.06 ? 4.5 : 0;
  p.vy = AM.lerp(p.vy, vy, Math.min(1, dt * 3));
  const windX = c.wind + Math.sin(g.time * 0.7) * c.gust;
  p.x += (Math.sin(p.heading) * p.speed + windX) * dt;
  p.z += (-Math.cos(p.heading) * p.speed) * dt;
  p.y += p.vy * dt;
  if (g.onWater && p.y > 3.2) { g.onWater = false; AM.say(g, 'Airborne again'); }
  p.y = Math.min(p.y, 620);
  g.windNow = windX;

  // --- terrain / water contact
  const ground = AM.terrainH(p.x, p.z);
  if (ground > 2 && p.y <= ground + 2.2) { crash(g, 'Flew into the fjord wall'); return; }
  if (p.y <= 1.7 && ground <= 2) { p.y = 1.7; touchdown(g); if (g.screen !== 'flying') return; }

  // --- gate capture (plane crossing the ring plane)
  const o = AM.currentObj(g);
  if (o && o.kind === 'gate') {
    const side = Math.sign(p.z - o.z) || 1;
    if (o.prevSide !== null && side !== o.prevSide) {
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d <= o.r) {
        const center = Math.round(AM.SCORE.gateCenter * (1 - d / o.r));
        AM.audio && AM.audio.chime(false);
        AM.splash(g, o.x, o.y, o.z, '#ffd97a');
        completeObjective(g, AM.SCORE.gate + center, center > 150 ? 'DEAD CENTRE through the lanterns!' : 'Lantern gate cleared');
      } else if (!o.missedWarned) {
        o.missedWarned = true; AM.say(g, 'Missed the gate — circle back through the lanterns', 3.6); AM.audio && AM.audio.buzz();
      }
    }
    if (Math.abs(p.z - o.z) > 60) o.missedWarned = false;
    o.prevSide = side;
  }
  stepCrates(g, dt);
  g.shake = Math.max(0, g.shake - dt * 1.6);
};
