// ---------------------------------------------------------------------------
// Collectible.js (Phaser 2D)
// ---------------------------------------------------------------------------
export default class Collectible extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, key = 'collectible') {
    super(scene, x, y, key);
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // static body

    // Gentle bob animation via tween
    scene.tweens.add({
      targets: this,
      y: y - 6,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }
}
