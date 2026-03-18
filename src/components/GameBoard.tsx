import React from 'react';
import type { GameState, Player, AtomicMove } from '../core/types';
import { PointComponent } from './Point';
import { Checker } from './Checker';
import { PLAYER_WHITE, PLAYER_BLACK } from '../core/constants';

interface GameBoardProps {
    gameState: GameState;
    validSources: Set<number | 'BAR'>;
    validDestinations: Map<number | 'OFF', { type: 'single' | 'multi', sequences: AtomicMove[][] }>;
    selectedSource: number | 'BAR' | null;
    onSelectSource: (source: number | 'BAR') => void;
    onSelectDest: (dest: number | 'OFF', event?: React.MouseEvent) => void;
    onDoubleClickDest?: (dest: number) => void;
    lastMove?: { from: number | 'BAR'; to: number | 'OFF' } | null;
}

export const GameBoard: React.FC<GameBoardProps> = ({
    gameState, validSources, validDestinations, selectedSource, onSelectSource, onSelectDest, onDoubleClickDest, lastMove
}) => {

    // We adjust the board height based on width automatically via CSS aspect-ratio in modern browsers,
    // or just let it flex.

    // Data setup
    const quad1 = [12, 13, 14, 15, 16, 17]; // Top Left
    const quad2 = [18, 19, 20, 21, 22, 23]; // Top Right
    const quad3 = [11, 10, 9, 8, 7, 6];     // Bottom Left
    const quad4 = [5, 4, 3, 2, 1, 0];       // Bottom Right

    // Styles for the Frame
    const frameStyle: React.CSSProperties = {
        background: `
            repeating-linear-gradient(
                90deg,
                rgba(120,70,30,0.08) 0px,
                transparent 2px,
                transparent 8px,
                rgba(120,70,30,0.05) 10px
            ),
            repeating-linear-gradient(
                0deg,
                rgba(0,0,0,0.03) 0px,
                transparent 1px,
                transparent 20px
            ),
            linear-gradient(to right bottom, var(--theme-bg-outer), var(--theme-bg-outer))
        `,
        padding: '20px',
        borderRadius: '8px',
        boxShadow: `
            inset 0 0 30px rgba(0,0,0,0.8),
            inset 0 2px 0 rgba(255,255,255,0.06),
            0 10px 40px rgba(0,0,0,0.6),
            0 0 0 1px rgba(255,255,255,0.05)
        `,
        border: '4px solid #000',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        maxWidth: '900px',
        width: '100%',
        aspectRatio: '1.4 / 1',
        position: 'relative',
        userSelect: 'none'
    };

    const innerBoardStyle: React.CSSProperties = {
        flex: 1,
        display: 'flex',
        border: '2px solid rgba(0,0,0,0.6)',
        borderImage: 'linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(0,0,0,0.5)) 1',
        background: 'var(--theme-bg-inner)',
        borderRadius: '4px',
        overflow: 'hidden',
        boxShadow: 'inset 0 0 8px rgba(0,0,0,0.5)'
    };

    const quadrantStyle: React.CSSProperties = {
        flex: 1,
        display: 'flex',
        position: 'relative' // For texture
    };

    // Simple bar styling
    const barStyle: React.CSSProperties = {
        width: '50px',
        background: `
            repeating-linear-gradient(
                145deg,
                rgba(80,50,20,0.1) 0px,
                transparent 1px,
                transparent 3px
            ),
            var(--theme-bg-outer)
        `,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'inset 0 0 15px rgba(0,0,0,0.7), inset 0 0 3px rgba(0,0,0,0.3)',
        borderLeft: '1px solid rgba(212,175,55,0.1)',
        borderRight: '1px solid rgba(212,175,55,0.1)',
        zIndex: 2,
        pointerEvents: 'auto'
    };

    // Bar Click Interactions
    const handleBarClick = (player: Player) => {
        if (player !== gameState.turn) return;
        if (validSources.has('BAR')) {
            onSelectSource('BAR');
        } else if (selectedSource === 'BAR') {
            onSelectSource('BAR'); // Toggle off
        }
    };

    // Off Section (Bear off)
    // In this premium design, let's put it on the right side as a separate attached tray or just inside the frame?
    // Standard is right side plain.
    const offStyle: React.CSSProperties = {
        width: '60px',
        background: 'var(--theme-bg-outer)',
        display: 'flex',
        flexDirection: 'column',
        borderLeft: '4px solid #150a05',
        boxShadow: 'inset 5px 0 10px rgba(0,0,0,0.5)',
        pointerEvents: 'auto'
    };

    const renderQuadrant = (indices: number[], isTop: boolean) => (
        <div style={quadrantStyle}>
            {/* Simple Felt Texture overlay */}
            <div style={{
                position: 'absolute', inset: 0,
                backgroundImage: 'var(--felt-texture)',
                opacity: 0.2, pointerEvents: 'none'
            }} />

            {indices.map(idx => {
                const destInfo = validDestinations.get(idx);
                const isDest = destInfo !== undefined;
                
                // Determine if landing here is a Hit/Pin based on sequences array
                let isHitTarget = false;
                if (destInfo) {
                    // Check if any of the valid sequences landing exactly here ends with isHit === true
                    isHitTarget = destInfo.sequences.some(seq => {
                        const lastMove = seq[seq.length - 1];
                        return lastMove && lastMove.to === idx && lastMove.isHit;
                    });
                }

                return (
                    <PointComponent
                        key={idx}
                        index={idx}
                        data={gameState.board[idx]}
                        isTop={isTop}
                        isValidSource={validSources.has(idx)}
                        isValidDest={isDest}
                        isHitTarget={isHitTarget}
                        destType={destInfo?.type}
                        moveCount={destInfo?.type === 'multi' ? destInfo.sequences[0].length : undefined}
                        isSelected={selectedSource === idx}
                        isLastMoveFrom={typeof lastMove?.from === 'number' && lastMove.from === idx}
                        isLastMoveTo={typeof lastMove?.to === 'number' && lastMove.to === idx}
                        onClick={(idx, e) => {
                            if (destInfo) {
                                onSelectDest(idx, e);
                            } else if (validSources.has(idx) || selectedSource === idx) {
                                onSelectSource(idx);
                            }
                        }}
                        onDoubleClick={(idx) => {
                            if (destInfo && onDoubleClickDest) {
                                onDoubleClickDest(idx);
                            }
                        }}
                        onDrop={(targetIndex) => {
                            onSelectDest(targetIndex);
                        }}
                    />
                );
            })}
        </div>
    );

    // Render Bar Checkers
    const renderBar = () => {
        const topBarCheckers = gameState.bar.BLACK > 0 ? gameState.bar.BLACK : 0;
        const bottomBarCheckers = gameState.bar.WHITE > 0 ? gameState.bar.WHITE : 0;

        return (
            <div style={barStyle}>
                {/* Top Half (Black) */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', paddingTop: 20 }}>
                    {topBarCheckers > 0 && (
                        <div
                            data-bar-checker={PLAYER_BLACK}
                            onClick={() => handleBarClick(PLAYER_BLACK)}
                            style={{
                                cursor: gameState.turn === 'BLACK' && validSources.has('BAR') ? 'pointer' : 'default',
                                opacity: gameState.turn === 'BLACK' && validSources.has('BAR') ? 1 : 0.8
                            }}
                        >
                            <Checker owner={PLAYER_BLACK} count={topBarCheckers} />
                            {/* Visual indicator if selected? */}
                        </div>
                    )}
                </div>

                {/* Bottom Half (White) */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 20 }}>
                    {bottomBarCheckers > 0 && (
                        <div
                            data-bar-checker={PLAYER_WHITE}
                            onClick={() => handleBarClick(PLAYER_WHITE)}
                            style={{
                                cursor: gameState.turn === 'WHITE' && validSources.has('BAR') ? 'pointer' : 'default',
                                position: 'relative'
                            }}
                        >
                            <Checker owner={PLAYER_WHITE} count={bottomBarCheckers} />

                            {(selectedSource === 'BAR' && gameState.turn === 'WHITE') && (
                                <div style={{
                                    position: 'absolute', top: -5, left: -5, right: -5, bottom: -5,
                                    border: '2px solid var(--highlight-selected)',
                                    borderRadius: '50%',
                                    pointerEvents: 'none'
                                }} />
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div style={frameStyle}>
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', boxShadow: '0 0 10px rgba(0,0,0,0.5)' }}>

                {/* Main Board Area */}
                <div style={innerBoardStyle}>

                    {/* Left Side */}
                    <div style={{ flex: 6, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ flex: 1, display: 'flex' }}>{renderQuadrant(quad1, true)}</div>
                        <div style={{ flex: 1, display: 'flex' }}>{renderQuadrant(quad3, false)}</div>
                    </div>

                    {/* BAR */}
                    {renderBar()}

                    {/* Right Side */}
                    <div style={{ flex: 6, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ flex: 1, display: 'flex' }}>{renderQuadrant(quad2, true)}</div>
                        <div style={{ flex: 1, display: 'flex' }}>{renderQuadrant(quad4, false)}</div>
                    </div>

                </div>

                {/* OFF TRAY (Right attached) */}
                <div style={offStyle} data-target="OFF">
                    {/* Black Off (top) */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 12, gap: 4, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                        {gameState.off.BLACK > 0 && (
                            <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--gold-200)', letterSpacing: 1 }}>{gameState.off.BLACK}</span>
                        )}
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2, padding: '0 4px' }}>
                            {Array.from({ length: gameState.off.BLACK }, (_, i) => (
                                <div key={i} style={{
                                    width: 14, height: 14, borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #333, #111)',
                                    border: '1px solid #555',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.5)'
                                }} />
                            ))}
                        </div>
                    </div>

                    {/* White Off (bottom) */}
                    <div
                        onClick={() => { if (validDestinations.has('OFF')) onSelectDest('OFF'); }}
                        style={{
                            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 12, gap: 4,
                            cursor: validDestinations.has('OFF') ? 'pointer' : 'default',
                            position: 'relative',
                            pointerEvents: 'auto'
                        }}
                    >
                        {validDestinations.has('OFF') && (
                            <div style={{
                                position: 'absolute',
                                bottom: '20px', left: '50%', transform: 'translateX(-50%)',
                                width: '16px', height: '16px',
                                borderRadius: '50%',
                                boxShadow: '0 2px 6px rgba(255, 215, 0, 0.8)',
                                background: 'rgba(255, 215, 0, 0.9)',
                                border: '2px solid #fff',
                                backdropFilter: 'blur(1px)',
                                zIndex: 0,
                                pointerEvents: 'none'
                             }} className="checker-target" />
                        )}
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2, padding: '0 4px', zIndex: 1 }}>
                            {Array.from({ length: gameState.off.WHITE }, (_, i) => (
                                <div key={i} style={{
                                    width: 14, height: 14, borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #fff, #ddd)',
                                    border: '1px solid #bbb',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                                }} />
                            ))}
                        </div>
                        {gameState.off.WHITE > 0 && (
                            <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--gold-200)', letterSpacing: 1 }}>{gameState.off.WHITE}</span>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};
