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

export const PointComponent: React.FC<PointProps & { isHitTarget?: boolean }> = ({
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
    isHitTarget = false,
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

    // Highlight logic
    // We only need simple triangle state now. Actually, triangle doesn't change color anymore,
    // so we can remove highlightStyle entirely from the column overlay.
    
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
        // Removed the global transform bounce for selection, we will handle it per checker
    } as React.CSSProperties;

    // Use the `isHitTarget` prop passed from GameBoard to determine if this destination is a hit/pin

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
        // 2. TOP CHECKERS
        if (data.count > 0 && data.owner) {
            const maxRender = 5;
            const overflow = data.count > maxRender;
            const limit = overflow ? maxRender : data.count;

            for (let i = 0; i < limit; i++) {
                const showCount = i === limit - 1 && overflow ? data.count : undefined;
                const isTopChecker = i === limit - 1;
                const canDrag = isTopChecker && isValidSource;
                const isThisSelected = isTopChecker && isSelected;

                checkers.push(
                    <Checker
                        key={`top-${i}`}
                        owner={data.owner}
                        count={showCount}
                        isDraggable={canDrag}
                        isSelected={isThisSelected}
                        onDragStart={() => onClick(index, { shiftKey: false } as any)}
                        onDrop={onDrop}
                    />
                );
            }
        }

        // 3. TARGET HIGHLIGHT (Ghost Checker)
        // If this column is a valid destination, render a checker-sized circle where the NEXT checker would go.
        if (isDest) {
            // We get `isHitTarget` directly as a prop now.

            const targetSize = 16; // Small distinct dot

            const isMulti = destType === 'multi';

            // Determine if it's a hit styling
            const targetBg = isHitTarget ? 'rgba(239, 68, 68, 0.9)' : 'rgba(255, 215, 0, 0.9)';
            const targetBorder = isHitTarget ? '2px solid #fff' : '2px solid #fff';
            const targetShadow = isHitTarget 
                ? '0 2px 6px rgba(239, 68, 68, 0.8)'
                : '0 2px 6px rgba(255, 215, 0, 0.8)';

            checkers.push(
                <div key="target-indicator" style={{
                    width: `${targetSize}px`,
                    height: `${targetSize}px`,
                    borderRadius: '50%',
                    margin: '0 auto',
                    marginTop: data.count > 0 ? '11px' : '0', // Offset from the bottom or top checker
                    position: 'relative',
                    zIndex: 20,
                    pointerEvents: 'none', // Let clicks pass through to the column
                    boxShadow: targetShadow,
                    background: targetBg,
                    border: targetBorder,
                    backdropFilter: 'blur(1px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }} className="checker-target">
                    {isMulti && moveCount && moveCount > 1 && (
                        <div style={{
                            width: '20px', height: '20px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--gold-200), var(--gold-400))',
                            color: '#1a1008',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 'bold', fontSize: '11px',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                        }}>
                            {moveCount}
                        </div>
                    )}
                </div>
            );
        }

        // 4. SOURCE / RECENT INDICATORS (Optional small pips)
        if (isLastMoveFrom || isLastMoveTo) {
            // Can render a small dot at the base or very top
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

            {/* Removed shape-matching highlights, relying on Ghost Checker target instead */}

            {/* Checkers & Ghost Target */}
            <div style={checkersEnvStyle}>
                {renderCheckers()}
            </div>
        </div>
    );
};
