import React, { useState, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom';
import type { Player } from '../core/types';

interface CheckerProps {
    owner: Player;
    count?: number;
    isDraggable?: boolean;
    onDragStart?: () => void;
    onDrop?: (targetIndex: number | 'OFF') => void;
    styleOverrides?: React.CSSProperties;
    isSelected?: boolean;
}

const DRAG_THRESHOLD = 5;

export const Checker: React.FC<CheckerProps> = ({ owner, count, isDraggable, onDragStart, onDrop, styleOverrides, isSelected }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
    const ref = useRef<HTMLDivElement>(null);
    const dragOffset = useRef({ x: 0, y: 0 });
    const pointerStart = useRef({ x: 0, y: 0 });
    const pendingDrag = useRef(false);
    const rafId = useRef<number>(0);

    const size = 38;
    const isWhite = owner === 'WHITE';

    // Pointer Events
    const onPointerDown = useCallback((e: React.PointerEvent) => {
        if (!isDraggable) return;
        e.preventDefault();
        e.stopPropagation();
        const element = ref.current;
        if (element) {
            const rect = element.getBoundingClientRect();
            pointerStart.current = { x: e.clientX, y: e.clientY };
            dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            setDragPos({ x: rect.left, y: rect.top });
            pendingDrag.current = true;
            element.setPointerCapture(e.pointerId);
        }
    }, [isDraggable]);

    const onPointerMove = useCallback((e: React.PointerEvent) => {
        if (!pendingDrag.current && !isDragging) return;
        const dx = e.clientX - pointerStart.current.x;
        const dy = e.clientY - pointerStart.current.y;

        if (pendingDrag.current && !isDragging) {
            if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
            pendingDrag.current = false;
            if (onDragStart) onDragStart();
            setIsDragging(true);
        }

        if (rafId.current) cancelAnimationFrame(rafId.current);
        rafId.current = requestAnimationFrame(() => {
            setDragPos({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y });
        });
    }, [isDragging, onDragStart]);

    const onPointerUp = useCallback((e: React.PointerEvent) => {
        if (pendingDrag.current) {
            pendingDrag.current = false;
            const element = ref.current;
            if (element) { try { element.releasePointerCapture(e.pointerId); } catch { /* ok */ } }
            return;
        }
        if (!isDragging) return;
        setIsDragging(false);
        pendingDrag.current = false;
        if (rafId.current) cancelAnimationFrame(rafId.current);

        const element = ref.current;
        if (element) {
            try { element.releasePointerCapture(e.pointerId); } catch { /* ok */ }
            const dropTarget = document.elementFromPoint(e.clientX, e.clientY);
            if (dropTarget) {
                const pointEl = dropTarget.closest('[data-point-index]');
                const offEl = dropTarget.closest('[data-target="OFF"]');
                if (pointEl) {
                    const idxStr = pointEl.getAttribute('data-point-index');
                    if (idxStr && onDrop) onDrop(parseInt(idxStr, 10));
                } else if (offEl) {
                    if (onDrop) onDrop('OFF');
                }
            }
        }
    }, [isDragging, onDrop]);

    const onPointerCancel = useCallback((e: React.PointerEvent) => {
        setIsDragging(false);
        pendingDrag.current = false;
        if (rafId.current) cancelAnimationFrame(rafId.current);
        const element = ref.current;
        if (element) { try { element.releasePointerCapture(e.pointerId); } catch { /* ok */ } }
    }, []);

    // ═══ 3D Checker Style ═══
    const baseStyle: React.CSSProperties = {
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        zIndex: 10,
        position: 'relative',

        // 3D layered background from theme
        background: isWhite ? 'var(--theme-checker-p1-bg)' : 'var(--theme-checker-p2-bg)',

        // Edge/rim — simulates thickness
        border: `2px solid ${isWhite ? 'var(--theme-checker-p1-border)' : 'var(--theme-checker-p2-border)'}`,

        // Multi-layer 3D shadow
        boxShadow: `
            var(--shadow-checker),
            inset 0 2px 4px rgba(255,255,255, ${isWhite ? 0.7 : 0.1}),
            inset 0 -3px 5px rgba(0,0,0, ${isWhite ? 0.15 : 0.5}),
            inset 2px 0 3px rgba(255,255,255, ${isWhite ? 0.3 : 0.05}),
            inset -2px 0 3px rgba(0,0,0, ${isWhite ? 0.08 : 0.3}),
            0 0 0 0.5px rgba(0,0,0,0.15)
        `,

        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: isWhite ? '#555' : '#bbb',
        fontWeight: 'bold',
        fontSize: '11px',
        textShadow: isWhite ? '0 1px 0 rgba(255,255,255,0.6)' : '0 1px 0 rgba(0,0,0,0.8)',
    };

    const originalStyle: React.CSSProperties = {
        ...baseStyle,
        margin: '0 auto',
        marginTop: '-12px',
        touchAction: 'none',
        cursor: isDraggable ? 'grab' : 'default',
        opacity: isDragging ? 0.25 : 1,
        willChange: 'transform',
        transition: 'transform 0.2s var(--easing-bounce), box-shadow 0.2s ease, filter 0.2s',
        filter: isSelected ? 'brightness(1.2) drop-shadow(0 0 8px rgba(255, 215, 0, 0.8))' : 'none',
        border: isSelected ? '2px solid rgba(255, 215, 0, 1)' : baseStyle.border,
        ...styleOverrides
    };

    const ghostStyle: React.CSSProperties = {
        ...baseStyle,
        position: 'fixed',
        left: 0,
        top: 0,
        transform: `translate(${dragPos.x}px, ${dragPos.y}px) scale(1.15)`,
        zIndex: 99999,
        pointerEvents: 'none',
        boxShadow: `
            0 12px 28px rgba(0,0,0,0.5),
            0 4px 8px rgba(0,0,0,0.3),
            inset 0 2px 4px rgba(255,255,255, ${isWhite ? 0.7 : 0.1}),
            inset 0 -3px 5px rgba(0,0,0, ${isWhite ? 0.15 : 0.5})
        `,
        cursor: 'grabbing',
        width: `${size * 1.1}px`,
        height: `${size * 1.1}px`,
        willChange: 'transform',
    };

    // Premium badge for count
    const badgeContent = count && count > 1 ? (
        <div style={{
            pointerEvents: 'none',
            backgroundColor: isWhite ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.85)',
            color: isWhite ? '#fff' : '#111',
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '10px',
            fontWeight: 800,
            lineHeight: 1,
            boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
            border: `1px solid ${isWhite ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`,
        }}>
            {count}
        </div>
    ) : <div style={{ pointerEvents: 'none' }} />;

    return (
        <>
            <div
                ref={ref}
                data-checker=""
                style={originalStyle}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
            >
                {badgeContent}
            </div>

            {isDragging && ReactDOM.createPortal(
                <div style={ghostStyle}>
                    {badgeContent}
                </div>,
                document.body
            )}
        </>
    );
};
