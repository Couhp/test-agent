// ---------------------------------------------------------------------------
// Level.js (Three.js 3D) — Builds the game world from placeholder geometry
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import {
  createGround,
  createPlatform,
  createCollectible,
  createEnemyPlaceholder,
  COLORS
} from '../utils/PlaceholderGeometry.js';
import { Enemy } from '../entities/Enemy.js';

export class Level {
  constructor(scene) {
    this.scene       = scene;
    this.collectibles = [];
    this.enemies     = [];

    this._build();
  }

  _build() {
    // Ground
    const ground = createGround(60, 60);
    this.scene.add(ground);

    // Platforms
    const platformDefs = [
      { x:  4, y: 1.5, z: -4, w: 4 },
      { x: -5, y: 2.5, z: -8, w: 3 },
      { x:  8, y: 3.5, z: -10, w: 5 },
      { x:  0, y: 5,   z: -16, w: 4 },
      { x: -8, y: 4,   z: -14, w: 3 },
    ];
    platformDefs.forEach(p => {
      const plat = createPlatform(p.w, 0.4, 2);
      plat.position.set(p.x, p.y, p.z);
      this.scene.add(plat);

      // Place a collectible above each platform
      const coin = createCollectible('COIN');
      coin.position.set(p.x, p.y + 1.2, p.z);
      this.scene.add(coin);
      this.collectibles.push({ mesh: coin, collected: false });
    });

    // Ground-level collectibles
    [-4, 0, 4].forEach((x, i) => {
      const coin = createCollectible(`COIN${i}`);
      coin.position.set(x, 0.5, -2);
      this.scene.add(coin);
      this.collectibles.push({ mesh: coin, collected: false });
    });

    // Enemies
    [[-6, -6], [6, -10], [0, -18]].forEach(([x, z]) => {
      const enemy = new Enemy(this.scene, x, z);
      this.enemies.push(enemy);
    });

    // Boundary walls (invisible — just physics markers rendered as thin boxes)
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x263238, transparent: true, opacity: 0.3 });
    [
      { x: 30,  z:  0,  w: 1, d: 60 },
      { x: -30, z:  0,  w: 1, d: 60 },
      { x:  0,  z: 30,  w: 60, d: 1 },
      { x:  0,  z: -30, w: 60, d: 1 },
    ].forEach(b => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, 4, b.d), wallMat);
      mesh.position.set(b.x, 2, b.z);
      this.scene.add(mesh);
    });
  }

  update(delta) {
    this.enemies.forEach(e => e.update(delta));
  }
}
