// ---------------------------------------------------------------------------
// constants.js  (Three.js 3D)
// All tunable game values live here. Import this file wherever needed.
// Never inline magic numbers in game logic.
// ---------------------------------------------------------------------------

// --- World ------------------------------------------------------------------
export const GROUND_Y          = 0;      // Y coordinate of the ground plane
export const GRAVITY           = -18;    // units/s² (negative = downward)

// --- Player -----------------------------------------------------------------
export const PLAYER_MOVE_SPEED = 6;      // units/s
export const PLAYER_SPRINT_MULT = 1.8;  // multiplier when sprint held
export const PLAYER_JUMP_VEL   = 8;     // units/s upward impulse
export const MOUSE_SENSITIVITY  = 0.002; // radians per pixel

// --- Enemy ------------------------------------------------------------------
export const ENEMY_PATROL_SPEED = 2.5;  // units/s
export const ENEMY_PATROL_DIST  = 4;    // units each direction from spawn
export const ENEMY_HIT_RADIUS   = 1.0;  // distance to trigger damage

// --- Collectibles -----------------------------------------------------------
export const COLLECT_RADIUS    = 0.9;   // distance to auto-collect
export const COIN_VALUE        = 10;    // score per collectible

// --- Camera (3rd-person) ----------------------------------------------------
export const CAM_OFFSET_X      = 0;     // units right of player
export const CAM_OFFSET_Y      = 4;     // units above player
export const CAM_OFFSET_Z      = 8;     // units behind player
export const CAM_LERP          = 0.08;  // 0 = instant, 1 = never moves

// --- Player Health ----------------------------------------------------------
export const STARTING_HEALTH   = 3;

// --- Delta cap --------------------------------------------------------------
export const MAX_DELTA         = 0.05;  // seconds — prevents spiral of death

// --- Debug ------------------------------------------------------------------
export const DEBUG_DEFAULT_ON  = false;
