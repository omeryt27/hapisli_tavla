import { PremiumHeader } from '../components/PremiumHeader';

interface Props {
    onNavigate: (screen: 'play' | 'stats' | 'settings') => void;
    onOpenShop?: () => void;
}

export function MainMenu({ onNavigate, onOpenShop }: Props) {
    return (
        <div className="menu-screen">
            {/* Background effects */}
            <div className="menu-bg-grain" />
            <div className="menu-bg-particles">
                <span /><span /><span /><span />
                <span /><span /><span /><span />
            </div>
            <PremiumHeader />
            <div className="menu-card">
                {/* Logo */}
                <div className="menu-logo">
                    <div className="menu-logo-icon">♟</div>
                    <h1 className="menu-title">Hapisli Tavla</h1>
                    <div className="menu-subtitle">Klasik Strateji Oyunu</div>
                </div>

                {/* Ornamental divider */}
                <div className="menu-divider">
                    <span className="menu-divider-line" />
                    <span className="menu-divider-diamond">◆</span>
                    <span className="menu-divider-line" />
                </div>

                {/* Menu buttons */}
                <div className="menu-buttons">
                    <button
                        className="menu-btn menu-btn-primary"
                        onClick={() => onNavigate('play')}
                        style={{ animationDelay: '0.1s' }}
                    >
                        <span className="menu-btn-icon">🎮</span>
                        <span className="menu-btn-label">OYNA</span>
                    </button>

                    {onOpenShop && (
                        <button
                            className="menu-btn menu-btn-shop"
                            onClick={onOpenShop}
                            style={{ animationDelay: '0.15s' }}
                        >
                            <span className="menu-btn-icon">🏪</span>
                            <span className="menu-btn-label">MAĞAZA</span>
                        </button>
                    )}

                    <button
                        className="menu-btn menu-btn-secondary"
                        onClick={() => onNavigate('stats')}
                        style={{ animationDelay: '0.2s' }}
                    >
                        <span className="menu-btn-icon">📊</span>
                        <span className="menu-btn-label">İSTATİSTİKLER</span>
                    </button>

                    <button
                        className="menu-btn menu-btn-secondary"
                        onClick={() => onNavigate('settings')}
                        style={{ animationDelay: '0.3s' }}
                    >
                        <span className="menu-btn-icon">⚙️</span>
                        <span className="menu-btn-label">AYARLAR</span>
                    </button>
                </div>

                {/* Footer */}
                <div className="menu-footer">
                    <span>v2.0</span>
                    <span>•</span>
                    <span>Plakoto Varyantı</span>
                </div>
            </div>
        </div>
    );
}
