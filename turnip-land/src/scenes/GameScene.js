// ---------------------------------------------------------------------------
// GameScene.js — Main Phaser game scene for Turnip Land 2D
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { BUILDING_TYPES, GRID_WIDTH, GRID_HEIGHT, TILE_SIZE,
         CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM, CAMERA_INIT_ZOOM, CAMERA_ZOOM_SPEED } from '../constants.js';
import { Grid }            from '../world/Grid.js';
import { BuildingManager } from '../world/BuildingManager.js';
import { EconomyManager }  from '../systems/EconomyManager.js';
import { OrderManager }    from '../systems/OrderManager.js';
import { SaveManager }     from '../systems/SaveManager.js';
import { UIManager }       from '../ui/UIManager.js';
import { DebugOverlay }    from '../utils/DebugOverlay.js';

export class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  // ---------------------------------------------------------------------------
  // Phaser lifecycle
  // ---------------------------------------------------------------------------

  preload() {
    // Building icons (shown in menu + popup; silently skipped if missing)
    Object.keys(BUILDING_TYPES).forEach(id => {
      this.load.image(`thumb_${id}`, `/thumbnails/${id}.png`);
    });

    // World background (replaces procedural meadow when present)
    this.load.image('world_bg', '/images/world_bg.png');
  }

  create() {
    this._initSystems();
    this._initCamera();
    this._initInput();
    this._initUI();
    this._loadGame();
  }

  update(_time, delta) {
    const deltaSeconds = delta / 1000;
    this.buildingManager.update(deltaSeconds);
    this.ui.update();
    this._updateDebug();
  }

  // ---------------------------------------------------------------------------
  // Initialisation
  // ---------------------------------------------------------------------------

  _initSystems() {
    this.economy      = new EconomyManager();
    this.orderManager = new OrderManager();
    this.grid         = new Grid(this);
    this.buildingManager = new BuildingManager(this, this.grid);
    this.saveManager  = new SaveManager(this);
    this.debug        = new DebugOverlay(this);

    // Placement state
    this.placementMode    = false;
    this.placementType    = null;
    this.previewRect      = null;   // Phaser Graphics
    this.previewGridPos   = { x: 0, z: 0 };
    this.previewValid     = false;

    // Move state
    this.moveMode         = false;
    this.movingBuilding   = null;
    this.moveOriginalPos  = null;
  }

  _initCamera() {
    const cam = this.cameras.main;
    cam.zoom = CAMERA_INIT_ZOOM;

    // Center camera on grid
    const gridPixelW = GRID_WIDTH  * TILE_SIZE;
    const gridPixelH = GRID_HEIGHT * TILE_SIZE;
    cam.centerOn(gridPixelW / 2, gridPixelH / 2);

    // Set world bounds to show the full decorated area (PAD = 7 tiles)
    const pad = TILE_SIZE * 7;
    this.cameras.main.setBounds(-pad, -pad, gridPixelW + pad * 2, gridPixelH + pad * 2);

    // Drag state
    this._dragActive = false;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._dragScrollX = 0;
    this._dragScrollY = 0;
  }

  _initInput() {
    const cam = this.cameras.main;

    // Right-click drag to pan
    this.input.on('pointerdown', ptr => {
      if (ptr.rightButtonDown()) {
        this._dragActive = true;
        this._dragStartX  = ptr.x;
        this._dragStartY  = ptr.y;
        this._dragScrollX = cam.scrollX;
        this._dragScrollY = cam.scrollY;
      }
    });
    this.input.on('pointermove', ptr => {
      if (this._dragActive) {
        cam.scrollX = this._dragScrollX - (ptr.x - this._dragStartX) / cam.zoom;
        cam.scrollY = this._dragScrollY - (ptr.y - this._dragStartY) / cam.zoom;
      }
      this._updatePlacementPreview(ptr);
    });
    this.input.on('pointerup', ptr => {
      if (ptr.rightButtonReleased()) this._dragActive = false;
    });

    // Right-click cancel placement
    this.input.on('pointerdown', ptr => {
      if (ptr.rightButtonDown() && this.placementMode) {
        this.cancelPlacement();
        this.ui.cancelSelection();
      }
    });

    // Scroll to zoom
    this.input.on('wheel', (_ptr, _objs, _dx, dy) => {
      cam.zoom = Phaser.Math.Clamp(cam.zoom - dy * CAMERA_ZOOM_SPEED, CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
    });

    // Left-click — place or interact
    this.input.on('pointerup', ptr => {
      if (this._dragActive) return;
      if (!ptr.leftButtonReleased()) return;
      if (this.placementMode) {
        this._handlePlacement(ptr);
      }
    });

    // Escape
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.placementMode) {
        this.cancelPlacement();
        this.ui.cancelSelection();
      } else {
        this.ui.hidePopup();
        this.ui.hideOrderPopup();
      }
    });
  }

  _initUI() {
    this.ui = new UIManager(this);
    this.scene.launch('UIScene');
    this._updateUI();
  }

  _loadGame() {
    const saveData = this.saveManager.load();
    if (saveData) this.saveManager.apply(saveData);
    this._placeBirdHouse();
    this._updateUI();
    this.saveManager.startAutoSave();
  }

  _placeBirdHouse() {
    const cfg = BUILDING_TYPES.bird_house;
    const gridX = 0;
    const gridZ = Math.floor((GRID_HEIGHT - cfg.sizeZ) / 2);

    const existing = Array.from(this.buildingManager.buildings.values())
      .find(b => b.type === 'bird_house');
    if (!existing) {
      this.buildingManager.placeBuilding('bird_house', gridX, gridZ);
    }
  }

  // ---------------------------------------------------------------------------
  // Placement system
  // ---------------------------------------------------------------------------

  startPlacement(typeId) {
    this.placementMode = true;
    this.placementType = typeId;
    this.ui.hidePopup();

    if (!this.previewRect) {
      this.previewRect = this.add.graphics();
      this.previewRect.setDepth(10);
    }

    const cfg = BUILDING_TYPES[typeId];
    this.ui.enterPhase(`Building: ${cfg.name}`);
    this.grid.showGrid();
  }

  startMove(building) {
    this.moveMode        = true;
    this.movingBuilding  = building;
    this.moveOriginalPos = { x: building.gridX, z: building.gridZ };

    // Vacate grid so preview can freely check placement
    this.grid.vacate(
      building.gridX, building.gridZ,
      building.config.sizeX, building.config.sizeZ
    );

    // Hide visual while dragging
    building.container.setVisible(false);
    building._hitZone.setVisible(false);

    this.placementMode = true;
    this.placementType = building.type;

    if (!this.previewRect) {
      this.previewRect = this.add.graphics();
      this.previewRect.setDepth(10);
    }

    this.ui.enterPhase(`Moving: ${building.config.name}`);
    this.grid.showGrid();
  }

  cancelPlacement() {
    // Restore building to original position if in move mode
    if (this.moveMode && this.movingBuilding) {
      const b = this.movingBuilding;
      this.grid.occupy(
        this.moveOriginalPos.x, this.moveOriginalPos.z,
        b.config.sizeX, b.config.sizeZ, b.id
      );
      b.container.setVisible(true);
      b._hitZone.setVisible(true);
      this.movingBuilding  = null;
      this.moveOriginalPos = null;
      this.moveMode        = false;
    }

    this.placementMode = false;
    this.placementType = null;
    if (this.previewRect) this.previewRect.clear();
    this.ui.exitPhase();
    this.grid.hideGrid();
  }

  _updatePlacementPreview(ptr) {
    if (!this.placementMode || !this.previewRect) return;

    const cfg = BUILDING_TYPES[this.placementType];
    if (!cfg) return;

    // Convert screen pointer to world position
    const worldPos = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
    const gridX = Math.floor(worldPos.x / TILE_SIZE);
    const gridZ = Math.floor(worldPos.y / TILE_SIZE);

    this.previewGridPos = { x: gridX, z: gridZ };
    this.previewValid   = this.grid.canPlace(gridX, gridZ, cfg.sizeX, cfg.sizeZ);

    const color = this.previewValid ? 0x4CAF50 : 0xF44336;
    this.previewRect.clear();
    this.previewRect.fillStyle(color, 0.35);
    this.previewRect.lineStyle(2, color, 0.9);
    this.previewRect.fillRect(
      gridX * TILE_SIZE, gridZ * TILE_SIZE,
      cfg.sizeX * TILE_SIZE, cfg.sizeZ * TILE_SIZE
    );
    this.previewRect.strokeRect(
      gridX * TILE_SIZE, gridZ * TILE_SIZE,
      cfg.sizeX * TILE_SIZE, cfg.sizeZ * TILE_SIZE
    );

    this.ui.updatePlacementValidity(this.previewValid);
  }

  _handlePlacement(ptr) {
    if (!this.previewValid) return;

    // ---- Move mode: reposition existing building ----
    if (this.moveMode && this.movingBuilding) {
      const b   = this.movingBuilding;
      const newX = this.previewGridPos.x;
      const newZ = this.previewGridPos.z;

      this.grid.occupy(newX, newZ, b.config.sizeX, b.config.sizeZ, b.id);
      b.gridX = newX;
      b.gridZ = newZ;

      const px = newX * TILE_SIZE;
      const py = newZ * TILE_SIZE;
      b.container.setPosition(px, py);
      b._hitZone.setPosition(
        px + b.config.sizeX * TILE_SIZE / 2,
        py + b.config.sizeZ * TILE_SIZE / 2
      );
      b.container.setVisible(true);
      b._hitZone.setVisible(true);

      this.movingBuilding  = null;
      this.moveOriginalPos = null;
      this.moveMode        = false;
      this.placementMode   = false;
      this.placementType   = null;
      if (this.previewRect) this.previewRect.clear();
      this.ui.exitPhase();
      this.grid.hideGrid();
      this._updateUI();
      return;
    }

    // ---- Build mode: place a new building ----
    const cfg = BUILDING_TYPES[this.placementType];
    if (!cfg || !this.economy.canAfford(cfg.price)) return;

    const building = this.buildingManager.placeBuilding(
      this.placementType, this.previewGridPos.x, this.previewGridPos.z
    );
    if (building) {
      this.economy.spend(cfg.price);
      // Exit phase after placing — one building at a time
      this.placementMode = false;
      this.placementType = null;
      if (this.previewRect) this.previewRect.clear();
      this.ui.cancelSelection();
      this.grid.hideGrid();
      this._updateUI();
    }
  }

  // ---------------------------------------------------------------------------
  // Building interaction (called from Building.js)
  // ---------------------------------------------------------------------------

  onBuildingClick(building, screenX, screenY) {
    if (this.placementMode) return;
    if (building.config.isOrderBoard) {
      this.ui.showOrderPopup();
    } else {
      this.ui.showPopup(building, screenX, screenY);
    }
  }

  harvestBuilding(building) {
    if (!building || building.itemStack <= 0) return;
    const itemId = building.config.produces;
    if (!itemId) return;

    const harvested = building.harvest();
    const added     = this.economy.addItems(itemId, harvested);
    if (added < harvested) building.itemStack = harvested - added;

    this._updateUI();
  }

  demolishBuilding(building) {
    if (!building) return;
    this.buildingManager.removeBuilding(building.id);
    this._updateUI();
  }

  sellItem(itemId, count) {
    const earned = this.economy.sellItems(itemId, count);
    if (earned > 0) this._updateUI();
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------

  _updateUI() {
    this.ui.updateCurrency(this.economy.currency);
    this.ui.updateInventory(this.economy.inventory, this.economy.getTotalItems());
    this.ui.updateWellBonus();
  }

  _updateDebug() {
    if (!this.debug.isVisible()) return;
    this.debug.set('Currency',   this.economy.currency);
    this.debug.set('Inventory',  `${this.economy.getTotalItems()}/50`);
    this.debug.set('Buildings',  this.buildingManager.buildings.size);
    this.debug.set('Wells',      this.buildingManager.getWellCount());
    this.debug.set('Speed Bonus',`${this.buildingManager.getSpeedBonusPercent()}%`);
    this.debug.set('Pending',    this.buildingManager.getTotalPendingItems());
    this.debug.set('Placement',  this.placementMode ? this.placementType : 'off');
    if (this.placementMode) {
      this.debug.set('Prev Grid', `${this.previewGridPos.x},${this.previewGridPos.z}`);
      this.debug.set('Prev Valid', this.previewValid);
    }
  }
}
