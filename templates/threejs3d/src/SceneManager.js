// ---------------------------------------------------------------------------
// SceneManager.js
// ---------------------------------------------------------------------------
import * as THREE from 'three';

export class SceneManager {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);
    this.scene.fog = new THREE.Fog(0x1a1a2e, 30, 80);

    this.camera = new THREE.PerspectiveCamera(
      60, window.innerWidth / window.innerHeight, 0.1, 200
    );
    this.camera.position.set(0, 6, 12);

    this._setupLights();

    // Debug helpers (comment out for production)
    // this.scene.add(new THREE.AxesHelper(5));
    // this.scene.add(new THREE.GridHelper(40, 40, 0x444444, 0x222222));

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  }

  _setupLights() {
    // Ambient — soft fill
    const ambient = new THREE.AmbientLight(0x404060, 1.2);
    this.scene.add(ambient);

    // Directional — sun
    const sun = new THREE.DirectionalLight(0xfff5e0, 2.0);
    sun.position.set(20, 30, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near   = 0.5;
    sun.shadow.camera.far    = 100;
    sun.shadow.camera.left   = -30;
    sun.shadow.camera.right  = 30;
    sun.shadow.camera.top    = 30;
    sun.shadow.camera.bottom = -30;
    this.scene.add(sun);

    // Hemisphere — sky/ground bounce
    this.scene.add(new THREE.HemisphereLight(0x4488aa, 0x442200, 0.5));
  }
}
