// Flight model: throttle, pitch, roll, stall, fuel and damage.
export function makePlane() {
  return { x: 0, y: 620, z: 0, heading: 0, pitch: 0, roll: 0,
    speed: 150, throttle: 0.62, fuel: 100, hull: 100, vy: 0 };
}
export function stepFlight(p, input, dt) {
  if (input.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (input.throttleDown) p.throttle = Math.max(0, p.throttle - dt * 0.55);
  const authority = Math.min(1, p.speed / 130);
  const rollTarget = (input.left ? -0.85 : 0) + (input.right ? 0.85 : 0);
  p.roll += (rollTarget - p.roll) * Math.min(1, dt * 5);
  p.heading += p.roll * dt * 0.55 * authority;
  const pitchTarget = (input.up ? 0.34 : 0) + (input.down ? -0.38 : 0);
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 4);
  const thrust = p.throttle * 95 - 18;
  const drag = p.speed * 0.16 + Math.abs(p.roll) * 10;
  p.speed += (thrust - drag - Math.sin(p.pitch) * 55) * dt;
  p.speed = Math.max(35, Math.min(285, p.speed));
  const stall = p.speed < 78;
  p.vy = Math.sin(p.pitch) * p.speed * 0.62 - (stall ? 95 : 12);
  p.x += Math.sin(p.heading) * p.speed * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;
  p.y += p.vy * dt;
  p.fuel = Math.max(0, p.fuel - dt * (0.55 + p.throttle * 1.5));
  if (p.fuel <= 0) p.throttle = 0;
  return stall;
}
export function headingDegrees(p) {
  return Math.round(((p.heading * 180 / Math.PI) % 360 + 360) % 360);
}
