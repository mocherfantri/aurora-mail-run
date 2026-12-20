// Aurora Mail Run — fjord world geometry (original code)
window.AM = window.AM || {};

// Half-width of the navigable water channel at a given z.
AM.channelHalf = z => 270 + 70 * Math.sin(z * 0.0011 + 1.3) + 35 * Math.sin(z * 0.0037);

// Terrain height (metres). 0 = water surface inside the fjord channel.
AM.terrainH = (x, z) => {
  const w = AM.channelHalf(z);
  const ax = Math.abs(x);
  // fjord head closes beyond the landing lane; tail closes behind the start
  let end = 0;
  if (z < -3950) end = Math.min(1, (-3950 - z) / 500);
  if (z > 650) end = Math.min(1, (z - 650) / 500);
  if (ax <= w && end === 0) return 0;
  const d = Math.max(0, ax - w) / 520;
  let h = Math.pow(d, 1.55) * 460;
  h += Math.max(0, Math.sin(z * 0.004 + x * 0.002)) * 55 * Math.min(1, d + 0.15);
  h += AM.hash(Math.floor(x / 160), Math.floor(z / 160)) * 46 * Math.min(1, d);
  h += end * end * 420 * (1 - Math.min(1, ax / 900));
  return h;
};

// Deterministic village houses (positions only; rendering lives in render3d.js)
AM.houses = (() => {
  const out = [];
  AM.VILLAGES.forEach((v, vi) => {
    const rnd = AM.rng(1000 + vi * 77);
    for (let i = 0; i < 26; i++) {
      const row = i % 3;
      out.push({
        x: v.x + v.side * (row * 26 + rnd() * 14),
        z: v.z - 150 + rnd() * 300,
        w: 13 + rnd() * 9, h: 9 + rnd() * 8, d: 12 + rnd() * 8,
        warm: 0.55 + rnd() * 0.45, seed: rnd(),
      });
    }
  });
  return out;
})();

// Pine trees sprinkled on the lower slopes
AM.pines = (() => {
  const out = [], rnd = AM.rng(4242);
  for (let i = 0; i < 420; i++) {
    const z = 500 - rnd() * 4500, side = rnd() < 0.5 ? -1 : 1;
    const x = side * (AM.channelHalf(z) + 18 + rnd() * 260);
    out.push({ x, z, s: 7 + rnd() * 8 });
  }
  return out;
})();

// Buoys lining the water landing lane + village raft markers
AM.buoys = (() => {
  const out = [];
  for (let z = AM.LANE.zNear + 10; z >= AM.LANE.zFar; z -= 80) {
    out.push({ x: -AM.LANE.halfW - 6, z, c: '#ff5a4e' });
    out.push({ x: AM.LANE.halfW + 6, z, c: '#37e08b' });
  }
  return out;
})();
