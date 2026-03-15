import { useRef, useLayoutEffect, useCallback, type RefObject } from 'react';
import type { AtomicMove, Player, From, To } from '../core/types';

const REDUCED_MOTION =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface PendingFlip {
    fromRect: DOMRect;
    to: To;
    player: Player;
    onComplete?: () => void;
}

/**
 * Find the top checker element at a given board location.
 */
function findCheckerAt(
    boardEl: HTMLElement,
    loc: From | To,
    _player: Player
): HTMLElement | null {
    if (loc === 'BAR') {
        return boardEl.querySelector(
            `[data-bar-checker="${_player}"]`
        ) as HTMLElement | null;
    }
    if (loc === 'OFF') {
        // Bear-off: no destination element to animate to
        return null;
    }
    const pointEl = boardEl.querySelector(`[data-point-index="${loc}"]`);
    if (!pointEl) return null;
    const checkers = pointEl.querySelectorAll('[data-checker]');
    return checkers.length > 0
        ? (checkers[checkers.length - 1] as HTMLElement)
        : null;
}

/**
 * FLIP animation hook for checker movement.
 *
 * Usage:
 *   1. Call `scheduleFlip(move, player, onComplete)` BEFORE setState
 *   2. Call setState (triggers re-render)
 *   3. useLayoutEffect inside the hook performs the FLIP automatically
 */
export function useFlipAnimation(
    boardRef: RefObject<HTMLElement | null>
) {
    const pendingRef = useRef<PendingFlip | null>(null);
    const isAnimating = useRef(false);

    /**
     * Schedule a FLIP animation for a move.
     * Must be called BEFORE the state update so we can capture the source rect.
     */
    const scheduleFlip = useCallback(
        (move: AtomicMove, player: Player, onComplete?: () => void) => {
            const board = boardRef.current;
            if (!board) {
                onComplete?.();
                return;
            }

            const sourceEl = findCheckerAt(board, move.from, player);
            if (!sourceEl) {
                onComplete?.();
                return;
            }

            // Bear-off: no destination to animate to, skip FLIP
            if (move.to === 'OFF') {
                onComplete?.();
                return;
            }

            pendingRef.current = {
                fromRect: sourceEl.getBoundingClientRect(),
                to: move.to,
                player,
                onComplete,
            };
            isAnimating.current = true;
        },
        [boardRef]
    );

    // After every render, check for pending FLIP and execute
    useLayoutEffect(() => {
        const pending = pendingRef.current;
        if (!pending) return;
        pendingRef.current = null;

        const board = boardRef.current;
        if (!board) {
            isAnimating.current = false;
            pending.onComplete?.();
            return;
        }

        const destEl = findCheckerAt(board, pending.to, pending.player);
        if (!destEl) {
            isAnimating.current = false;
            pending.onComplete?.();
            return;
        }

        const toRect = destEl.getBoundingClientRect();
        const dx =
            pending.fromRect.left -
            toRect.left +
            (pending.fromRect.width - toRect.width) / 2;
        const dy =
            pending.fromRect.top -
            toRect.top +
            (pending.fromRect.height - toRect.height) / 2;

        // Skip if barely moved (same position)
        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
            isAnimating.current = false;
            pending.onComplete?.();
            return;
        }

        const duration = REDUCED_MOTION ? 0 : 280; // 280ms: akıcı ama hızlı

        if (duration === 0) {
            isAnimating.current = false;
            pending.onComplete?.();
            return;
        }

        // Apply WAAPI animation (Web Animations API) to simulate a physical "lift and move" arc
        const animation = destEl.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(1)`, zIndex: 100 },
            // Midpoint: elevate slightly (scale up) to mimic picking it up
            { transform: `translate(${dx / 2}px, ${dy / 2}px) scale(1.15)`, zIndex: 100, offset: 0.5 },
            { transform: 'translate(0, 0) scale(1)', zIndex: 100 }
        ], {
            duration,
            easing: 'cubic-bezier(0.34, 1.36, 0.64, 1)', // Snappy ease-out with a tiny overshoot/bounce
            fill: 'none'
        });

        let cleaned = false;
        const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            isAnimating.current = false;
            pending.onComplete?.();
        };

        animation.onfinish = cleanup;
        animation.oncancel = cleanup;

        // Safety timeout in case WAAPI doesn't fire events
        setTimeout(cleanup, duration + 30);
    });

    return { scheduleFlip, isAnimating };
}
