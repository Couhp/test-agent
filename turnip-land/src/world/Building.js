// ---------------------------------------------------------------------------
// Building.js  2D Building entity for Turnip Land (Phaser 3)
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { BUILDING_TYPES, BUILDING_STACK_LIMIT, TILE_SIZE } from '../constants.js';

let buildingIdCounter = 0;

export class Building {
  constructor(type, gridX, gridZ, scene) {
    const config = BUILDING_TYPES[type];
    if (!config) throw new Error(`Unknown building type: ${type}`);

    this.id     = `building_${++buildingIdCounter}`;
    this.type   = type;
    this.config = config;
    this.gridX  = gridX;
    this.gridZ  = gridZ;
    this.scene  = scene;

    // Production state
    this.itemStack          = 0;
    this.lastProductionTime = Date.now();
    this.productionProgress = 0;

    this._createVisual();
  }

  // ---------------------------------------------------------------------------
  // Visual (Phaser Container)
  // ---------------------------------------------------------------------------

  _createVisual() {
    const w = this.config.sizeX * TILE_SIZE;
    const h = this.config.sizeZ * TILE_SIZE;
    const px = this.gridX * TILE_SIZE;
    const py = this.gridZ * TILE_SIZE;

    // Background graphics
    const bg = this.scene.add.graphics();
    bg.fillStyle(this.config.color, 1);
    bg.fillRoundedRect(2, 2, w - 4, h - 4, 4);
    bg.lineStyle(2, 0xffffff, 0.3);
    bg.strokeRoundedRect(2, 2, w - 4, h - 4, 4);

    const children = [bg];

    // Thumbnail image (if loaded)
    const thumbKey = `thumb_${this.config.id}`;
    if (this.scene.textures.exists(thumbKey)) {
      const img = this.scene.add.image(w / 2, h / 2, thumbKey)
        .setDisplaySize(w - 8, h - 8)
        .setOrigin(0.5, 0.5);
      children.push(img);
    } else {
      // Fallback: name label
      const fontSize = Math.max(9, Math.min(14, (w / this.config.name.length) * 1.4));
      const label = this.scene.add.text(w / 2, h / 2, this.config.name, {
        fontSize: `${Math.floor(fontSize)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
        wordWrap: { width: w - 6 },
        align: 'center',
      }).setOrigin(0.5, 0.5);
      children.push(label);
    }

    // Item count badge (top-right)
    this._badgeBg = this.scene.add.graphics();
    this._badgeText = this.scene.add.text(w - 5, 5, '', {
      fontSize: '11px', color: '#ffffff', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(1, 0);
    children.push(this._badgeBg, this._badgeText);

    // Progress bar (bottom of building)
    this._progressBar = this.scene.add.graphics();
    children.push(this._progressBar);

    // Selection highlight outline
    this._highlight = this.scene.add.graphics();
    this._highlight.setVisible(false);
    children.push(this._highlight);

    // Assemble container (no interactivity on the container itself)
    this.container = this.scene.add.container(px, py, children);
    this.container.setDepth(2);

    // Separate Zone for hit-testing — centered on the building, full size.
    // Using a Zone avoids Phaser's container center-origin hit-area quirk.
    this._hitZone = this.scene.add.zone(px + w / 2, py + h / 2, w, h)
      .setDepth(3)
      .setInteractive();

    // Click handler — only fire on clean left-click (no drag)
    this._hitZone.on('pointerup', (ptr) => {
      if (!ptr.leftButtonReleased()) return;
      if (this.scene._dragActive) return;
      const dx = Math.abs(ptr.upX - ptr.downX);
      const dy = Math.abs(ptr.upY - ptr.downY);
      if (dx < 6 && dy < 6) {
        this.scene.onBuildingClick(this, ptr.upX, ptr.upY);
      }
    });

    this._updateBadge();
  }

  _updateBadge() {
    this._badgeBg.clear();
    if (this.config.produces && this.itemStack > 0) {
      const w = this.config.sizeX * TILE_SIZE;
      const color = this.itemStack >= BUILDING_STACK_LIMIT ? 0xF44336 : 0x4CAF50;
      this._badgeBg.fillStyle(color, 0.85);
      this._badgeBg.fillRoundedRect(w - 20, 3, 17, 14, 4);
      this._badgeText.setText(`${this.itemStack}`);
    } else {
      this._badgeText.setText('');
    }
    this._updateProgressBar();
  }

  _updateProgressBar() {
    this._progressBar.clear();
    if (!this.config.productionTime || this.itemStack >= BUILDING_STACK_LIMIT) return;
    const w = this.config.sizeX * TILE_SIZE;
    const h = this.config.sizeZ * TILE_SIZE;
    const barW = w - 8;
    const progress = Math.min(this.productionProgress, 1);
    // Track
    this._progressBar.fillStyle(0x000000, 0.4);
    this._progressBar.fillRoundedRect(4, h - 7, barW, 5, 2);
    // Fill
    if (progress > 0) {
      this._progressBar.fillStyle(0x8BC34A, 0.9);
      this._progressBar.fillRoundedRect(4, h - 7, barW * progress, 5, 2);
    }
  }

  // ---------------------------------------------------------------------------
  // Production (same logic as before)
  // ---------------------------------------------------------------------------

  update(delta, speedMultiplier = 1) {
    if (!this.config.produces || !this.config.productionTime) return false;

    if (this.itemStack >= BUILDING_STACK_LIMIT) {
      this.productionProgress = 0;
      this.lastProductionTime = Date.now();
      this._updateProgressBar();
      return false;
    }

    const now     = Date.now();
    const elapsed = (now - this.lastProductionTime) / 1000;
    const adjTime = this.config.productionTime * speedMultiplier;
    this.productionProgress = Math.min(elapsed / adjTime, 1);

    if (elapsed >= adjTime) {
      this.itemStack++;
      this.lastProductionTime = now;
      this.productionProgress = 0;
      this._updateBadge();
      return true;
    }

    this._updateProgressBar();
    return false;
  }

  calculateOfflineProduction(offlineSeconds, maxHours, speedMultiplier = 1) {
    if (!this.config.produces || !this.config.productionTime) return;
    const maxSeconds = maxHours * 3600;
    const capped     = Math.min(offlineSeconds, maxSeconds);
    const adjTime    = this.config.productionTime * speedMultiplier;
    const cycles     = Math.floor(capped / adjTime);
    const remainder  = capped % adjTime;
    this.itemStack = Math.min(this.itemStack + cycles, BUILDING_STACK_LIMIT);
    this.lastProductionTime = Date.now() - (remainder * 1000);
    this._updateBadge();
  }

  getTimeToNextProduction() {
    if (!this.config.productionTime) return null;
    const elapsed = (Date.now() - this.lastProductionTime) / 1000;
    return Math.max(0, this.config.productionTime - elapsed);
  }

  harvest() {
    const harvested = this.itemStack;
    this.itemStack = 0;
    this._updateBadge();
    return harvested;
  }

  setHighlighted(visible) {
    this._highlight.clear();
    this._highlight.setVisible(visible);
    if (visible) {
      const w = this.config.sizeX * TILE_SIZE;
      const h = this.config.sizeZ * TILE_SIZE;
      this._highlight.lineStyle(3, 0xFFEB3B, 1);
      this._highlight.strokeRoundedRect(1, 1, w - 2, h - 2, 4);
    }
  }

  destroy() {
    this._hitZone.destroy();
    this.container.destroy(true);
  }

  // ---------------------------------------------------------------------------
  // Serialisation
  // ---------------------------------------------------------------------------

  serialize() {
    return {
      id: this.id,
      type: this.type,
      gridX: this.gridX,
      gridZ: this.gridZ,
      itemStack: this.itemStack,
      lastProductionTime: this.lastProductionTime,
    };
  }

  static fromSaveData(data, scene) {
    const b = new Building(data.type, data.gridX, data.gridZ, scene);
    b.id                  = data.id;
    b.itemStack           = data.itemStack || 0;
    b.lastProductionTime  = data.lastProductionTime || Date.now();
    b._updateBadge();
    return b;
  }
}
