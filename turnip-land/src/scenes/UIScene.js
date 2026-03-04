// ---------------------------------------------------------------------------
// UIScene.js — Canvas-based popup UI for Turnip Land
//
// Runs in parallel with GameScene. Renders all interactive popups directly on
// the Phaser canvas — no raw HTML overlays.
//
// Popups:
//   • Phase banner  — top bar shown during Build / Move phases
//   • Building popup — info + actions when clicking a building
//   • Order popup    — Bird House order board
//
// Event blocking: an invisible full-screen Rectangle with setInteractive()
// sits behind every open popup so pointer events cannot fall through to the
// game world beneath it.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { ITEMS, MAX_INVENTORY } from '../constants.js';

// Depth layers (UIScene has its own depth space)
const D_BLOCKER = 100;
const D_POPUP   = 110;
const D_BANNER  = 120;

// Building popup dimensions
const BP_W = 264;
const BP_H = 142;

// Order popup width (height is calculated dynamically)
const OP_W      = 374;
const OP_CARD_H = 80;
const OP_CARD_G = 6;
const OP_HDR    = 52;
const OP_FOOT   = 52;

export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
    this._activeBuilding = null;
    this._phaseOnBack    = null;
  }

  // ---------------------------------------------------------------------------
  // Preload — load assets needed only by the UI layer
  // ---------------------------------------------------------------------------
  preload() {
    this.load.image('ui_popup_panel', '/images/ui_popup_panel.png');
    this.load.image('ui_confirm_btn',  '/images/ui_confirm_btn.png');
    // Legacy assets kept as fallbacks
    this.load.image('ui_wood_panel', '/images/bird_house_popup_bg.png');
    this.load.image('ui_wood_btn',   '/images/bird_house_fulfill_btn.png');
  }

  // ---------------------------------------------------------------------------
  // Create
  // ---------------------------------------------------------------------------
  create() {
    const { width: W, height: H } = this.scale;

    // Full-screen event blocker — visible only when a popup is open.
    // It swallows all pointer events so they cannot reach GameScene.
    this._blocker = this.add.rectangle(W / 2, H / 2, W * 4, H * 4, 0x000000, 0.38)
      .setDepth(D_BLOCKER)
      .setScrollFactor(0)
      .setInteractive()
      .setVisible(false);

    this.scale.on('resize', ({ width, height }) => {
      this._blocker.setPosition(width / 2, height / 2).setSize(width * 4, height * 4);
    });

    this._banner = this._mkBanner();
    this._bpop   = this._mkBuildingPopup();
    // Order popup is built lazily on first open (dynamic height)
    this._opop   = null;
  }

  // ---------------------------------------------------------------------------
  // Update — refresh building popup timer every frame
  // ---------------------------------------------------------------------------
  update() {
    if (this._bpop?.visible && this._activeBuilding) {
      this._bpTimerRefresh();
    }
  }

  // ===========================================================================
  // PUBLIC API
  // ===========================================================================

  /** Show the phase banner (Build / Move mode). onBack is called when ← Back is pressed. */
  showPhase(title, onBack) {
    this._phaseOnBack = onBack;
    this._bannerTitle.setText(title);
    this._banner.setVisible(true);
  }

  /** Hide the phase banner. */
  hidePhase() {
    this._banner.setVisible(false);
  }

  /** Open the building info popup near screen coords (sx, sy). */
  showBuildingPopup(building, sx, sy) {
    this._activeBuilding = building;
    this._bpRefresh();

    const { width: W, height: H } = this.scale;
    let px = sx + 20;
    let py = sy - 8;
    if (px + BP_W > W - 8) px = sx - BP_W - 8;
    if (py + BP_H > H - 8) py = H - BP_H - 8;
    if (py < 8) py = 8;

    this._bpop.setPosition(px, py).setVisible(true);
    this._blocker.setVisible(true);
    building.setHighlighted(true);
  }

  /** Close the building info popup. */
  hideBuildingPopup() {
    this._activeBuilding?.setHighlighted(false);
    this._activeBuilding = null;
    this._bpop?.setVisible(false);
    if (!this._opop?.visible) this._blocker.setVisible(false);
  }

  /** Open the Bird House order board popup (centered). */
  showOrderPopup() {
    this.hideBuildingPopup();
    // Rebuild content each open so item counts stay fresh
    if (!this._opop) {
      this._opop = this.add.container(0, 0)
        .setDepth(D_POPUP)
        .setScrollFactor(0)
        .setVisible(false);
    } else {
      this._opop.removeAll(true);
    }
    this._buildOrderContent(this._opop);
    const { width: W, height: H } = this.scale;
    this._opop.setPosition(W / 2, H / 2).setVisible(true);
    this._blocker.setVisible(true);
  }

  /** Close the order popup. */
  hideOrderPopup() {
    this._opop?.setVisible(false);
    this._blocker.setVisible(false);
  }

  // ===========================================================================
  // PHASE BANNER
  // ===========================================================================

  _mkBanner() {
    const self = this;
    const { width: W } = this.scale;
    const c = this.add.container(0, 0)
      .setDepth(D_BANNER)
      .setScrollFactor(0)
      .setVisible(false);

    // Background strip
    this._bannerBg = this.add.rectangle(0, 0, W, 44, 0x07070f, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x4CAF50, 1);
    c.add(this._bannerBg);

    // ← Back button
    const backBg = this.add.rectangle(8, 5, 90, 34, 0x232333, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    backBg.on('pointerover', () => backBg.setAlpha(0.7));
    backBg.on('pointerout',  () => backBg.setAlpha(1));
    backBg.on('pointerdown', () => self._phaseOnBack?.());
    const backLbl = this.add.text(8 + 45, 5 + 17, '← Back', {
      fontSize: '13px', fontStyle: 'bold', color: '#ffffff',
      fontFamily: 'Segoe UI, sans-serif',
    }).setOrigin(0.5, 0.5);
    c.add([backBg, backLbl]);

    // Title
    this._bannerTitle = this.add.text(W / 2, 22, '', {
      fontSize: '14px', fontStyle: 'bold', color: '#8BC34A',
      fontFamily: 'Segoe UI, sans-serif',
    }).setOrigin(0.5, 0.5);
    c.add(this._bannerTitle);

    // Hint
    this._bannerHint = this.add.text(W - 10, 22,
      'Left-click to place · Right-click to cancel', {
        fontSize: '11px', color: '#ffffff80',
        fontFamily: 'Segoe UI, sans-serif',
      }).setOrigin(1, 0.5);
    c.add(this._bannerHint);

    // Update on resize
    this.scale.on('resize', ({ width }) => {
      this._bannerBg.setSize(width, 44);
      this._bannerTitle.setX(width / 2);
      this._bannerHint.setX(width - 10);
    });

    return c;
  }

  // ===========================================================================
  // BUILDING POPUP
  // ===========================================================================

  _mkBuildingPopup() {
    const self = this;
    const c = this.add.container(0, 0)
      .setDepth(D_POPUP)
      .setScrollFactor(0)
      .setVisible(false);

    const W = BP_W, H = BP_H;

    // Background — vine panel if loaded, dark rect fallback
    if (this.textures.exists('ui_popup_panel')) {
      c.add(this.add.image(0, 0, 'ui_popup_panel')
        .setOrigin(0, 0)
        .setDisplaySize(W, H));
    } else {
      c.add(this.add.rectangle(0, 0, W, H, 0x0c0c1a, 0.96)
        .setOrigin(0, 0)
        .setStrokeStyle(1.5, 0x4CAF50, 0.85));
    }

    // Title
    this._bpTitle = this.add.text(W / 2, 11, '', {
      fontSize: '14px', fontStyle: 'bold', color: '#2d5a1b',
      fontFamily: 'Segoe UI, sans-serif',
    }).setOrigin(0.5, 0);
    c.add(this._bpTitle);

    // Info rows
    const lblS = { fontSize: '12px', color: '#5a4a32', fontFamily: 'Segoe UI, sans-serif' };
    const valS = { fontSize: '12px', color: '#1a1a1a', fontFamily: 'Segoe UI, sans-serif' };
    this._bpProduces = this._addRow(c, 40, 'Produces:', lblS, valS, W);
    this._bpItems    = this._addRow(c, 57, 'Items:',    lblS, valS, W);
    this._bpTimer    = this._addRow(c, 74, 'Next in:',  lblS, valS, W);

    // Separator
    c.add(this.add.rectangle(8, 96, W - 16, 1, 0x7a9a60, 0.6).setOrigin(0, 0));

    // Buttons — Harvest uses the green confirm style; Move/Demolish keep colour rects
    const harv = this._mkBtnParts(8,      104, 72, 28, 'Harvest',  0x4CAF50, '12px', 'ui_confirm_btn');
    const move = this._mkBtnParts(84,     104, 56, 28, 'Move',     0x1565C0);
    const deml = this._mkBtnParts(144,    104, 72, 28, 'Demolish', 0xc62828);
    const xBtn = this._mkBtnParts(W - 26, 3,   22, 22, '✕',       0x7a9a60, '11px');

    this._bpHarvestBg = harv.bg;
    this._bpMoveBg    = move.bg;
    this._bpMoveLbl   = move.lbl;

    c.add([harv.bg, harv.lbl, move.bg, move.lbl, deml.bg, deml.lbl, xBtn.bg, xBtn.lbl]);

    // Wire actions
    harv.bg.on('pointerdown', () => {
      if (!self._activeBuilding) return;
      self.scene.get('GameScene').harvestBuilding(self._activeBuilding);
      self._bpRefresh();
    });
    move.bg.on('pointerdown', () => {
      const b = self._activeBuilding;
      self.hideBuildingPopup();
      self.scene.get('GameScene').startMove(b);
    });
    deml.bg.on('pointerdown', () => {
      self.scene.get('GameScene').demolishBuilding(self._activeBuilding);
      self.hideBuildingPopup();
    });
    xBtn.bg.on('pointerdown', () => self.hideBuildingPopup());

    return c;
  }

  /** Add a label/value row to a container. Returns the value Text. */
  _addRow(container, y, label, lblStyle, valStyle, W) {
    container.add(this.add.text(10, y, label, lblStyle));
    const v = this.add.text(W - 10, y, '-', valStyle).setOrigin(1, 0);
    container.add(v);
    return v;
  }

  _bpRefresh() {
    const b = this._activeBuilding;
    if (!b) return;

    this._bpTitle.setText(b.config.name);

    if (b.config.isSpeedBoost) {
      this._bpProduces.setText('+10% Speed Boost');
      this._bpItems.setText('-');
      this._bpTimer.setText('-');
      this._bpHarvestBg.setAlpha(0.35).disableInteractive();
    } else {
      const pname = b.config.produces
        ? (ITEMS[b.config.produces]?.name ?? '-') : 'Nothing';
      this._bpProduces.setText(pname);
      this._bpTimerRefresh();
      this._bpHarvestBg.setInteractive({ useHandCursor: true });
    }

    // Hide Move for static buildings
    const showMove = !b.config.isStatic;
    this._bpMoveBg.setVisible(showMove);
    this._bpMoveLbl.setVisible(showMove);
  }

  _bpTimerRefresh() {
    const b = this._activeBuilding;
    if (!b || b.config.isSpeedBoost) return;
    const g = this.scene.get('GameScene');

    this._bpItems.setText(`${b.itemStack}/4`);

    if (!b.config.productionTime) {
      this._bpTimer.setText('-');
    } else if (b.itemStack >= 4) {
      this._bpTimer.setText('Full');
    } else {
      const mult  = g.buildingManager.getSpeedMultiplier();
      const total = b.config.productionTime * mult;
      const elap  = Math.min((Date.now() - b.lastProductionTime) / 1000, total);
      this._bpTimer.setText(`${Math.floor(elap)}s / ${Math.round(total)}s`);
    }

    const canHarvest = b.itemStack > 0 && g.economy.getTotalItems() < MAX_INVENTORY;
    this._bpHarvestBg.setAlpha(canHarvest ? 1 : 0.35);
    if (canHarvest) {
      this._bpHarvestBg.setInteractive({ useHandCursor: true });
    } else {
      this._bpHarvestBg.disableInteractive();
    }
  }

  // ===========================================================================
  // ORDER POPUP  (built dynamically each open so item counts stay fresh)
  // ===========================================================================

  _buildOrderContent(root) {
    const self = this;
    const g    = this.scene.get('GameScene');
    if (!g?.orderManager) return;

    const orders    = g.orderManager.getOrders();
    const inventory = g.economy.inventory;

    const W      = OP_W;
    const totalH = OP_HDR + orders.length * (OP_CARD_H + OP_CARD_G) - OP_CARD_G + OP_FOOT + 16;
    const left   = -W / 2;
    const top    = -totalH / 2;

    // ── Background ──────────────────────────────────────────────────────────
    if (this.textures.exists('ui_popup_panel')) {
      root.add(this.add.image(0, 0, 'ui_popup_panel').setDisplaySize(W, totalH));
      // Light semi-transparent centre overlay for readability
      root.add(this.add.rectangle(0, 0, W - 48, totalH - 32, 0xffffff, 0.18));
    } else if (this.textures.exists('ui_wood_panel')) {
      root.add(this.add.image(0, 0, 'ui_wood_panel').setDisplaySize(W, totalH));
      root.add(this.add.rectangle(0, 0, W, totalH, 0x000000, 0.48));
    } else {
      root.add(this.add.rectangle(0, 0, W, totalH, 0x140e1d, 0.97)
        .setStrokeStyle(2, 0xa0693a));
    }

    // ── Header ───────────────────────────────────────────────────────────────
    root.add(this.add.text(0, top + 26, '🐦 Bird House Orders', {
      fontSize: '15px', fontStyle: 'bold', color: '#2d5a1b',
      fontFamily: 'Segoe UI, sans-serif',
      shadow: { offsetX: 0, offsetY: 1, color: '#ffffff', blur: 3, fill: true },
    }).setOrigin(0.5, 0.5));

    // Close X (top-right)
    const xBg = this.add.rectangle(left + W - 14, top + 14, 24, 24, 0x8b2020, 1)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    xBg.on('pointerover', () => xBg.setAlpha(0.7));
    xBg.on('pointerout',  () => xBg.setAlpha(1));
    xBg.on('pointerdown', () => self.hideOrderPopup());
    root.add([xBg,
      this.add.text(left + W - 14, top + 14, '✕', {
        fontSize: '11px', fontStyle: 'bold', color: '#fff',
        fontFamily: 'Segoe UI, sans-serif',
      }).setOrigin(0.5, 0.5),
    ]);

    // Header separator
    root.add(this.add.rectangle(0, top + OP_HDR - 2, W - 48, 1, 0x5a8a3a, 0.6));

    // ── Order cards ──────────────────────────────────────────────────────────
    orders.forEach((order, index) => {
      const cardTop  = top + OP_HDR + index * (OP_CARD_H + OP_CARD_G);
      const cardCy   = cardTop + OP_CARD_H / 2;

      // Card background
      root.add(this.add.rectangle(0, cardCy, W - 48, OP_CARD_H, 0xffffff, 0.30)
        .setStrokeStyle(1, 0x7aaa50, 0.35));

      // Requirements
      let canFulfill = true;
      let rX = left + 28;
      for (const [itemId, qty] of Object.entries(order.inputs)) {
        const item = ITEMS[itemId];
        const have = inventory[itemId] || 0;
        const ok   = have >= qty;
        if (!ok) canFulfill = false;
        const t = this.add.text(rX, cardTop + 10,
          `${item?.name ?? itemId} ×${qty}(${have}) `, {
            fontSize: '11px',
            color: ok ? '#1b5e20' : '#b71c1c',
            fontFamily: 'Segoe UI, sans-serif',
          });
        root.add(t);
        rX += t.width;
      }

      // Reward text
      root.add(this.add.text(left + 28, cardTop + OP_CARD_H - 26,
        `💰 ${order.reward} Gold  (${order.multiplier}×)`, {
          fontSize: '12px', fontStyle: 'bold', color: '#7a5a00',
          fontFamily: 'Segoe UI, sans-serif',
        }));

      // Deliver button — use ui_confirm_btn image when fulfillable
      const btnCx     = left + W - 14 - 44;
      const btnColor  = canFulfill ? 0x2e7d32 : 0x9e9e9e;
      let deliverBg;

      if (canFulfill && this.textures.exists('ui_confirm_btn')) {
        deliverBg = this.add.image(btnCx, cardCy, 'ui_confirm_btn')
          .setDisplaySize(84, 28)
          .setInteractive({ useHandCursor: true });
      } else if (canFulfill && this.textures.exists('ui_wood_btn')) {
        deliverBg = this.add.image(btnCx, cardCy, 'ui_wood_btn')
          .setDisplaySize(84, 28)
          .setInteractive({ useHandCursor: true });
      } else {
        deliverBg = this.add.rectangle(btnCx, cardCy, 84, 28, btnColor, 1)
          .setInteractive({ useHandCursor: canFulfill });
      }

      deliverBg.on('pointerover', () => deliverBg.setAlpha(0.75));
      deliverBg.on('pointerout',  () => deliverBg.setAlpha(1));

      if (canFulfill) {
        const i = index;
        deliverBg.on('pointerdown', () => {
          const reward = g.orderManager.fulfillOrder(i, g.economy);
          if (reward > 0) {
            g._updateUI();
            // Rebuild popup content to reflect new inventory
            self._opop.removeAll(true);
            self._buildOrderContent(self._opop);
          }
        });
      } else {
        deliverBg.disableInteractive();
      }

      root.add([
        deliverBg,
        this.add.text(btnCx, cardCy, 'Deliver', {
          fontSize: '11px', fontStyle: 'bold',
          color: canFulfill ? '#ffffff' : '#aaaaaa',
          fontFamily: 'Segoe UI, sans-serif',
          shadow: canFulfill ? { offsetX: 0, offsetY: 1, color: '#000', blur: 2, fill: true } : undefined,
        }).setOrigin(0.5, 0.5),
      ]);
    });

    // ── Footer close button ───────────────────────────────────────────────────
    const footCy = top + OP_HDR + orders.length * (OP_CARD_H + OP_CARD_G) - OP_CARD_G + OP_FOOT / 2 + 8;
    const footBg = this.add.rectangle(0, footCy, 110, 30, 0x7a9a60, 1)
      .setInteractive({ useHandCursor: true });
    footBg.on('pointerover', () => footBg.setAlpha(0.7));
    footBg.on('pointerout',  () => footBg.setAlpha(1));
    footBg.on('pointerdown', () => self.hideOrderPopup());
    root.add([
      footBg,
      this.add.text(0, footCy, 'Close', {
        fontSize: '13px', fontStyle: 'bold', color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        shadow: { offsetX: 0, offsetY: 1, color: '#000', blur: 2, fill: true },
      }).setOrigin(0.5, 0.5),
    ]);
  }

  // ===========================================================================
  // HELPERS
  // ===========================================================================

  /**
   * Create button parts (bg Rectangle/Image + label Text) at local position (x, y).
   * x, y are the top-left. Pass imageTex to use a loaded texture as the button body.
   * Returns { bg, lbl } — must be added to a container with container.add([bg, lbl]).
   */
  _mkBtnParts(x, y, w, h, text, color = 0x444455, fontSize = '12px', imageTex = null) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    let bg;

    if (imageTex && this.textures.exists(imageTex)) {
      bg = this.add.image(cx, cy, imageTex)
        .setOrigin(0.5, 0.5)
        .setDisplaySize(w, h)
        .setInteractive({ useHandCursor: true });
    } else {
      bg = this.add.rectangle(cx, cy, w, h, color, 1)
        .setOrigin(0.5, 0.5)
        .setInteractive({ useHandCursor: true });
    }

    bg.on('pointerover', () => bg.setAlpha(0.72));
    bg.on('pointerout',  () => bg.setAlpha(1));

    const useDarkText = (imageTex === 'ui_confirm_btn');
    const lbl = this.add.text(cx, cy, text, {
      fontSize, fontStyle: 'bold',
      color: useDarkText ? '#ffffff' : '#ffffff',
      fontFamily: 'Segoe UI, sans-serif',
      shadow: { offsetX: 0, offsetY: 1, color: '#00000066', blur: 2, fill: true },
    }).setOrigin(0.5, 0.5);

    return { bg, lbl };
  }
}
