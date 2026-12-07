// AURORA REACH — tuning, world types and names.
// One clear job: every number and name the rest of the game reads.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 6400;
export const WORLD_H = 6400;

// Mission clock: fifteen minutes of expedition time, counted in real seconds.
export const MISSION_SECONDS = 900;
export const FUEL_MAX = 100;
export const HULL_MAX = 100;

// Ship handling: thrust is an acceleration, drag is light so the ship drifts.
export const SHIP_THRUST = 260;
export const SHIP_DRAG = 0.35;
export const SHIP_MAX_SPEED = 420;
export const FUEL_BURN_PER_SECOND = 4.2;
export const FUEL_SCOOP_PER_SECOND = 9;
export const SCAN_RANGE = 520;
export const SCAN_COOLDOWN = 2.5;

// Survey: a world is charted by scanning close to it; each scan fills part of it.
export const SURVEY_PER_SCAN = 34;
export const SURVEY_CREDIT_RATE = 6;

// Colours of the fiction: deep space, cyan instruments, amber warnings.
export const COLORS = {
  spaceTop: '#050914',
  spaceBottom: '#0a1030',
  hudPanel: 'rgba(6, 14, 30, 0.78)',
  hudEdge: 'rgba(110, 200, 255, 0.35)',
  hudText: '#cfe9ff',
  hudDim: '#7fa8cc',
  accent: '#6ec8ff',
  amber: '#ffb454',
  green: '#7be3a8',
  red: '#ff6b6b',
  gold: '#ffd97a',
};

// One entry per kind of world. Each carries its look, its survey value and
// the resource a full survey yields, so a route is a decision about all three.
export const WORLD_TYPES = {
  ocean: {
    label: 'Ocean world', base: '#1c6fb8', deep: '#0a3a6e', light: '#7fd0ff',
    detail: 'waves', surveyValue: 240, resource: 'Tidal samples', resourceAmount: 3,
  },
  lava: {
    label: 'Lava world', base: '#c33d12', deep: '#5e1200', light: '#ffb347',
    detail: 'flows', surveyValue: 260, resource: 'Magma cores', resourceAmount: 3,
  },
  ice: {
    label: 'Ice world', base: '#bfe3f2', deep: '#5f93b8', light: '#ffffff',
    detail: 'cracks', surveyValue: 220, resource: 'Ice cores', resourceAmount: 2,
  },
  desert: {
    label: 'Desert world', base: '#c99a55', deep: '#7a5220', light: '#f2d49b',
    detail: 'dunes', surveyValue: 200, resource: 'Dust relics', resourceAmount: 2,
  },
  gas: {
    label: 'Gas giant', base: '#d8a35f', deep: '#8a5a24', light: '#ffe9b8',
    detail: 'bands', surveyValue: 300, resource: 'Helium-3', resourceAmount: 4,
    rings: true, scoop: true,
  },
  jungle: {
    label: 'Jungle world', base: '#2e8b57', deep: '#0e4d2a', light: '#9fe8b8',
    detail: 'canopy', surveyValue: 280, resource: 'Spore samples', resourceAmount: 3,
  },
  barren: {
    label: 'Barren rock', base: '#8a8f98', deep: '#4a4e57', light: '#d5d9e0',
    detail: 'craters', surveyValue: 160, resource: 'Ore veins', resourceAmount: 2,
  },
  anomaly: {
    label: 'Anomaly world', base: '#7a4fd0', deep: '#33155e', light: '#d3aaff',
    detail: 'shimmer', surveyValue: 340, resource: 'Exotic matter', resourceAmount: 4,
  },
};

// The twelve worlds of the Veridian Reach, in the order they are dealt.
export const WORLD_NAMES = [
  'Thessa', 'Kargath', 'Miral', 'Dunewake', 'Vesska', 'Sylvara',
  'Ostara', 'Nyx', 'Halcyon', 'Rook', 'Ilyssa', 'Boreas',
];

export const WORLD_TYPE_ORDER = [
  'ocean', 'lava', 'ice', 'desert', 'gas', 'jungle',
  'barren', 'anomaly', 'ocean', 'ice', 'desert', 'jungle',
];

// Discoveries that change the next move: each anomaly grants one upgrade.
export const UPGRADES = {
  fuelCell: {
    name: 'Auxiliary fuel cell', blurb: 'Max fuel +25',
    apply: (ship) => { ship.fuelMax += 25; ship.fuel += 25; },
  },
  longScanner: {
    name: 'Long-range scanner', blurb: 'Scan range +45%',
    apply: (ship) => { ship.scanRange *= 1.45; },
  },
  ionDrive: {
    name: 'Ion drive tuning', blurb: 'Fuel burn −30%',
    apply: (ship) => { ship.fuelBurn *= 0.7; },
  },
};

export const ANOMALY_SITES = [
  { name: 'Derelict freighter SS Meridian', upgrade: 'fuelCell',
    blurb: 'Her tanks are intact. Her crew is not here.' },
  { name: 'Alien monolith', upgrade: 'longScanner',
    blurb: 'It hums at a frequency your scanner can borrow.' },
  { name: 'Comet Asha', upgrade: 'ionDrive',
    blurb: 'Volatiles in its tail burn cleaner than anything you carry.' },
];

export const STATIONS = [
  { name: 'Waystation Kestrel', refuelCost: 120 },
  { name: 'Waystation Halcyon', refuelCost: 120 },
];

// Ranks for the expedition's end, by survey and time left.
export function rankFor(surveyPct, secondsLeft) {
  if (surveyPct >= 100) return secondsLeft >= 300 ? 'S — Master Cartographer' : 'A — First Chart';
  if (surveyPct >= 75) return 'B — Seasoned Surveyor';
  if (surveyPct >= 50) return 'C — Reach Runner';
  if (surveyPct >= 25) return 'D — Drifter';
  return 'E — Lost in the Reach';
}
