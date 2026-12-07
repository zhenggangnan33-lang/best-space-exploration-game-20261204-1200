// AURORA REACH — boot, the game loop and the expedition's state.
// One clear job: own the state, step it every frame, and hand it to render.
// The ?shot= parameter stages a real game state for screenshots, through the
// same state functions real play uses — the starter's shots.json pattern.

import {
  VIEW_W, VIEW_H, MISSION_SECONDS, FUEL_MAX, HULL_MAX,
  WORLD_TYPES, rankFor,
} from './config.js';
import { hashSeed } from './random.js';
import { generateCluster, nearestSite } from './world.js';
import { createShip, updateShip } from './ship.js';
import {
  createLog, addLog, fireScan, claimAnomaly, refuelAt, scoopFuel, surveyPercent,
} from './scan.js';
import { createInput, bindInput, consumeEdges } from './input.js';
import { createAudio, playScan, playDiscovery, playClick, playWarning, toggleMute } from './audio.js';
import { render, paintNebula } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seedText = params.get('seed') || 'aurora';
const seed = hashSeed(seedText);
const shot = params.get('shot') || '';

function createState(seedValue) {
  const cluster = generateCluster(seedValue);
  cluster.nebula = paintNebula(cluster);
  const state = {
    seed: seedValue,
    cluster,
    ship: null,
    screen: 'title',
    particles: [],
    log: createLog(),
    events: [],
    banner: null,
    scanPulse: null,
    scanCooldown: 0,
    credits: 0,
    samples: 0,
    elapsed: 0,
    clockLeft: MISSION_SECONDS,
    nav: null,
    best: loadBest(),
    camera: { x: cluster.star.x, y: cluster.star.y, zoom: 0.8 },
    shake: 0,
    strandedTimer: 0,
    survey: 0,
    surveyedCount: 0,
    rank: '',
    audio: createAudio(),
    scooping: false,
    warnedLowFuel: false,
  };
  state.ship = createShip(cluster);
  return state;
}

function loadBest() {
  try {
    return localStorage.getItem('aurora-reach-best') || '';
  } catch {
    return '';
  }
}

function saveBest(text) {
  try {
    localStorage.setItem('aurora-reach-best', text);
  } catch {
    // A hosted page may refuse storage; the game plays on regardless.
  }
}

// --- Shot staging: real states, built with the same functions play uses. ---

function stageShot(state, shotName) {
  const { cluster, ship, log } = state;
  if (shotName === 'title') {
    state.screen = 'title';
    return;
  }
  if (shotName === 'complete') {
    state.screen = 'end';
    state.survey = 100;
    state.surveyedCount = 12;
    state.credits = 2840;
    state.samples = 31;
    state.elapsed = 528;
    state.clockLeft = 372;
    state.ship.fuel = 41;
    state.rank = 'S — Master Cartographer';
    for (const p of cluster.planets) p.surveyed = 100;
    addLog(log, 528, 'SURVEYED Boreas — Desert world, +200 cr');
    addLog(log, 501, 'SURVEYED Ilyssa — Ice world, +220 cr');
    addLog(log, 474, 'ANOMALY: Alien monolith — Long-range scanner');
    addLog(log, 449, 'SURVEYED Rook — Jungle world, +280 cr');
    addLog(log, 412, 'REFUELLED at Waystation Halcyon — 120 cr');
    addLog(log, 380, 'SURVEYED Vesska — Gas giant, +300 cr');
    state.camera.x = ship.x;
    state.camera.y = ship.y;
    return;
  }

  // play and scan share the mid-expedition state. Any other ?shot= value —
  // including none — leaves the title screen alone.
  if (shotName !== 'play' && shotName !== 'scan') return;
  state.screen = 'play';
  state.elapsed = 318;
  state.clockLeft = 582;
  state.credits = 600;
  state.samples = 8;
  ship.fuel = 62;
  ship.fuelMax = 100;
  // Three worlds already charted, a fourth half done.
  cluster.planets[0].surveyed = 100;
  cluster.planets[1].surveyed = 100;
  cluster.planets[2].surveyed = 100;
  cluster.planets[3].surveyed = 68;
  state.surveyedCount = 3;
  addLog(log, 318, 'SURVEYED Miral — Ice world, +220 cr, 2× Ice cores');
  addLog(log, 291, 'SURVEYED Kargath — Lava world, +260 cr, 3× Magma cores');
  addLog(log, 244, 'SURVEYED Thessa — Ocean world, +240 cr, 3× Tidal samples');
  addLog(log, 196, 'REFUELLED at Waystation Kestrel — 120 cr, tanks full');
  addLog(log, 0, 'LAUNCHED — chart all 12 worlds');
  // Park the ship where the map is densest: the camera spot whose view holds
  // the most worlds, stations and anomalies, so the cover shows a crowded,
  // living Reach instead of one lonely planet.
  let anchor = cluster.planets[4];
  let bestScore = -1;
  const inView = (o, cx, cy) => Math.abs(o.x - cx) * 0.66 < 640 - 90 && Math.abs(o.y - cy) * 0.66 < 360 - 90;
  for (const p of cluster.planets) {
    const cx = p.x - 300;
    const cy = p.y + 170;
    let score = 0;
    for (const q of cluster.planets) if (inView(q, cx, cy)) score++;
    for (const s of cluster.stations) if (inView(s, cx, cy)) score++;
    for (const a of cluster.anomalies) if (inView(a, cx, cy)) score++;
    if (inView(cluster.star, cx, cy)) score++;
    if (score > bestScore) { bestScore = score; anchor = p; }
  }
  ship.x = anchor.x - 300;
  ship.y = anchor.y + 170;
  ship.angle = 0.5;
  ship.vx = 24;
  ship.vy = -12;
  // Nav points at the anchor itself: finish charting the world in front of
  // you before flying on.
  const target = anchor;
  state.nav = {
    ...target, kind: 'world',
    distance: Math.hypot(target.x - ship.x, target.y - ship.y) - target.radius,
  };
  state.camera.x = ship.x;
  state.camera.y = ship.y;
  state.camera.zoom = 0.66;

  if (shotName === 'scan') {
    // A scan just fired on an unclaimed anomaly, and it answered.
    const site = cluster.anomalies[0];
    ship.x = site.x - 260;
    ship.y = site.y + 120;
    ship.angle = 0.35;
    state.camera.x = ship.x;
    state.camera.y = ship.y;
    state.scanPulse = { x: ship.x, y: ship.y, r: 60, max: ship.scanRange };
    state.banner = {
      title: 'ANOMALY DETECTED — DERELICT FREIGHTER SS MERIDIAN',
      sub: 'Scan it up close to claim what she carries',
      at: 0,
    };
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      state.particles.push({
        x: site.x + Math.cos(a) * 30, y: site.y + Math.sin(a) * 30,
        vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
        r: 2.5, color: '#d3aaff', life: 1.2, maxLife: 1.2,
      });
    }
  }
}

// --- Collisions and hazards -----------------------------------------------

function collide(state, dt) {
  const { ship, cluster } = state;
  for (const planet of cluster.planets) {
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    const min = planet.radius + 14;
    if (d < min && d > 0.01) {
      const nx = (ship.x - planet.x) / d;
      const ny = (ship.y - planet.y) / d;
      ship.x = planet.x + nx * min;
      ship.y = planet.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
        const speed = Math.hypot(ship.vx, ship.vy);
        if (speed > 160) {
          ship.hull = Math.max(0, ship.hull - 8);
          state.shake = 0.35;
          playWarning(state.audio);
          addLog(state.log, state.elapsed, `HULL STRIKE on ${planet.name} — hull ${Math.ceil(ship.hull)}%`);
        }
      }
    }
  }
  for (const rock of cluster.asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.r + 12) {
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.x = rock.x + nx * (rock.r + 12);
      ship.y = rock.y + ny * (rock.r + 12);
      ship.vx = nx * 120;
      ship.vy = ny * 120;
      ship.hull = Math.max(0, ship.hull - 5);
      state.shake = 0.3;
      playWarning(state.audio);
    }
  }
  // The star burns: too close, and the hull cooks.
  const sd = Math.hypot(cluster.star.x - ship.x, cluster.star.y - ship.y);
  if (sd < cluster.star.radius + 120) {
    ship.hull = Math.max(0, ship.hull - 6 * dt);
    if (!state.starWarned) {
      state.starWarned = true;
      addLog(state.log, state.elapsed, 'WARNING: radiation from Veridia — pull away');
      playWarning(state.audio);
    }
  } else {
    state.starWarned = false;
  }
}

// --- The loop ---------------------------------------------------------------

let state = createState(seed);
const input = createInput();
bindInput(input, canvas);
stageShot(state, shot);

let last = performance.now();
let time = shot === 'scan' ? 0.6 : 0;

function spawnThrustParticles(dt) {
  const { ship } = state;
  if (!ship.thrusting) return;
  const bx = ship.x - Math.cos(ship.angle) * 16;
  const by = ship.y - Math.sin(ship.angle) * 16;
  state.particles.push({
    x: bx, y: by,
    vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
    vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
    r: 2.5, color: '#ffb454', life: 0.5, maxLife: 0.5,
  });
}

function update(dt) {
  const edges = consumeEdges(input);
  if (edges.restart && state.screen !== 'title') {
    state = createState(seed);
    stageShot(state, '');
    state.screen = 'play';
    return;
  }
  if (state.screen === 'title') {
    // Slow orbit around the star behind the title.
    time += dt;
    state.camera.x = state.cluster.star.x + Math.cos(time * 0.05) * 700;
    state.camera.y = state.cluster.star.y + Math.sin(time * 0.05) * 700;
    if (edges.clicked || edges.confirm) {
      state.screen = 'play';
      playClick(state.audio);
      addLog(state.log, 0, 'LAUNCHED — chart all 12 worlds');
    }
    return;
  }
  if (state.screen === 'end') {
    time += dt;
    return;
  }
  if (edges.pause) {
    state.screen = state.screen === 'paused' ? 'play' : 'paused';
    playClick(state.audio);
  }
  if (state.screen === 'paused') return;

  time += dt;
  state.elapsed += dt;
  state.clockLeft = Math.max(0, MISSION_SECONDS - state.elapsed);
  state.scanCooldown = Math.max(0, state.scanCooldown - dt);
  if (state.scanPulse) {
    state.scanPulse.r += 300 * dt;
    if (state.scanPulse.r >= state.scanPulse.max) state.scanPulse = null;
  }

  const speed = updateShip(state.ship, input, dt);
  spawnThrustParticles(dt);
  collide(state, dt);

  // Scooping a gas giant is free fuel, held in its halo.
  state.scooping = false;
  for (const planet of state.cluster.planets) {
    if (scoopFuel(state, planet, dt) > 0) state.scooping = true;
  }

  // Interact: refuel, claim, or scan where nothing else is in reach.
  if (edges.interact) {
    let done = false;
    for (const station of state.cluster.stations) {
      const d = Math.hypot(station.x - state.ship.x, station.y - state.ship.y);
      if (d < station.radius + 90) {
        const result = refuelAt(state, station);
        if (result === 'refuelled') playDiscovery(state.audio);
        else if (result === 'no-credits') addLog(state.log, state.elapsed, `${station.name}: not enough credits to refuel`);
        done = true;
      }
    }
    if (!done) {
      for (const site of state.cluster.anomalies) {
        const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
        if (d < site.radius + 110 && !site.claimed) {
          const upgrade = claimAnomaly(state, site);
          if (upgrade) {
            state.banner = { title: `DISCOVERY — ${upgrade.name.toUpperCase()}`, sub: upgrade.blurb, at: time };
            playDiscovery(state.audio);
          }
          done = true;
        }
      }
    }
    if (!done) doScan();
  } else if (edges.scan) {
    doScan();
  }

  // Nav: click a world, station or anomaly to mark it.
  if (edges.clicked) {
    const wx = (edges.clickedX - VIEW_W / 2) / state.camera.zoom + state.camera.x;
    const wy = (edges.clickedY - VIEW_H / 2) / state.camera.zoom + state.camera.y;
    const site = nearestSite(state.cluster, wx, wy);
    const d = site ? Math.hypot(site.x - wx, site.y - wy) : Infinity;
    state.nav = site && d < 220 ? site : null;
    if (state.nav) playClick(state.audio);
  }

  // Particles age and drift.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  // Survey totals.
  state.survey = surveyPercent(state.cluster);
  state.surveyedCount = state.cluster.planets.filter((p) => p.surveyed >= 100).length;

  // Low-fuel warning, once per flight.
  if (state.ship.fuel < 20 && !state.warnedLowFuel) {
    state.warnedLowFuel = true;
    addLog(state.log, state.elapsed, 'WARNING: fuel below 20 — find a station or a gas giant');
    playWarning(state.audio);
  }
  if (state.ship.fuel > 30) state.warnedLowFuel = false;

  // Stranded: no fuel, barely moving, nowhere to refuel.
  if (state.ship.fuel <= 0 && speed < 10) {
    const near = nearestSite(state.cluster, state.ship.x, state.ship.y);
    const refuelNear = near && (near.kind === 'station' || (near.kind === 'world' && WORLD_TYPES[near.type].scoop));
    if (!refuelNear || near.distance > 700) {
      state.strandedTimer += dt;
      if (state.strandedTimer > 3) endExpedition(false);
    } else {
      state.strandedTimer = 0;
    }
  } else {
    state.strandedTimer = 0;
  }

  // The clock and the hull end expeditions; a full chart ends it in glory.
  if (state.ship.hull <= 0) endExpedition(false);
  else if (state.clockLeft <= 0) endExpedition(state.survey >= 100);
  else if (state.survey >= 100) endExpedition(true);

  // Camera follows the ship, eased.
  const cam = state.camera;
  cam.x += (state.ship.x - cam.x) * Math.min(1, dt * 3);
  cam.y += (state.ship.y - cam.y) * Math.min(1, dt * 3);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
}

function doScan() {
  if (state.scanCooldown > 0 || state.screen !== 'play') return;
  const touched = fireScan(state);
  playScan(state.audio);
  if (touched.some((p) => p.surveyed >= 100)) {
    const done = touched.find((p) => p.surveyed >= 100);
    state.banner = { title: `${done.name.toUpperCase()} CHARTED`, sub: `+${done.surveyValue} cr  ·  ${done.resourceAmount}× ${done.resource}`, at: time };
    playDiscovery(state.audio);
  }
}

function endExpedition(won) {
  state.screen = 'end';
  state.rank = rankFor(state.survey, state.clockLeft);
  if (won) saveBest(`${state.rank} · ${Math.floor(state.survey)}% · ${state.credits} cr`);
  if (won) playDiscovery(state.audio);
  else playWarning(state.audio);
}

// Mute on M, anywhere.
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') toggleMute(state.audio);
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }
  render(ctx, state, state.camera, time);
  ctx.restore();
  requestAnimationFrame(frame);
}

// A handle for play-testing in the browser console; the game never reads it.
window.__aurora = {
  get state() { return state; },
  get seed() { return seedText; },
};

requestAnimationFrame(frame);
