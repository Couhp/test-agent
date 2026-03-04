// ---------------------------------------------------------------------------
// UIManager.js — Handles HTML HUD interactions
// Building menu, inventory display, placement preview
// All interactive popups are rendered on the Phaser canvas via UIScene.
// ---------------------------------------------------------------------------
import { BUILDING_TYPES, ITEMS, MAX_INVENTORY } from '../constants.js';

export class UIManager {
  constructor(game) {
    this.game = game;

    // DOM elements — HUD only (popups rendered by UIScene on the Phaser canvas)
    this.currencyEl    = document.getElementById('currency');
    this.invCountEl    = document.getElementById('inv-count');
    this.wellCountEl   = document.getElementById('well-count');
    this.speedBonusEl  = document.getElementById('speed-bonus');
    this.buildingMenu  = document.getElementById('building-menu');
    this.inventoryList  = document.getElementById('inventory-list');
    this.inventoryTotal = document.getElementById('inventory-total');
    this.placementInfo  = document.getElementById('placement-info');
    this.placementText  = document.getElementById('placement-text');

    // State
    this.selectedBuildingType = null;

    this._initBuildingMenu();
    this._initResetButton();
  }

  /** Lazy getter — UIScene is launched after UIManager is constructed. */
  get _uiScene() {
    return this.game.scene.get('UIScene');
  }

  _initBuildingMenu() {
    // Create building buttons (skip static buildings like Bird House)
    Object.values(BUILDING_TYPES).forEach(config => {
      // Don't show static buildings in menu
      if (config.isStatic) return;
      
      const btn = document.createElement('div');
      btn.className = 'building-btn';
      btn.dataset.type = config.id;
      
      // Try to use generated thumbnail, fall back to color swatch
      const thumbnailUrl = `/thumbnails/${config.id}.png`;
      const icon = document.createElement('div');
      icon.className = 'icon-placeholder';
      
      const img = document.createElement('img');
      img.src = thumbnailUrl;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:4px;display:none;';
      img.onload = () => { img.style.display = 'block'; icon.style.backgroundColor = 'transparent'; };
      icon.style.backgroundColor = '#' + config.color.toString(16).padStart(6, '0');
      icon.appendChild(img);
      
      const name = document.createElement('span');
      name.textContent = config.name.split(' ')[0];
      
      const price = document.createElement('span');
      price.className = 'price';
      price.textContent = `${config.price}g`;
      
      // Add tooltip/title showing what the building does
      if (config.isSpeedBoost) {
        btn.title = `${config.name}\n+10% production speed`;
      } else if (config.produces) {
        btn.title = `${config.name}\nProduces: ${config.produces}`;
      } else {
        btn.title = `${config.name}\nStorage building`;
      }
      
      btn.appendChild(icon);
      btn.appendChild(name);
      btn.appendChild(price);
      
      btn.addEventListener('click', () => this._onBuildingSelect(config.id));
      
      this.buildingMenu.appendChild(btn);
    });
  }

  _onBuildingSelect(typeId) {
    const config = BUILDING_TYPES[typeId];
    
    // Check if already selected (deselect)
    if (this.selectedBuildingType === typeId) {
      this.selectedBuildingType = null;
      this._updateBuildingButtons();
      this.game.cancelPlacement();
      this.hidePlacementInfo();
      return;
    }
    
    // Check affordability
    if (this.game.economy.currency < config.price) {
      this._flashButton(typeId, 'disabled');
      return;
    }
    
    this.selectedBuildingType = typeId;
    this._updateBuildingButtons();
    this.game.startPlacement(typeId);
    // Phase banner is shown by startPlacement via enterPhase()
  }

  _updateBuildingButtons() {
    const buttons = this.buildingMenu.querySelectorAll('.building-btn');
    buttons.forEach(btn => {
      const typeId = btn.dataset.type;
      const config = BUILDING_TYPES[typeId];
      
      btn.classList.toggle('selected', typeId === this.selectedBuildingType);
      btn.classList.toggle('disabled', this.game.economy.currency < config.price);
    });
  }

  _flashButton(typeId, className) {
    const btn = this.buildingMenu.querySelector(`[data-type="${typeId}"]`);
    if (btn) {
      btn.classList.add(className);
      setTimeout(() => btn.classList.remove(className), 300);
    }
  }

  /**
   * Update currency display
   */
  updateCurrency(amount) {
    this.currencyEl.textContent = amount;
    this._updateBuildingButtons();
  }

  /**
   * Update well count and speed bonus display
   */
  updateWellBonus() {
    const wellCount = this.game.buildingManager.getWellCount();
    const speedBonus = this.game.buildingManager.getSpeedBonusPercent();
    this.wellCountEl.textContent = wellCount;
    this.speedBonusEl.textContent = speedBonus;
  }

  /**
   * Update inventory display
   */
  updateInventory(inventory, total) {
    this.invCountEl.textContent = total;
    this.inventoryTotal.textContent = `Total: ${total}/${MAX_INVENTORY}`;
    
    // Update inventory list
    this.inventoryList.innerHTML = '';
    Object.entries(inventory).forEach(([itemId, count]) => {
      if (count <= 0) return;
      
      const itemConfig = ITEMS[itemId];
      if (!itemConfig) return;
      
      const row = document.createElement('div');
      row.className = 'inv-row';
      
      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${itemConfig.name}: ${count}`;
      
      const sellBtn = document.createElement('button');
      sellBtn.className = 'sell-btn';
      sellBtn.textContent = `Sell (${itemConfig.sellPrice}g)`;
      sellBtn.addEventListener('click', () => {
        this.game.sellItem(itemId, 1);
      });
      
      row.appendChild(nameSpan);
      row.appendChild(sellBtn);
      this.inventoryList.appendChild(row);
    });
    
    if (this.inventoryList.children.length === 0) {
      this.inventoryList.innerHTML = '<div class="inv-row" style="color:#666">Empty</div>';
    }
  }

  /**
   * Show building info popup (delegated to UIScene canvas)
   */
  showPopup(building, screenX, screenY) {
    this._uiScene?.showBuildingPopup(building, screenX, screenY);
  }

  /**
   * Hide building popup
   */
  hidePopup() {
    this._uiScene?.hideBuildingPopup();
  }

  /**
   * Show placement info
   */
  showPlacementInfo(config) {
    this.placementText.textContent = `Placing: ${config.name} (${config.sizeX}x${config.sizeZ})`;
    this.placementInfo.classList.add('visible');
    this.placementInfo.classList.remove('valid', 'invalid');
  }

  /**
   * Update placement validity display
   */
  updatePlacementValidity(isValid) {
    this.placementInfo.classList.toggle('valid', isValid);
    this.placementInfo.classList.toggle('invalid', !isValid);
  }

  /**
   * Hide placement info
   */
  hidePlacementInfo() {
    this.placementInfo.classList.remove('visible');
  }

  /**
   * Cancel current selection (called from game on ESC / right-click)
   */
  cancelSelection() {
    this.selectedBuildingType = null;
    this._updateBuildingButtons();
    this.hidePlacementInfo();
    this.exitPhase();
  }

  // ---------------------------------------------------------------------------
  // Phase system (Build / Move phase) — banner rendered on Phaser canvas
  // ---------------------------------------------------------------------------

  /**
   * Enter a named phase — shows canvas banner, hides building bar
   */
  enterPhase(title) {
    this.buildingMenu.style.display = 'none';
    this.hidePlacementInfo();
    this._uiScene?.showPhase(title, () => {
      this.game.cancelPlacement();
      this.cancelSelection();
    });
  }

  /**
   * Exit phase — hides canvas banner, restores building bar
   */
  exitPhase() {
    this._uiScene?.hidePhase();
    this.buildingMenu.style.display = '';
  }

  /**
   * Get currently selected building type
   */
  getSelectedType() {
    return this.selectedBuildingType;
  }

  /**
   * Update loop — popup timer is now handled inside UIScene.update()
   */
  update() {}

  // ---------------------------------------------------------------------------
  // Order Popup (Bird House) — rendered on Phaser canvas via UIScene
  // ---------------------------------------------------------------------------

  _initResetButton() {
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all game data? This cannot be undone!')) {
          this.game.saveManager._allowSave = false;  // Prevent beforeunload from saving
          this.game.saveManager.deleteSave();
          window.location.reload();
        }
      });
    }
  }

  /**
   * Show the order popup (delegated to UIScene canvas)
   */
  showOrderPopup() {
    this._uiScene?.showOrderPopup();
  }

  /**
   * Hide the order popup
   */
  hideOrderPopup() {
    this._uiScene?.hideOrderPopup();
  }
}