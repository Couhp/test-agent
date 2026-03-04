// ---------------------------------------------------------------------------
// constants.js  Turnip Land Configuration
// ---------------------------------------------------------------------------

// --- Grid -------------------------------------------------------------------
export const GRID_WIDTH  = 20;
export const GRID_HEIGHT = 20;
export const TILE_SIZE   = 48;   // pixels per tile

// --- Canvas -----------------------------------------------------------------
export const CANVAS_BG_COLOR = '#4E6B3A';

// --- Camera (2D) ------------------------------------------------------------
export const CAMERA_MIN_ZOOM   = 0.3;
export const CAMERA_MAX_ZOOM   = 2.0;
export const CAMERA_INIT_ZOOM  = 0.9;
export const CAMERA_ZOOM_SPEED = 0.002;

// --- Economy ---------------------------------------------------------------
export const STARTING_CURRENCY = 500;
export const CURRENCY_NAME     = 'Gold';
export const MAX_INVENTORY     = 50;

// --- Buildings -------------------------------------------------------------
export const BUILDING_STACK_LIMIT = 4;
export const OFFLINE_MAX_HOURS    = 24;
export const WELL_SPEED_FACTOR    = 0.9;

export const BUILDING_TYPES = {
  turnip_field: {
    id: 'turnip_field', name: 'Turnip Field',
    sizeX: 2, sizeZ: 2, price: 100,
    produces: 'turnip', productionTime: 30,
    color: 0x8BC34A,
  },
  carrot_field: {
    id: 'carrot_field', name: 'Carrot Field',
    sizeX: 2, sizeZ: 2, price: 120,
    produces: 'carrot', productionTime: 35,
    color: 0xFF9800,
  },
  barn: {
    id: 'barn', name: 'Barn',
    sizeX: 3, sizeZ: 3, price: 500,
    produces: 'milk', productionTime: 60,
    color: 0x8D6E63,
  },
  chicken_coop: {
    id: 'chicken_coop', name: 'Chicken Coop',
    sizeX: 2, sizeZ: 2, price: 300,
    produces: 'egg', productionTime: 45,
    color: 0xFFEB3B,
  },
  well: {
    id: 'well', name: 'Well',
    sizeX: 2, sizeZ: 2, price: 50,
    produces: null, productionTime: null,
    color: 0x03A9F4, isSpeedBoost: true,
  },
  silo: {
    id: 'silo', name: 'Silo',
    sizeX: 2, sizeZ: 3, price: 400,
    produces: null, productionTime: null,
    color: 0x9E9E9E,
  },
  bird_house: {
    id: 'bird_house', name: 'Bird House',
    sizeX: 5, sizeZ: 5, price: 0,
    produces: null, productionTime: null,
    color: 0xA1887F, isStatic: true, isOrderBoard: true,
  },
};

// --- Items -----------------------------------------------------------------
export const ITEMS = {
  turnip: { id: 'turnip', name: 'Turnip', sellPrice: 25, color: 0xE1BEE7 },
  carrot: { id: 'carrot', name: 'Carrot', sellPrice: 30, color: 0xFFCC80 },
  milk:   { id: 'milk',   name: 'Milk',   sellPrice: 80, color: 0xFAFAFA },
  egg:    { id: 'egg',    name: 'Egg',    sellPrice: 40, color: 0xFFF9C4 },
  water:  { id: 'water',  name: 'Water',  sellPrice: 10, color: 0x81D4FA },
};

// --- Visual ----------------------------------------------------------------
export const COLORS = {
  ground:           0x4E6B3A,
  groundAlt:        0x47623A,
  gridLine:         0x3D5530,
  validPlacement:   0x4CAF50,
  invalidPlacement: 0xF44336,
  highlight:        0xFFEB3B,
};

// --- Debug -----------------------------------------------------------------
export const DEBUG_DEFAULT_ON = false;

// --- Save ------------------------------------------------------------------
export const SAVE_KEY           = 'turnip_land_save';
export const AUTO_SAVE_INTERVAL = 30000;

// --- Orders (Bird House) ---------------------------------------------------
export const ORDER_COUNT      = 4;
export const ORDER_MIN_ITEMS  = 1;
export const ORDER_MAX_ITEMS  = 3;
export const ORDER_REWARD_MIN = 1.0;
export const ORDER_REWARD_MAX = 1.5;
