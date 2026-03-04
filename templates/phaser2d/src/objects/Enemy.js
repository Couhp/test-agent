// ---------------------------------------------------------------------------
// Enemy.js (Phaser 2D) — Simple patrol enemy
// ---------------------------------------------------------------------------
const PATROL_SPEED = 80;
const PATROL_DIST  = 120;

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, platforms) {
    super(scene, x, y, 'enemy');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this._startX    = x;
    this._direction = 1;

    scene.physics.add.collider(this, platforms);
  }

  update(_delta) {
    this.setVelocityX(PATROL_SPEED * this._direction);

    if (this.x > this._startX + PATROL_DIST) {
      this._direction = -1;
      this.setFlipX(true);
    } else if (this.x < this._startX - PATROL_DIST) {
      this._direction = 1;
      this.setFlipX(false);
    }
  }
}
