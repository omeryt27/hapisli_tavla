import React from 'react';

interface CoinIconProps {
    size?: number;
    className?: string;
    style?: React.CSSProperties;
}

export const CoinIcon: React.FC<CoinIconProps> = ({ size = 24, className = '', style }) => {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            className={className}
            style={{
                ...style,
                filter: 'drop-shadow(0 4px 8px rgba(212, 175, 55, 0.4))'
            }}
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <radialGradient id="coinGlow" cx="30%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#ffeea8" />
                    <stop offset="30%" stopColor="#d4af37" />
                    <stop offset="70%" stopColor="#b38a1c" />
                    <stop offset="100%" stopColor="#805d0a" />
                </radialGradient>

                <linearGradient id="coinEdge" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff8cd" />
                    <stop offset="25%" stopColor="#a67b14" />
                    <stop offset="50%" stopColor="#ffe999" />
                    <stop offset="75%" stopColor="#7a5807" />
                    <stop offset="100%" stopColor="#fff4b8" />
                </linearGradient>

                <linearGradient id="innerRing" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#664600" />
                    <stop offset="100%" stopColor="#ffe066" />
                </linearGradient>
            </defs>

            {/* Outer Edge Thickness */}
            <circle cx="50" cy="50" r="48" fill="url(#coinEdge)" />

            {/* Main Face */}
            <circle cx="50" cy="50" r="41" fill="url(#coinGlow)" />

            {/* Inner Depressed Ring */}
            <circle cx="50" cy="50" r="34" fill="none" stroke="url(#innerRing)" strokeWidth="3" opacity="0.6" />

            {/* Center Detail (Star or similar, let's do a diamond polygon) */}
            <polygon
                points="50,22 56,44 78,50 56,56 50,78 44,56 22,50 44,44"
                fill="url(#coinEdge)"
                filter="drop-shadow(0 2px 2px rgba(0,0,0,0.3))"
            />

            {/* Soft highlight */}
            <circle cx="50" cy="50" r="41" fill="none" stroke="#fffcf2" strokeWidth="1" opacity="0.5" />
        </svg>
    );
};
