import React from 'react';
import { CoinIcon } from './CoinIcon';
import './StakePickerModal.css';

interface StakeOption {
    label: string;
    multiplier: number;
    stake: number;
    prize: number;
    icon: string;
    tier: 'low' | 'mid' | 'high';
}

interface Props {
    roomName: string;
    baseEntryFee: number;
    currentCoins: number;
    onSelect: (stake: number, prize: number) => void;
    onClose: () => void;
}

export const StakePickerModal: React.FC<Props> = ({
    roomName, baseEntryFee, currentCoins, onSelect, onClose
}) => {
    const options: StakeOption[] = [
        {
            label: 'Düşük',
            multiplier: 1,
            stake: baseEntryFee,
            prize: baseEntryFee * 2,
            icon: '💰',
            tier: 'low',
        },
        {
            label: 'Orta',
            multiplier: 3,
            stake: baseEntryFee * 3,
            prize: baseEntryFee * 6,
            icon: '💸',
            tier: 'mid',
        },
        {
            label: 'Yüksek',
            multiplier: 5,
            stake: baseEntryFee * 5,
            prize: baseEntryFee * 10,
            icon: '🤑',
            tier: 'high',
        },
    ];

    return (
        <div className="stake-overlay" onClick={onClose}>
            <div className="stake-card" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="stake-header">
                    <div className="stake-room-badge">{roomName}</div>
                    <h2 className="stake-title">Bahis Seç</h2>
                    <p className="stake-subtitle">Ne kadar riske gireceksin?</p>
                </div>

                {/* Divider */}
                <div className="stake-divider">
                    <span className="stake-divider-line" />
                    <span className="stake-divider-icon">🎲</span>
                    <span className="stake-divider-line" />
                </div>

                {/* Options */}
                <div className="stake-options">
                    {options.map((opt, i) => {
                        const canAfford = currentCoins >= opt.stake;
                        return (
                            <button
                                key={opt.tier}
                                className={`stake-option stake-option-${opt.tier} ${!canAfford ? 'stake-option-locked' : ''}`}
                                disabled={!canAfford}
                                onClick={() => onSelect(opt.stake, opt.prize)}
                                style={{ animationDelay: `${0.1 + i * 0.1}s` }}
                            >
                                <div className="stake-option-icon">{opt.icon}</div>
                                <div className="stake-option-label">{opt.label}</div>

                                <div className="stake-option-amounts">
                                    <div className="stake-amount-row">
                                        <span className="stake-amount-label">Bahis:</span>
                                        <span className="stake-amount-val">
                                            <CoinIcon size={14} /> {opt.stake.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="stake-amount-row stake-prize-row">
                                        <span className="stake-amount-label">Ödül:</span>
                                        <span className="stake-amount-val stake-prize-val">
                                            <CoinIcon size={14} /> {opt.prize.toLocaleString()}
                                        </span>
                                    </div>
                                </div>

                                {!canAfford && (
                                    <div className="stake-locked-badge">🔒 Yetersiz</div>
                                )}

                                <div className="stake-option-glow" />
                            </button>
                        );
                    })}
                </div>

                {/* Balance */}
                <div className="stake-balance">
                    <CoinIcon size={18} />
                    <span>Bakiye: <strong>{currentCoins.toLocaleString()}</strong></span>
                </div>

                {/* Cancel */}
                <button className="stake-cancel-btn" onClick={onClose}>
                    ← Geri Dön
                </button>
            </div>
        </div>
    );
};
