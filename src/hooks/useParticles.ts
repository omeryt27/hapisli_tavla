import { useState, useCallback, useRef } from 'react';

export type ParticleType = 'spark' | 'gold' | 'impact' | 'confetti';

export interface Particle {
    id: number;
    type: ParticleType;
    x: number;        // percentage from left
    y: number;        // percentage from top
    color: string;
    size: number;
    angle: number;     // launch angle in degrees
    speed: number;
    spin: number;
    duration: number;
    delay: number;
}

interface ParticleBurst {
    id: number;
    particles: Particle[];
    timestamp: number;
}

let nextId = 0;
let nextBurstId = 0;

// Random helper
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));

// Color palettes
const SPARK_COLORS = ['#ffe0a0', '#ffd080', '#ffb840', '#fff4d0', '#ffc860'];
const GOLD_COLORS = ['#ffd700', '#daa520', '#f0c040', '#ffecb3', '#e6b800', '#fff176'];
const IMPACT_COLORS = ['#ffffff', '#ffe0a0', '#ffd700', '#ff8c00', '#ffb74d'];
const CONFETTI_COLORS = [
    '#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6bcb',
    '#ffd700', '#00d4ff', '#ff4757', '#2ed573', '#ff9f43',
    '#a29bfe', '#fd79a8', '#00cec9', '#fdcb6e'
];

export function useParticles() {
    const [bursts, setBursts] = useState<ParticleBurst[]>([]);
    const cleanupTimers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

    const addBurst = useCallback((particles: Particle[]) => {
        const burst: ParticleBurst = {
            id: nextBurstId++,
            particles,
            timestamp: Date.now()
        };
        setBursts(prev => [...prev, burst]);

        // Auto-cleanup after longest particle has finished
        const maxDuration = Math.max(...particles.map(p => p.duration + p.delay)) + 200;
        const timer = setTimeout(() => {
            setBursts(prev => prev.filter(b => b.id !== burst.id));
            cleanupTimers.current.delete(timer);
        }, maxDuration);
        cleanupTimers.current.add(timer);
    }, []);

    // ─── Dice roll sparks: small warm sparks fly from dice position ───
    const emitDiceSparks = useCallback((x: number, y: number) => {
        const particles: Particle[] = [];
        for (let i = 0; i < 12; i++) {
            particles.push({
                id: nextId++,
                type: 'spark',
                x, y,
                color: SPARK_COLORS[randInt(0, SPARK_COLORS.length - 1)],
                size: rand(3, 7),
                angle: rand(0, 360),
                speed: rand(30, 80),
                spin: rand(-360, 360),
                duration: rand(400, 700),
                delay: rand(0, 100)
            });
        }
        addBurst(particles);
    }, [addBurst]);

    // ─── Doubles: golden shimmer rain ───
    const emitDoublesGold = useCallback((x: number, y: number) => {
        const particles: Particle[] = [];
        // Central burst
        for (let i = 0; i < 20; i++) {
            particles.push({
                id: nextId++,
                type: 'gold',
                x: x + rand(-8, 8),
                y: y + rand(-5, 5),
                color: GOLD_COLORS[randInt(0, GOLD_COLORS.length - 1)],
                size: rand(4, 10),
                angle: rand(200, 340), // mostly upward
                speed: rand(40, 120),
                spin: rand(-540, 540),
                duration: rand(800, 1400),
                delay: rand(0, 200)
            });
        }
        // Floating shimmer
        for (let i = 0; i < 10; i++) {
            particles.push({
                id: nextId++,
                type: 'gold',
                x: x + rand(-15, 15),
                y: y + rand(-12, 5),
                color: GOLD_COLORS[randInt(0, GOLD_COLORS.length - 1)],
                size: rand(2, 5),
                angle: rand(250, 290),
                speed: rand(15, 40),
                spin: rand(-180, 180),
                duration: rand(1000, 1800),
                delay: rand(100, 400)
            });
        }
        addBurst(particles);
    }, [addBurst]);

    // ─── Capture impact: fast directional burst ───
    const emitCaptureImpact = useCallback((x: number, y: number) => {
        const particles: Particle[] = [];
        for (let i = 0; i < 16; i++) {
            particles.push({
                id: nextId++,
                type: 'impact',
                x, y,
                color: IMPACT_COLORS[randInt(0, IMPACT_COLORS.length - 1)],
                size: rand(3, 8),
                angle: rand(0, 360),
                speed: rand(50, 130),
                spin: rand(-720, 720),
                duration: rand(350, 650),
                delay: rand(0, 50)
            });
        }
        // Central flash
        particles.push({
            id: nextId++,
            type: 'impact',
            x, y,
            color: '#ffffff',
            size: 20,
            angle: 0,
            speed: 0,
            spin: 0,
            duration: 300,
            delay: 0
        });
        addBurst(particles);
    }, [addBurst]);

    // ─── Win confetti: full screen celebration ───
    const emitWinConfetti = useCallback(() => {
        const particles: Particle[] = [];
        // Multi-wave confetti from top
        for (let wave = 0; wave < 3; wave++) {
            for (let i = 0; i < 40; i++) {
                particles.push({
                    id: nextId++,
                    type: 'confetti',
                    x: rand(5, 95),
                    y: rand(-10, -2),
                    color: CONFETTI_COLORS[randInt(0, CONFETTI_COLORS.length - 1)],
                    size: rand(6, 12),
                    angle: rand(70, 110), // mostly downward
                    speed: rand(60, 150),
                    spin: rand(-720, 720),
                    duration: rand(2000, 3500),
                    delay: wave * 400 + rand(0, 300)
                });
            }
        }
        // Side bursts
        for (let i = 0; i < 20; i++) {
            particles.push({
                id: nextId++,
                type: 'confetti',
                x: rand(0, 5),
                y: rand(30, 70),
                color: CONFETTI_COLORS[randInt(0, CONFETTI_COLORS.length - 1)],
                size: rand(5, 10),
                angle: rand(-20, 40),
                speed: rand(80, 160),
                spin: rand(-540, 540),
                duration: rand(1800, 3000),
                delay: rand(0, 600)
            });
        }
        for (let i = 0; i < 20; i++) {
            particles.push({
                id: nextId++,
                type: 'confetti',
                x: rand(95, 100),
                y: rand(30, 70),
                color: CONFETTI_COLORS[randInt(0, CONFETTI_COLORS.length - 1)],
                size: rand(5, 10),
                angle: rand(140, 200),
                speed: rand(80, 160),
                spin: rand(-540, 540),
                duration: rand(1800, 3000),
                delay: rand(0, 600)
            });
        }
        addBurst(particles);
    }, [addBurst]);

    return {
        bursts,
        emitDiceSparks,
        emitDoublesGold,
        emitCaptureImpact,
        emitWinConfetti
    };
}
