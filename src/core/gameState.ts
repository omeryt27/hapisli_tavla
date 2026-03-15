import type { GameState, Player, Point } from "./types";
import {
    PLAYER_WHITE,
    PLAYER_BLACK,
    POINTS_ON_BOARD,
} from "./constants";

const setPoint = (board: Point[], index: number, owner: Player, count: number) => {
    board[index] = { owner, count, pinned: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 } };
};

export const createInitialState = (): GameState => {
    const board: Point[] = Array.from({ length: POINTS_ON_BOARD }, () => ({
        owner: null,
        count: 0,
        pinned: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 }
    }));

    setPoint(board, 23, PLAYER_WHITE, 15);
    setPoint(board, 0, PLAYER_BLACK, 15);

    return {
        board,
        bar: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 }, // Unused in Plakoto
        off: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 },
        turn: PLAYER_WHITE,
        dice: [],
    };
};

export const cloneState = (state: GameState): GameState => {
    return {
        board: state.board.map((p) => ({
            ...p,
            pinned: { ...p.pinned } // Deep copy pinned
        })),
        bar: { ...state.bar },
        off: { ...state.off },
        turn: state.turn,
        dice: [...state.dice],
        winner: state.winner,
    };
};

export const serializeState = (state: GameState): string => JSON.stringify(state);
export const deserializeState = (json: string): GameState => JSON.parse(json) as GameState;
