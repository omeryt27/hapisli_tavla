import type { GameState, TurnMove, AtomicMove } from "./types";
import { cloneState } from "./gameState";
import {
    isBlocked,
    getTargetIndex,
    canBearOff,
    getOpponent,
} from "./rules";
import { PLAYER_WHITE, PLAYER_BLACK, POINTS_ON_BOARD } from "./constants";

/**
 * Generate all legal full turn moves for the current state and dice.
 */
export const generateLegalTurnMoves = (state: GameState): TurnMove[] => {
    const { dice } = state;
    if (dice.length === 0) return [];

    const rawMoves: TurnMove[] = [];
    findMoveSequences(state, dice, [], rawMoves);

    if (rawMoves.length === 0) return [];

    const maxMoves = Math.max(...rawMoves.map((m) => m.moves.length));

    // CRITICAL FIX: If no moves could be made at all, return an empty array
    // so the auto-pass logic in App.tsx detects 0 available legal moves.
    if (maxMoves === 0) return [];

    let bestMoves = rawMoves.filter((m) => m.moves.length === maxMoves);

    if (maxMoves < dice.length && maxMoves > 0) {
        const maxDiceSum = Math.max(
            ...bestMoves.map((m) => m.moves.reduce((sum, am) => sum + am.dieUsed, 0))
        );
        bestMoves = bestMoves.filter(
            (m) => m.moves.reduce((sum, am) => sum + am.dieUsed, 0) === maxDiceSum
        );
    }

    return deduplicateMoves(bestMoves);
};

const findMoveSequences = (
    currentState: GameState,
    remainingDice: number[],
    currentSequence: AtomicMove[],
    results: TurnMove[]
) => {
    if (remainingDice.length === 0) {
        results.push({ moves: [...currentSequence], resultingState: currentState });
        return;
    }

    const distinctDice = [...new Set(remainingDice)];
    let foundMove = false;

    for (const die of distinctDice) {
        const potentialMoves = generateAtomicMoves(currentState, die);

        if (potentialMoves.length > 0) {
            foundMove = true;
            for (const move of potentialMoves) {
                const nextState = applyAtomicMove(currentState, move);
                const nextDice = removeFirst(remainingDice, die);
                findMoveSequences(nextState, nextDice, [...currentSequence, move], results);
            }
        }
    }

    if (!foundMove) {
        results.push({ moves: [...currentSequence], resultingState: currentState });
    }
};

const generateAtomicMoves = (state: GameState, die: number): AtomicMove[] => {
    const moves: AtomicMove[] = [];
    const { board, bar, turn } = state;

    if (bar[turn] > 0) {
        // PLAKOTO RULE: No bar entry. Bar should always be 0.
        // If mostly correct state, this block is unreachable.
        return [];
    }

    for (let i = 0; i < POINTS_ON_BOARD; i++) {
        if (board[i].owner === turn && board[i].count > 0) {
            const targetIndex = getTargetIndex(i, die, turn);

            const isOffBoard =
                (turn === PLAYER_WHITE && targetIndex < 0) ||
                (turn === PLAYER_BLACK && targetIndex > 23);

            if (isOffBoard) {
                if (canBearOff(state) && checkBearOffMove(state, i, die)) {
                    moves.push({ from: i, to: "OFF", dieUsed: die, isHit: false });
                }
            } else {
                if (!isBlocked(board, targetIndex, turn)) {
                    // In Plakoto, "isHit" effectively means "isPin"
                    const isPin =
                        board[targetIndex].owner === getOpponent(turn) &&
                        board[targetIndex].count === 1;

                    // Usage of isHit flag to denote Pin for now to keep type compatibility
                    moves.push({ from: i, to: targetIndex, dieUsed: die, isHit: isPin });
                }
            }
        }
    }

    return moves;
};

const checkBearOffMove = (state: GameState, fromIndex: number, die: number): boolean => {
    const { turn, board } = state;

    const pointDistance = turn === PLAYER_WHITE ? fromIndex + 1 : 24 - fromIndex;

    if (die === pointDistance) return true;

    if (die > pointDistance) {
        if (turn === PLAYER_WHITE) {
            for (let k = fromIndex + 1; k <= 5; k++) {
                if (board[k].owner === turn && board[k].count > 0) return false;
            }
        } else {
            for (let k = fromIndex - 1; k >= 18; k--) {
                if (board[k].owner === turn && board[k].count > 0) return false;
            }
        }
        return true;
    }

    return false;
};

export const applyAtomicMove = (state: GameState, move: AtomicMove): GameState => {
    const next = cloneState(state);
    const { from, to, isHit } = move; // isHit here means "isPin"
    const player = next.turn;

    // 1. Remove from source
    if (from === "BAR") {
        // Should not happen in Plakoto
        next.bar[player]--;
    } else {
        const sourcePoint = next.board[from];
        sourcePoint.count--;

        // If top stack is empty, release any pinned checkers?
        if (sourcePoint.count === 0) {
            // Check if there are pinned checkers
            const pinnedWhite = sourcePoint.pinned[PLAYER_WHITE];
            const pinnedBlack = sourcePoint.pinned[PLAYER_BLACK];

            if (pinnedWhite > 0 || pinnedBlack > 0) {
                // RELEASE PINNED CHECKERS
                const releasedOwner = pinnedWhite > 0 ? PLAYER_WHITE : PLAYER_BLACK;
                sourcePoint.owner = releasedOwner;
                sourcePoint.count = sourcePoint.pinned[releasedOwner];
                sourcePoint.pinned[PLAYER_WHITE] = 0;
                sourcePoint.pinned[PLAYER_BLACK] = 0;
                console.log(`RELEASED ${releasedOwner} at point ${from}`);
            } else {
                sourcePoint.owner = null;
            }
        }
    }

    // 2. Add to destination
    if (to === "OFF") {
        next.off[player]++;
    } else {
        const destPoint = next.board[to];

        if (destPoint.owner === null) {
            // Empty point
            destPoint.owner = player;
            destPoint.count = 1;
        } else if (destPoint.owner === player) {
            // Own point
            destPoint.count++;
        } else if (isHit) {
            // PIN OPPONENT (isHit was true, meaning opp count was 1)
            const opponent = getOpponent(player);
            // Verify it's a pin scenario
            if (destPoint.owner === opponent && destPoint.count === 1) {
                destPoint.pinned[opponent]++;
                destPoint.owner = player;
                destPoint.count = 1;
                console.log(`PINNED ${opponent} at point ${to}`);
                checkMotherCheckerWin(next, to as number);
            }
        }
    }

    return next;
};

// Check for Mother Checker Rule (Mars)
// If a player's mother checker (at their starting point) is pinned, they lose immediately.
// White starts at 23. Black starts at 0.
const checkMotherCheckerWin = (state: GameState, pinLocation: number) => {
    // White's mother checker is at 23.
    // Black's mother checker is at 0.

    if (pinLocation === 0) {
        // Index 0 is Black's start. If Black is pinned there, White wins.
        const point = state.board[0];
        if (point.pinned[PLAYER_BLACK] > 0) {
            state.winner = PLAYER_WHITE;
            console.log("GAME OVER: Black's Mother Checker Pinned! White Wins!");
        }
    } else if (pinLocation === 23) {
        // Index 23 is White's start. If White is pinned there, Black wins.
        const point = state.board[23];
        if (point.pinned[PLAYER_WHITE] > 0) {
            state.winner = PLAYER_BLACK;
            console.log("GAME OVER: White's Mother Checker Pinned! Black Wins!");
        }
    }
};

const removeFirst = (arr: number[], value: number): number[] => {
    const idx = arr.indexOf(value);
    if (idx === -1) return arr;
    const copy = [...arr];
    copy.splice(idx, 1);
    return copy;
};

const deduplicateMoves = (moves: TurnMove[]): TurnMove[] => {
    const unique = new Map<string, TurnMove>();
    for (const m of moves) {
        const key = m.moves.map((am) => `${am.from}-${am.to}-${am.dieUsed}`).join("|");
        if (!unique.has(key)) unique.set(key, m);
    }
    return Array.from(unique.values());
};
