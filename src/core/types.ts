// types.ts
import { PLAYER_WHITE, PLAYER_BLACK } from "./constants";

export type Player = typeof PLAYER_WHITE | typeof PLAYER_BLACK;

export interface Point {
    owner: Player | null; // The player who owns the top stack
    count: number;        // Number of checkers in the top stack
    pinned: Record<Player, number>; // Checkers pinned underneath
}

export type Board = Point[]; // length 24

export interface GameState {
    board: Board;
    bar: Record<Player, number>;
    off: Record<Player, number>; // borne-off (kırılan) taş sayısı
    turn: Player;
    dice: number[]; // remaining dice this turn (expanded for doubles)
    winner?: Player | null; // Winner of the game
}

export type From = number | "BAR"; // 0-23 or "BAR"
export type To = number | "OFF"; // 0-23 or "OFF"

export interface AtomicMove {
    from: From;
    to: To;
    dieUsed: number; // 1-6
    isHit: boolean;
}

export interface TurnMove {
    moves: AtomicMove[];
    resultingState?: GameState;
}
