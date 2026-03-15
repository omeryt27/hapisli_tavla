import { useState } from 'react';
import { useAudio } from '../hooks/useAudio';

interface Props {
    onBack: () => void;
}

export function SettingsScreen({ onBack }: Props) {
    const { enabled, toggleSound } = useAudio();
    const [animSpeed, setAnimSpeed] = useState<'normal' | 'fast' | 'off'>('normal');

    return (
        <div className="menu-screen">
            <div className="menu-card settings-card">
                <h2 className="settings-title">⚙️ Ayarlar</h2>

                <div className="settings-list">
                    {/* Sound toggle */}
                    <div className="settings-row">
                        <div className="settings-row-info">
                            <span className="settings-row-icon">🔊</span>
                            <span className="settings-row-label">Ses Efektleri</span>
                        </div>
                        <button
                            className={`settings-toggle ${enabled ? 'settings-toggle-on' : ''}`}
                            onClick={toggleSound}
                        >
                            <span className="settings-toggle-knob" />
                            <span className="settings-toggle-text">
                                {enabled ? 'AÇIK' : 'KAPALI'}
                            </span>
                        </button>
                    </div>

                    {/* Animation speed */}
                    <div className="settings-row">
                        <div className="settings-row-info">
                            <span className="settings-row-icon">⚡</span>
                            <span className="settings-row-label">Animasyon Hızı</span>
                        </div>
                        <div className="settings-speed-group">
                            {(['normal', 'fast', 'off'] as const).map(speed => (
                                <button
                                    key={speed}
                                    className={`settings-speed-btn ${animSpeed === speed ? 'settings-speed-active' : ''}`}
                                    onClick={() => setAnimSpeed(speed)}
                                >
                                    {speed === 'normal' ? 'Normal' : speed === 'fast' ? 'Hızlı' : 'Kapalı'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Theme (placeholder) */}
                    <div className="settings-row settings-row-disabled">
                        <div className="settings-row-info">
                            <span className="settings-row-icon">🎨</span>
                            <span className="settings-row-label">Tema</span>
                        </div>
                        <span className="settings-coming">Yakında</span>
                    </div>
                </div>

                <button className="menu-back-btn" onClick={onBack}>
                    ← Ana Menü
                </button>
            </div>
        </div>
    );
}
