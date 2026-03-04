// ---------------------------------------------------------------------------
// InputManager.js — Keyboard + PointerLock mouse look
// ---------------------------------------------------------------------------
export class InputManager {
  constructor(canvas) {
    this.keys = {
      w: false, a: false, s: false, d: false,
      ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false,
      ' ': false, Shift: false
    };
    this.mouse = { dx: 0, dy: 0, locked: false };

    window.addEventListener('keydown', e => { if (e.key in this.keys) this.keys[e.key] = true;  });
    window.addEventListener('keyup',   e => { if (e.key in this.keys) this.keys[e.key] = false; });

    canvas.addEventListener('click', () => canvas.requestPointerLock());
    document.addEventListener('pointerlockchange', () => {
      this.mouse.locked = document.pointerLockElement === canvas;
    });
    document.addEventListener('mousemove', e => {
      if (this.mouse.locked) {
        this.mouse.dx += e.movementX;
        this.mouse.dy += e.movementY;
      }
    });
  }

  /** Call once per frame after reading mouse delta */
  consumeMouse() {
    const { dx, dy } = this.mouse;
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    return { dx, dy };
  }

  get forward()  { return this.keys.w || this.keys.ArrowUp;    }
  get backward() { return this.keys.s || this.keys.ArrowDown;  }
  get left()     { return this.keys.a || this.keys.ArrowLeft;  }
  get right()    { return this.keys.d || this.keys.ArrowRight; }
  get jump()     { return this.keys[' ']; }
  get sprint()   { return this.keys.Shift; }
}
