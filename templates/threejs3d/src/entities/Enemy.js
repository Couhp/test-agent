// ---------------------------------------------------------------------------
// Enemy.js (Three.js 3D) — Simple patrol enemy
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { createEnemyPlaceholder } from '../utils/PlaceholderGeometry.js';

const PATROL_SPEED = 2.5;
const PATROL_DIST  = 4;

export class Enemy {
  constructor(scene, x, z) {
    this.mesh      = createEnemyPlaceholder('ENEMY');
    this.mesh.position.set(x, 0, z);
    scene.add(this.mesh);

    this._startX   = x;
    this._dir      = 1;
  }

  update(delta) {
    this.mesh.position.x += PATROL_SPEED * this._dir * delta;

    if (this.mesh.position.x > this._startX + PATROL_DIST) {
      this._dir = -1;
      this.mesh.rotation.y = Math.PI;
    } else if (this.mesh.position.x < this._startX - PATROL_DIST) {
      this._dir = 1;
      this.mesh.rotation.y = 0;
    }
  }

  distanceTo(other) {
    return this.mesh.position.distanceTo(other);
  }
}
