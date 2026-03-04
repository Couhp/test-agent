// ---------------------------------------------------------------------------
// main.js — Three.js 3D Game Entry Point
// ---------------------------------------------------------------------------
import * as THREE  from 'three';
import { Renderer }     from './Renderer.js';
import { SceneManager } from './SceneManager.js';
import { GameLoop }     from './GameLoop.js';
import { InputManager } from './InputManager.js';
import { Player }       from './entities/Player.js';
import { Level }        from './world/Level.js';

// ---- Bootstrap ------------------------------------------------------------
const renderer     = new Renderer();
const sceneManager = new SceneManager();
const input        = new InputManager(renderer.domElement);
const level        = new Level(sceneManager.scene);
const player       = new Player(sceneManager.scene, input);

// HUD refs
const scoreEl  = document.getElementById('score');
const healthEl = document.getElementById('health');
let score  = 0;
let health = 3;

// Camera offset (third-person)
const CAM_OFFSET = new THREE.Vector3(0, 4, 8);
const _camTarget = new THREE.Vector3();

// ---- Game Loop ------------------------------------------------------------
const loop = new GameLoop((delta) => {
  // Update entities
  player.update(delta);
  level.update(delta);

  // Collect items
  level.collectibles.forEach(item => {
    if (!item.collected && player.group.position.distanceTo(item.mesh.position) < 0.9) {
      item.mesh.visible = false;
      item.collected    = true;
      score += 10;
      scoreEl.textContent = score;
    }
  });

  // Enemy collision → lose health
  level.enemies.forEach(enemy => {
    if (enemy.distanceTo(player.group.position) < 1.0 && health > 0) {
      health = Math.max(0, health - 1);
      healthEl.textContent = health;
      // Knockback player
      player.group.position.set(0, 0, 0);
    }
  });

  // Camera — lerp behind and above player
  _camTarget.copy(player.group.position).add(
    CAM_OFFSET.clone().applyEuler(new THREE.Euler(0, player.group.rotation.y, 0))
  );
  sceneManager.camera.position.lerp(_camTarget, 0.08);
  sceneManager.camera.lookAt(
    player.group.position.x,
    player.group.position.y + 1,
    player.group.position.z
  );

  renderer.render(sceneManager.scene, sceneManager.camera);
});

loop.start();
