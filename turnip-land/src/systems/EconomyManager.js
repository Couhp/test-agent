// ---------------------------------------------------------------------------
// EconomyManager.js — Currency and Inventory System
// ---------------------------------------------------------------------------
import { STARTING_CURRENCY, MAX_INVENTORY, ITEMS } from '../constants.js';

export class EconomyManager {
  constructor() {
    this.currency = STARTING_CURRENCY;
    this.inventory = {};  // itemId -> count
    
    // Initialize inventory slots
    Object.keys(ITEMS).forEach(id => {
      this.inventory[id] = 0;
    });
  }

  /**
   * Check if player can afford a purchase
   */
  canAfford(price) {
    return this.currency >= price;
  }

  /**
   * Spend currency (M08: cannot go negative)
   * @returns {boolean} - True if successful
   */
  spend(amount) {
    if (amount <= 0) return true;
    if (this.currency < amount) return false;
    
    this.currency -= amount;
    return true;
  }

  /**
   * Add currency
   */
  earn(amount) {
    if (amount <= 0) return;
    this.currency += amount;
  }

  /**
   * Get total items in inventory
   */
  getTotalItems() {
    return Object.values(this.inventory).reduce((sum, count) => sum + count, 0);
  }

  /**
   * Check if inventory has space
   */
  hasInventorySpace(count = 1) {
    return this.getTotalItems() + count <= MAX_INVENTORY;
  }

  /**
   * Add items to inventory (M16: capped at MAX_INVENTORY)
   * @returns {number} - Number of items actually added
   */
  addItems(itemId, count) {
    if (!ITEMS[itemId]) return 0;
    
    const space = MAX_INVENTORY - this.getTotalItems();
    const toAdd = Math.min(count, space);
    
    if (toAdd > 0) {
      this.inventory[itemId] = (this.inventory[itemId] || 0) + toAdd;
    }
    
    return toAdd;
  }

  /**
   * Remove items from inventory
   * @returns {number} - Number of items actually removed
   */
  removeItems(itemId, count) {
    if (!this.inventory[itemId]) return 0;
    
    const toRemove = Math.min(count, this.inventory[itemId]);
    this.inventory[itemId] -= toRemove;
    
    return toRemove;
  }

  /**
   * Sell items for currency (M09)
   * @returns {number} - Currency earned
   */
  sellItems(itemId, count) {
    const item = ITEMS[itemId];
    if (!item) return 0;
    
    const sold = this.removeItems(itemId, count);
    const earnings = sold * item.sellPrice;
    this.earn(earnings);
    
    return earnings;
  }

  /**
   * Get item count
   */
  getItemCount(itemId) {
    return this.inventory[itemId] || 0;
  }

  /**
   * Serialize for saving
   */
  serialize() {
    return {
      currency: this.currency,
      inventory: { ...this.inventory }
    };
  }

  /**
   * Load from save data
   */
  deserialize(data) {
    if (!data) return;
    
    this.currency = data.currency ?? STARTING_CURRENCY;
    
    if (data.inventory) {
      Object.keys(ITEMS).forEach(id => {
        this.inventory[id] = data.inventory[id] || 0;
      });
    }
  }
}
