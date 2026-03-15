import React from 'react';
import type { Particle } from '../hooks/useParticles';
import './Particles.css';

interface ParticleBurst {
    id: number;
    particles: Particle[];
    timestamp: number;
}

interface Props {
    bursts: ParticleBurst[];
}

export const ParticleRenderer: React.FC<Props> = ({ bursts }) => {
    if (bursts.length === 0) return null;

    return (
        <div className="particle-layer">
            {bursts.map(burst => (
                <React.Fragment key={burst.id}>
                    {burst.particles.map(p => {
                        // Convert angle to radians for CSS custom properties
                        const rad = (p.angle * Math.PI) / 180;
                        const dx = Math.cos(rad) * p.speed;
                        const dy = Math.sin(rad) * p.speed;

                        const style: React.CSSProperties & Record<string, string | number> = {
                            left: `${p.x}%`,
                            top: `${p.y}%`,
                            width: p.type === 'confetti' ? `${p.size}px` : `${p.size}px`,
                            height: p.type === 'confetti' ? `${p.size * 0.6}px` : `${p.size}px`,
                            backgroundColor: p.color,
                            '--dx': `${dx}px`,
                            '--dy': `${dy}px`,
                            '--spin': `${p.spin}deg`,
                            '--duration': `${p.duration}ms`,
                            animationDuration: `${p.duration}ms`,
                            animationDelay: `${p.delay}ms`,
                        };

                        // Big flash particle for impact
                        if (p.type === 'impact' && p.size >= 15) {
                            return (
                                <div
                                    key={p.id}
                                    className="particle particle-flash"
                                    style={{
                                        left: `${p.x}%`,
                                        top: `${p.y}%`,
                                        width: `${p.size}px`,
                                        height: `${p.size}px`,
                                        animationDuration: `${p.duration}ms`,
                                        animationDelay: `${p.delay}ms`,
                                    }}
                                />
                            );
                        }

                        return (
                            <div
                                key={p.id}
                                className={`particle particle-${p.type}`}
                                style={style}
                            />
                        );
                    })}
                </React.Fragment>
            ))}
        </div>
    );
};
