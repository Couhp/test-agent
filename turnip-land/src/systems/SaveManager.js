// ---------------------------------------------------------------------------
// SaveManager.js — LocalStorage persistence (M19, M20)
// ---------------------------------------------------------------------------
import { SAVE_KEY, AUTO_SAVE_INTERVAL } from '../constants.js';

export class SaveManager {
  constructor(game) {
    this.game = game;
    this._autoSaveId = null;
    this._allowSave = true;  // Flag to prevent save during reset
  }

  /**
   * Start auto-save timer
   */
  startAutoSave() {
    if (this._autoSaveId) clearInterval(this._autoSaveId);
    
    this._autoSaveId = setInterval(() => {
      this.save();
    }, AUTO_SAVE_INTERVAL);
    
    // Save on window close
    window.addEventListener('beforeunload', () => {
      this.save();
    });
  }

  /**
   * Save game state to localStorage
   */
  save() {
    if (!this._allowSave) return false;
    
    try {
      const saveData = {
        version: 1,
        lastSaveTime: Date.now(),
        economy: this.game.economy.serialize(),
        buildings: this.game.buildingManager.serialize(),
        orders: this.game.orderManager.toSaveData()
      };
      
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      console.log('[SaveManager] Game saved');
      return true;
    } catch (e) {
      console.error('[SaveManager] Save failed:', e);
      return false;
    }
  }

  /**
   * Load game state from localStorage
   * @returns {object|null} - Save data or null if no save exists
   */
  load() {
    try {
      const data = localStorage.getItem(SAVE_KEY);
      if (!data) return null;
      
      const saveData = JSON.parse(data);
      console.log('[SaveManager] Save data loaded, last save:', 
        new Date(saveData.lastSaveTime).toLocaleString());
      
      return saveData;
    } catch (e) {
      console.error('[SaveManager] Load failed:', e);
      return null;
    }
  }

  /**
   * Apply loaded save data to game
   */
  apply(saveData) {
    if (!saveData) return;
    
    // Load economy
    this.game.economy.deserialize(saveData.economy);
    
    // Load buildings (this also restores grid occupancy)
    this.game.buildingManager.deserialize(saveData.buildings);
    
    // Process offline production (M20)
    if (saveData.lastSaveTime) {
      this.game.buildingManager.processOfflineProduction(saveData.lastSaveTime);
      
      // Log offline time
      const offlineMs = Date.now() - saveData.lastSaveTime;
      const offlineMinutes = Math.floor(offlineMs / 60000);
      if (offlineMinutes > 0) {
        console.log(`[SaveManager] Offline for ${offlineMinutes} minutes, production calculated`);
      }
    }
    
    // Load orders
    if (saveData.orders) {
      this.game.orderManager.fromSaveData(saveData.orders);
    }
  }

  /**
   * Check if save exists
   */
  hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null;
  }

  /**
   * Delete save data
   */
  deleteSave() {
    localStorage.removeItem(SAVE_KEY);
    console.log('[SaveManager] Save deleted');
  }

  /**
   * Stop auto-save
   */
  stopAutoSave() {
    if (this._autoSaveId) {
      clearInterval(this._autoSaveId);
      this._autoSaveId = null;
    }
  }
}
