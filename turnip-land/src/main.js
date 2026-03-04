// ---------------------------------------------------------------------------
// main.js  Turnip Land 2D Entry Point (Phaser 3)
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { UIScene }   from './scenes/UIScene.js';

const config = {
  type: Phaser.AUTO,
  backgroundColor: '#3d7a2a',  // matches outer meadow color
  parent: 'game-container',
  scene: [GameScene, UIScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NONE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
};

const game = new Phaser.Game(config);
window.game = game;

// Surface any unhandled errors visibly
window.addEventListener('error', e => {
  document.body.insertAdjacentHTML('beforeend',
    `<div style="position:fixed;top:0;left:0;right:0;background:#f44336;color:#fff;padding:12px;font-family:monospace;z-index:9999;font-size:13px;word-break:break-all">
      <b>JS Error:</b> ${e.message}<br><small>${e.filename}:${e.lineno}</small>
    </div>`
  );
});
window.addEventListener('unhandledrejection', e => {
  document.body.insertAdjacentHTML('beforeend',
    `<div style="position:fixed;top:40px;left:0;right:0;background:#e65100;color:#fff;padding:12px;font-family:monospace;z-index:9999;font-size:13px;word-break:break-all">
      <b>Unhandled Promise:</b> ${e.reason}
    </div>`
  );
});
