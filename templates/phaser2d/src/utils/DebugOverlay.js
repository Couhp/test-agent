// ---------------------------------------------------------------------------
// DebugOverlay.js  (Phaser 2D)
// Toggle with backtick (`) key.
// Usage:
//   In GameScene.create():   this.debug = new DebugOverlay(this);
//   In any update():         this.scene.get('GameScene').debug.set('key', value);
//   Or pass the overlay ref: debug.set('pos', `${~~x},${~~y}`);
// ---------------------------------------------------------------------------
export default class DebugOverlay {
  /**
   * @param {Phaser.Scene} scene
   * @param {{ x?: number, y?: number, width?: number }} [opts]
   */
  constructor(scene, opts = {}) {
    this.scene   = scene;
    this.visible = false;

    const panelX = opts.x ?? 4;
    const panelY = opts.y ?? 4;
    const panelW = opts.width ?? 230;

    this._panelX = panelX;
    this._lines  = new Map(); // key → { text: Phaser.GameObjects.Text, index: number }

    // Background panel
    this._panel = scene.add
      .rectangle(panelX, panelY, panelW, 28, 0x000000, 0.7)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(200)
      .setVisible(false);

    // Header label
    this._header = scene.add
      .text(panelX + 6, panelY + 4, '[ DEBUG ]  (` to hide)', {
        font: '11px monospace',
        fill: '#888888',
      })
      .setScrollFactor(0)
      .setDepth(201)
      .setVisible(false);

    // Toggle key: backtick
    scene.input.keyboard.on('keydown-BACKTICK', () => this.toggle());
  }

  // -------------------------------------------------------------------------
  /** Set or update a debug value by key. */
  set(key, value) {
    if (!this._lines.has(key)) {
      const index = this._lines.size;
      const y = this._panelY() + 22 + index * 18;
      const text = this.scene.add
        .text(this._panelX + 6, y, '', {
          font: '12px monospace',
          fill: '#00ff88',
        })
        .setScrollFactor(0)
        .setDepth(201)
        .setVisible(this.visible);

      this._lines.set(key, { text, index });
      this._resizePanel();
    }

    const formatted = value === null || value === undefined
      ? 'null'
      : typeof value === 'number'
        ? (Number.isInteger(value) ? value : value.toFixed(3))
        : String(value);

    this._lines.get(key).text.setText(`${key}: ${formatted}`);
  }

  /** Remove a key from the overlay. */
  remove(key) {
    const entry = this._lines.get(key);
    if (entry) {
      entry.text.destroy();
      this._lines.delete(key);
      // Re-index remaining items
      let i = 0;
      this._lines.forEach(e => {
        e.index = i;
        e.text.setY(this._panelY() + 22 + i * 18);
        i++;
      });
      this._resizePanel();
    }
  }

  /** Show or hide the overlay. */
  toggle() {
    this.visible = !this.visible;
    this._panel.setVisible(this.visible);
    this._header.setVisible(this.visible);
    this._lines.forEach(e => e.text.setVisible(this.visible));
  }

  show() { if (!this.visible) this.toggle(); }
  hide() { if (this.visible)  this.toggle(); }

  // -------------------------------------------------------------------------
  _panelY() { return this._panel.y; }

  _resizePanel() {
    const lineCount = this._lines.size;
    this._panel.height = 28 + lineCount * 18;
    this._panel.width  = 230;
  }
}
