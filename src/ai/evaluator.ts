/**
 * Plakoto (Füz Tavla) — Heuristic State Evaluator
 *
 * Returns a score from the perspective of `perspective` player.
 * Higher is better for that player.
 */
import type { GameState, Player } from '../core/types';
import { PLAYER_WHITE, POINTS_ON_BOARD } from '../core/constants';
import { getOpponent } from '../core/rules';

// ── Tunable weights ──────────────────────────────────────────────
const W = {
    PIP: -0.05,   // per pip remaining (negative→want fewer pips)
    OFF: 10,      // per checker borne off
    PINNED_BONUS: 8,       // per opponent checker we have pinned
    BEING_PINNED: -9,       // per own checker that is pinned by opponent
    BLOT_PENALTY: -3,       // per blot (single checker exposed)
    BLOT_HOME_EXTRA: -1.5,    // extra penalty for blot inside opponent's home
    MADE_POINT: 2.5,    // per safe point (2+ checkers)
    HOME_MADE_POINT: 1.5,    // extra bonus for made point in own home board
    PRIME_2: 3,       // 2 consecutive made points
    PRIME_3: 7,       // 3 consecutive
    PRIME_4: 14,       // 4 consecutive
    PRIME_5: 25,       // 5 consecutive
    PRIME_6: 50,       // 6 consecutive (full prime)
    MOTHER_SAFE: 6,       // bonus for protecting mother checker
    MOTHER_EXPOSED: -15,      // penalty if mother checker is a blot
    WINNER: 1000,       // game already won
} as const;

// ── Main evaluation ──────────────────────────────────────────────
export function evaluateState(state: GameState, perspective: Player): number {
    const opponent = getOpponent(perspective);

    // Instant win/loss
    if (state.winner === perspective) return W.WINNER;
    if (state.winner === opponent) return -W.WINNER;
    if (state.off[perspective] === 15) return W.WINNER;
    if (state.off[opponent] === 15) return -W.WINNER;

    let score = 0;

    // Detect race (no contact) — when no opponent pieces behind ours
    const inContact = hasContact(state, perspective);

    // ── Per-checker metrics ────────────────────────────────────────
    let myPips = 0;
    let oppPips = 0;
    let myBlots = 0;

    // Home board ranges (0-indexed)
    const myHomeStart = perspective === PLAYER_WHITE ? 0 : 18;
    const myHomeEnd = perspective === PLAYER_WHITE ? 5 : 23;
    const oppHomeStart = opponent === PLAYER_WHITE ? 0 : 18;
    const oppHomeEnd = opponent === PLAYER_WHITE ? 5 : 23;

    let myMadePoints = 0;
    let myHomeMadePoints = 0;

    // For prime detection: track consecutive made-point streaks
    let consecutiveMade = 0;
    let bestPrime = 0;

    for (let i = 0; i < POINTS_ON_BOARD; i++) {
        const pt = state.board[i];
        if (pt.count === 0 && pt.owner === null) {
            consecutiveMade = 0;
            continue;
        }

        // Pip distance to off for each player
        const distW = i + 1;       // White bears off at index < 0 → distance = index+1
        const distB = 24 - i;      // Black bears off at index > 23 → distance = 24-index

        if (pt.owner === perspective && pt.count > 0) {
            const dist = perspective === PLAYER_WHITE ? distW : distB;
            myPips += dist * pt.count;

            if (pt.count === 1) {
                // Blot
                myBlots++;
                score += W.BLOT_PENALTY;
                // Extra penalty in opponent's home
                if (i >= oppHomeStart && i <= oppHomeEnd) {
                    score += W.BLOT_HOME_EXTRA;
                }
            } else {
                // Made point (2+)
                myMadePoints++;
                consecutiveMade++;
                if (consecutiveMade > bestPrime) bestPrime = consecutiveMade;
                score += W.MADE_POINT;
                if (i >= myHomeStart && i <= myHomeEnd) {
                    myHomeMadePoints++;
                    score += W.HOME_MADE_POINT;
                }
            }

            // Pinned checkers under our stack (opponent's checkers pinned by us)
            const pinnedOpp = pt.pinned[opponent];
            if (pinnedOpp > 0) {
                score += W.PINNED_BONUS * pinnedOpp;
            }
        } else if (pt.owner === opponent && pt.count > 0) {
            const dist = opponent === PLAYER_WHITE ? distW : distB;
            oppPips += dist * pt.count;

            // Track if opponent has made points (reset our consecutive counter)
            consecutiveMade = 0;

            // Our pinned checkers under opponent's stack
            const pinnedMine = pt.pinned[perspective];
            if (pinnedMine > 0) {
                score += W.BEING_PINNED * pinnedMine;
            }
        } else {
            consecutiveMade = 0;
        }
    }

    // ── Off count ──────────────────────────────────────────────────
    score += W.OFF * state.off[perspective];
    score -= W.OFF * state.off[opponent];

    // ── Pip advantage ──────────────────────────────────────────────
    // In race mode, pip count matters more
    const pipWeight = inContact ? W.PIP : W.PIP * 2;
    score += pipWeight * myPips;
    score -= pipWeight * oppPips; // opponent's pips are bad for them = good for us

    // ── Prime bonus ────────────────────────────────────────────────
    if (bestPrime >= 6) score += W.PRIME_6;
    else if (bestPrime >= 5) score += W.PRIME_5;
    else if (bestPrime >= 4) score += W.PRIME_4;
    else if (bestPrime >= 3) score += W.PRIME_3;
    else if (bestPrime >= 2) score += W.PRIME_2;

    // ── Mother checker safety ──────────────────────────────────────
    const motherIdx = perspective === PLAYER_WHITE ? 23 : 0;
    const motherPt = state.board[motherIdx];
    if (motherPt.owner === perspective) {
        if (motherPt.count === 1) {
            score += W.MOTHER_EXPOSED;  // very dangerous
        } else if (motherPt.count >= 2) {
            score += W.MOTHER_SAFE;
        }
    }
    // If mother checker already moved away → could be fine, no special bonus/penalty

    return score;
}

// ── Helper: check if there is contact between players ────────────
function hasContact(state: GameState, perspective: Player): boolean {
    // Find the furthest-back checker of perspective
    // and the furthest-forward checker of opponent
    let myFurthestBack = -1;
    let oppFurthestForward = -1;
    const opp = getOpponent(perspective);

    if (perspective === PLAYER_WHITE) {
        // White moves 23→0; furthest back = highest index with our checker
        for (let i = 23; i >= 0; i--) {
            if (state.board[i].owner === perspective && state.board[i].count > 0) {
                myFurthestBack = i;
                break;
            }
        }
        // Opponent (Black) moves 0→23; furthest forward = highest index
        for (let i = 23; i >= 0; i--) {
            if (state.board[i].owner === opp && state.board[i].count > 0) {
                oppFurthestForward = i;
                break;
            }
        }
        // Contact if opponent's forward piece is >= our back piece (they overlap)
        return oppFurthestForward >= myFurthestBack && myFurthestBack >= 0;
    } else {
        // Black moves 0→23; furthest back = lowest index
        for (let i = 0; i < 24; i++) {
            if (state.board[i].owner === perspective && state.board[i].count > 0) {
                myFurthestBack = i;
                break;
            }
        }
        // Opponent (White) moves 23→0; furthest forward = lowest index
        for (let i = 0; i < 24; i++) {
            if (state.board[i].owner === opp && state.board[i].count > 0) {
                oppFurthestForward = i;
                break;
            }
        }
        return oppFurthestForward <= myFurthestBack && myFurthestBack >= 0;
    }
}
