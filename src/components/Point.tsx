import React, { type JSX } from 'react';
import type { Point as PointType } from '../core/types';
import { Checker } from './Checker';

interface PointProps {
    index: number; // 0-23
    data: PointType;
    isTop: boolean;

    isValidSource: boolean;
    isValidDest: boolean;
    destType?: 'single' | 'multi';
    moveCount?: number;
    isSelected: boolean;
    isLastMoveFrom?: boolean;  // Bu noktadan taş alındı
    isLastMoveTo?: boolean;    // Bu noktaya taş bırakıldı
    onClick: (index: number, event: React.MouseEvent) => void;
    onDoubleClick?: (index: number) => void;
    onDrop: (targetIndex: number | 'OFF') => void;
}

export const PointComponent: React.FC<PointProps> = ({
    index,
    data,
    isTop,
    isValidSource,
    isValidDest,
    destType,
    moveCount,
    isSelected,
    isLastMoveFrom = false,
    isLastMoveTo = false,
    onClick,
    onDoubleClick,
    onDrop
}) => {
    const isEven = index % 2 === 0;
    // Alternate theme point colors
    const triangleColor = isEven ? 'var(--theme-tri-light)' : 'var(--theme-tri-dark)';
    const triangleShadow = isEven ? 'var(--theme-tri-light-shadow)' : 'var(--theme-tri-dark-shadow)';

    // Overlay logic for state
    const isDest = isValidDest;
    const isSource = isValidSource;


    const containerStyle: React.CSSProperties = {
        flex: 1,
        display: 'flex',
        flexDirection: isTop ? 'column' : 'column-reverse',
        alignItems: 'center',
        position: 'relative',
        height: '100%',
        cursor: isValidSource || isValidDest ? 'pointer' : 'default',
        overflow: 'hidden', // Clip triangle
        pointerEvents: 'auto'
    };

    // The Triangle shape using CSS borders or clip-path
    // Clip-path is cleaner for responsiveness.
    const triangleStyle: React.CSSProperties = {
        position: 'absolute',
        top: isTop ? 0 : 'auto',
        bottom: !isTop ? 0 : 'auto',
        left: 0,
        right: 0,
        height: '85%', // Not full height
        backgroundColor: triangleColor,
        clipPath: isTop
            ? 'polygon(0% 0%, 100% 0%, 50% 100%)'
            : 'polygon(0% 100%, 100% 100%, 50% 0%)',
        zIndex: 1,
        boxShadow: 'inset 0 0 10px rgba(0,0,0,0.2)' // Shadow inside? clip-path clips shadow too. 
        // We can use a filter drop-shadow potentially or just linear gradient.
    };

    // Add texture/gradient to triangle with edge detail
    const triangleTexture: React.CSSProperties = {
        ...triangleStyle,
        background: triangleColor,
        filter: triangleShadow,
        pointerEvents: 'none'
    };

    // Highlight Overlay & Ring
    // Instead of a box overlay, we use a shape overlay that sits on top of the triangle
    const highlightStyle: React.CSSProperties = {
        position: 'absolute',
        top: isTop ? 0 : 'auto',
        bottom: !isTop ? 0 : 'auto',
        left: 0,
        right: 0,
        height: '85%',
        zIndex: 2,
        pointerEvents: 'none',
        transition: 'all 0.3s ease',
        clipPath: isTop
            ? 'polygon(0% 0%, 100% 0%, 50% 100%)'
            : 'polygon(0% 100%, 100% 100%, 50% 0%)',
        opacity: 0, // Hidden by default
    };

    // Checkers Container
    const checkersEnvStyle: React.CSSProperties = {
        zIndex: 5,
        display: 'flex',
        flexDirection: isTop ? 'column' : 'column-reverse',
        alignItems: 'center',
        width: '100%',
        paddingTop: isTop ? '10px' : 0,
        paddingBottom: !isTop ? '10px' : 0,
        pointerEvents: 'auto', // Allow checker drag events to fire
        transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)', // Bouncy lift
        '--lift-dir': isTop ? '4px' : '-4px' // Direction of lift depends on top/bottom
    } as React.CSSProperties;

    if (isSelected) {
        // Selected Checker: Solid but soft bright gold
        highlightStyle.opacity = 1;
        highlightStyle.background = 'rgba(255, 215, 0, 0.45)'; // Distinct, warm gold tint
        highlightStyle.filter = 'drop-shadow(0 0 5px rgba(255, 215, 0, 0.6))';
        highlightStyle.boxShadow = 'inset 0 0 10px rgba(230, 180, 0, 0.8)';
        // Lift checkers container slightly
        checkersEnvStyle.transform = 'translateY(var(--lift-dir, -6px)) scale(1.05)';
    } else if (isDest) {
        if (destType === 'multi') {
            // Multi-step: Noticeable gold with dotted pattern
            highlightStyle.opacity = 1;
            highlightStyle.background = 'rgba(255, 200, 50, 0.4)';
            highlightStyle.boxShadow = 'inset 0 0 0 2px rgba(255, 200, 50, 0.9), inset 0 0 12px rgba(255, 200, 50, 0.5)';
            highlightStyle.backgroundImage = 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)';
            highlightStyle.backgroundSize = '4px 4px';
            highlightStyle.animation = 'pulse-gold-glow 1.5s infinite ease-in-out';
            highlightStyle.zIndex = 3;
        } else {
            // Single-step: Glowing pure gold
            highlightStyle.opacity = 1;
            highlightStyle.background = 'rgba(255, 220, 80, 0.35)'; // High legibility but not blinding
            highlightStyle.boxShadow = 'inset 0 0 0 2px rgba(255, 220, 80, 0.7), inset 0 0 15px rgba(255, 220, 80, 0.5)';
            highlightStyle.animation = 'pulse-gold-glow 1.5s infinite ease-in-out';
            highlightStyle.zIndex = 3;
        }
    } else if (isSource) {
        // Valid Source: Very subtle wash of gold
        highlightStyle.opacity = 1;
        highlightStyle.background = 'rgba(255, 230, 100, 0.2)';
        highlightStyle.boxShadow = 'inset 0 0 5px rgba(255, 230, 100, 0.3)';
        containerStyle.cursor = 'pointer';
    } else if (isLastMoveFrom) {
        // Son hamle kaynağı: Kırmızımsı glow, fade-out animasyonlu
        highlightStyle.opacity = 1;
        highlightStyle.background = 'rgba(255, 80, 60, 0.25)';
        highlightStyle.boxShadow = 'inset 0 0 0 2px rgba(255, 100, 80, 0.6), inset 0 0 12px rgba(255, 80, 60, 0.4)';
        highlightStyle.animation = 'last-move-from-fade 1.8s ease-out forwards';
        highlightStyle.zIndex = 3;
    } else if (isLastMoveTo) {
        // Son hamle hedefi: Mavi-yeşil glow, fade-out animasyonlu
        highlightStyle.opacity = 1;
        highlightStyle.background = 'rgba(80, 200, 140, 0.28)';
        highlightStyle.boxShadow = 'inset 0 0 0 2px rgba(80, 200, 140, 0.7), inset 0 0 14px rgba(60, 180, 120, 0.5)';
        highlightStyle.animation = 'last-move-to-fade 1.8s ease-out forwards';
        highlightStyle.zIndex = 3;
    }

    const renderCheckers = () => {
        const checkers: JSX.Element[] = [];

        // 1. PINNED CHECKERS (Render first so they are at the bottom)
        const pinnedWhite = data.pinned?.['WHITE'] || 0;
        const pinnedBlack = data.pinned?.['BLACK'] || 0;

        // Show pinned WHITE
        for (let i = 0; i < pinnedWhite; i++) {
            checkers.push(<Checker key={`pinned-white-${i}`} owner={'WHITE'} count={1} />);
        }
        // Show pinned BLACK
        for (let i = 0; i < pinnedBlack; i++) {
            checkers.push(<Checker key={`pinned-black-${i}`} owner={'BLACK'} count={1} />);
        }

        // 2. TOP CHECKERS
        if (data.count === 0 || !data.owner) {
            // If only pinned exist, they are rendered above.
            return checkers.length > 0 ? checkers : null;
        }

        const maxRender = 5;
        const overflow = data.count > maxRender;
        const limit = overflow ? maxRender : data.count;

        for (let i = 0; i < limit; i++) {
            const showCount = i === limit - 1 && overflow ? data.count : undefined;
            const isTopChecker = i === limit - 1;
            const canDrag = isTopChecker && isValidSource;

            checkers.push(
                <Checker
                    key={`top-${i}`}
                    owner={data.owner}
                    count={showCount}
                    isDraggable={canDrag}
                    onDragStart={() => onClick(index, { shiftKey: false } as any)}
                    onDrop={onDrop}
                />
            );
        }

        return checkers;
    };

    return (
        <div
            onClick={(e) => onClick(index, e)}
            onDoubleClick={() => {
                if (onDoubleClick) {
                    onDoubleClick(index);
                }
            }}
            data-point-index={index}
            style={containerStyle}
        >
            {/* Background of the point column (board surface) is handled by parent quadrant */}

            {/* The Triangle Texture (Base) */}
            <div style={triangleTexture} />

            {/* The Shape-Matching Highlight Overlay */}
            <div style={highlightStyle} />

            {/* Optional Container Glow for Selected */}
            {isSelected && <div style={{
                position: 'absolute', inset: -4,
                background: 'radial-gradient(circle at center, rgba(255,215,0,0.15) 0%, transparent 70%)',
                zIndex: 0, pointerEvents: 'none'
            }} />}

            {/* Move Count Badge for Multi-step */}
            {isDest && destType === 'multi' && moveCount && moveCount > 1 && (
                <div style={{
                    position: 'absolute',
                    top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    width: '22px', height: '22px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--gold-200), var(--gold-400))',
                    color: '#1a1008',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 'bold', fontSize: '12px',
                    boxShadow: '0 0 10px rgba(212, 175, 55, 0.6), 0 2px 4px rgba(0,0,0,0.3)',
                    zIndex: 10,
                    pointerEvents: 'none',
                    animation: 'bounce-badge 2s infinite'
                }}>
                    {moveCount}
                </div>
            )}

            {/* Checkers */}
            <div style={checkersEnvStyle}>
                {renderCheckers()}
            </div>
        </div>
    );
};
