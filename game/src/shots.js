// Aurora Mail Run — deterministic screenshot scenes (?shot=cover|title|cockpit|landing&seed=7)
window.AM = window.AM || {};
AM.applyShot = g => {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return false;
  g.shotFrozen = true; g.time = 3.4;
  const setup = (idx, plane, objIdx, extra) => {
    AM.startContract(g, idx);
    g.screen = 'flying';
    Object.assign(g.plane, plane);
    g.objIdx = objIdx;
    g.objectives.forEach((o, i) => { o.done = i < objIdx; });
    Object.assign(g, extra || {});
  };
  if (shot === 'title') {
    g.screen = 'title'; g.unlocked = 3; g.plane = null;
  } else if (shot === 'cover') {
    setup(0, { x: 2, y: 100, z: -1642, heading: 0.18, pitch: 0.03, bank: 0.30, speed: 47, throttle: 0.72, vy: 1 },
      3, { score: 1480, timer: 74, fuel: 88, cratesLeft: 1 });
    AM.say(g, 'Supply drop delivered  +720', 99);
  } else if (shot === 'cockpit') {
    setup(0, { x: -52, y: 112, z: -745, heading: -0.14, pitch: 0.01, bank: -0.10, speed: 45, throttle: 0.66, vy: 0 },
      1, { score: 640, timer: 36, fuel: 91, cratesLeft: 2 });
    g.cam = 'cockpit';
    AM.say(g, 'Lantern gate ahead — dead centre pays bonus', 99);
  } else if (shot === 'landing') {
    setup(0, { x: 5, y: 24, z: -2918, heading: 0.015, pitch: -0.055, bank: 0.05, speed: 33, throttle: 0.30, vy: -2.4 },
      6, { score: 2640, timer: 128, fuel: 63, cratesLeft: 0 });
    AM.say(g, 'Final approach — wings level, gentle on the water', 99);
  } else return false;
  return true;
};
