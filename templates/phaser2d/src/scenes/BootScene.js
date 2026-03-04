// ---------------------------------------------------------------------------
// BootScene.js — First scene; shows a loading bar then starts PreloadScene
// ---------------------------------------------------------------------------
import { COLORS } from '../utils/PlaceholderAssets.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() {
    const { width, height } = this.scale;

    // Loading bar background
    const barBg = this.add.rectangle(width / 2, height / 2, 400, 24, 0x333333);
    const bar   = this.add.rectangle(width / 2 - 198, height / 2, 4, 20, 0x4CAF50);
    bar.setOrigin(0, 0.5);

    this.add.text(width / 2, height / 2 - 30, 'Loading…', {
      font: '16px monospace', fill: '#ffffff'
    }).setOrigin(0.5);

    this.load.on('progress', (v) => { bar.width = 4 + v * 392; });
    this.load.on('complete', ()  => { this.scene.start('PreloadScene'); });

    // No real assets to load here — PreloadScene generates placeholders.
    // Add real asset loads here when ready:
    // this.load.image('logo', 'assets/images/logo.png');
  }
}
