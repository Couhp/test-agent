// ---------------------------------------------------------------------------
// Player.js (Phaser 2D)
// ---------------------------------------------------------------------------
const SPEED       = 220;
const JUMP_VEL    = -520;
const COYOTE_MS   = 100;   // ms after leaving a platform where jump still works
const JUMP_BUFFER = 120;   // ms to buffer a jump press before landing

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.body.setGravityY(200);

    this._coyoteTimer  = 0;
    this._jumpBuffer   = 0;

    // Input
    this._keys = scene.input.keyboard.addKeys({
      up:    Phaser.Input.Keyboard.KeyCodes.UP,
      down:  Phaser.Input.Keyboard.KeyCodes.DOWN,
      left:  Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w:     Phaser.Input.Keyboard.KeyCodes.W,
      a:     Phaser.Input.Keyboard.KeyCodes.A,
      s:     Phaser.Input.Keyboard.KeyCodes.S,
      d:     Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
    });
  }

  update(delta) {
    const { left, right, up, w, a, d, space } = this._keys;
    const onGround = this.body.blocked.down;

    // Coyote time
    if (onGround) {
      this._coyoteTimer = COYOTE_MS;
    } else {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - delta);
    }

    // Jump buffer
    if (Phaser.Input.Keyboard.JustDown(up) || Phaser.Input.Keyboard.JustDown(w) ||
        Phaser.Input.Keyboard.JustDown(space)) {
      this._jumpBuffer = JUMP_BUFFER;
    } else {
      this._jumpBuffer = Math.max(0, this._jumpBuffer - delta);
    }

    // Horizontal movement
    const goLeft  = left.isDown  || a.isDown;
    const goRight = right.isDown || d.isDown;

    if (goLeft) {
      this.setVelocityX(-SPEED);
      this.setFlipX(true);
    } else if (goRight) {
      this.setVelocityX(SPEED);
      this.setFlipX(false);
    } else {
      this.setVelocityX(0);
    }

    // Jump
    if (this._jumpBuffer > 0 && this._coyoteTimer > 0) {
      this.setVelocityY(JUMP_VEL);
      this._coyoteTimer  = 0;
      this._jumpBuffer   = 0;
    }
  }
}
