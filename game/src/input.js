// Keyboard and mouse input for the courier plane.
export const keys = new Set();
export let mouseSteer = { x: 0, y: 0, active: false };
export function installInput(onAction) {
  addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onAction(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('pointermove', (e) => {
    mouseSteer = { x: e.clientX / innerWidth * 2 - 1,
      y: e.clientY / innerHeight * 2 - 1, active: true };
  });
}
export function readInput() {
  const m = mouseSteer.active ? mouseSteer : { x: 0, y: 0 };
  return {
    left: keys.has('ArrowLeft') || keys.has('KeyA') || m.x < -0.45,
    right: keys.has('ArrowRight') || keys.has('KeyD') || m.x > 0.45,
    up: keys.has('ArrowUp') || keys.has('KeyW') || m.y < -0.5,
    down: keys.has('ArrowDown') || keys.has('KeyS') || m.y > 0.55,
    throttleUp: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Equal'),
    throttleDown: keys.has('ControlLeft') || keys.has('Minus'),
  };
}
