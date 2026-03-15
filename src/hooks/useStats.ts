import { useState, useEffect, useCallback } from 'react';

const STATS_KEY = 'hapisli_tavla_stats_v1';

export interface GameStats {
    totalGames: number;
    wins: number;
    losses: number;
    marsWins: number;        // Won by mars
    marsLosses: number;      // Lost by mars
    totalCoinsWon: number;
    totalCoinsLost: number;
    bestStreak: number;
    currentStreak: number;
    totalDiceRolled: number;
    totalDoublesRolled: number;
}

const DEFAULT_STATS: GameStats = {
    totalGames: 0,
    wins: 0,
    losses: 0,
    marsWins: 0,
    marsLosses: 0,
    totalCoinsWon: 0,
    totalCoinsLost: 0,
    bestStreak: 0,
    currentStreak: 0,
    totalDiceRolled: 0,
    totalDoublesRolled: 0,
};

export function useStats() {
    const [stats, setStats] = useState<GameStats>(() => {
        const stored = localStorage.getItem(STATS_KEY);
        if (stored) {
            try {
                return { ...DEFAULT_STATS, ...JSON.parse(stored) };
            } catch {
                return { ...DEFAULT_STATS };
            }
        }
        return { ...DEFAULT_STATS };
    });

    // Persist
    useEffect(() => {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    }, [stats]);

    const recordWin = useCallback((coinsWon: number, isMars: boolean) => {
        setStats(prev => {
            const newStreak = prev.currentStreak + 1;
            return {
                ...prev,
                totalGames: prev.totalGames + 1,
                wins: prev.wins + 1,
                marsWins: prev.marsWins + (isMars ? 1 : 0),
                totalCoinsWon: prev.totalCoinsWon + coinsWon,
                currentStreak: newStreak,
                bestStreak: Math.max(prev.bestStreak, newStreak),
            };
        });
    }, []);

    const recordLoss = useCallback((coinsLost: number, isMars: boolean) => {
        setStats(prev => ({
            ...prev,
            totalGames: prev.totalGames + 1,
            losses: prev.losses + 1,
            marsLosses: prev.marsLosses + (isMars ? 1 : 0),
            totalCoinsLost: prev.totalCoinsLost + coinsLost,
            currentStreak: 0,
        }));
    }, []);

    const getWinRate = useCallback((): string => {
        if (stats.totalGames === 0) return '—';
        return `%${Math.round((stats.wins / stats.totalGames) * 100)}`;
    }, [stats]);

    const resetStats = useCallback(() => {
        setStats({ ...DEFAULT_STATS });
    }, []);

    return { stats, recordWin, recordLoss, getWinRate, resetStats };
}
