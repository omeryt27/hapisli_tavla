
export const POINTS_ON_BOARD = 24;
export const CHECKERS_PER_PLAYER = 15;

// Player IDs
export const PLAYER_WHITE = 'WHITE';
export const PLAYER_BLACK = 'BLACK';

// Direction constants
// White moves 24 -> 1. Black moves 1 -> 24.
export const WHITE_MOVES_DIR = -1;
export const BLACK_MOVES_DIR = 1;

// Special Indices
export const BAR_INDEX = -999; // Not used as array index, but as a symbolic ID if needed
export const OFF_INDEX = 999;  // Symbolic

// Home Board Ranges (1-based for logic, will be mapped to 0-23 internally)
// Internal 0-based:
// White Home: 0-5 (Points 1-6)
// Black Home: 18-23 (Points 19-24)
