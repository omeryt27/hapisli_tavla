import React, { useState, useEffect, useRef } from 'react';
import './MoveTimer.css';

interface MoveTimerProps {
    isActive: boolean;
    duration: number; // seconds
    onTimeUp: () => void;
    turn: 'WHITE' | 'BLACK';
}

export const MoveTimer: React.FC<MoveTimerProps> = ({ isActive, duration, onTimeUp, turn }) => {
    const [timeLeft, setTimeLeft] = useState(duration);
    const onTimeUpRef = useRef(onTimeUp);
    onTimeUpRef.current = onTimeUp;

    // Reset timer when turn changes
    useEffect(() => {
        setTimeLeft(duration);
    }, [turn, duration]);

    useEffect(() => {
        if (!isActive) return;

        const interval = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(interval);
                    setTimeout(() => onTimeUpRef.current(), 0);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [isActive, turn]);

    if (!isActive) return null;

    const progress = timeLeft / duration;
    const circumference = 2 * Math.PI * 22;
    const dashOffset = circumference * (1 - progress);
    const isUrgent = timeLeft <= 5;

    return (
        <div className={`move-timer ${isUrgent ? 'timer-urgent' : ''}`}>
            <svg width="54" height="54" viewBox="0 0 54 54">
                {/* Background circle */}
                <circle
                    cx="27" cy="27" r="22"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="3"
                />
                {/* Progress circle */}
                <circle
                    cx="27" cy="27" r="22"
                    fill="none"
                    stroke={isUrgent ? '#ff6b6b' : 'var(--gold-400)'}
                    strokeWidth="3"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    transform="rotate(-90 27 27)"
                    style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease' }}
                />
            </svg>
            <span className="timer-text">{timeLeft}</span>
        </div>
    );
};
