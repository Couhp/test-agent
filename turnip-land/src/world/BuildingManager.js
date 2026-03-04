// ---------------------------------------------------------------------------
// BuildingManager.js — Manages all buildings in the game
// ---------------------------------------------------------------------------
import { Building } from './Building.js';
import { BUILDING_TYPES, OFFLINE_MAX_HOURS, WELL_SPEED_FACTOR } from '../constants.js';

export class BuildingManager {
  constructor(scene, grid) {
    this.scene = scene;
    this.grid = grid;
    this.buildings = new Map();  // id -> Building
  }

  /**
   * Place a new building
   * @returns {Building|null} - The placed building, or null if invalid
   */
  placeBuilding(typeId, gridX, gridZ) {
    const config = BUILDING_TYPES[typeId];
    if (!config) return null;
    
    // Validate placement (M03, M12)
    if (!this.grid.canPlace(gridX, gridZ, config.sizeX, config.sizeZ)) {
      return null;
    }
    
    // Create building
    const building = new Building(typeId, gridX, gridZ, this.scene);
    
    // Mark grid as occupied
    this.grid.occupy(gridX, gridZ, config.sizeX, config.sizeZ, building.id);
    
    // Store building
    this.buildings.set(building.id, building);
    
    return building;
  }

  /**
   * Remove a building (M05)
   */
  removeBuilding(buildingId) {
    const building = this.buildings.get(buildingId);
    if (!building) return false;
    
    // Free grid tiles
    this.grid.vacate(
      building.gridX, 
      building.gridZ, 
      building.config.sizeX, 
      building.config.sizeZ
    );
    
    // Remove from scene
    building.destroy();
    
    // Remove from map
    this.buildings.delete(buildingId);
    
    return true;
  }

  /**
   * Get building by ID
   */
  getBuilding(buildingId) {
    return this.buildings.get(buildingId);
  }

  /**
   * Get building at grid position
   */
  getBuildingAtGrid(gridX, gridZ) {
    const buildingId = this.grid.getBuildingAt(gridX, gridZ);
    if (!buildingId) return null;
    return this.buildings.get(buildingId);
  }

  /**
   * Get building at world position (for raycasting)
   */
  getBuildingAtWorld(worldX, worldZ) {
    const gridPos = this.grid.worldToGrid(worldX, worldZ);
    return this.getBuildingAtGrid(gridPos.x, gridPos.z);
  }

  /**
   * Update all buildings
   */
  update(delta) {
    const speedMultiplier = this.getSpeedMultiplier();
    for (const building of this.buildings.values()) {
      building.update(delta, speedMultiplier);
    }
  }

  /**
   * Process offline production for all buildings (M20)
   */
  processOfflineProduction(lastSaveTime) {
    const now = Date.now();
    const offlineSeconds = (now - lastSaveTime) / 1000;
    
    if (offlineSeconds <= 0) return;
    
    const speedMultiplier = this.getSpeedMultiplier();
    for (const building of this.buildings.values()) {
      building.calculateOfflineProduction(offlineSeconds, OFFLINE_MAX_HOURS, speedMultiplier);
    }
  }

  /**
   * Serialize all buildings
   */
  serialize() {
    return Array.from(this.buildings.values()).map(b => b.serialize());
  }

  /**
   * Load buildings from save data
   */
  deserialize(data) {
    // Clear existing buildings
    for (const building of this.buildings.values()) {
      building.destroy();
    }
    this.buildings.clear();
    
    // Restore buildings
    if (data && Array.isArray(data)) {
      for (const buildingData of data) {
        const building = Building.fromSaveData(buildingData, this.scene);
        this.buildings.set(building.id, building);
        
        // Restore grid occupancy
        this.grid.occupy(
          building.gridX,
          building.gridZ,
          building.config.sizeX,
          building.config.sizeZ,
          building.id
        );
      }
    }
  }

  /**
   * Get total item count across all buildings
   */
  getTotalPendingItems() {
    let total = 0;
    for (const building of this.buildings.values()) {
      total += building.itemStack;
    }
    return total;
  }

  /**
   * Count the number of wells
   */
  getWellCount() {
    let count = 0;
    for (const building of this.buildings.values()) {
      if (building.type === 'well') {
        count++;
      }
    }
    return count;
  }

  /**
   * Get production speed multiplier based on well count
   * Formula: multiplier = 0.9^wellCount
   * - 0 wells: 1.0 (100% time)
   * - 1 well: 0.9 (90% time = 10% faster)
   * - 2 wells: 0.81 (81% time = 19% faster)
   * - etc.
   */
  getSpeedMultiplier() {
    const wellCount = this.getWellCount();
    return Math.pow(WELL_SPEED_FACTOR, wellCount);
  }

  /**
   * Get speed bonus percentage (for UI display)
   */
  getSpeedBonusPercent() {
    const multiplier = this.getSpeedMultiplier();
    return Math.round((1 - multiplier) * 100);
  }
}
