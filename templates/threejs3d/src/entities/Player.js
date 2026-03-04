// ---------------------------------------------------------------------------
// Player.js (Three.js 3D)
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { createPlayerPlaceholder } from '../utils/PlaceholderGeometry.js';

const MOVE_SPEED  = 6;
const SPRINT_MULT = 1.8;
const JUMP_VEL    = 8;
const GRAVITY     = -18;
const GROUND_Y    = 0;
const MOUSE_SENS  = 0.002;

export class Player {
  constructor(scene, input) {
    this.input    = input;
    this.group    = createPlayerPlaceholder();
    this.group.position.set(0, 0, 0);
    scene.add(this.group);

    this._velY    = 0;
    this._yaw     = 0;   // horizontal rotation (mouse look)
    this._onGround = true;
    this._jumpConsumed = false;
  }

  update(delta) {
    const { dx } = this.input.consumeMouse();

    // Mouse-look: rotate group around Y axis
    this._yaw -= dx * MOUSE_SENS;
    this.group.rotation.y = this._yaw;

    // Movement direction relative to facing
    const speed = (this.input.sprint ? MOVE_SPEED * SPRINT_MULT : MOVE_SPEED) * delta;
    const dir   = new THREE.Vector3();

    if (this.input.forward)  dir.z -= 1;
    if (this.input.backward) dir.z += 1;
    if (this.input.left)     dir.x -= 1;
    if (this.input.right)    dir.x += 1;

    if (dir.lengthSq() > 0) {
      dir.normalize().applyEuler(new THREE.Euler(0, this._yaw, 0));
      this.group.position.addScaledVector(dir, speed);
    }

    // Gravity + jump
    if (this._onGround && this.input.jump && !this._jumpConsumed) {
      this._velY = JUMP_VEL;
      this._onGround = false;
      this._jumpConsumed = true;
    }
    if (!this.input.jump) this._jumpConsumed = false;

    this._velY += GRAVITY * delta;
    this.group.position.y += this._velY * delta;

    // Ground clamp
    if (this.group.position.y <= GROUND_Y) {
      this.group.position.y = GROUND_Y;
      this._velY  = 0;
      this._onGround = true;
    }
  }
}
