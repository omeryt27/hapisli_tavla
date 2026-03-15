import React, { useState, useEffect, useRef } from 'react';
import './DiceTray.css';

interface DiceTrayProps {
    rolled: [number, number] | null;
    turn: 'WHITE' | 'BLACK';
    gameWinner: string | null;
    remainingDice: number[];
}

// Pip positions for die faces
const getPips = (value: number): string[] => {
    switch (value) {
        case 1: return ['center'];
        case 2: return ['top-right', 'bottom-left'];
        case 3: return ['top-right', 'center', 'bottom-left'];
        case 4: return ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
        case 5: return ['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right'];
        case 6: return ['top-left', 'top-right', 'mid-left', 'mid-right', 'bottom-left', 'bottom-right'];
        default: return [];
    }
};

interface DieProps {
    value: number;
    rolling: boolean;
    usedState: 0 | 1 | 2; // 0 = full, 1 = half used, 2 = fully used
    isDouble: boolean;   // semi-opaque glow for doubles
    index: number;
}

const Die: React.FC<DieProps> = ({ value, rolling, usedState, isDouble, index }) => {
    // Basic classes
    const classes = [
        'die-face',
        rolling ? 'die-rolling' : 'die-landed',
        isDouble && usedState === 0 ? 'die-double' : '',
        `die-${index}`
    ].filter(Boolean).join(' ');

    // Determine overlay based on usedState
    const overlayClass = usedState === 2
        ? 'die-overlay-full'
        : usedState === 1
            ? 'die-overlay-half'
            : '';

    return (
        <div className={classes}>
            <div className="die-inner">
                {getPips(value).map((pos, i) => (
                    <div key={i} className={`pip ${pos}`} />
                ))}
            </div>

            {/* The overlay that darkens the die partially or fully */}
            {overlayClass && <div className={`die-overlay ${overlayClass}`} />}

            <div className="die-shadow" />
        </div>
    );
};

export const DiceTray: React.FC<DiceTrayProps> = ({ rolled, turn, gameWinner, remainingDice }) => {
    const [displayDice, setDisplayDice] = useState<[number, number] | null>(null);
    const [isRolling, setIsRolling] = useState(false);
    const [showDice, setShowDice] = useState(false);
    const prevRolledRef = useRef<[number, number] | null>(null);
    const rollIdRef = useRef(0);

    useEffect(() => {
        if (rolled === null) {
            setDisplayDice(null);
            setIsRolling(false);
            setShowDice(false);
            prevRolledRef.current = null;
            return;
        }

        const isNewRoll =
            prevRolledRef.current === null ||
            rolled[0] !== prevRolledRef.current[0] ||
            rolled[1] !== prevRolledRef.current[1];

        if (isNewRoll) {
            const currentRollId = ++rollIdRef.current;
            setShowDice(true);
            setIsRolling(true);

            // Fast swapping numbers to simulate rolling
            const interval = setInterval(() => {
                if (rollIdRef.current !== currentRollId) return;
                setDisplayDice([
                    Math.ceil(Math.random() * 6),
                    Math.ceil(Math.random() * 6)
                ]);
            }, 50);

            // Stop rolling after 650ms
            setTimeout(() => {
                if (rollIdRef.current !== currentRollId) return;
                clearInterval(interval);
                setDisplayDice(rolled);
                setIsRolling(false);
                prevRolledRef.current = rolled;
            }, 650);

            return () => clearInterval(interval);
        } else {
            // Already rolled, just show current state
            setDisplayDice(rolled);
            setShowDice(true);
        }
    }, [rolled]);

    if (gameWinner) return null;
    if (!showDice || !displayDice) return null;

    const isDoubles = rolled && rolled[0] === rolled[1];

    // Determine used state for each die
    // state: 0=unused, 1=half used, 2=fully used
    const diceToShow: { value: number; usedState: 0 | 1 | 2 }[] = [];

    if (isDoubles && rolled) {
        // Original moves = 4. 
        // Moves used = 4 - remainingDice.length
        const usedCount = 4 - remainingDice.length;

        // Die 1 logic:
        // usedCount = 0 -> state 0
        // usedCount = 1 -> state 1 (half)
        // usedCount >= 2 -> state 2 (full)
        const d1State = usedCount >= 2 ? 2 : usedCount === 1 ? 1 : 0;

        // Die 2 logic:
        // usedCount <= 2 -> state 0
        // usedCount = 3 -> state 1 (half)
        // usedCount = 4 -> state 2 (full)
        const d2State = usedCount >= 4 ? 2 : usedCount === 3 ? 1 : 0;

        diceToShow.push({ value: rolled[0], usedState: d1State });
        diceToShow.push({ value: rolled[1], usedState: d2State });
    } else if (rolled) {
        // Standard roll logic (2 moves)
        const remaining = [...remainingDice];
        for (let i = 0; i < 2; i++) {
            const val = rolled[i];
            const idx = remaining.indexOf(val);
            if (idx !== -1) {
                diceToShow.push({ value: val, usedState: 0 }); // full
                remaining.splice(idx, 1);
            } else {
                diceToShow.push({ value: val, usedState: 2 }); // totally used
            }
        }
    }

    // Position based on turn
    const sideClass = turn === 'WHITE' ? 'dice-side-right' : 'dice-side-left';

    return (
        <div className={`board-dice-overlay ${sideClass} ${isRolling ? 'board-dice-rolling' : ''}`}>
            <div className="board-dice-group">
                {diceToShow.map((d, i) => (
                    <Die
                        key={i}
                        value={d.value}
                        rolling={isRolling}
                        usedState={d.usedState}
                        isDouble={!!isDoubles}
                        index={i}
                    />
                ))}
            </div>
        </div>
    );
};
