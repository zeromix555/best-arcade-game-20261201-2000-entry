// input.js — keyboard + mouse, read once per frame. The game never reads
// events directly; main.js asks this module what the player is doing.
import { KEYS } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };
  let pressed = new Set(); // keys pressed since the last consume

  function keyOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (KEYS.up.includes(e.code) || KEYS.down.includes(e.code) || e.code === 'Space') {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(keyOf(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(keyOf(e)));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  }
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', (e) => {
    toGame(e);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  function held(group) {
    return group.some((code) => keys.has(code));
  }

  return {
    // A unit movement vector from the held movement keys.
    moveVector() {
      let x = 0;
      let y = 0;
      if (held(KEYS.left)) x -= 1;
      if (held(KEYS.right)) x += 1;
      if (held(KEYS.up)) y -= 1;
      if (held(KEYS.down)) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    firing() {
      return held(KEYS.fire) || mouse.down;
    },
    aim() {
      return { x: mouse.x, y: mouse.y };
    },
    // True once per physical press; the press is consumed here.
    wasPressed(group) {
      for (const code of group) {
        if (pressed.has(code)) {
          pressed.delete(code);
          return true;
        }
      }
      return false;
    },
    mouseClicked() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
    // Test / screenshot driver: pretend keys are held.
    inject(code, down) {
      if (down) {
        keys.add(code);
        pressed.add(code);
      } else {
        keys.delete(code);
      }
    },
    setMouse(x, y, down) {
      mouse.x = x;
      mouse.y = y;
      mouse.down = down;
    },
  };
}
