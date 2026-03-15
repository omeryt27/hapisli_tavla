import { useEffect, useState } from 'react';

interface Props {
    onContinue: () => void;
}

// Floating particle data
const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    size: 6 + Math.random() * 14,
    x: Math.random() * 100,
    y: Math.random() * 100,
    duration: 12 + Math.random() * 20,
    delay: Math.random() * -20,
    opacity: 0.08 + Math.random() * 0.15,
}));

export function SplashScreen({ onContinue }: Props) {
    const [visible, setVisible] = useState(false);
    const [exiting, setExiting] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setVisible(true), 100);
        return () => clearTimeout(t);
    }, []);

    const handleClick = () => {
        if (exiting) return;
        setExiting(true);
        setTimeout(onContinue, 600);
    };

    return (
        <div
            className={`splash-screen ${visible ? 'splash-visible' : ''} ${exiting ? 'splash-exit' : ''}`}
            onClick={handleClick}
        >
            {/* Floating particles */}
            <div className="splash-particles">
                {PARTICLES.map(p => (
                    <div
                        key={p.id}
                        className="splash-particle"
                        style={{
                            width: p.size,
                            height: p.size,
                            left: `${p.x}%`,
                            top: `${p.y}%`,
                            animationDuration: `${p.duration}s`,
                            animationDelay: `${p.delay}s`,
                            opacity: p.opacity,
                        }}
                    />
                ))}
            </div>

            {/* Content */}
            <div className="splash-content">
                <div className="splash-ornament">✦ ✦ ✦</div>
                <h1 className="splash-title">
                    <span className="splash-title-line">Hapisli</span>
                    <span className="splash-title-line splash-title-accent">Tavla</span>
                </h1>
                <div className="splash-ornament">✦ ✦ ✦</div>
                <p className="splash-hint">Başlamak için dokunun</p>
            </div>

            {/* Decorative dice */}
            <div className="splash-dice splash-dice-left">⚃</div>
            <div className="splash-dice splash-dice-right">⚅</div>
        </div>
    );
}
