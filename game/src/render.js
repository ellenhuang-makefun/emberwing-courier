// Chase-view renderer: sky, valley terrain, rings, runway, plane, HUD.
import { terrainHeight, CARGO_TARGET, RUNWAY, missionText } from './world.js';
import { headingDegrees } from './flight.js';
const W = 1280, H = 720;
function project(state, x, y, z) {
  const p = state.plane;
  const dx = x - p.x, dz = z - p.z, dy = y - p.y;
  const s = Math.sin(-p.heading), c = Math.cos(-p.heading);
  const rx = dx * c - dz * s, rz = dx * s + dz * c;
  if (rz < 30) return null;
  const f = 620 / rz;
  return { x: W / 2 + rx * f, y: 330 - dy * f + p.pitch * 260, s: f, z: rz };
}
function sky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b6cb8'); g.addColorStop(0.45, '#8fc7ee');
  g.addColorStop(0.62, '#f6d9a8'); g.addColorStop(1, '#7a9a52');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff3b0'; ctx.beginPath();
  ctx.arc(1080, 105, 46, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,190,.35)'; ctx.beginPath();
  ctx.arc(1080, 105, 78, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 317 - state.plane.z * 0.12) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + (i % 4) * 46, r = 34 + (i % 3) * 16;
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.9, r * 0.55, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r, cy + 8, r * 1.3, r * 0.45, 0, 0, 7); ctx.fill();
  }
}
function mountains(ctx, state) {
  ctx.fillStyle = '#5d7fa6';
  ctx.beginPath(); ctx.moveTo(0, 345);
  for (let x = 0; x <= W; x += 80) {
    const h = 90 + Math.abs(Math.sin(x * 0.011 + state.plane.heading)) * 130;
    ctx.lineTo(x + 40, 345 - h); ctx.lineTo(x + 80, 345);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let x = 40; x < W; x += 160) {
    const h = 90 + Math.abs(Math.sin((x - 40) * 0.011 + state.plane.heading)) * 130;
    ctx.beginPath(); ctx.moveTo(x - 18, 345 - h + 26);
    ctx.lineTo(x, 345 - h); ctx.lineTo(x + 18, 345 - h + 26); ctx.fill();
  }
}
function ground(ctx, state) {
  const p = state.plane;
  for (let row = 26; row >= 1; row--) {
    const zNear = p.z + row * 190, zFar = zNear + 190;
    for (let col = -7; col < 7; col++) {
      const x1 = col * 420, x2 = x1 + 420;
      const a = project(state, x1, terrainHeight(x1, zNear), zNear);
      const b = project(state, x2, terrainHeight(x2, zNear), zNear);
      const c = project(state, x2, terrainHeight(x2, zFar), zFar);
      const d = project(state, x1, terrainHeight(x1, zFar), zFar);
      if (!a || !b || !c || !d) continue;
      const field = (row + col + Math.floor(zNear / 190)) % 4;
      ctx.fillStyle = ['#6fa34c', '#87b957', '#c9b458', '#4e8a4a'][Math.abs(field)];
      if (Math.abs(x1) < 260) ctx.fillStyle = '#79a854';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
    }
  }
  // river ribbon down the valley
  ctx.strokeStyle = 'rgba(70,150,220,.9)'; ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const z1 = p.z + 200 + i * 300, z2 = z1 + 300;
    const a = project(state, Math.sin(z1 * 0.0008) * 700, 8, z1);
    const b = project(state, Math.sin(z2 * 0.0008) * 700, 8, z2);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(2, 90 * a.s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}
function treesAndVillage(ctx, state) {
  const p = state.plane;
  for (let i = 0; i < 90; i++) {
    const z = p.z + 250 + ((i * 613) % 5200);
    const x = ((i * 977) % 3400) - 1700;
    const q = project(state, x, terrainHeight(x, z), z);
    if (!q || q.x < -40 || q.x > W + 40) continue;
    const s = Math.max(2, 55 * q.s);
    ctx.fillStyle = '#5a3d22'; ctx.fillRect(q.x - s * 0.06, q.y - s * 0.35, s * 0.12, s * 0.35);
    ctx.fillStyle = i % 3 ? '#2f6b35' : '#3f8542';
    ctx.beginPath(); ctx.moveTo(q.x - s * 0.42, q.y - s * 0.3);
    ctx.lineTo(q.x, q.y - s * 1.25); ctx.lineTo(q.x + s * 0.42, q.y - s * 0.3); ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const x = -1250 + i * 90, z = 7400 + (i % 3) * 130;
    const q = project(state, x, 0, z); if (!q) continue;
    const s = Math.max(3, 120 * q.s);
    ctx.fillStyle = '#f3e2c2'; ctx.fillRect(q.x - s / 2, q.y - s * 0.55, s, s * 0.55);
    ctx.fillStyle = '#b5502f'; ctx.beginPath();
    ctx.moveTo(q.x - s * 0.6, q.y - s * 0.55); ctx.lineTo(q.x, q.y - s);
    ctx.lineTo(q.x + s * 0.6, q.y - s * 0.55); ctx.fill();
  }
}
function runwayAndTarget(ctx, state) {
  const t = project(state, CARGO_TARGET.x, 0, CARGO_TARGET.z);
  if (t && state.phase === 'cargo') {
    ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = Math.max(3, 26 * t.s);
    ctx.beginPath(); ctx.ellipse(t.x, t.y, 260 * t.s, 70 * t.s, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(14, 60 * t.s)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText('DROP', t.x, t.y);
  }
  const corners = [[-90, 0], [90, 0], [90, 1500], [-90, 1500]]
    .map(([dx, dz]) => project(state, RUNWAY.x + dx, 0, RUNWAY.z + dz));
  if (corners.every(Boolean)) {
    ctx.fillStyle = '#333a42'; ctx.beginPath();
    corners.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([18, 16]);
    const a = project(state, 0, 2, RUNWAY.z), b = project(state, 0, 2, RUNWAY.z + 1500);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 8; i++) {
      const q = project(state, -105, 0, RUNWAY.z + i * 200);
      const r = project(state, 105, 0, RUNWAY.z + i * 200);
      ctx.fillStyle = '#ffd94d';
      if (q) { ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, 7); ctx.fill(); }
      if (r) { ctx.beginPath(); ctx.arc(r.x, r.y, 5, 0, 7); ctx.fill(); }
    }
  }
}
function rings(ctx, state) {
  state.rings.forEach((ring, i) => {
    if (ring.done) return;
    const q = project(state, ring.x, ring.y, ring.z);
    if (!q) return;
    const active = i === state.ringIndex && state.phase === 'rings';
    ctx.strokeStyle = active ? '#ffd21f' : 'rgba(255,255,255,.65)';
    ctx.lineWidth = active ? 13 : 7;
    ctx.shadowColor = active ? '#ff9d00' : 'transparent'; ctx.shadowBlur = active ? 24 : 0;
    ctx.beginPath(); ctx.ellipse(q.x, q.y, ring.r * q.s, ring.r * q.s, 0, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    if (active) {
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(String(Math.round(q.z)) + ' m', q.x, q.y - ring.r * q.s - 16);
    }
  });
  if (state.cargo) {
    const q = project(state, state.cargo.x, state.cargo.y, state.cargo.z);
    if (q) { ctx.fillStyle = '#8a5a2b'; const s = 60 * q.s;
      ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
      ctx.strokeStyle = '#fff'; ctx.beginPath();
      ctx.arc(q.x, q.y - s, s * 0.9, Math.PI, 0); ctx.stroke(); }
  }
}
function plane(ctx, state) {
  const p = state.plane;
  ctx.save(); ctx.translate(W / 2, 505); ctx.rotate(p.roll * 0.72);
  ctx.scale(1, 1 - Math.abs(p.pitch) * 0.25);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 118, 230, 24, 0, 0, 7); ctx.fill();
  // wings
  ctx.fillStyle = '#eef2f5';
  ctx.beginPath(); ctx.moveTo(-335, 38); ctx.lineTo(-70, -6); ctx.lineTo(70, -6);
  ctx.lineTo(335, 38); ctx.lineTo(300, 66); ctx.lineTo(-300, 66); ctx.fill();
  ctx.fillStyle = '#ffd21f'; ctx.fillRect(-335, 38, 52, 14); ctx.fillRect(283, 38, 52, 14);
  // tail
  ctx.fillStyle = '#c93b2e';
  ctx.beginPath(); ctx.moveTo(-118, 96); ctx.lineTo(0, 70); ctx.lineTo(118, 96);
  ctx.lineTo(96, 112); ctx.lineTo(-96, 112); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, 78); ctx.lineTo(0, 8); ctx.lineTo(16, 78); ctx.fill();
  // fuselage
  const body = ctx.createLinearGradient(0, -70, 0, 120);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.55, '#dfe7ee'); body.addColorStop(1, '#9fb2c2');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 34, 54, 72, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.ellipse(0, 78, 52, 22, 0, 0, 7); ctx.fill();
  // canopy with lit instruments hint
  const glass = ctx.createLinearGradient(0, -62, 0, 30);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#1d5f86');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -18, 42, 58, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.ellipse(-15, -38, 13, 30, -0.35, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd21f';
  [-24, 0, 24].forEach((x) => { ctx.beginPath(); ctx.arc(x, 24, 5, 0, 7); ctx.fill(); });
  // propeller blur + spinner (nose away, seen from chase)
  ctx.strokeStyle = 'rgba(240,248,255,.55)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, -72, 86, 17, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#26313d'; ctx.beginPath(); ctx.arc(0, -72, 13, 0, 7); ctx.fill();
  ctx.restore();
}
function gauge(ctx, x, y, r, label, value, frac, color) {
  ctx.fillStyle = 'rgba(10,18,30,.88)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#cfe3f5'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 ? '#7d93a9' : '#fff'; ctx.lineWidth = i % 5 ? 2 : 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 17), y + Math.sin(a) * (r - 17)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 20), y + Math.sin(a) * (r - 20)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 19px system-ui'; ctx.fillText(value, x, y + r * 0.52);
  ctx.font = 'bold 11px system-ui'; ctx.fillStyle = '#9fc3e8';
  ctx.fillText(label, x, y + r * 0.78);
}
function hud(ctx, state, bottomGauges = true) {
  const p = state.plane;
  ctx.fillStyle = 'rgba(8,16,28,.72)'; ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = 'bold 25px system-ui';
  ctx.fillText('EMBERWING COURIER', 22, 38);
  ctx.textAlign = 'center'; ctx.font = 'bold 23px system-ui';
  ctx.fillStyle = '#ffd21f'; ctx.fillText(missionText(state), W / 2 + 90, 38);
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.fillText('SCORE ' + state.score, W - 22, 38);
  // compass
  const hdg = headingDegrees(p);
  ctx.fillStyle = 'rgba(8,16,28,.78)'; ctx.fillRect(W / 2 - 190, 66, 380, 38);
  ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const v = ((hdg + d) % 360 + 360) % 360;
    const label = v === 0 ? 'N' : v === 90 ? 'E' : v === 180 ? 'S' : v === 270 ? 'W' : String(v).padStart(3, '0');
    ctx.fillStyle = d === 0 ? '#ffd21f' : '#cfe3f5';
    ctx.fillText(label, W / 2 + d * 3, 92);
  }
  ctx.fillStyle = '#ff5533';
  ctx.beginPath(); ctx.moveTo(W / 2 - 8, 62); ctx.lineTo(W / 2 + 8, 62); ctx.lineTo(W / 2, 74); ctx.fill();
  // tapes
  tape(ctx, 26, 150, 'SPEED kt', Math.round(p.speed * 1.25));
  tape(ctx, W - 126, 150, 'ALT ft', Math.round(p.y * 3.28));
  if (bottomGauges) {
  gauge(ctx, 105, 625, 66, 'AIRSPEED', String(Math.round(p.speed * 1.25)), p.speed / 300, '#ffd21f');
  gauge(ctx, 255, 625, 66, 'ALTITUDE', String(Math.round(p.y * 3.28)), p.y / 2600, '#57d9ff');
  gauge(ctx, 1025, 625, 66, 'FUEL', Math.round(p.fuel) + '%', p.fuel / 100, p.fuel < 25 ? '#ff5533' : '#7ee787');
  gauge(ctx, 1175, 625, 66, 'HULL', Math.round(p.hull) + '%', p.hull / 100, p.hull < 35 ? '#ff5533' : '#ffb86b');
  // throttle
  ctx.fillStyle = 'rgba(8,16,28,.8)'; ctx.fillRect(405, 660, 470, 34);
  ctx.fillStyle = '#31465e'; ctx.fillRect(520, 672, 330, 12);
  ctx.fillStyle = '#ffd21f'; ctx.fillRect(520, 672, 330 * p.throttle, 12);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('THROTTLE', 418, 684);
  }
  if (state.stall) banner(ctx, 'STALL — nose down, add throttle', '#ff5533');
  else if (state.message) banner(ctx, state.message, '#123a5f');
  minimap(ctx, state);
}
function tape(ctx, x, y, label, value) {
  ctx.fillStyle = 'rgba(8,16,28,.78)'; ctx.fillRect(x, y, 100, 300);
  ctx.fillStyle = '#9fc3e8'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, x + 50, y + 24);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui';
  ctx.fillText(String(value), x + 50, y + 162);
  ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 8, y + 128, 84, 48);
  ctx.fillStyle = '#cfe3f5'; ctx.font = '16px system-ui';
  for (let i = -3; i <= 3; i++) if (i) ctx.fillText(String(value + i * 20), x + 50, y + 162 + i * 38);
}
function banner(ctx, text, color) {
  ctx.fillStyle = color; ctx.globalAlpha = 0.92;
  const w = ctx.measureText(text).width + 260;
  ctx.fillRect(W / 2 - w / 2, 118, w, 44); ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, 149);
}
function minimap(ctx, state) {
  const x = 928, y = 120, w = 168, h = 210;
  ctx.fillStyle = 'rgba(8,24,18,.82)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#7ee787'; ctx.strokeRect(x, y, w, h);
  const mx = (wx) => x + w / 2 + wx / 3200 * w / 2;
  const mz = (wz) => y + h - wz / 10400 * h;
  ctx.fillStyle = '#ffd21f';
  state.rings.forEach((r) => { if (!r.done) { ctx.beginPath(); ctx.arc(mx(r.x), mz(r.z), 4, 0, 7); ctx.fill(); } });
  ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(mx(CARGO_TARGET.x), mz(CARGO_TARGET.z), 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(mx(0) - 3, mz(RUNWAY.z + 1500), 6, 26);
  ctx.save(); ctx.translate(mx(state.plane.x), mz(state.plane.z));
  ctx.rotate(state.plane.heading); ctx.fillStyle = '#57d9ff';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.fill(); ctx.restore();
}
function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(6,14,26,.78)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(13,30,52,.96)';
  ctx.beginPath(); ctx.roundRect(300, 120, 680, 470, 26); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = accent;
  ctx.font = '900 62px system-ui'; ctx.fillText(title, W / 2, 215);
  ctx.fillStyle = '#eaf4ff'; ctx.font = '600 25px system-ui';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 285 + i * 42));
}
export function draw(ctx, state) {
  sky(ctx, state); mountains(ctx, state); ground(ctx, state);
  treesAndVillage(ctx, state); runwayAndTarget(ctx, state); rings(ctx, state);
  if (state.camera === 'chase') plane(ctx, state);
  else cockpit(ctx, state);
  hud(ctx, state, state.camera === 'chase');
  if (state.screen === 'title') panel(ctx, 'EMBERWING', [
    'Courier of the Lantern Valley',
    'Thread 6 golden rings, drop the cargo,',
    'then land on the home runway.',
    'Arrows / WASD steer · Shift throttle · Ctrl brake',
    'Space drop cargo · C camera · mouse steers too',
    'Press ENTER to take off',
  ], '#ffd21f');
  if (state.screen === 'win') panel(ctx, 'DELIVERED!', [
    'Cargo dropped, rings threaded, wheels down.',
    'Score ' + state.score + '   Fuel left ' + Math.round(state.plane.fuel) + '%',
    'Hull ' + Math.round(state.plane.hull) + '%   Time ' + state.time.toFixed(1) + 's',
    'The valley lanterns are lit for you, pilot.',
    'Press R to fly again',
  ], '#7ee787');
  if (state.screen === 'lose') panel(ctx, 'DOWN IN THE VALLEY', [
    state.loseReason || 'The little courier plane is bent, not broken.',
    'Score ' + state.score + '   Rings ' + state.rings.filter((r) => r.done).length + ' of 6',
    'Watch airspeed: slow + climbing = stall.',
    'Press R to try the sortie again',
  ], '#ff7a59');
}
function cockpit(ctx, state) {
  ctx.fillStyle = '#18242f';
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 560); ctx.lineTo(300, 470);
  ctx.lineTo(980, 470); ctx.lineTo(W, 560); ctx.lineTo(W, H); ctx.fill();
  ctx.strokeStyle = '#0a121c'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(180, H); ctx.lineTo(430, 300); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1100, H); ctx.lineTo(850, 300); ctx.stroke();
  gauge(ctx, 430, 610, 62, 'SPEED', String(Math.round(state.plane.speed * 1.25)), state.plane.speed / 300, '#ffd21f');
  gauge(ctx, 640, 600, 72, 'ALTITUDE', String(Math.round(state.plane.y * 3.28)), state.plane.y / 2600, '#57d9ff');
  gauge(ctx, 850, 610, 62, 'FUEL', Math.round(state.plane.fuel) + '%', state.plane.fuel / 100, '#7ee787');
  ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W / 2 - 70, 360); ctx.lineTo(W / 2 - 18, 360);
  ctx.moveTo(W / 2 + 18, 360); ctx.lineTo(W / 2 + 70, 360); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, 360, 7, 0, 7); ctx.stroke();
}
