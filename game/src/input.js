// Keyboard, mouse and touch input, read as edge-triggered actions.
// The game polls `pressed(action)` once per frame; holding a key never
// re-fires a jump. Clicks and taps map to the same actions so the mouse
// alone can play: click = jump, right side = dash, haystack = hide.
export const ACTION_JUMP = 'jump';
export const ACTION_DASH = 'dash';
export const ACTION_HIDE = 'hide';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

const KEY_MAP = {
  Space: ACTION_JUMP, ArrowUp: ACTION_JUMP, KeyW: ACTION_JUMP,
  ShiftLeft: ACTION_DASH, ShiftRight: ACTION_DASH, ArrowRight: ACTION_DASH, KeyD: ACTION_DASH,
  ArrowDown: ACTION_HIDE, KeyS: ACTION_HIDE,
  Enter: ACTION_CONFIRM, KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE, KeyR: ACTION_RESTART,
  Digit1: 'choice1', Digit2: 'choice2', Digit3: 'choice3',
  Numpad1: 'choice1', Numpad2: 'choice2', Numpad3: 'choice3',
};

export function createInput(canvas) {
  const down = new Set();
  const pressedQueue = [];
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let touchJump = false;

  function toGameCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const action = KEY_MAP[event.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressedQueue.push(action);
    down.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEY_MAP[event.code];
    if (action) down.delete(action);
  });
  window.addEventListener('blur', () => { down.clear(); });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(event.clientX, event.clientY);
    mouse = { x: p.x, y: p.y, clicked: true, clickX: p.x, clickY: p.y };
    if (event.pointerType === 'touch') touchJump = true;
    pressedQueue.push(ACTION_JUMP);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });

  return {
    pressed(action) {
      const i = pressedQueue.indexOf(action);
      if (i === -1) return false;
      pressedQueue.splice(i, 1);
      return true;
    },
    held(action) { return down.has(action); },
    consumeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    consumeTouchJump() {
      const v = touchJump;
      touchJump = false;
      return v;
    },
    mousePos() { return { x: mouse.x, y: mouse.y }; },
    endFrame() {
      // A press that no screen consumed this frame dies here, so a stale
      // Space from the title screen cannot jump the turkey a frame later.
      pressedQueue.length = 0;
      mouse.clicked = false;
    },
  };
}
