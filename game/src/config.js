// Aurora Mail Run — configuration & contracts (original code)
window.AM = window.AM || {};
AM.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
AM.lerp = (a, b, t) => a + (b - a) * t;
AM.wrapAngle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
// deterministic pseudo-random from an integer seed
AM.rng = seed => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
AM.hash = (a, b) => { let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

AM.LANE = { x: 0, halfW: 30, zNear: -3020, zFar: -3660 };
AM.VILLAGES = [
  { name: 'Skardvik', x: 205, z: -1650, side: 1 },
  { name: 'Nordhavn', x: -215, z: -2520, side: -1 },
  { name: 'Lysvik', x: 215, z: -3260, side: 1 },
];
AM.LIGHTHOUSE = { x: -238, z: -2920 };

function gates(list) { return list.map(g => ({ kind: 'gate', x: g[0], y: g[1], z: g[2], r: g[3] })); }
function drop(x, z, r, label) { return { kind: 'drop', x, y: 0, z, r, label }; }
const LAND = { kind: 'land', x: 0, y: 0, z: -3340, r: 60, label: 'Water lane' };

AM.CONTRACTS = [
  {
    id: 1, name: 'Twilight Post', sub: 'First light over Skardvik',
    brief: 'Five wide lantern gates, one supply drop for Skardvik, then a gentle water landing at Lysvik. Calm air, full tanks.',
    wind: 0, gust: 0, fuel: 100, par: 150,
    objectives: [
      ...gates([[0, 95, -520, 58], [-95, 115, -980, 56]]),
      drop(150, -1650, 78, 'Skardvik raft'),
      ...gates([[85, 100, -1980, 54], [-70, 125, -2400, 54], [25, 88, -2780, 52]]),
      LAND,
    ],
  },
  {
    id: 2, name: 'Aurora Run', sub: 'Crosswind under the lights',
    brief: 'Seven gates, two villages waiting on medicine and mail. A steady crosswind pushes you toward the east wall — crab into it on final.',
    wind: 5.5, gust: 1.5, fuel: 82, par: 210,
    objectives: [
      ...gates([[60, 105, -480, 48], [-110, 130, -900, 46], [40, 90, -1320, 46]]),
      drop(150, -1650, 66, 'Skardvik raft'),
      ...gates([[-95, 140, -2050, 44], [95, 105, -2380, 44]]),
      drop(-160, -2520, 66, 'Nordhavn raft'),
      ...gates([[-30, 120, -2820, 44], [15, 85, -3000, 46]]),
      LAND,
    ],
  },
  {
    id: 3, name: 'Storm Mail', sub: 'Thin fuel, narrow gates',
    brief: 'Nine narrow gates in gusting storm air and barely enough fuel. Glide if you must — the villages cannot wait for morning.',
    wind: -7, gust: 6, fuel: 46, par: 240,
    objectives: [
      ...gates([[-70, 120, -450, 38], [95, 95, -820, 37], [-40, 150, -1180, 37], [110, 110, -1500, 36]]),
      drop(150, -1650, 56, 'Skardvik raft'),
      ...gates([[-115, 135, -1980, 36], [60, 90, -2280, 35]]),
      drop(-160, -2520, 56, 'Nordhavn raft'),
      ...gates([[-60, 125, -2700, 35], [70, 100, -2920, 36], [0, 80, -3060, 38]]),
      LAND,
    ],
  },
];
AM.SCORE = { gate: 400, gateCenter: 250, dropMax: 900, land: 800, greaser: 500, parBonus: 600 };
