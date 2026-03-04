// ---------------------------------------------------------------------------
// GameLoop.js
// ---------------------------------------------------------------------------
import * as THREE from 'three';

export class GameLoop {
  constructor(onTick) {
    this._clock  = new THREE.Clock();
    this._onTick = onTick;
    this._id     = null;
  }

  start() {
    this._clock.start();
    const tick = () => {
      this._id = requestAnimationFrame(tick);
      const delta = Math.min(this._clock.getDelta(), 0.05); // cap at 50ms
      this._onTick(delta);
    };
    tick();
  }

  stop() {
    if (this._id !== null) {
      cancelAnimationFrame(this._id);
      this._id = null;
    }
  }
}
