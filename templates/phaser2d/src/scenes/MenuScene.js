// ---------------------------------------------------------------------------
// MenuScene.js
// ---------------------------------------------------------------------------
export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.scale;

    this.add.image(width / 2, height / 2, 'bg').setAlpha(0.5);

    this.add.text(width / 2, height / 2 - 80, 'MY GAME', {
      font: 'bold 48px monospace',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5);

    const startBtn = this.add.text(width / 2, height / 2 + 20, '► START GAME', {
      font: '26px monospace',
      fill: '#4CAF50',
      backgroundColor: '#1a1a2e',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startBtn.on('pointerover',  () => startBtn.setStyle({ fill: '#81C784' }));
    startBtn.on('pointerout',   () => startBtn.setStyle({ fill: '#4CAF50' }));
    startBtn.on('pointerdown',  () => this.scene.start('GameScene'));

    this.add.text(width / 2, height - 20, 'Arrow keys / WASD to move  •  Space to jump', {
      font: '13px monospace', fill: '#888888'
    }).setOrigin(0.5);
  }
}
