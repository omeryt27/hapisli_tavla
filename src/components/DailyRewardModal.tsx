import React, { useState, useEffect } from 'react';
import { DAILY_REWARDS, type DailyReward } from '../hooks/useEconomy';
import { CoinIcon } from './CoinIcon';
import { DiamondIcon } from './DiamondIcon';
import './DailyRewardModal.css';

interface Props {
    currentDay: number;         // 0 = not started, 1-7
    lastClaimDate: string | null;
    onClaim: () => DailyReward | null;
    onClose: () => void;
}

export const DailyRewardModal: React.FC<Props> = ({
    currentDay, lastClaimDate, onClaim, onClose
}) => {
    const [claimed, setClaimed] = useState(false);
    const [claimedReward, setClaimedReward] = useState<DailyReward | null>(null);
    const [showConfetti, setShowConfetti] = useState(false);

    // Determine which day we're on
    const yesterday = (() => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d.toISOString().split('T')[0];
    })();

    let claimDay: number;
    if (lastClaimDate === yesterday) {
        claimDay = currentDay >= 7 ? 1 : currentDay + 1;
    } else {
        claimDay = 1;
    }

    const handleClaim = () => {
        const reward = onClaim();
        if (reward) {
            setClaimedReward(reward);
            setClaimed(true);
            setShowConfetti(true);
        }
    };

    useEffect(() => {
        if (showConfetti) {
            const t = setTimeout(() => setShowConfetti(false), 2000);
            return () => clearTimeout(t);
        }
    }, [showConfetti]);

    return (
        <div className="daily-overlay" onClick={claimed ? onClose : undefined}>
            <div className="daily-card" onClick={e => e.stopPropagation()}>
                {/* Confetti Burst */}
                {showConfetti && (
                    <div className="daily-confetti">
                        {Array.from({ length: 20 }).map((_, i) => (
                            <div
                                key={i}
                                className="daily-confetti-piece"
                                style={{
                                    left: `${Math.random() * 100}%`,
                                    animationDelay: `${Math.random() * 0.5}s`,
                                    backgroundColor: ['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#f7dc6f'][i % 5],
                                }}
                            />
                        ))}
                    </div>
                )}

                {/* Header */}
                <div className="daily-header">
                    <div className="daily-icon-wrap">
                        <span className="daily-icon">🎁</span>
                    </div>
                    <h2 className="daily-title">Günlük Ödül</h2>
                    <p className="daily-subtitle">Her gün gel, daha çok kazan!</p>
                </div>

                {/* Calendar Grid */}
                <div className="daily-calendar">
                    {DAILY_REWARDS.map((reward, i) => {
                        const dayNum = i + 1;
                        const isPast = dayNum < claimDay;
                        const isCurrent = dayNum === claimDay && !claimed;
                        const isJustClaimed = dayNum === claimDay && claimed;

                        return (
                            <div
                                key={dayNum}
                                className={`daily-day ${isPast ? 'daily-day-past' : ''} ${isCurrent ? 'daily-day-current' : ''} ${isJustClaimed ? 'daily-day-claimed' : ''}`}
                                style={{ animationDelay: `${i * 0.06}s` }}
                            >
                                <div className="daily-day-num">Gün {dayNum}</div>
                                <div className="daily-day-icon">{reward.icon}</div>
                                <div className="daily-day-val">
                                    {reward.coins > 0 && (
                                        <span className="daily-coin-val">
                                            <CoinIcon size={10} /> {reward.coins >= 1000 ? `${(reward.coins / 1000).toFixed(0)}K` : reward.coins}
                                        </span>
                                    )}
                                    {reward.diamonds > 0 && (
                                        <span className="daily-diamond-val">
                                            <DiamondIcon size={10} /> {reward.diamonds}
                                        </span>
                                    )}
                                </div>
                                {isPast && <div className="daily-day-check">✓</div>}
                            </div>
                        );
                    })}
                </div>

                {/* Claim / Close */}
                {!claimed ? (
                    <button className="daily-claim-btn" onClick={handleClaim}>
                        <span className="daily-claim-pulse" />
                        🎁 Ödülü Al!
                    </button>
                ) : (
                    <div className="daily-claimed-section">
                        <div className="daily-claimed-text">
                            {claimedReward && (
                                <>
                                    {claimedReward.coins > 0 && (
                                        <span className="daily-reward-pop">
                                            +{claimedReward.coins.toLocaleString()} <CoinIcon size={16} />
                                        </span>
                                    )}
                                    {claimedReward.diamonds > 0 && (
                                        <span className="daily-reward-pop daily-reward-diamond-pop">
                                            +{claimedReward.diamonds} <DiamondIcon size={16} />
                                        </span>
                                    )}
                                </>
                            )}
                        </div>
                        <button className="daily-close-btn" onClick={onClose}>
                            Devam Et →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
