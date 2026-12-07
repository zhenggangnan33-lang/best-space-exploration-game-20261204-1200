// AURORA REACH — scanning, surveying and the mission log.
// One clear job: what a scan finds, how a world gets charted, and the record
// of everything the expedition has found.

import { SURVEY_PER_SCAN } from './config.js';
import { UPGRADES } from './config.js';

export function createLog() {
  return [];
}

export function missionStamp(elapsedSeconds) {
  const m = Math.floor(elapsedSeconds / 60);
  const s = Math.floor(elapsedSeconds % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addLog(log, elapsed, text) {
  log.unshift({ time: missionStamp(elapsed), text });
  if (log.length > 9) log.length = 9;
}

// A scan answers: every world inside the pulse gets surveyed a step, and the
// nearest one reports what it is. Returns the list of worlds it touched.
export function fireScan(state) {
  const { ship, cluster, log, elapsed } = state;
  const touched = [];
  for (const planet of cluster.planets) {
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d > ship.scanRange + planet.radius) continue;
    const was = planet.surveyed;
    planet.surveyed = Math.min(100, planet.surveyed + SURVEY_PER_SCAN);
    touched.push(planet);
    if (was < 100 && planet.surveyed >= 100) {
      const credits = planet.surveyValue;
      state.credits += credits;
      state.samples += planet.resourceAmount;
      addLog(log, elapsed,
        `SURVEYED ${planet.name} — ${planet.label}, +${credits} cr, ${planet.resourceAmount}× ${planet.resource}`);
      state.events.push({ kind: 'survey', text: `${planet.name} charted`, at: elapsed });
    }
  }
  state.scanCooldown = 2.5;
  state.scanPulse = { x: ship.x, y: ship.y, r: 0, max: ship.scanRange };
  return touched;
}

// An anomaly site, reached and scanned, grants its upgrade and a story beat.
export function claimAnomaly(state, site) {
  if (site.claimed) return null;
  site.claimed = true;
  const upgrade = UPGRADES[site.upgrade];
  upgrade.apply(state.ship);
  addLog(state.log, state.elapsed, `ANOMALY: ${site.name} — ${upgrade.name} acquired`);
  addLog(state.log, state.elapsed, `“${site.blurb}”`);
  state.events.push({ kind: 'discovery', text: site.name, at: state.elapsed });
  return upgrade;
}

// Refuel at a waystation: credits for a full tank, or as much as you can buy.
export function refuelAt(state, station) {
  const { ship } = state;
  const missing = ship.fuelMax - ship.fuel;
  if (missing <= 0.5) return 'tanks-full';
  const cost = Math.min(station.refuelCost, Math.ceil((missing / ship.fuelMax) * station.refuelCost));
  if (state.credits < cost) return 'no-credits';
  state.credits -= cost;
  ship.fuel = ship.fuelMax;
  addLog(state.log, state.elapsed, `REFUELLED at ${station.name} — ${cost} cr, tanks full`);
  return 'refuelled';
}

// Scooping a gas giant is free fuel, but slow: hold position in its halo.
export function scoopFuel(state, planet, dt) {
  const { ship } = state;
  const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
  if (!planet.scoop || d > planet.radius + 90) return 0;
  const gained = Math.min(9 * dt, ship.fuelMax - ship.fuel);
  ship.fuel += gained;
  return gained;
}

export function surveyPercent(cluster) {
  const done = cluster.planets.reduce((sum, p) => sum + p.surveyed, 0);
  return done / (cluster.planets.length * 100) * 100;
}
