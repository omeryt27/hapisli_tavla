/**
 * Plakoto AI Player — picks the best TurnMove for the current state.
 *
 * Pure function: no side effects other than optional console debug logging.
 */
import type { GameState, TurnMove } from '../core/types';
import { generateLegalTurnMoves } from '../core/moveGenerator';
import { evaluateState } from './evaluator';

/** Enable to print top-5 candidate moves with scores to the console */
const AI_DEBUG = false;

interface ScoredMove {
    turnMove: TurnMove;
    score: number;
}

/**
 * Choose the best TurnMove for the current game state.
 * Returns null if no legal moves exist.
 */
export function chooseBestTurnMove(state: GameState): TurnMove | null {
    const legalMoves = generateLegalTurnMoves(state);
    if (legalMoves.length === 0) return null;

    const perspective = state.turn;
    const scored: ScoredMove[] = [];

    for (const tm of legalMoves) {
        // Every TurnMove should already have resultingState attached
        // from generateLegalTurnMoves, but if not, skip it.
        if (!tm.resultingState) continue;

        const score = evaluateState(tm.resultingState, perspective);
        scored.push({ turnMove: tm, score });
    }

    if (scored.length === 0) return null;

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    // Debug: log top 5
    if (AI_DEBUG) {
        const top = scored.slice(0, 5);
        console.group(`🤖 AI (${perspective}) — Top ${top.length} moves`);
        top.forEach((s, i) => {
            const notation = s.turnMove.moves
                .map((m) => {
                    const from = m.from === 'BAR' ? 'BAR' : m.from;
                    const to = m.to === 'OFF' ? 'OFF' : m.to;
                    return `${from}→${to}`;
                })
                .join(', ');
            console.log(`  ${i + 1}. [${s.score.toFixed(2)}] ${notation}`);
        });
        console.groupEnd();
    }

    return scored[0].turnMove;
}
