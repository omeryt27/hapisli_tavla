import React from 'react';

interface DiamondIconProps {
    size?: number;
    className?: string;
    style?: React.CSSProperties;
}

export const DiamondIcon: React.FC<DiamondIconProps> = ({ size = 24, className = '', style }) => {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            className={className}
            style={{
                ...style,
                filter: 'drop-shadow(0 4px 8px rgba(0, 200, 255, 0.4))'
            }}
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <radialGradient id="diamondGlow" cx="40%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="20%" stopColor="#99f0ff" />
                    <stop offset="60%" stopColor="#00bfff" />
                    <stop offset="100%" stopColor="#0077b3" />
                </radialGradient>

                <linearGradient id="diamondEdge" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#e6ffff" />
                    <stop offset="50%" stopColor="#005580" />
                    <stop offset="100%" stopColor="#b3f0ff" />
                </linearGradient>
            </defs>

            {/* Main Diamond Shape */}
            <polygon
                points="50,15 85,45 50,85 15,45"
                fill="url(#diamondGlow)"
                stroke="url(#diamondEdge)"
                strokeWidth="3"
            />

            {/* Top Facet */}
            <polygon
                points="50,15 85,45 50,40 15,45"
                fill="rgba(255, 255, 255, 0.5)"
            />

            {/* Center Highlight */}
            <polygon
                points="50,40 65,45 50,65 35,45"
                fill="rgba(255, 255, 255, 0.8)"
            />

            {/* Glint effect */}
            <circle cx="35" cy="35" r="4" fill="#ffffff" filter="blur(1px)" />
        </svg>
    );
};
