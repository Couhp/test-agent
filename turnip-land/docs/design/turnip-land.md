# Turnip Land — Design Document

**Date:** March 4, 2026
**Status:** In Development
**Author:** Game Designer

---

## Overview

Turnip Land is a 3D farm simulation game where players manage a 20x20 grid of land. Players purchase and place buildings (fields, barns, coops) that automatically produce items over time. Collected items can be sold for currency to expand the farm. The game features offline progression, calculating production based on time elapsed since last login.

---

## Mechanics

| # | Mechanic | Category | Priority | Complexity | Dependencies |
|---|----------|----------|----------|------------|--------------|
| M01 | Player can view a 20x20 grid of land tiles from a 3D perspective | CAMERA | MUST | MED | — |
| M02 | Player can select a building type from a building menu | UI | MUST | LOW | — |
| M03 | Player can place a building on empty land tiles when they have enough currency | ECONOMY | MUST | MED | M01, M02, M08 |
| M04 | Building occupies grid cells based on its configured size (e.g., 1x1, 2x2) | ECONOMY | MUST | LOW | M03 |
| M05 | Player can remove/demolish a placed building (no refund) | ECONOMY | SHOULD | LOW | M03 |
| M06 | Building produces items automatically over time based on its type | ECONOMY | MUST | MED | M03 |
| M07 | Player can collect items from buildings by clicking on them | UI | MUST | LOW | M06, M18 |
| M08 | Player has a currency balance used to purchase buildings (cannot go negative) | ECONOMY | MUST | LOW | — |
| M09 | Player can sell collected items for currency | ECONOMY | MUST | LOW | M07, M08 |
| M10 | Player can rotate/orbit the camera around the farm | CAMERA | SHOULD | LOW | M01 |
| M11 | Player can zoom the camera in/out | CAMERA | SHOULD | LOW | M01 |
| M12 | System validates building placement cannot extend beyond grid boundaries | ECONOMY | MUST | LOW | M03 |
| M13 | Buildings can be placed adjacent to each other (no spacing required) | ECONOMY | MUST | LOW | M03 |
| M14 | Each building can stack up to 4 produced items | ECONOMY | MUST | LOW | M06 |
| M15 | Production continues even when building stack is full (overflow items lost) | ECONOMY | MUST | LOW | M14 |
| M16 | Player has a global inventory limited to 50 items total | ECONOMY | MUST | MED | M07 |
| M17 | Building placement shows snap-to-grid preview | UI | SHOULD | MED | M02, M03 |
| M18 | Clicking on a building shows interaction UI (harvest/info) | UI | MUST | MED | M03 |
| M19 | Game state persists between sessions (auto-save) | PROGRESSION | MUST | MED | M03, M08, M16 |
| M20 | On login, offline production is calculated based on time elapsed | PROGRESSION | MUST | HIGH | M06, M19 |
| M21 | Each Well provides 10% production speed boost (multiplier = 0.9^wellCount) | ECONOMY | MUST | LOW | M03 |

---

## Config Values

### Land Config (M01)

| Config Key | Type | Default | Range | Description |
|------------|------|---------|-------|-------------|
| `GRID_WIDTH` | int | 20 | 5–50 | Number of tiles horizontally |
| `GRID_HEIGHT` | int | 20 | 5–50 | Number of tiles vertically |
| `TILE_SIZE` | float | 1.0 | 0.5–5.0 | Size of each tile in world units |

### Camera Config (M01, M10, M11)

| Config Key | Type | Default | Range | Description |
|------------|------|---------|-------|-------------|
| `CAMERA_MIN_ZOOM` | float | 10 | 5–20 | Minimum camera distance |
| `CAMERA_MAX_ZOOM` | float | 50 | 30–100 | Maximum camera distance |
| `CAMERA_INITIAL_ZOOM` | float | 25 | 10–50 | Starting camera distance |
| `CAMERA_ROTATE_SPEED` | float | 0.5 | 0.1–2.0 | Camera rotation sensitivity |

### Economy Config (M08, M16)

| Config Key | Type | Default | Range | Description |
|------------|------|---------|-------|-------------|
| `STARTING_CURRENCY` | int | 500 | 0–10000 | Currency player starts with |
| `CURRENCY_NAME` | string | "Gold" | — | Display name for currency |
| `MAX_INVENTORY` | int | 50 | 10–200 | Maximum items in global inventory |

### Building Config (M03, M04, M06, M14)

| Config Key | Type | Default | Range | Description |
|------------|------|---------|-------|-------------|
| `BUILDING_STACK_LIMIT` | int | 4 | 1–10 | Max items stored per building |
| `WELL_SPEED_FACTOR` | float | 0.9 | 0.5–0.99 | Production time multiplier per well |

**Building Types:**

| ID | Name | Size | Price | Produces | Production Time (sec) |
|----|------|------|-------|----------|----------------------|
| `turnip_field` | Turnip Field | 2x2 | 100 | Turnip | 30 |
| `carrot_field` | Carrot Field | 2x2 | 120 | Carrot | 35 |
| `barn` | Barn | 3x3 | 500 | Milk | 60 |
| `chicken_coop` | Chicken Coop | 2x2 | 300 | Egg | 45 |
| `well` | Well | 1x1 | 50 | — (Speed Boost) | — |
| `silo` | Silo | 2x3 | 400 | — | — |

### Item Config (M09)

| ID | Name | Sell Price |
|----|------|------------|
| `turnip` | Turnip | 25 |
| `carrot` | Carrot | 30 |
| `milk` | Milk | 80 |
| `egg` | Egg | 40 |
| `water` | Water | 10 |

---

## Edge Cases

| # | Mechanic | Condition | Expected Behaviour |
|---|----------|-----------|-------------------|
| E01 | M03 | Building extends beyond grid boundary | Placement blocked, show invalid preview (red highlight) |
| E02 | M03 | Tiles already occupied by another building | Placement blocked, show invalid preview |
| E03 | M03 | Player currency < building price | Placement blocked, UI shows insufficient funds |
| E04 | M06 | Building stack full (4 items) | Production continues, new items are lost (overflow) |
| E05 | M07 | Global inventory full (50 items) | Cannot collect, show "Inventory Full" message |
| E06 | M08 | Purchase would cause negative balance | Purchase blocked |
| E07 | M20 | Offline time > 24 hours | Cap offline production calculation at 24 hours |
| E08 | M20 | Building was full before logout | Only count production from logout time, items still lost to overflow |
| E09 | M05 | Demolish building with items in stack | Items are lost, no recovery |
| E10 | M17 | Preview building at grid edge | Clamp preview position to valid area |

---

## Mechanic Interactions

| Mechanics | Interaction Description |
|-----------|------------------------|
| M06 + M14 | Production timer runs independently of stack state; overflow items lost |
| M07 + M16 | Collection transfers items from building stack to inventory, respecting inventory limit |
| M19 + M20 | Save includes last-logout timestamp; on load, calculate offline production for each building |
| M03 + M12 + M13 | Placement validation checks bounds and overlap, but allows adjacent buildings |
| M05 + M06 | Demolishing stops production immediately and destroys stored items |

---

## Out of Scope (WON'T)

- Day/night cycle
- Seasons or weather effects
- Player avatar walking on farm
- Multiplayer/visiting other farms
- Building upgrades
- Achievements or quests
- Sound effects and music (can be added later)

---

## Open Questions

- [ ] Should silo building increase `MAX_INVENTORY` capacity? (Currently just a storage building)
- [ ] Maximum offline production cap (currently suggested 24 hours)
- [ ] Should there be a tutorial or guided first-time experience?
- [ ] Visual indicator for buildings at max stack vs. buildings with items to collect?

---

## Implementation Notes

> *For the developer:*
- Use Three.js for 3D rendering (reference `/threejs3d` template)
- Mechanics tagged `MUST` should be implemented and tested first
- Each config value should be defined in `src/constants.js`
- Use `localStorage` for save/load functionality (M19)
- Offline production (M20): On load, calculate `Math.floor((currentTime - lastSaveTime) / productionTime)` for each building, capped by `BUILDING_STACK_LIMIT`
- Grid system: Use a 2D array to track tile occupancy (null = empty, buildingId = occupied)
- Raycasting for 3D click detection on buildings (M18)
- Consider OrbitControls for camera rotation/zoom (M10, M11)

---

## Data Structures

### SaveData Schema
```json
{
  "version": 1,
  "lastSaveTime": 1709568000000,
  "currency": 500,
  "inventory": {
    "turnip": 5,
    "carrot": 3
  },
  "buildings": [
    {
      "id": "building_001",
      "type": "turnip_field",
      "gridX": 5,
      "gridY": 5,
      "itemStack": 2,
      "lastProductionTime": 1709567970000
    }
  ]
}
```

### Grid Occupancy
```javascript
// grid[y][x] = null | buildingId
const grid = Array(GRID_HEIGHT).fill(null).map(() => Array(GRID_WIDTH).fill(null));
```

---

## Changelog

| Date | Change | Reason |
|------|--------|--------|
| 2024-03-05 | M21 added: Well no longer produces Water; provides 10% speed boost per well (0.9^count) | User requested wells to boost production speed instead of producing items |
