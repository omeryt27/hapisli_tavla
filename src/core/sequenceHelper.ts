import type { AtomicMove, From } from './types';

/**
 * Check if a sequence of moves forms a "same checker chain":
 * - moves[0].from === selectedFrom
 * - moves[i].from === moves[i-1].to for all i > 0
 * This ensures only the same physical checker is being moved throughout.
 */
export function isSameCheckerChain(moves: AtomicMove[], selectedFrom: From): boolean {
    if (moves.length === 0) return false;
    if (moves[0].from !== selectedFrom) return false;

    for (let i = 1; i < moves.length; i++) {
        if (moves[i].from !== moves[i - 1].to) return false;
    }
    return true;
}

/**
 * Filter an array of sequences, keeping only those that are
 * same-checker chains originating from `selectedFrom`.
 */
export function filterSameCheckerSequences(
    sequences: AtomicMove[][],
    selectedFrom: From
): AtomicMove[][] {
    return sequences.filter(seq => isSameCheckerChain(seq, selectedFrom));
}

/**
 * Deduplicate sequences that have identical move signatures.
 * Two sequences are considered duplicates if they have the same
 * from→to and dieUsed for every step.
 */
export function deduplicateSequences(sequences: AtomicMove[][]): AtomicMove[][] {
    const seen = new Set<string>();
    const result: AtomicMove[][] = [];

    for (const seq of sequences) {
        const key = seq.map(m => `${m.from}-${m.to}-${m.dieUsed}`).join('|');
        if (!seen.has(key)) {
            seen.add(key);
            result.push(seq);
        }
    }

    return result;
}

/**
 * Format a sequence into a human-readable route label.
 * Example: "5→3→1" (uses die values)
 */
export function formatSequenceLabel(seq: AtomicMove[]): string {
    return seq.map(m => m.dieUsed).join('→');
}
