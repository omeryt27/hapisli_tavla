import type { GameState, Player, Point } from "./types";
import { PLAYER_WHITE, PLAYER_BLACK } from "./constants";

export const getOpponent = (player: Player): Player =>
    player === PLAYER_WHITE ? PLAYER_BLACK : PLAYER_WHITE;

// Is the destination blocked?
export const isBlocked = (board: Point[], targetIndex: number, player: Player): boolean => {
    const point = board[targetIndex];
    const opponent = getOpponent(player);
    if (point.owner !== opponent) return false;
    // 2+ opponent checkers → always blocked
    if (point.count >= 2) return true;
    // Opponent is already pinning a checker here → also blocked
    // (a point with a pin on it cannot accept another piece on top)
    if (point.count === 1 && (point.pinned[PLAYER_WHITE] > 0 || point.pinned[PLAYER_BLACK] > 0)) return true;
    return false;
};

// Get the target index for a move (without checking validity)
// White moves down (23 -> 0), Black moves up (0 -> 23)
export const getTargetIndex = (currentIndex: number, die: number, player: Player): number => {
    return player === PLAYER_WHITE ? currentIndex - die : currentIndex + die;
};

// Bar Entry Calculation
// White: Die 1 -> index 23, Die 6 -> index 18
// Black: Die 1 -> index 0,  Die 6 -> index 5
export const getBarEntryIndex = (die: number, player: Player): number => {
    return player === PLAYER_WHITE ? 24 - die : die - 1;
};

// Bearing Off Logic
export const canBearOff = (state: GameState): boolean => {
    const { board, bar, turn } = state;
    if (bar[turn] > 0) return false;

    const homeStart = turn === PLAYER_WHITE ? 0 : 18;
    const homeEnd = turn === PLAYER_WHITE ? 5 : 23;

    for (let i = 0; i < board.length; i++) {
        // Oyuncunun kendi pulları ev dışında mı?
        if (board[i].owner === turn && board[i].count > 0) {
            if (i < homeStart || i > homeEnd) return false;
        }
        // Oyuncunun pinlenmiş pulları ev dışında mı?
        if (board[i].pinned[turn] > 0) {
            if (i < homeStart || i > homeEnd) return false;
        }
    }
    return true;
};
