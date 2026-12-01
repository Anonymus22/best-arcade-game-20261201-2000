// LUMEN DRIFT — keyboard + mouse input. The moth answers in the same frame:
// held keys give a direction vector, and the mouse gives a target point the
// moth steers toward. Keys are tracked by code, so layouts do not matter.

import { FIELD } from './config.js';

const KEY_DIRECTIONS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: FIELD.width / 2, y: FIELD.height / 2, active: false, down: false };
    this.pressed = new Set();
    this.onKey = null;
    this.onClick = null;
    this._keydown = (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.pressed.add(event.code);
      if (this.onKey) this.onKey(event.code);
      if (KEY_DIRECTIONS[event.code] || event.code === 'Space') event.preventDefault();
    };
    this._keyup = (event) => {
      this.keys.delete(event.code);
    };
    this._mousemove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = FIELD.width / rect.width;
      const scaleY = FIELD.height / rect.height;
      this.mouse.x = (event.clientX - rect.left) * scaleX;
      this.mouse.y = (event.clientY - rect.top) * scaleY;
      this.mouse.active = true;
    };
    this._mousedown = (event) => {
      this._mousemove(event);
      this.mouse.down = true;
      if (this.onClick) this.onClick(this.mouse.x, this.mouse.y);
    };
    this._mouseup = () => {
      this.mouse.down = false;
    };
    this._blur = () => {
      this.keys.clear();
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._keydown);
    window.addEventListener('keyup', this._keyup);
    window.addEventListener('blur', this._blur);
    canvas.addEventListener('mousemove', this._mousemove);
    canvas.addEventListener('mousedown', this._mousedown);
    window.addEventListener('mouseup', this._mouseup);
  }

  /** The normalized keyboard direction vector for this frame. */
  keyVector() {
    let x = 0;
    let y = 0;
    for (const code of this.keys) {
      const dir = KEY_DIRECTIONS[code];
      if (!dir) continue;
      x += dir[0];
      y += dir[1];
    }
    if (x === 0 && y === 0) return { x: 0, y: 0, active: false };
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length, active: true };
  }

  /** True once for a key pressed since the last call, then cleared. */
  wasPressed(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  /** Clear the just-pressed set at the end of each frame. */
  endFrame() {
    this.pressed.clear();
  }
}
