// ---------------------------------------------------------------------------
// PreloadScene.js — Generates all placeholder textures then transitions
// ---------------------------------------------------------------------------
import {
  generatePlaceholderSprite,
  generatePlaceholderSpritesheet,
  COLORS
} from '../utils/PlaceholderAssets.js';

export default class PreloadScene extends Phaser.Scene {
  constructor() { super({ key: 'PreloadScene' }); }

  create() {
    // --- Placeholders (replace with real loads in BootScene when ready) ---
    generatePlaceholderSprite(this, 'player',      40, 56, COLORS.player,      'PLAYER');
    generatePlaceholderSprite(this, 'enemy',       40, 56, COLORS.enemy,       'ENEMY');
    generatePlaceholderSprite(this, 'platform',   128, 24, COLORS.platform,    'PLATFORM');
    generatePlaceholderSprite(this, 'tile-ground', 32, 32, COLORS.platform,    'TILE');
    generatePlaceholderSprite(this, 'collectible', 24, 24, COLORS.collectible, 'COIN');
    generatePlaceholderSprite(this, 'bg',         960,540, COLORS.background,  'BACKGROUND');

    generatePlaceholderSpritesheet(this, 'player-run', 40, 56, 6, COLORS.player);

    this.scene.start('MenuScene');
  }
}
