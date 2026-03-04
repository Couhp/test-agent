// ---------------------------------------------------------------------------
// GameScene.js — Main gameplay scene
// ---------------------------------------------------------------------------
import Player from '../objects/Player.js';
import Enemy  from '../objects/Enemy.js';

const SCORE_PER_COIN  = 10;
const STARTING_HEALTH = 3;

export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  // -------------------------------------------------------------------------
  init() {
    this.registry.set('score',  0);
    this.registry.set('health', STARTING_HEALTH);
  }

  // -------------------------------------------------------------------------
  create() {
    const { width, height } = this.scale;
    this.worldWidth = width * 3;

    // Background
    this.add.image(0, 0, 'bg').setOrigin(0, 0).setScrollFactor(0.2); // parallax

    // ---- Platforms (static physics group) ----------------------------------
    this.platforms = this.physics.add.staticGroup();

    // Ground
    const ground = this.platforms.create(this.worldWidth / 2, height - 8, 'platform');
    ground.setDisplaySize(this.worldWidth, 16).refreshBody();

    // Floating platforms
    const platformData = [
      { x: 200, y: 380 }, { x: 500, y: 300 }, { x: 800, y: 240 },
      { x: 1100, y: 320 }, { x: 1400, y: 200 }, { x: 1700, y: 280 },
      { x: 2000, y: 350 }, { x: 2300, y: 260 }, { x: 2600, y: 180 },
    ];
    platformData.forEach(({ x, y }) => {
      this.platforms.create(x, y, 'platform').setDisplaySize(160, 20).refreshBody();
    });

    // ---- Collectibles ------------------------------------------------------
    this.coins = this.physics.add.staticGroup();
    [300, 600, 900, 1200, 1500, 1800, 2100, 2400].forEach((x, i) => {
      const y = (i % 2 === 0) ? 260 : 310;
      this.coins.create(x, y, 'collectible').setScale(0.8).refreshBody();
    });

    // ---- Player -----------------------------------------------------------
    this.player = new Player(this, 100, height - 60);

    // ---- Enemies ----------------------------------------------------------
    this.enemies = this.add.group();
    [400, 900, 1400, 1900, 2400].forEach(x => {
      this.enemies.add(new Enemy(this, x, height - 80, this.platforms));
    });

    // ---- Colliders --------------------------------------------------------
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies.getChildren(), this.platforms);

    this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
    this.physics.add.overlap(
      this.player,
      this.enemies.getChildren(),
      this.hitEnemy, null, this
    );

    // ---- Camera -----------------------------------------------------------
    this.cameras.main.setBounds(0, 0, this.worldWidth, height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    // ---- World bounds for physics -----------------------------------------
    this.physics.world.setBounds(0, 0, this.worldWidth, height + 100);

    // ---- UI scene (runs on top) -------------------------------------------
    this.scene.launch('UIScene');

    // ---- Goal zone --------------------------------------------------------
    const goal = this.add.rectangle(this.worldWidth - 40, height - 60, 40, 80, 0xFFD700, 0.7);
    this.physics.add.existing(goal, true);
    this.physics.add.overlap(this.player, goal, this.reachGoal, null, this);
    this.add.text(this.worldWidth - 40, height - 110, 'GOAL', {
      font: '14px monospace', fill: '#FFD700'
    }).setOrigin(0.5);
  }

  // -------------------------------------------------------------------------
  update(_time, delta) {
    this.player.update(delta);
    this.enemies.getChildren().forEach(e => e.update(delta));

    // Fall off world → lose health
    if (this.player.y > this.physics.world.bounds.height) {
      this.loseHealth();
      this.player.setPosition(100, this.scale.height - 60);
      this.player.body.setVelocity(0, 0);
    }
  }

  // -------------------------------------------------------------------------
  collectCoin(_player, coin) {
    coin.destroy();
    this.registry.inc('score', SCORE_PER_COIN);
  }

  hitEnemy(_player, _enemy) {
    this.loseHealth();
  }

  loseHealth() {
    const health = this.registry.get('health') - 1;
    this.registry.set('health', health);
    this.cameras.main.shake(200, 0.015);
    if (health <= 0) {
      this.scene.stop('UIScene');
      this.scene.start('MenuScene');
    }
  }

  reachGoal() {
    this.scene.stop('UIScene');
    this.scene.start('MenuScene'); // replace with WinScene
  }
}
