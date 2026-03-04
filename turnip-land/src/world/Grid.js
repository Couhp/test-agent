// ---------------------------------------------------------------------------
// Grid.js - 2D Grid System for Turnip Land
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { GRID_WIDTH, GRID_HEIGHT, TILE_SIZE, COLORS } from '../constants.js';

const PAD = TILE_SIZE * 7;   // decoration area outside the farm

export class Grid {
  constructor(scene) {
    this.scene  = scene;
    this.width  = GRID_WIDTH;
    this.height = GRID_HEIGHT;

    // Occupancy: null = empty, buildingId string = occupied
    this.occupancy = Array(this.height).fill(null)
      .map(() => Array(this.width).fill(null));

    this._drawMeadow();   // replaced by world_bg image when available
    // Only draw procedural decorations when not using the AI background
    this._hasAIBg = this.scene.textures.exists('world_bg');
    if (!this._hasAIBg) {
      this._drawForestTrees();
      this._drawPathAndFence();
    }
    this._drawFarmGrid();
    this._drawGridLines();
  }

  // Simple deterministic pseudo-random (LCG)
  _rnd(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // ---------------------------------------------------------------------------
  // Layer -4: outer meadow — uses AI-generated world_bg image if available,
  //           otherwise falls back to procedural Phaser graphics.
  // ---------------------------------------------------------------------------
  _drawMeadow() {
    const W = GRID_WIDTH  * TILE_SIZE;
    const H = GRID_HEIGHT * TILE_SIZE;

    if (this.scene.textures.exists('world_bg')) {
      // The AI background covers the full world area (farm + PAD on all sides)
      const totalW = W + PAD * 2;
      const totalH = H + PAD * 2;
      this.scene.add.image(-PAD + totalW / 2, -PAD + totalH / 2, 'world_bg')
        .setDisplaySize(totalW, totalH)
        .setDepth(-4);
      return;
    }
    const gfx = this.scene.add.graphics().setDepth(-4);

    // Base meadow
    gfx.fillStyle(0x3d7a2a, 1);
    gfx.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);

    // Subtle grass variation patches
    const pColors = [0x448230, 0x347020, 0x4a8e35, 0x2e6018];
    for (let i = 0; i < 120; i++) {
      const cx = -PAD + this._rnd(i * 3 + 0) * (W + PAD * 2);
      const cy = -PAD + this._rnd(i * 3 + 1) * (H + PAD * 2);
      // Skip inside farmed area
      if (cx > -4 && cx < W + 4 && cy > -4 && cy < H + 4) continue;
      const r = this._rnd(i * 3 + 2);
      gfx.fillStyle(pColors[i % pColors.length], 0.35 + r * 0.25);
      gfx.fillEllipse(cx, cy, 40 + r * 50, 22 + r * 28);
    }

    // Tiny flower dots scattered in meadow
    const flowerColors = [0xFFEB3B, 0xFFFFFF, 0xFF8FAB, 0xE1BEE7, 0xB2EBF2];
    for (let i = 0; i < 200; i++) {
      const fx = -PAD + this._rnd(i * 7 + 10) * (W + PAD * 2);
      const fy = -PAD + this._rnd(i * 7 + 11) * (H + PAD * 2);
      // Skip inside farmed area and close borders
      if (fx > -TILE_SIZE && fx < W + TILE_SIZE && fy > -TILE_SIZE && fy < H + TILE_SIZE) continue;
      gfx.fillStyle(flowerColors[i % flowerColors.length], 0.8);
      gfx.fillCircle(fx, fy, 2 + this._rnd(i * 7 + 12) * 2);
    }
  }

  // ---------------------------------------------------------------------------
  // Layer -3: forest trees around the perimeter
  // ---------------------------------------------------------------------------
  _drawForestTrees() {
    const W = GRID_WIDTH  * TILE_SIZE;
    const H = GRID_HEIGHT * TILE_SIZE;
    const trunks  = this.scene.add.graphics().setDepth(-3);
    const canopy2 = this.scene.add.graphics().setDepth(-2);
    const canopy1 = this.scene.add.graphics().setDepth(-2);

    // Generate tree positions in border regions only
    for (let i = 0; i < 90; i++) {
      const angle = this._rnd(i * 5 + 0) * Math.PI * 2;
      const dist  = PAD * 0.22 + this._rnd(i * 5 + 1) * PAD * 0.72;
      let tx, ty;

      // Place trees in one of the 4 border bands
      const band = i % 4;
      if (band === 0) { tx = -TILE_SIZE * 1.5 - dist * this._rnd(i+2) * 2.5; ty = -PAD + this._rnd(i * 5 + 3) * (H + PAD * 2); }
      else if (band === 1) { tx = W + TILE_SIZE * 1.5 + dist * this._rnd(i+2) * 2.5; ty = -PAD + this._rnd(i * 5 + 3) * (H + PAD * 2); }
      else if (band === 2) { ty = -TILE_SIZE * 1.5 - dist * this._rnd(i+2) * 2;  tx = -PAD + this._rnd(i * 5 + 3) * (W + PAD * 2); }
      else                 { ty = H + TILE_SIZE * 1.5 + dist * this._rnd(i+2) * 2; tx = -PAD + this._rnd(i * 5 + 3) * (W + PAD * 2); }

      // Clamp to world area
      tx = Phaser.Math.Clamp(tx, -PAD + 6, W + PAD - 6);
      ty = Phaser.Math.Clamp(ty, -PAD + 6, H + PAD - 6);

      const scale  = 0.7 + this._rnd(i * 5 + 4) * 0.7;
      const r      = Math.round(14 * scale);
      const trunkH = Math.round(14 * scale);
      const trunkW = Math.round(6  * scale);

      // Shadow
      canopy2.fillStyle(0x1a3d0e, 0.3);
      canopy2.fillEllipse(tx + 4, ty + 4, r * 2.2, r * 1.4);

      // Outer canopy (darker)
      canopy2.fillStyle(0x2e6b1a, 1);
      canopy2.fillCircle(tx, ty - trunkH * 0.4, r);

      // Inner canopy highlight (lighter)
      canopy1.fillStyle(0x4a9030, 1);
      canopy1.fillCircle(tx - r * 0.15, ty - trunkH * 0.55, r * 0.7);

      // Trunk
      trunks.fillStyle(0x5D3A1A, 1);
      trunks.fillRect(tx - trunkW / 2, ty - trunkH * 0.1, trunkW, trunkH);
    }
  }

  // ---------------------------------------------------------------------------
  // Layer -1: dirt path border + wooden fence
  // ---------------------------------------------------------------------------
  _drawPathAndFence() {
    const W = GRID_WIDTH  * TILE_SIZE;
    const H = GRID_HEIGHT * TILE_SIZE;
    const pathW = Math.round(TILE_SIZE * 1.4);

    const path = this.scene.add.graphics().setDepth(-1);

    // Dirt path strip (4 sides)
    path.fillStyle(0x7a5c1e, 1);
    path.fillRect(-pathW, -pathW, W + pathW * 2, pathW);  // top
    path.fillRect(-pathW, H,      W + pathW * 2, pathW);  // bottom
    path.fillRect(-pathW, 0,      pathW,          H);      // left
    path.fillRect(W,      0,      pathW,          H);      // right

    // Lighter dirt texture overlay
    path.fillStyle(0x9e7a2a, 0.3);
    for (let i = 0; i < 60; i++) {
      const sx = -pathW + this._rnd(i * 4 + 0) * (W + pathW * 2);
      const sy = -pathW + this._rnd(i * 4 + 1) * (H + pathW * 2);
      // Only draw in the path band, not inside farm
      if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
      path.fillEllipse(sx, sy, 10 + this._rnd(i * 4 + 2) * 16, 5 + this._rnd(i * 4 + 3) * 8);
    }

    // ---- Wooden fence ----
    const fence  = this.scene.add.graphics().setDepth(-1);
    const postW  = 6;
    const postH  = 18;
    const railH  = 3;
    const step   = TILE_SIZE;  // one post per tile
    const fenceInset = Math.round(pathW * 0.15);  // fence sits on inner edge of path

    // Draw fence rail + posts helper
    const drawFenceH = (x1, x2, y) => {
      fence.fillStyle(0x8B6340, 1);
      fence.fillRect(x1, y - railH * 2.5, x2 - x1, railH);  // top rail
      fence.fillRect(x1, y - railH * 0.5, x2 - x1, railH);  // bottom rail
      fence.fillStyle(0x6B4820, 1);
      for (let px = x1; px <= x2; px += step) {
        fence.fillRect(px - postW / 2, y - postH * 0.6, postW, postH);
      }
    };
    const drawFenceV = (y1, y2, x) => {
      fence.fillStyle(0x8B6340, 1);
      fence.fillRect(x - railH * 2.5, y1, railH, y2 - y1);   // left rail
      fence.fillRect(x - railH * 0.5, y1, railH, y2 - y1);   // right rail
      fence.fillStyle(0x6B4820, 1);
      for (let py = y1; py <= y2; py += step) {
        fence.fillRect(x - postW * 0.6, py - postW / 2, postH, postW);
      }
    };

    // Gate opening on bottom edge (centered, 3 tiles wide)
    const gateLeft  = Math.floor(GRID_WIDTH / 2 - 1) * TILE_SIZE;
    const gateRight = Math.floor(GRID_WIDTH / 2 + 2) * TILE_SIZE;
    const fenceY0   = -fenceInset;
    const fenceYH   = H + fenceInset;

    drawFenceH(-pathW + 4, W + pathW - 4, fenceY0);                         // top
    drawFenceH(-pathW + 4, gateLeft,       fenceYH);                         // bottom-left
    drawFenceH(gateRight,  W + pathW - 4,  fenceYH);                         // bottom-right
    drawFenceV(-pathW + 4, H + pathW - 4,  -fenceInset);                     // left
    drawFenceV(-pathW + 4, H + pathW - 4,   W + fenceInset);                 // right

    // Gate posts (tall)
    fence.fillStyle(0x5D3A10, 1);
    fence.fillRect(gateLeft  - postW, fenceYH - postH * 1.4, postW * 2, postH * 1.8);
    fence.fillRect(gateRight - postW, fenceYH - postH * 1.4, postW * 2, postH * 1.8);

    // Dirt track through gate
    path.fillStyle(0x6b4e16, 0.6);
    path.fillRect(gateLeft, H, gateRight - gateLeft, pathW);
  }

  // ---------------------------------------------------------------------------
  // Layer 0: farm soil (checkerboard)
  // ---------------------------------------------------------------------------
  _drawFarmGrid() {
    this._farmGrid = this.scene.add.graphics().setDepth(0);
    // Hide checkerboard in normal mode when AI background supplies the farm art
    this._farmGrid.setVisible(!this._hasAIBg);
    for (let gy = 0; gy < this.height; gy++) {
      for (let gx = 0; gx < this.width; gx++) {
        const color = (gx + gy) % 2 === 0 ? COLORS.ground : COLORS.groundAlt;
        this._farmGrid.fillStyle(color, 1);
        this._farmGrid.fillRect(gx * TILE_SIZE, gy * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Layer 1: subtle grid lines
  // ---------------------------------------------------------------------------
  _drawGridLines() {
    this._gridLines = this.scene.add.graphics().setDepth(1).setVisible(false);
    this._gridLines.lineStyle(1, COLORS.gridLine, 0.4);
    for (let x = 0; x <= this.width; x++) {
      this._gridLines.lineBetween(x * TILE_SIZE, 0, x * TILE_SIZE, this.height * TILE_SIZE);
    }
    for (let y = 0; y <= this.height; y++) {
      this._gridLines.lineBetween(0, y * TILE_SIZE, this.width * TILE_SIZE, y * TILE_SIZE);
    }
  }

  showGrid() {
    this._farmGrid.setVisible(true);
    this._gridLines.setVisible(true);
  }

  hideGrid() {
    this._gridLines.setVisible(false);
    // Only hide the checkerboard when the AI bg supplies the farm background
    if (this._hasAIBg) this._farmGrid.setVisible(false);
  }

  worldToGrid(worldX, worldY) {
    return {
      x: Math.floor(worldX / TILE_SIZE),
      z: Math.floor(worldY / TILE_SIZE),
    };
  }

  gridToWorldTopLeft(gx, gz) {
    return { x: gx * TILE_SIZE, y: gz * TILE_SIZE };
  }

  canPlace(gridX, gridZ, sizeX, sizeZ) {
    if (gridX < 0 || gridZ < 0) return false;
    if (gridX + sizeX > this.width)  return false;
    if (gridZ + sizeZ > this.height) return false;
    for (let x = gridX; x < gridX + sizeX; x++) {
      for (let z = gridZ; z < gridZ + sizeZ; z++) {
        if (this.occupancy[z][x] !== null) return false;
      }
    }
    return true;
  }

  occupy(gridX, gridZ, sizeX, sizeZ, buildingId) {
    for (let x = gridX; x < gridX + sizeX; x++) {
      for (let z = gridZ; z < gridZ + sizeZ; z++) {
        this.occupancy[z][x] = buildingId;
      }
    }
  }

  vacate(gridX, gridZ, sizeX, sizeZ) {
    for (let x = gridX; x < gridX + sizeX; x++) {
      for (let z = gridZ; z < gridZ + sizeZ; z++) {
        this.occupancy[z][x] = null;
      }
    }
  }

  getBuildingAt(gridX, gridZ) {
    if (gridX < 0 || gridZ < 0 || gridX >= this.width || gridZ >= this.height) return null;
    return this.occupancy[gridZ][gridX];
  }

  getCenter() {
    return {
      x: (this.width  * TILE_SIZE) / 2,
      y: (this.height * TILE_SIZE) / 2,
    };
  }
}
