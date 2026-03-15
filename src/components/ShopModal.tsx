import React, { useState } from 'react';
import { CoinIcon } from './CoinIcon';
import { DiamondIcon } from './DiamondIcon';
import './ShopModal.css';

interface ShopItem {
    id: string;
    diamonds: number;
    coins: number;
    label: string;
    icon: string;
    bonus?: string;
}

interface TLPackage {
    id: string;
    priceTL: number;
    diamonds: number;
    label: string;
    icon: string;
    popular?: boolean;
}

const SHOP_ITEMS: ShopItem[] = [
    { id: 'pack-1', diamonds: 10, coins: 50_000, label: '50K', icon: '💰' },
    { id: 'pack-2', diamonds: 25, coins: 150_000, label: '150K', icon: '💰', bonus: '+20%' },
    { id: 'pack-3', diamonds: 50, coins: 400_000, label: '400K', icon: '🤑', bonus: '+33%' },
    { id: 'pack-4', diamonds: 100, coins: 1_000_000, label: '1M', icon: '👑', bonus: '+60%' },
];

const TL_PACKAGES: TLPackage[] = [
    { id: 'tl-1', priceTL: 29.99, diamonds: 50, label: '50', icon: '💎' },
    { id: 'tl-2', priceTL: 59.99, diamonds: 120, label: '120', icon: '💎', popular: true },
    { id: 'tl-3', priceTL: 99.99, diamonds: 250, label: '250', icon: '💎' },
    { id: 'tl-4', priceTL: 199.99, diamonds: 600, label: '600', icon: '💎' },
];

interface Props {
    currentDiamonds: number;
    currentCoins: number;
    onPurchase: (diamondCost: number, coinReward: number) => boolean;
    onClose: () => void;
}

export const ShopModal: React.FC<Props> = ({
    currentDiamonds, currentCoins, onPurchase, onClose
}) => {
    const [purchasedId, setPurchasedId] = useState<string | null>(null);
    const [errorId, setErrorId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'diamonds' | 'tl'>('diamonds');

    const handleBuy = (item: ShopItem) => {
        if (currentDiamonds < item.diamonds) {
            setErrorId(item.id);
            setTimeout(() => setErrorId(null), 1000);
            return;
        }
        const success = onPurchase(item.diamonds, item.coins);
        if (success) {
            setPurchasedId(item.id);
            setTimeout(() => setPurchasedId(null), 1500);
        }
    };

    return (
        <div className="shop-overlay" onClick={onClose}>
            <div className="shop-card" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="shop-header">
                    <span className="shop-header-icon">🛒</span>
                    <h2 className="shop-title">Mağaza</h2>
                    <p className="shop-subtitle">Jeton ve elmas satın al</p>
                </div>

                {/* Tab Switcher */}
                <div className="shop-tabs">
                    <button
                        className={`shop-tab ${activeTab === 'diamonds' ? 'shop-tab-active' : ''}`}
                        onClick={() => setActiveTab('diamonds')}
                    >
                        <DiamondIcon size={14} /> Elmas → Jeton
                    </button>
                    <button
                        className={`shop-tab ${activeTab === 'tl' ? 'shop-tab-active' : ''}`}
                        onClick={() => setActiveTab('tl')}
                    >
                        ₺ Elmas Satın Al
                    </button>
                </div>

                {/* Divider */}
                <div className="shop-divider">
                    <span className="shop-divider-line" />
                    <span className="shop-divider-diamond">◆</span>
                    <span className="shop-divider-line" />
                </div>

                {/* Diamond → Coin Tab */}
                {activeTab === 'diamonds' && (
                    <div className="shop-items">
                        {SHOP_ITEMS.map((item, i) => {
                            const canAfford = currentDiamonds >= item.diamonds;
                            const justPurchased = purchasedId === item.id;
                            const hasError = errorId === item.id;

                            return (
                                <div
                                    key={item.id}
                                    className={`shop-item ${!canAfford ? 'shop-item-locked' : ''} ${justPurchased ? 'shop-item-purchased' : ''} ${hasError ? 'shop-item-error' : ''}`}
                                    style={{ animationDelay: `${i * 0.08}s` }}
                                >
                                    <div className="shop-item-left">
                                        <span className="shop-item-icon">{item.icon}</span>
                                        <div className="shop-item-info">
                                            <div className="shop-item-coins">
                                                <CoinIcon size={14} /> {item.coins.toLocaleString()}
                                            </div>
                                            {item.bonus && (
                                                <span className="shop-item-bonus">{item.bonus}</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        className="shop-buy-btn"
                                        disabled={!canAfford}
                                        onClick={() => handleBuy(item)}
                                    >
                                        {justPurchased ? (
                                            '✓'
                                        ) : (
                                            <>
                                                <DiamondIcon size={14} /> {item.diamonds}
                                            </>
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* TL → Diamond Tab */}
                {activeTab === 'tl' && (
                    <div className="shop-items">
                        {TL_PACKAGES.map((pkg, i) => (
                            <div
                                key={pkg.id}
                                className={`shop-item shop-item-tl ${pkg.popular ? 'shop-item-popular' : ''}`}
                                style={{ animationDelay: `${i * 0.08}s` }}
                            >
                                <div className="shop-item-left">
                                    <span className="shop-item-icon">{pkg.icon}</span>
                                    <div className="shop-item-info">
                                        <div className="shop-item-coins" style={{ color: '#a78bfa' }}>
                                            <DiamondIcon size={14} /> {pkg.diamonds} Elmas
                                        </div>
                                        {pkg.popular && (
                                            <span className="shop-item-bonus shop-popular-tag">🔥 Popüler</span>
                                        )}
                                    </div>
                                </div>
                                <button
                                    className="shop-buy-btn shop-buy-tl"
                                    onClick={() => { /* Placeholder — gerçek ödeme entegrasyonu */ }}
                                >
                                    ₺{pkg.priceTL.toFixed(2)}
                                </button>
                            </div>
                        ))}
                        <div className="shop-tl-note">
                            💡 Ödeme sistemi yakında aktif olacak
                        </div>
                    </div>
                )}

                {/* Balance Footer */}
                <div className="shop-balance-bar">
                    <div className="shop-balance-item">
                        <DiamondIcon size={16} />
                        <span>{currentDiamonds.toLocaleString()}</span>
                    </div>
                    <div className="shop-balance-sep">|</div>
                    <div className="shop-balance-item">
                        <CoinIcon size={16} />
                        <span>{currentCoins.toLocaleString()}</span>
                    </div>
                </div>

                <button className="shop-close-btn" onClick={onClose}>
                    ✕ Kapat
                </button>
            </div>
        </div>
    );
};
