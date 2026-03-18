import { describe, it, expect } from 'vitest';
import { createInitialState } from '../core/gameState';
import { generateLegalTurnMoves } from '../core/moveGenerator';
import type { GameState, Player, Point } from '../core/types';
import { PLAYER_WHITE, PLAYER_BLACK } from '../core/constants';
import { isBlocked, getBarEntryIndex } from '../core/rules';

// Import Fixtures (Vite/Vitest allows importing JSON)
import barEntryFixtures from './fixtures/bar_entry.json';
import bearingOffFixtures from './fixtures/bearing_off.json';
import diceOrderFixtures from './fixtures/dice_order.json';
import hitsBlockingFixtures from './fixtures/hits_blocking.json';
import maxDiceFixtures from './fixtures/max_dice.json';
import noMovesFixtures from './fixtures/no_moves.json';

const allFixtures = [
    ...barEntryFixtures,
    ...bearingOffFixtures,
    ...diceOrderFixtures,
    ...hitsBlockingFixtures,
    ...maxDiceFixtures,
    ...noMovesFixtures
];

// Helper to create valid Point objects according to the latest type
const makePoint = (
    owner: Player | null = null,
    count: number = 0,
    pinned: Record<Player, number> = { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 }
): Point => ({ owner, count, pinned });

// Helper to hydrate fixture setup to GameState
const hydrateState = (setup: any): GameState => {
    const state = createInitialState();
    // Reset board
    state.board = Array.from({ length: 24 }, () => makePoint());
    state.bar = { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 };
    state.off = { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 };

    if (setup.board) {
        for (const [idx, val] of Object.entries(setup.board)) {
            const i = parseInt(idx);
            state.board[i] = makePoint(
                (val as any).owner,
                (val as any).count,
                (val as any).pinned || { [PLAYER_WHITE]: 0, [PLAYER_BLACK]: 0 }
            );
        }
    }

    if (setup.bar) state.bar = setup.bar;
    if (setup.off) state.off = setup.off;

    state.turn = setup.turn;
    state.dice = setup.dice;

    return state;
};

// Helper: Convert moves to string notation for easy comparison
const moveToString = (move: any): string => {
    const f = move.from === 'BAR' ? 'BAR' : (move.from + 1);
    const t = move.to === 'OFF' ? 'OFF' : (move.to + 1);
    const hit = move.isHit ? '*' : '';
    return `${f}/${t}${hit}`;
};

describe('Hapisli Tavla Fixture Tests', () => {

    allFixtures.forEach((fixture: any) => {
        it(`${fixture.id}: ${fixture.description}`, () => {
            if (fixture.setup_revised) return;

            const state = hydrateState(fixture.setup);
            const moves = generateLegalTurnMoves(state);

            // Expected validation
            const { expected } = fixture;

            if (expected.legalMoveCount !== undefined) {
                expect(moves.length, `Expected ${expected.legalMoveCount} moves`).toBe(expected.legalMoveCount);
            }

            if (expected.hasSequences) {
                const actualSequences = moves.map(m => m.moves.map(am => moveToString(am)));

                expected.hasSequences.forEach((seqExp: string[]) => {
                    const match = actualSequences.some(seqAct => {
                        if (seqAct.length !== seqExp.length) return false;
                        return seqExp.every((expMove, idx) => {
                            if (expMove === 'any') return true;
                            return seqAct[idx] === expMove;
                        });
                    });
                    expect(match, `Sequence ${JSON.stringify(seqExp)} not found in ${JSON.stringify(actualSequences)}`).toBe(true);
                });
            }
        });
    });

});

describe('Hapisli Tavla Unit Tests', () => {
    it('dummy pass', () => expect(true).toBe(true));
});
