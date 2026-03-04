// ---------------------------------------------------------------------------
// UIScene.js — Runs in parallel on top of GameScene
// ---------------------------------------------------------------------------
export default class UIScene extends Phaser.Scene {
  constructor() { super({ key: 'UIScene' }); }

  create() {
    this.scoreText  = this.add.text(12, 12, 'Score: 0',  { font: '18px monospace', fill: '#ffffff' });
    this.healthText = this.add.text(12, 36, 'Health: 3', { font: '18px monospace', fill: '#ff6b6b' });

    // Listen to registry changes from GameScene
    this.registry.events.on('changedata-score',  (_, val) => this.scoreText.setText(`Score: ${val}`));
    this.registry.events.on('changedata-health', (_, val) => this.healthText.setText(`Health: ${val}`));
  }
}
