// AURORA REACH — the survey ship Aurora.
// One clear job: how the ship moves (thrust, drift, fuel) and how it looks.

import {
  SHIP_THRUST, SHIP_DRAG, SHIP_MAX_SPEED, FUEL_BURN_PER_SECOND,
  FUEL_MAX, HULL_MAX, WORLD_W, WORLD_H, COLORS,
} from './config.js';

export function createShip(cluster) {
  // Launch from the inner edge, nose pointed at the Reach.
  return {
    x: cluster.star.x + 420,
    y: cluster.star.y + 60,
    vx: 0,
    vy: 0,
    angle: -0.4,
    fuel: FUEL_MAX,
    fuelMax: FUEL_MAX,
    fuelBurn: FUEL_BURN_PER_SECOND,
    hull: HULL_MAX,
    scanRange: 520,
    thrusting: false,
    flame: 0,
  };
}

// Thrust is an acceleration in the direction the ship faces; drag is light,
// so the ship keeps drifting after the burn — that drift is the flying.
export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  const turning = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  ship.angle += turning * 3.1 * dt;

  const burn = input.up && ship.fuel > 0;
  if (burn) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - ship.fuelBurn * dt);
    ship.thrusting = true;
    ship.flame = Math.min(1, ship.flame + dt * 6);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }

  // Drag, then clamp to top speed.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Reach has an edge: bounce softly off it, losing a little speed.
  if (ship.x < 80) { ship.x = 80; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 80) { ship.x = WORLD_W - 80; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 80) { ship.y = 80; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 80) { ship.y = WORLD_H - 80; ship.vy = -Math.abs(ship.vy) * 0.5; }

  return speed;
}

// A sleek survey dart: long nose, swept wings, a gold stripe down the spine,
// and an engine flame that grows with the burn. sx, sy are screen pixels.
export function drawShip(ctx, sx, sy, ship, time) {
  // A soft glow lifts the ship off the dark map.
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 34);
  glow.addColorStop(0, 'rgba(140, 200, 255, 0.20)');
  glow.addColorStop(1, 'rgba(140, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);

  // Engine glow and flame.
  if (ship.thrusting) {
    const flicker = 0.75 + Math.sin(time * 40) * 0.25;
    const len = 26 * ship.flame * flicker + 10;
    const grad = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    grad.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 140, 60, 0.7)');
    grad.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - len, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull shadow, then hull.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.moveTo(24, 2);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-18, 5);
  ctx.lineTo(-18, -5);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();

  const hull = ctx.createLinearGradient(0, -10, 0, 10);
  hull.addColorStop(0, '#e8f2ff');
  hull.addColorStop(0.5, '#9db8d6');
  hull.addColorStop(1, '#5d7ea6');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();

  // Gold spine stripe and cockpit.
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-14, 0);
  ctx.stroke();
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.ellipse(10, 0, 6, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
