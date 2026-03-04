// ---------------------------------------------------------------------------
// Renderer.js
// ---------------------------------------------------------------------------
import * as THREE from 'three';

export class Renderer {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    document.body.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => this._onResize());
  }

  get domElement() { return this.renderer.domElement; }

  render(scene, camera) { this.renderer.render(scene, camera); }

  _onResize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
