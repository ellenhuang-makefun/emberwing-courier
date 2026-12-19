// Emberwing Courier world: valley, rings, cargo target and home runway.
export const WORLD = { size: 9000, ceiling: 2600 };
export function makeRings() {
  return [
    { x: 0, y: 620, z: 900, r: 150, done: false },
    { x: -650, y: 820, z: 2100, r: 140, done: false },
    { x: 700, y: 540, z: 3300, r: 140, done: false },
    { x: 150, y: 980, z: 4500, r: 130, done: false },
    { x: -500, y: 700, z: 5700, r: 130, done: false },
    { x: 350, y: 620, z: 6900, r: 120, done: false },
  ];
}
export const CARGO_TARGET = { x: 900, z: 7600, r: 260 };
export const RUNWAY = { x: 0, z: 8600, length: 1500, width: 180, heading: 0 };
export function terrainHeight(x, z) {
  const hills = Math.sin(x * 0.0011) * Math.cos(z * 0.0007) * 90;
  const ridge = Math.max(0, Math.abs(x) - 1700) * 0.16;
  return Math.max(0, hills + ridge - 40);
}
export function missionText(state) {
  if (state.phase === 'rings') return `Fly through ring ${state.ringIndex + 1} of 6`;
  if (state.phase === 'cargo') return 'Drop cargo on the orange target  (Space)';
  if (state.phase === 'land') return 'Land gently on the home runway ahead';
  return '';
}
