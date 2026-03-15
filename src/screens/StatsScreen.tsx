import { useStats } from '../hooks/useStats';
import { CoinIcon } from '../components/CoinIcon';

interface Props {
    onBack: () => void;
}

export function StatsScreen({ onBack }: Props) {
    const { stats, getWinRate } = useStats();

    const statItems = [
        { label: 'Toplam Oyun', value: stats.totalGames.toString(), icon: '🎮' },
        { label: 'Kazanılan', value: stats.wins.toString(), icon: '🏆' },
        { label: 'Kaybedilen', value: stats.losses.toString(), icon: '💔' },
        { label: 'Kazanma Oranı', value: getWinRate(), icon: '📈' },
        { label: 'En Uzun Seri', value: stats.bestStreak.toString(), icon: '🔥' },
        { label: 'Mevcut Seri', value: stats.currentStreak.toString(), icon: '⚡' },
        { label: 'Mars Galibiyeti', value: stats.marsWins.toString(), icon: '👑' },
        { label: 'Atılan Zar', value: (stats.totalDiceRolled * 2).toString(), icon: '🎲' },
        { label: 'Mars Mağlubiyeti', value: stats.marsLosses.toString(), icon: '😵' },
    ];

    return (
        <div className="menu-screen">
            <div className="menu-card stats-card">
                <h2 className="stats-title">📊 İstatistikler</h2>

                <div className="stats-grid">
                    {statItems.map((item, i) => (
                        <div
                            key={item.label}
                            className="stat-item"
                            style={{ animationDelay: `${i * 0.06}s` }}
                        >
                            <div className="stat-icon">{item.icon}</div>
                            <div className="stat-value">{item.value}</div>
                            <div className="stat-label">{item.label}</div>
                        </div>
                    ))}
                </div>

                {/* Economy Stats */}
                <div className="stats-economy-section">
                    <h3 style={{ color: 'var(--gold-400, #d4af37)', fontSize: '0.85rem', letterSpacing: '2px', textAlign: 'center', margin: '0 0 8px' }}>
                        💰 EKONOMİ
                    </h3>
                    <div style={{ display: 'flex', justifyContent: 'space-around', gap: '12px' }}>
                        <div className="stat-item" style={{ animationDelay: '0.5s' }}>
                            <div className="stat-icon" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CoinIcon size={16} />
                            </div>
                            <div className="stat-value" style={{ color: '#4ade80' }}>
                                {stats.totalCoinsWon >= 1_000_000
                                    ? `${(stats.totalCoinsWon / 1_000_000).toFixed(1)}M`
                                    : stats.totalCoinsWon >= 1_000
                                        ? `${(stats.totalCoinsWon / 1_000).toFixed(0)}K`
                                        : stats.totalCoinsWon.toLocaleString()}
                            </div>
                            <div className="stat-label">Toplam Kazanç</div>
                        </div>
                        <div className="stat-item" style={{ animationDelay: '0.55s' }}>
                            <div className="stat-icon" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CoinIcon size={16} />
                            </div>
                            <div className="stat-value" style={{ color: '#f87171' }}>
                                {stats.totalCoinsLost >= 1_000_000
                                    ? `${(stats.totalCoinsLost / 1_000_000).toFixed(1)}M`
                                    : stats.totalCoinsLost >= 1_000
                                        ? `${(stats.totalCoinsLost / 1_000).toFixed(0)}K`
                                        : stats.totalCoinsLost.toLocaleString()}
                            </div>
                            <div className="stat-label">Toplam Kayıp</div>
                        </div>
                        <div className="stat-item" style={{ animationDelay: '0.6s' }}>
                            <div className="stat-icon">📊</div>
                            <div className="stat-value" style={{
                                color: (stats.totalCoinsWon - stats.totalCoinsLost) >= 0 ? '#4ade80' : '#f87171'
                            }}>
                                {(() => {
                                    const net = stats.totalCoinsWon - stats.totalCoinsLost;
                                    const prefix = net >= 0 ? '+' : '';
                                    const abs = Math.abs(net);
                                    if (abs >= 1_000_000) return `${prefix}${(net / 1_000_000).toFixed(1)}M`;
                                    if (abs >= 1_000) return `${prefix}${(net / 1_000).toFixed(0)}K`;
                                    return `${prefix}${net.toLocaleString()}`;
                                })()}
                            </div>
                            <div className="stat-label">Net Kâr/Zarar</div>
                        </div>
                    </div>
                </div>

                <button
                    className="menu-back-btn"
                    onClick={onBack}
                    style={{ marginTop: '8px' }}
                >
                    ← Ana Menü
                </button>
            </div>
        </div>
    );
}
