// ---------------------------------------------------------------------------
// OrderManager.js — Manages Bird House orders
// Orders require items as input and reward gold
// ---------------------------------------------------------------------------
import { 
  ITEMS, 
  ORDER_COUNT, 
  ORDER_MIN_ITEMS, 
  ORDER_MAX_ITEMS,
  ORDER_REWARD_MIN,
  ORDER_REWARD_MAX 
} from '../constants.js';

export class OrderManager {
  constructor() {
    this.orders = [];
    this._generateAllOrders();
  }

  /**
   * Generate all orders initially
   */
  _generateAllOrders() {
    this.orders = [];
    for (let i = 0; i < ORDER_COUNT; i++) {
      this.orders.push(this._generateOrder());
    }
  }

  /**
   * Generate a single random order
   */
  _generateOrder() {
    const itemIds = Object.keys(ITEMS);
    const inputCount = ORDER_MIN_ITEMS + Math.floor(Math.random() * (ORDER_MAX_ITEMS - ORDER_MIN_ITEMS + 1));
    
    // Generate random inputs
    const inputs = {};
    let totalSellValue = 0;
    
    for (let i = 0; i < inputCount; i++) {
      const itemId = itemIds[Math.floor(Math.random() * itemIds.length)];
      const quantity = 1 + Math.floor(Math.random() * 3); // 1-3 of each item
      
      if (inputs[itemId]) {
        inputs[itemId] += quantity;
      } else {
        inputs[itemId] = quantity;
      }
      
      totalSellValue += ITEMS[itemId].sellPrice * quantity;
    }
    
    // Calculate reward (1.0-1.5x the sell value)
    const multiplier = ORDER_REWARD_MIN + Math.random() * (ORDER_REWARD_MAX - ORDER_REWARD_MIN);
    const reward = Math.ceil(totalSellValue * multiplier);
    
    return {
      id: `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      inputs,
      reward,
      multiplier: multiplier.toFixed(2)
    };
  }

  /**
   * Check if player can fulfill an order
   * @param {number} orderIndex 
   * @param {Object} playerInventory 
   * @returns {boolean}
   */
  canFulfill(orderIndex, playerInventory) {
    const order = this.orders[orderIndex];
    if (!order) return false;
    
    for (const [itemId, requiredQty] of Object.entries(order.inputs)) {
      if (!playerInventory[itemId] || playerInventory[itemId] < requiredQty) {
        return false;
      }
    }
    return true;
  }

  /**
   * Fulfill an order - removes items and returns reward
   * @param {number} orderIndex 
   * @param {EconomyManager} economy 
   * @returns {number} - Gold reward earned, or 0 if failed
   */
  fulfillOrder(orderIndex, economy) {
    const order = this.orders[orderIndex];
    if (!order) return 0;
    
    // Verify player can fulfill
    if (!this.canFulfill(orderIndex, economy.inventory)) {
      return 0;
    }
    
    // Remove items from inventory
    for (const [itemId, requiredQty] of Object.entries(order.inputs)) {
      economy.removeItems(itemId, requiredQty);
    }
    
    // Add gold reward
    const reward = order.reward;
    economy.earn(reward);
    
    // Generate new order to replace this one
    this.orders[orderIndex] = this._generateOrder();
    
    return reward;
  }

  /**
   * Get all current orders
   */
  getOrders() {
    return this.orders;
  }

  /**
   * Serialize orders for save
   */
  toSaveData() {
    return this.orders.map(order => ({
      id: order.id,
      inputs: { ...order.inputs },
      reward: order.reward,
      multiplier: order.multiplier
    }));
  }

  /**
   * Load orders from save data
   */
  fromSaveData(data) {
    if (!data || !Array.isArray(data) || data.length !== ORDER_COUNT) {
      this._generateAllOrders();
      return;
    }
    
    this.orders = data.map(orderData => ({
      id: orderData.id,
      inputs: { ...orderData.inputs },
      reward: orderData.reward,
      multiplier: orderData.multiplier
    }));
  }
}
