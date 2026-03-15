import { describe, it, expect } from 'vitest';
import { evaluateState } from '../ai/evaluator';
import { chooseBestTurnMove } from '../ai/aiPlayer';
import type { GameState, Point, Player } from '../core/types';
import { PLAYER_WHITE, PLAYER_BLACK } from '../core/constants';

// ── Helper: build a blank GameState ──────────────────────────────
function emptyBoard(): Point[] {
    return Array.from({ length: 24 }, () => ({
        owner: null as Player | null,
        count: 0,
        pinned: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 },
    }));
}

function makeState(overrides: Partial<GameState> & { boardSetup?: Array<{ idx: number; owner: Player; count: number; pinned?: Partial<Record<Player, number>> }> }): GameState {
    const board = emptyBoard();
    if (overrides.boardSetup) {
        for (const s of overrides.boardSetup) {
            board[s.idx] = {
                owner: s.owner,
                count: s.count,
                pinned: {
                    [PLAYER_WHITE]: s.pinned?.[PLAYER_WHITE] ?? 0,
                    [PLAYER_BLACK]: s.pinned?.[PLAYER_BLACK] ?? 0,
                },
            };
        }
    }
    return {
        board,
        bar: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 },
        off: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 },
        turn: PLAYER_WHITE,
        dice: [],
        ...overrides,
        // board might have been in overrides, but we want our constructed one
        ...(overrides.boardSetup ? { board } : {}),
    };
}

// ═══════════════════════════════════════════════════════════════════
describe('AI Evaluator — evaluateState', () => {

    it('1. Winning state returns highest score', () => {
        const state = makeState({
            off: { [PLAYER_WHITE]: 15, [PLAYER_BLACK]: 0 },
        });
        const score = evaluateState(state, PLAYER_WHITE);
        expect(score).toBe(1000);
    });

    it('2. Losing state returns lowest score', () => {
        const state = makeState({
            off: { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 15 },
        });
        const score = evaluateState(state, PLAYER_WHITE);
        expect(score).toBe(-1000);
    });

    it('3. More off checkers yield a higher score', () => {
        const stateA = makeState({
            off: { [PLAYER_WHITE]: 3, [PLAYER_BLACK]: 0 },
            boardSetup: [{ idx: 1, owner: PLAYER_WHITE, count: 12 }],
        });
        const stateB = makeState({
            off: { [PLAYER_WHITE]: 5, [PLAYER_BLACK]: 0 },
            boardSetup: [{ idx: 1, owner: PLAYER_WHITE, count: 10 }],
        });
        expect(evaluateState(stateB, PLAYER_WHITE)).toBeGreaterThan(evaluateState(stateA, PLAYER_WHITE));
    });

    it('4. Blot penalty: single checker scores lower than two checkers on same point', () => {
        const blotState = makeState({
            boardSetup: [
                { idx: 10, owner: PLAYER_WHITE, count: 1 },
                { idx: 5, owner: PLAYER_WHITE, count: 14 },
            ],
        });
        const safeState = makeState({
            boardSetup: [
                { idx: 10, owner: PLAYER_WHITE, count: 2 },
                { idx: 5, owner: PLAYER_WHITE, count: 13 },
            ],
        });
        expect(evaluateState(safeState, PLAYER_WHITE)).toBeGreaterThan(evaluateState(blotState, PLAYER_WHITE));
    });

    it('5. Pinning opponent gives a bonus', () => {
        const noPinState = makeState({
            boardSetup: [
                { idx: 10, owner: PLAYER_WHITE, count: 3 },
                { idx: 5, owner: PLAYER_WHITE, count: 12 },
            ],
        });
        const pinState = makeState({
            boardSetup: [
                { idx: 10, owner: PLAYER_WHITE, count: 3, pinned: { [PLAYER_BLACK]: 1 } },
                { idx: 5, owner: PLAYER_WHITE, count: 12 },
            ],
        });
        expect(evaluateState(pinState, PLAYER_WHITE)).toBeGreaterThan(evaluateState(noPinState, PLAYER_WHITE));
    });

    it('6. Being pinned gives a penalty', () => {
        const notPinnedState = makeState({
            boardSetup: [
                { idx: 10, owner: PLAYER_BLACK, count: 3 },
                { idx: 5, owner: PLAYER_WHITE, count: 15 },
            ],
        });
        const pinnedState = makeState({
            boardSetup: [
                { idx: 10, owner: PLAYER_BLACK, count: 3, pinned: { [PLAYER_WHITE]: 1 } },
                { idx: 5, owner: PLAYER_WHITE, count: 14 },
            ],
        });
        expect(evaluateState(pinnedState, PLAYER_WHITE)).toBeLessThan(evaluateState(notPinnedState, PLAYER_WHITE));
    });

    it('7. Mother checker exposed (blot at start) incurs heavy penalty', () => {
        // White mother is at index 23
        const safeMotherState = makeState({
            boardSetup: [
                { idx: 23, owner: PLAYER_WHITE, count: 3 },
                { idx: 0, owner: PLAYER_WHITE, count: 12 },
            ],
        });
        const exposedMotherState = makeState({
            boardSetup: [
                { idx: 23, owner: PLAYER_WHITE, count: 1 },
                { idx: 0, owner: PLAYER_WHITE, count: 14 },
            ],
        });
        expect(evaluateState(safeMotherState, PLAYER_WHITE)).toBeGreaterThan(evaluateState(exposedMotherState, PLAYER_WHITE));
    });
});

// ═══════════════════════════════════════════════════════════════════
describe('AI Player — chooseBestTurnMove', () => {

    it('8. Returns null when no legal moves exist', () => {
        // All points blocked for White, dice = [6, 5]
        const state = makeState({
            turn: PLAYER_WHITE,
            dice: [6, 5],
            boardSetup: [
                { idx: 23, owner: PLAYER_WHITE, count: 15 },
                { idx: 17, owner: PLAYER_BLACK, count: 2 },
                { idx: 18, owner: PLAYER_BLACK, count: 2 },
            ],
        });
        const result = chooseBestTurnMove(state);
        expect(result).toBeNull();
    });

    it('9. AI prefers pinning an opponent over a neutral move', () => {
        // White at 10 with count=2, Black blot at 8 (distance 2), also can go to 7 (distance 3)
        const state = makeState({
            turn: PLAYER_WHITE,
            dice: [2, 3],
            boardSetup: [
                { idx: 10, owner: PLAYER_WHITE, count: 5 },
                { idx: 8, owner: PLAYER_BLACK, count: 1 }, // can pin with die=2
                { idx: 0, owner: PLAYER_WHITE, count: 10 },
            ],
        });
        const result = chooseBestTurnMove(state);
        expect(result).not.toBeNull();
        // The move should include a pin (isHit=true) somewhere in the sequence
        const hasPin = result!.moves.some(m => m.isHit);
        expect(hasPin).toBe(true);
    });

    it('10. AI uses all dice when possible (doubles scenario)', () => {
        // White at 20 with enough checkers, dice = [2,2,2,2]
        const state = makeState({
            turn: PLAYER_WHITE,
            dice: [2, 2, 2, 2],
            boardSetup: [
                { idx: 20, owner: PLAYER_WHITE, count: 8 },
                { idx: 5, owner: PLAYER_WHITE, count: 7 },
            ],
        });
        const result = chooseBestTurnMove(state);
        expect(result).not.toBeNull();
        // Should use all 4 dice
        expect(result!.moves.length).toBe(4);
    });
});
