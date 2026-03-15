import { useEconomy } from '../hooks/useEconomy';
import { BOARD_THEMES, type BoardTheme } from '../core/boardThemes';
import { PremiumHeader } from '../components/PremiumHeader';

interface Props {
    onSelectMode: (mode: 'ai' | 'local', theme: BoardTheme) => void;
    onBack: () => void;
}

export function PlayMenu({ onSelectMode, onBack }: Props) {
    const { coins } = useEconomy();

    return (
        <div className="menu-screen room-selection-screen">
            <PremiumHeader
                leftAction={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button className="menu-back-btn room-back-btn" onClick={onBack} style={{ marginTop: 0 }}>
                            ← Geri
                        </button>
                        <button
                            className="menu-btn menu-btn-secondary"
                            onClick={() => onSelectMode('local', BOARD_THEMES[0])}
                            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                        >
                            👥 2 Kişi Oyna
                        </button>
                    </div>
                }
            />

            <div className="rooms-container" style={{ marginTop: '80px' }}>
                <h2 className="rooms-title">Oda Seçin</h2>
                <div className="rooms-grid">
                    {BOARD_THEMES.map((theme) => {
                        const canAfford = coins >= theme.entryFee;
                        return (
                            <div key={theme.id} className={`room-card ${!canAfford ? 'room-locked' : ''}`}>
                                <div className="room-level">Seviye {theme.level}</div>
                                <h3 className="room-name">{theme.name}</h3>
                                <p className="room-desc">{theme.description}</p>

                                <div className="room-tags" style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 16px', background: 'rgba(0,0,0,0.3)', borderRadius: '8px', marginBottom: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div className="room-tag" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span style={{ fontSize: '1.4rem' }}>{theme.level === 9 ? '🔥' : theme.level >= 7 ? '👑' : theme.level >= 4 ? '🤖' : '🎯'}</span>
                                        <div>
                                            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1px' }}>ZORLUK</div>
                                            <div style={{ fontSize: '0.9rem', color: theme.level === 9 ? '#ff4d4d' : 'var(--gold-200)', fontWeight: 'bold' }}>{theme.difficulty}</div>
                                        </div>
                                    </div>
                                    <div className="room-tag" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span style={{ fontSize: '1.4rem', opacity: 0.9 }}>✨</span>
                                        <div>
                                            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1px' }}>ATMOSFER</div>
                                            <div style={{ fontSize: '0.85rem', color: '#ccc' }}>{theme.atmosphere}</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="room-actions">
                                    <button
                                        className="action-btn btn-primary room-play-btn"
                                        disabled={!canAfford}
                                        onClick={() => onSelectMode('ai', theme)}
                                        style={{ padding: '12px', fontSize: '1rem', fontWeight: 'bold' }}
                                    >
                                        OYNA
                                    </button>
                                </div>
                                {!canAfford && <div className="room-locked-overlay">🔒 Yetersiz Bakiye</div>}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
