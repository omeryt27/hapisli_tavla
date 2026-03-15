import React, { useRef, useEffect } from 'react';

export interface MoveHistoryEntry {
    player: 'WHITE' | 'BLACK';
    notation: string;    // e.g. "8→5"
    dice: number[];      // dice values used
}

interface MoveHistoryProps {
    entries: MoveHistoryEntry[];
}

export const MoveHistory: React.FC<MoveHistoryProps> = ({ entries }) => {
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [entries.length]);

    if (entries.length === 0) return null;

    return (
        <div className="move-history">
            <div className="move-history-title">Son Hamleler</div>
            {entries.map((entry, i) => (
                <div key={i} className="move-entry">
                    <span
                        className="player-dot"
                        style={{
                            background: entry.player === 'WHITE' ? 'var(--checker-white)' : 'var(--checker-black)',
                            border: '1px solid rgba(255,255,255,0.2)',
                        }}
                    />
                    <span className="move-notation">{entry.notation}</span>
                    <span className="dice-used">
                        [{entry.dice.join(', ')}]
                    </span>
                </div>
            ))}
            <div ref={bottomRef} />
        </div>
    );
};
