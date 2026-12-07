export class InputManager {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this._nextPressed = new Set();
    this._nextReleased = new Set();

    window.addEventListener('keydown', (e) => {
      // Prevent scrolling for game keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        this._nextPressed.add(e.code);
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this._nextReleased.add(e.code);
    });
  }

  update() {
    this.pressed.clear();
    for (const k of this._nextPressed) this.pressed.add(k);
    this._nextPressed.clear();

    this.released.clear();
    for (const k of this._nextReleased) this.released.add(k);
    this._nextReleased.clear();
  }

  isDown(code) { return this.keys.has(code); }
  isPressed(code) { return this.pressed.has(code); }
  isReleased(code) { return this.released.has(code); }
}
