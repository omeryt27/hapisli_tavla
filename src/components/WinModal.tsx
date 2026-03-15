import React, { useEffect, useState } from 'react';
import { CoinIcon } from './CoinIcon';
import './WinModal.css';

interface WinModalProps {
    winner: string;
    isPlayerWin: boolean;
    stats?: {
        totalMoves: number;
        capturedPieces: number;
        doublesRolled: number;
    };
    // Economy props
    stake?: number;
    coinsWon?: number;
    isMars?: boolean;
    streakCount?: number;
    streakBonus?: number;
    onPlayAgain: () => void;
    onMainMenu: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
    winner, isPlayerWin, stats, onPlayAgain, onMainMenu,
    stake = 0, coinsWon = 0, isMars = false, streakCount = 0, streakBonus = 0
}) => {
    const [visible, setVisible] = useState(false);
    const [coinCounterVal, setCoinCounterVal] = useState(0);

    useEffect(() => {
        const t = setTimeout(() => setVisible(true), 300);
        return () => clearTimeout(t);
    }, []);

    // Animated coin counter
    useEffect(() => {
        if (!isPlayerWin || coinsWon === 0) return;
        const duration = 1200;
        const steps = 30;
        const stepDuration = duration / steps;
        let step = 0;

        const interval = setInterval(() => {
            step++;
            const progress = step / steps;
            // Ease out quad
            const eased = 1 - (1 - progress) * (1 - progress);
            setCoinCounterVal(Math.floor(coinsWon * eased));
            if (step >= steps) {
                clearInterval(interval);
                setCoinCounterVal(coinsWon);
            }
        }, stepDuration);

        return () => clearInterval(interval);
    }, [coinsWon, isPlayerWin]);

    return (
        <div className={`win-modal-overlay ${visible ? 'win-modal-visible' : ''}`}>
            <div className={`win-modal-card ${isPlayerWin ? 'win-card-victory' : 'win-card-defeat'}`}>
                {/* Trophy / Icon */}
                <div className="win-modal-icon">
                    {isMars && isPlayerWin ? '👑' : isPlayerWin ? '🏆' : '😔'}
                </div>

                {/* Result */}
                <h2 className="win-modal-title">
                    {isMars && isPlayerWin ? 'MARS!' : isPlayerWin ? 'TEBRİKLER!' : 'OYUN BİTTİ'}
                </h2>
                <p className="win-modal-subtitle">
                    {winner} Kazandı!
                </p>

                {/* Mars Badge */}
                {isMars && (
                    <div className="win-mars-badge">
                        ⭐ Mars — 3x Çarpan!
                    </div>
                )}

                {/* Decorative line */}
                <div className="win-modal-divider">
                    <span className="win-modal-divider-line" />
                    <span className="win-modal-divider-diamond">◆</span>
                    <span className="win-modal-divider-line" />
                </div>

                {/* Economy Summary */}
                {stake > 0 && (
                    <div className="win-economy-section">
                        {isPlayerWin ? (
                            <>
                                <div className="win-econ-row">
                                    <span className="win-econ-label">Bahis:</span>
                                    <span className="win-econ-val">
                                        <CoinIcon size={14} /> {stake.toLocaleString()}
                                    </span>
                                </div>
                                <div className="win-econ-row win-econ-highlight">
                                    <span className="win-econ-label">Kazanç:</span>
                                    <span className="win-econ-val win-econ-won">
                                        <CoinIcon size={16} /> +{coinCounterVal.toLocaleString()}
                                    </span>
                                </div>
                                {streakCount > 0 && (
                                    <div className="win-streak-badge">
                                        🔥 {streakCount} Seri {streakBonus > 0 && `(+%${Math.round(streakBonus * 100)} bonus)`}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="win-econ-row win-econ-loss">
                                <span className="win-econ-label">Kaybedilen:</span>
                                <span className="win-econ-val win-econ-lost">
                                    <CoinIcon size={14} /> -{stake.toLocaleString()}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Game Stats */}
                {stats && (
                    <div className="win-modal-stats">
                        <div className="win-stat">
                            <span className="win-stat-value">{stats.totalMoves}</span>
                            <span className="win-stat-label">Hamle</span>
                        </div>
                        <div className="win-stat">
                            <span className="win-stat-value">{stats.capturedPieces}</span>
                            <span className="win-stat-label">Vuruş</span>
                        </div>
                        <div className="win-stat">
                            <span className="win-stat-value">{stats.doublesRolled}</span>
                            <span className="win-stat-label">Çift</span>
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="win-modal-actions">
                    <button className="win-btn win-btn-primary" onClick={onPlayAgain}>
                        🎲 Tekrar Oyna
                    </button>
                    <button className="win-btn win-btn-secondary" onClick={onMainMenu}>
                        ← Ana Menü
                    </button>
                </div>
            </div>
        </div>
    );
};
