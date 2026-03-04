// ---------------------------------------------------------------------------
// PlaceholderGeometry.js  (Three.js 3D)
// Procedural placeholder meshes so the game runs with no external 3D assets.
// Replace with GLTFLoader calls once real models are ready.
// ---------------------------------------------------------------------------

import * as THREE from 'three';

// Palette
export const COLORS = {
  player:      0x4CAF50,
  enemy:       0xF44336,
  platform:    0x2196F3,
  collectible: 0xFFC107,
  background:  0x37474F,
  ui:          0x7E57C2,
};

/**
 * Create a canvas texture with a label — used to mark placeholder meshes.
 */
function makeLabelTexture(label, bgColor) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Background
  const c = new THREE.Color(bgColor);
  ctx.fillStyle = `rgb(${~~(c.r*255)},${~~(c.g*255)},${~~(c.b*255)})`;
  ctx.fillRect(0, 0, size, size);

  // Border
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  // Diagonal cross
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0,0);    ctx.lineTo(size,size); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(size,0); ctx.lineTo(0,size);    ctx.stroke();

  // Label
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size / 2, size / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.name = label;
  return tex;
}

/**
 * Build a MeshLambertMaterial with a label texture.
 */
function placeholderMaterial(label, color) {
  return new THREE.MeshLambertMaterial({
    map: makeLabelTexture(label, color)
  });
}

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

/** Box placeholder (characters, crates, walls) */
export function createBox(w = 1, h = 1, d = 1, color = COLORS.platform, label = 'BOX') {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = placeholderMaterial(label, color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Sphere placeholder (collectibles, projectiles) */
export function createSphere(r = 0.5, color = COLORS.collectible, label = 'SPHERE') {
  const geo = new THREE.SphereGeometry(r, 16, 12);
  const mat = placeholderMaterial(label, color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/** Capsule-like player: box body + sphere head stacked in a Group */
export function createPlayerPlaceholder() {
  const group = new THREE.Group();
  group.name = 'Player';

  const body = createBox(0.6, 1.2, 0.4, COLORS.player, 'PLAYER');
  body.position.y = 0.6;
  group.add(body);

  const head = createSphere(0.28, COLORS.player, '');
  head.position.y = 1.5;
  group.add(head);

  return group;
}

/** Enemy: box with different color */
export function createEnemyPlaceholder(label = 'ENEMY') {
  const group = new THREE.Group();
  group.name = label;

  const body = createBox(0.7, 1.0, 0.5, COLORS.enemy, label);
  body.position.y = 0.5;
  group.add(body);

  return group;
}

/** Flat ground plane */
export function createGround(w = 40, d = 40) {
  const geo = new THREE.PlaneGeometry(w, d, 8, 8);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#546E7A';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 32); ctx.lineTo(256, i * 32); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(w / 4, d / 4);

  const mat = new THREE.MeshLambertMaterial({ map: tex });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.name = 'Ground';
  return mesh;
}

/** Platform (raised box) */
export function createPlatform(w = 4, h = 0.4, d = 2) {
  return createBox(w, h, d, COLORS.platform, 'PLATFORM');
}

/** Collectible spinning coin-like object */
export function createCollectible(label = 'ITEM') {
  const geo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16);
  const mat = placeholderMaterial(label, COLORS.collectible);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.name = label;
  return mesh;
}
