import { useState, useEffect, useCallback } from 'react';

// ── Storage Keys ──
const COIN_STORAGE_KEY = 'hapisli_tavla_coins_v3';
const INITIAL_COINS = 10000000;
const DIAMOND_STORAGE_KEY = 'hapisli_tavla_diamonds_v1';
const INITIAL_DIAMONDS = 50;

const STREAK_KEY = 'hapisli_tavla_streak_v1';
const DAILY_LOGIN_KEY = 'hapisli_tavla_daily_v1';

// ── Daily Reward Calendar ──
export interface DailyReward {
    day: number;
    coins: number;
    diamonds: number;
    label: string;
    icon: string;
}

export const DAILY_REWARDS: DailyReward[] = [
    { day: 1, coins: 500, diamonds: 0, label: '500', icon: '💰' },
    { day: 2, coins: 1_000, diamonds: 0, label: '1.000', icon: '💰' },
    { day: 3, coins: 2_000, diamonds: 0, label: '2.000', icon: '💰' },
    { day: 4, coins: 5_000, diamonds: 0, label: '5.000', icon: '🤑' },
    { day: 5, coins: 10_000, diamonds: 0, label: '10.000', icon: '🤑' },
    { day: 6, coins: 0, diamonds: 5, label: '5 💎', icon: '💎' },
    { day: 7, coins: 50_000, diamonds: 10, label: '50K + 10💎', icon: '🎁' },
];

interface DailyLoginState {
    lastClaimDate: string | null;  // ISO day string "YYYY-MM-DD"
    currentDay: number;            // 1-7, resets on streak break
}

function getTodayString(): string {
    return new Date().toISOString().split('T')[0];
}

function getYesterdayString(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
}

export function useEconomy() {
    // ── Coins ──
    const [coins, setCoins] = useState(() => {
        const stored = localStorage.getItem(COIN_STORAGE_KEY);
        if (stored) {
            try { return parseInt(stored, 10); } catch { return INITIAL_COINS; }
        }
        return INITIAL_COINS;
    });

    // ── Diamonds ──
    const [diamonds, setDiamonds] = useState(() => {
        const stored = localStorage.getItem(DIAMOND_STORAGE_KEY);
        if (stored) {
            try { return parseInt(stored, 10); } catch { return INITIAL_DIAMONDS; }
        }
        return INITIAL_DIAMONDS;
    });

    // ── Win Streak ──
    const [winStreak, setWinStreak] = useState(() => {
        const stored = localStorage.getItem(STREAK_KEY);
        if (stored) {
            try { return parseInt(stored, 10); } catch { return 0; }
        }
        return 0;
    });

    // ── Daily Login ──
    const [dailyLogin, setDailyLogin] = useState<DailyLoginState>(() => {
        const stored = localStorage.getItem(DAILY_LOGIN_KEY);
        if (stored) {
            try { return JSON.parse(stored); } catch { /* fall through */ }
        }
        return { lastClaimDate: null, currentDay: 0 };
    });

    // Persist to localStorage
    useEffect(() => {
        localStorage.setItem(COIN_STORAGE_KEY, coins.toString());
    }, [coins]);

    useEffect(() => {
        localStorage.setItem(DIAMOND_STORAGE_KEY, diamonds.toString());
    }, [diamonds]);

    useEffect(() => {
        localStorage.setItem(STREAK_KEY, winStreak.toString());
    }, [winStreak]);

    useEffect(() => {
        localStorage.setItem(DAILY_LOGIN_KEY, JSON.stringify(dailyLogin));
    }, [dailyLogin]);

    // One-time injection of 1,000,000 coins based on user request
    useEffect(() => {
        const INJECTION_KEY = 'hapisli_tavla_million_injection';
        if (!localStorage.getItem(INJECTION_KEY)) {
            setCoins(c => c + 1000000);
            localStorage.setItem(INJECTION_KEY, 'true');
        }
    }, []);

    // ── Coin Actions ──
    const addCoins = useCallback((amount: number) => {
        setCoins(c => c + amount);
    }, []);

    const deductCoins = useCallback((amount: number): boolean => {
        if (coins >= amount) {
            setCoins(c => c - amount);
            return true;
        }
        return false;
    }, [coins]);

    // ── Diamond Actions ──
    const addDiamonds = useCallback((amount: number) => {
        setDiamonds(d => d + amount);
    }, []);

    const deductDiamonds = useCallback((amount: number): boolean => {
        if (diamonds >= amount) {
            setDiamonds(d => d - amount);
            return true;
        }
        return false;
    }, [diamonds]);

    // ── Win Streak ──
    const incrementStreak = useCallback(() => {
        setWinStreak(s => s + 1);
    }, []);

    const resetStreak = useCallback(() => {
        setWinStreak(0);
    }, []);

    /** Streak bonus: +10% per win, max +50% */
    const getStreakMultiplier = useCallback((): number => {
        return Math.min(winStreak * 0.1, 0.5);
    }, [winStreak]);

    // ── Daily Login ──
    /** Returns true if daily reward is available to claim */
    const canClaimDaily = useCallback((): boolean => {
        const today = getTodayString();
        return dailyLogin.lastClaimDate !== today;
    }, [dailyLogin.lastClaimDate]);

    /** Get current daily reward info */
    const getDailyRewardInfo = useCallback((): { reward: DailyReward; dayIndex: number } => {
        const { lastClaimDate, currentDay } = dailyLogin;
        const yesterday = getYesterdayString();

        // If last claim was yesterday, continue streak
        if (lastClaimDate === yesterday) {
            const nextDay = currentDay >= 7 ? 1 : currentDay + 1;
            return { reward: DAILY_REWARDS[nextDay - 1], dayIndex: nextDay };
        }

        // If never claimed or streak broken, start from day 1
        if (!lastClaimDate || lastClaimDate !== getTodayString()) {
            // Check if already set at current day from today's perspective
            if (lastClaimDate === getTodayString()) {
                // Already claimed today
                const nextDay = currentDay >= 7 ? 1 : currentDay + 1;
                return { reward: DAILY_REWARDS[nextDay - 1], dayIndex: nextDay };
            }
            return { reward: DAILY_REWARDS[0], dayIndex: 1 };
        }

        // Already claimed today – return current state
        return { reward: DAILY_REWARDS[currentDay - 1] || DAILY_REWARDS[0], dayIndex: currentDay };
    }, [dailyLogin]);

    /** Claim the daily reward */
    const claimDailyReward = useCallback((): DailyReward | null => {
        if (!canClaimDaily()) return null;

        const { lastClaimDate, currentDay } = dailyLogin;
        const yesterday = getYesterdayString();

        let nextDay: number;
        if (lastClaimDate === yesterday) {
            // Continue streak
            nextDay = currentDay >= 7 ? 1 : currentDay + 1;
        } else {
            // Streak broken or first time
            nextDay = 1;
        }

        const reward = DAILY_REWARDS[nextDay - 1];

        // Apply rewards
        if (reward.coins > 0) addCoins(reward.coins);
        if (reward.diamonds > 0) addDiamonds(reward.diamonds);

        // Update login state
        setDailyLogin({
            lastClaimDate: getTodayString(),
            currentDay: nextDay,
        });

        return reward;
    }, [dailyLogin, canClaimDaily, addCoins, addDiamonds]);

    return {
        // Coins
        coins, addCoins, deductCoins, setCoins,
        // Diamonds
        diamonds, addDiamonds, deductDiamonds, setDiamonds,
        // Win Streak
        winStreak, incrementStreak, resetStreak, getStreakMultiplier,
        // Daily Login
        canClaimDaily, getDailyRewardInfo, claimDailyReward, dailyLogin,
    };
}
