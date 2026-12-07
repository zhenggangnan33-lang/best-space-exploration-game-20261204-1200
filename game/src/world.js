// AURORA REACH — the Veridian Reach itself.
// One clear job: deal one star, twelve worlds, two waystations, three
// anomaly sites and an asteroid belt from a seed, and say where everything is.

import {
  WORLD_W, WORLD_H, WORLD_NAMES, WORLD_TYPE_ORDER, WORLD_TYPES,
  ANOMALY_SITES, STATIONS,
} from './config.js';
import { mulberry32, range, rangeInt, seedFor } from './random.js';

const CX = WORLD_W / 2;
const CY = WORLD_H / 2;

// The star sits at the centre; the worlds ring it on orbits that never
// overlap, so a route between neighbours is always a short hop.
export function generateCluster(seed) {
  const rng = mulberry32(seed);
  const planets = [];
  const orbits = [520, 780, 1040, 1300, 1560, 1820, 2080, 2340, 2600, 2820, 3020, 3220];
  // Deal the worlds around the star in order, each a short hop from the last,
  // so the map reads as one crowded Reach instead of twelve lonely orbits.
  const startAngle = rng() * Math.PI * 2;

  for (let i = 0; i < WORLD_NAMES.length; i++) {
    const type = WORLD_TYPE_ORDER[i];
    const def = WORLD_TYPES[type];
    const angle = startAngle + i * 0.55 + rng() * 0.3;
    const r = orbits[i];
    const radius = type === 'gas' ? rangeInt(rng, 92, 118) : rangeInt(rng, 46, 78);
    planets.push({
      id: `world-${i}`,
      name: WORLD_NAMES[i],
      type,
      label: def.label,
      x: CX + Math.cos(angle) * r,
      y: CY + Math.sin(angle) * r,
      radius,
      orbit: r,
      angle,
      surveyValue: def.surveyValue,
      resource: def.resource,
      resourceAmount: def.resourceAmount,
      rings: !!def.rings,
      scoop: !!def.scoop,
      surveyed: 0,
      detailSeed: seedFor(seed, `world-${i}`),
      moons: type === 'gas' ? 2 : rng() < 0.3 ? 1 : 0,
    });
  }

  const stations = STATIONS.map((s, i) => {
    const angle = rng() * Math.PI * 2;
    const r = 1500 + i * 900;
    return {
      id: `station-${i}`,
      name: s.name,
      refuelCost: s.refuelCost,
      x: CX + Math.cos(angle) * r,
      y: CY + Math.sin(angle) * r,
      radius: 40,
    };
  });

  const anomalies = ANOMALY_SITES.map((a, i) => {
    const angle = rng() * Math.PI * 2;
    const r = 1900 + i * 520;
    return {
      id: `anomaly-${i}`,
      name: a.name,
      upgrade: a.upgrade,
      blurb: a.blurb,
      x: CX + Math.cos(angle) * r,
      y: CY + Math.sin(angle) * r,
      radius: 34,
      claimed: false,
    };
  });

  // One asteroid belt between the inner and outer worlds.
  const asteroids = [];
  const beltR = 2400;
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const rr = beltR + range(rng, -160, 160);
    asteroids.push({
      x: CX + Math.cos(a) * rr,
      y: CY + Math.sin(a) * rr,
      r: range(rng, 6, 18),
      spin: range(rng, -1, 1),
      seed: seedFor(seed, `rock-${i}`),
    });
  }

  // The starfield: three depths of stars, painted once per cluster.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        r: range(rng, 0.6, 1.4 + layer * 0.7),
        tw: range(rng, 0.4, 1),
        layer,
      });
    }
  }

  return {
    seed,
    star: { x: CX, y: CY, radius: 150 },
    planets,
    stations,
    anomalies,
    asteroids,
    stars,
  };
}

// Nearest thing worth visiting from a point, for the nav readout.
export function nearestSite(cluster, x, y) {
  let best = null;
  let bestD = Infinity;
  const consider = (thing, kind) => {
    const d = Math.hypot(thing.x - x, thing.y - y) - (thing.radius || 0);
    if (d < bestD) { bestD = d; best = { ...thing, kind, distance: d }; }
  };
  cluster.planets.forEach((p) => consider(p, 'world'));
  cluster.stations.forEach((s) => consider(s, 'station'));
  cluster.anomalies.forEach((a) => consider(a, 'anomaly'));
  return best;
}
