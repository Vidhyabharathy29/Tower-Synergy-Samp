// Core game configuration, tower specs, synergy rules, and wave definitions

const CONFIG = {
  COLS: 15,
  ROWS: 9,
  TILE: 60,
  WIDTH: 900,
  HEIGHT: 540,
  START_GOLD: 180,
  START_LIVES: 20,
  SELL_REFUND: 0.7,
  SYNERGY_LINK_DIST: 1.55, // Orthogonal + diagonal neighbors (in tiles)
};

// Grid waypoints defining the enemy path from left to right
const PATH_GRID = [
  { c: 0, r: 2 },
  { c: 3, r: 2 },
  { c: 3, r: 6 },
  { c: 7, r: 6 },
  { c: 7, r: 1 },
  { c: 11, r: 1 },
  { c: 11, r: 5 },
  { c: 14, r: 5 },
];

// Expand waypoints into a Set of occupied "c,r" strings so towers can't be placed on the path
function buildPathTileSet() {
  const set = new Set();
  for (let i = 0; i < PATH_GRID.length - 1; i++) {
    const a = PATH_GRID[i];
    const b = PATH_GRID[i + 1];
    const dc = Math.sign(b.c - a.c);
    const dr = Math.sign(b.r - a.r);
    let c = a.c;
    let r = a.r;
    while (c !== b.c || r !== b.r) {
      set.add(`${c},${r}`);
      c += dc;
      r += dr;
    }
    set.add(`${b.c},${b.r}`);
  }
  return set;
}

const PATH_TILES = buildPathTileSet();

// Convert grid waypoints to canvas pixel centers
const PATH_POINTS = PATH_GRID.map((p) => ({
  x: p.c * CONFIG.TILE + CONFIG.TILE / 2,
  y: p.r * CONFIG.TILE + CONFIG.TILE / 2,
}));

const TOWER_TYPES = {
  pulse: {
    id: "pulse",
    name: "Pulse",
    role: "Rapid Kinetic",
    key: "1",
    cost: 50,
    color: "#38bdf8",
    damage: 14,
    fireRate: 1.8, // shots per second
    range: 145,
    projectileSpeed: 420,
    upgradeCost: 45,
  },
  frost: {
    id: "frost",
    name: "Frost",
    role: "Cryo Slow",
    key: "2",
    cost: 60,
    color: "#67e8f9",
    damage: 9,
    fireRate: 1.1,
    range: 135,
    projectileSpeed: 320,
    slowFactor: 0.45,
    slowDuration: 2.0,
    upgradeCost: 50,
  },
  spark: {
    id: "spark",
    name: "Spark",
    role: "Chain Arc",
    key: "3",
    cost: 75,
    color: "#fde047",
    damage: 18,
    fireRate: 1.0,
    range: 150,
    chains: 2,
    upgradeCost: 65,
  },
  flare: {
    id: "flare",
    name: "Flare",
    role: "Solar Splash",
    key: "4",
    cost: 90,
    color: "#fb923c",
    damage: 34,
    fireRate: 0.65,
    range: 165,
    projectileSpeed: 290,
    splashRadius: 68,
    upgradeCost: 75,
  },
};

const TOWER_ORDER = ["pulse", "frost", "spark", "flare"];

// Pairwise synergy rules between adjacent towers
const SYNERGY_RULES = {
  "frost+pulse": { id: "shatter", name: "Shatter", color: "#67e8f9", badgeClass: "frost-pulse" },
  "pulse+spark": { id: "overcharge", name: "Overcharge", color: "#fde047", badgeClass: "spark-pulse" },
  "frost+spark": { id: "superconduct", name: "Superconduct", color: "#c4b5fd", badgeClass: "spark-frost" },
  "flare+spark": { id: "plasma", name: "Plasma Nova", color: "#fdba74", badgeClass: "flare-spark" },
};

function getPairKey(a, b) {
  return [a, b].sort().join("+");
}

// 12 escalating enemy waves
const WAVES = [
  { count: 6, hp: 50, speed: 68, reward: 12, interval: 0.95, color: "#f472b6" },
  { count: 8, hp: 70, speed: 72, reward: 13, interval: 0.85, color: "#fb7185" },
  { count: 10, hp: 95, speed: 78, reward: 14, interval: 0.78, color: "#f97316" },
  { count: 12, hp: 125, speed: 82, reward: 15, interval: 0.72, color: "#eab308" },
  { count: 9, hp: 185, speed: 64, reward: 20, interval: 0.9, color: "#a855f7" },
  { count: 14, hp: 165, speed: 88, reward: 16, interval: 0.62, color: "#ec4899" },
  { count: 16, hp: 215, speed: 92, reward: 17, interval: 0.58, color: "#f43f5e" },
  { count: 12, hp: 310, speed: 68, reward: 22, interval: 0.82, color: "#8b5cf6" },
  { count: 18, hp: 275, speed: 96, reward: 18, interval: 0.52, color: "#f97316" },
  { count: 20, hp: 340, speed: 98, reward: 19, interval: 0.48, color: "#ef4444" },
  { count: 16, hp: 460, speed: 74, reward: 24, interval: 0.68, color: "#c084fc" },
  { count: 22, hp: 580, speed: 84, reward: 28, interval: 0.55, color: "#fbbf24" },
];
