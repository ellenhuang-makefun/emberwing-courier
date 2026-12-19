// Emberwing Courier: ring run, cargo drop and runway landing sortie.
import { makeRings, CARGO_TARGET, RUNWAY, terrainHeight } from './world.js';
import { makePlane, stepFlight } from './flight.js';
import { installInput, readInput } from './input.js';
import { draw } from './render.js';
import { startAudio, engineSound, chime } from './audio.js';
const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
function freshState() {
  return { screen: 'title', phase: 'rings', plane: makePlane(),
    rings: makeRings(), ringIndex: 0, cargo: null, cargoDropped: false,
    score: 0, time: 0, stall: false, message: '', messageUntil: 0,
    camera: 'chase', loseReason: '' };
}
let state = freshState();
const shot = new URLSearchParams(location.search).get('shot');
function say(text) { state.message = text; state.messageUntil = state.time + 3; }
function reset() { const cam = state.camera; state = freshState(); state.camera = cam; }
function start() { startAudio(); if (state.screen !== 'fly') { reset(); state.screen = 'fly'; } }
installInput((code) => {
  if (code === 'Enter' || code === 'Space' && state.screen === 'title') start();
  else if (code === 'KeyR') { reset(); state.screen = 'fly'; startAudio(); }
  else if (code === 'KeyC') state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
  else if (code === 'Space' && state.screen === 'fly') dropCargo();
});
canvas.addEventListener('pointerdown', start);
function dropCargo() {
  if (state.phase !== 'cargo' || state.cargoDropped) {
    if (state.phase === 'rings') say('Cargo stays aboard until the rings are done');
    return;
  }
  const p = state.plane;
  state.cargo = { x: p.x, y: p.y - 20, z: p.z, vy: 0,
    vx: Math.sin(p.heading) * p.speed, vz: Math.cos(p.heading) * p.speed };
  state.cargoDropped = true; say('Cargo away!');
}
function updateCargo(dt) {
  const c = state.cargo; if (!c) return;
  c.vy -= 260 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt;
  c.vx *= 1 - dt * 0.7; c.vz *= 1 - dt * 0.7;
  if (c.y <= terrainHeight(c.x, c.z)) {
    const d = Math.hypot(c.x - CARGO_TARGET.x, c.z - CARGO_TARGET.z);
    if (d < CARGO_TARGET.r) { state.score += 600; say('Bullseye! Cargo delivered +600'); chime(true); }
    else if (d < CARGO_TARGET.r * 2.2) { state.score += 250; say('Cargo close enough +250'); chime(true); }
    else { say('Cargo missed the target'); chime(false); }
    state.cargo = null; state.phase = 'land';
  }
}
function checkRings(prevZ) {
  if (state.phase !== 'rings') return;
  const ring = state.rings[state.ringIndex], p = state.plane;
  if (prevZ < ring.z && p.z >= ring.z) {
    const d = Math.hypot(p.x - ring.x, p.y - ring.y);
    if (d < ring.r) {
      ring.done = true; state.score += 300; chime(true);
      say(`Ring ${state.ringIndex + 1} threaded +300`);
      state.ringIndex++;
      if (state.ringIndex >= state.rings.length) {
        state.phase = 'cargo'; say('All rings! Drop cargo on the orange target');
      }
    } else {
      p.hull -= 4; chime(false);
      say('Missed the ring — circle back, it stays lit');
      p.z = ring.z - 1400; // gentle reset so the sortie stays completable
    }
  }
}
function checkGround() {
  const p = state.plane;
  const ground = terrainHeight(p.x, p.z);
  const onRunway = Math.abs(p.x - RUNWAY.x) < RUNWAY.width / 2 &&
    p.z > RUNWAY.z && p.z < RUNWAY.z + RUNWAY.length;
  if (p.y > Math.max(ground, onRunway ? 0 : ground) + 6) return;
  if (onRunway && state.phase === 'land') {
    if (Math.abs(p.vy) < 95 && p.speed < 235) {
      state.score += 800 + Math.round(p.fuel) * 4 + Math.round(p.hull) * 3;
      state.screen = 'win'; chime(true);
    } else {
      state.screen = 'lose'; chime(false);
      state.loseReason = 'Too fast on touchdown — brake with Ctrl, flare gently.';
    }
  } else if (p.y <= ground + 6) {
    p.hull -= 45;
    if (p.hull <= 0 || Math.abs(p.vy) > 150) {
      state.screen = 'lose'; chime(false);
      state.loseReason = 'Clipped the valley floor. Climb before you turn.';
    } else { p.y = ground + 130; p.pitch = 0.18; say('Scraped the ground! Hull ' + Math.round(p.hull) + '%'); chime(false); }
  }
  if (p.z > 11800 && state.screen === 'fly') {
    state.screen = 'lose';
    state.loseReason = 'You flew past the valley. The runway was behind you.';
  }
}
function step(dt) {
  if (state.screen !== 'fly') return;
  state.time += dt;
  const prevZ = state.plane.z;
  state.stall = stepFlight(state.plane, readInput(), dt);
  if (state.plane.y > 2600) state.plane.y = 2600;
  state.plane.x = Math.max(-3200, Math.min(3200, state.plane.x));
  checkRings(prevZ); updateCargo(dt); checkGround();
  if (state.time > state.messageUntil) state.message = '';
  engineSound(state.plane.throttle, state.plane.speed);
}
function applyShot() {
  if (!shot) return;
  state.screen = 'fly';
  if (shot === 'title') state.screen = 'title';
  if (shot === 'ring') { Object.assign(state.plane,
    { x: -120, y: 640, z: 260, speed: 205, throttle: 0.78, roll: -0.28, pitch: 0.06 });
    state.score = 0; say('Golden ring ahead — thread it'); }
  if (shot === 'cockpit') { state.camera = 'cockpit';
    state.rings.forEach((r) => r.done = true);
    state.phase = 'cargo';
    Object.assign(state.plane, { x: 620, y: 760, z: 6400, speed: 190, throttle: 0.7, roll: 0.18 });
    state.score = 1800; say('All rings! Drop cargo on the orange target'); }
  if (shot === 'land') { state.rings.forEach((r) => r.done = true);
    state.phase = 'land'; state.cargoDropped = true;
    Object.assign(state.plane, { x: 30, y: 330, z: 7350, speed: 165, throttle: 0.42, pitch: -0.08 });
    state.score = 2400; say('Final approach — gentle flare, Ctrl to brake'); }
  if (shot === 'win') { state.rings.forEach((r) => r.done = true);
    state.phase = 'land'; state.screen = 'win'; state.score = 3820; state.time = 96.4;
    Object.assign(state.plane, { x: 0, y: 300, z: 7800, speed: 150 }); }
}
applyShot();
draw(ctx, state);
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  while (acc >= 1 / 60) { if (!shot) step(1 / 60); acc -= 1 / 60; }
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
