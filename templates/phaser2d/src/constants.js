// ---------------------------------------------------------------------------
// constants.js  (Phaser 2D)
// All tunable game values live here. Import this file wherever needed.
// Never inline magic numbers in game logic.
// ---------------------------------------------------------------------------

// --- World ------------------------------------------------------------------
export const GRAVITY         = 800;   // px/s² — also set in Phaser game config
export const WORLD_SCALE     = 1;     // multiplier if you change resolution

// --- Player -----------------------------------------------------------------
export const PLAYER_SPEED    = 220;   // px/s horizontal
export const PLAYER_JUMP_VEL = -520;  // px/s vertical (negative = up)
export const COYOTE_TIME_MS  = 100;   // ms window after leaving ledge for jump
export const JUMP_BUFFER_MS  = 120;   // ms to buffer a jump input before landing

// --- Enemy ------------------------------------------------------------------
export const ENEMY_SPEED     = 80;    // px/s
export const ENEMY_PATROL    = 120;   // px each direction from spawn

// --- Collectibles -----------------------------------------------------------
export const COIN_VALUE      = 10;    // score per coin

// --- Player Health ----------------------------------------------------------
export const STARTING_HEALTH = 3;

// --- Camera -----------------------------------------------------------------
export const CAM_LERP_X      = 0.08;
export const CAM_LERP_Y      = 0.08;

// --- Debug ------------------------------------------------------------------
export const DEBUG_DEFAULT_ON = false; // set true to start with overlay visible
