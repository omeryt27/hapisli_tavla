import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import "./App.css";
import "./styles/screens.css";
import "./styles/themes.css"; // The new themes

import { createInitialState } from "./core/gameState";
import { generateLegalTurnMoves, applyAtomicMove } from "./core/moveGenerator";
import { getOpponent } from "./core/rules";
import { filterSameCheckerSequences, deduplicateSequences } from "./core/sequenceHelper";
import { useFlipAnimation } from "./hooks/useFlipAnimation";
import { GameBoard } from "./components/GameBoard";
import { DiceTray } from "./components/DiceTray";
import { ParticleRenderer } from "./components/ParticleRenderer";
import { useParticles } from "./hooks/useParticles";
import { chooseBestTurnMove } from "./ai";

import { SplashScreen } from "./screens/SplashScreen";
import { MainMenu } from "./screens/MainMenu";
import { PlayMenu } from "./screens/PlayMenu";
import { StatsScreen } from "./screens/StatsScreen";
import { SettingsScreen } from "./screens/SettingsScreen";

import { WinModal } from "./components/WinModal";
import { StakePickerModal } from "./components/StakePickerModal";
import { DailyRewardModal } from "./components/DailyRewardModal";
import { ShopModal } from "./components/ShopModal";
import { ChatPanel } from "./components/ChatPanel";

import type { AtomicMove, From, Player, GameState } from "./core/types";
import { type BoardTheme } from "./core/boardThemes";
import { useAudio } from "./hooks/useAudio";
import { useEconomy } from "./hooks/useEconomy";
import { useStats } from "./hooks/useStats";
import { DiamondIcon } from "./components/DiamondIcon";

type Screen = 'splash' | 'menu' | 'play' | 'stats' | 'settings' | 'game';

type DicePair = [number, number];

function rollPair(): DicePair {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  return [d1, d2];
}

function expandDice([d1, d2]: DicePair): number[] {
  return d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
}

export default function App() {
  // ── Screen Navigation ──
  const [screen, setScreen] = useState<Screen>('splash');
  const [gameMode, setGameMode] = useState<'ai' | 'local'>('local');
  const [activeTheme, setActiveTheme] = useState<BoardTheme | null>(null);

  // ── Particle System ──
  const { bursts, emitDiceSparks, emitDoublesGold, emitCaptureImpact, emitWinConfetti } = useParticles();
  const prevWinnerRef = useRef<string | null>(null);

  // ── Audio System ──
  const { playClick, playTap, playCapture, playDiceRoll, playWin } = useAudio();

  // ── Economy System ──
  const {
    coins, addCoins, deductCoins,
    diamonds, deductDiamonds,
    winStreak, incrementStreak, resetStreak, getStreakMultiplier,
    canClaimDaily, claimDailyReward, dailyLogin,
  } = useEconomy();

  // ── Stats System ──
  const { recordWin, recordLoss } = useStats();

  const matchResultProcessedRef = useRef(false);

  // ── Betting State ──
  const [currentStake, setCurrentStake] = useState(0);
  const [_currentPrize, setCurrentPrize] = useState(0);
  const [matchCoinsWon, setMatchCoinsWon] = useState(0);
  const [matchIsMars, setMatchIsMars] = useState(false);
  const [matchStreakAtWin, setMatchStreakAtWin] = useState(0);
  const [matchStreakBonus, setMatchStreakBonus] = useState(0);

  // ── Modal State ──
  const [showStakePicker, setShowStakePicker] = useState(false);
  const [pendingTheme, setPendingTheme] = useState<BoardTheme | null>(null);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showWinModal, setShowWinModal] = useState(false);

  const [game, setGame] = useState(() => createInitialState());
  const [rolled, setRolled] = useState<DicePair | null>(null);

  // Selection State
  const [selectedSource, setSelectedSource] = useState<number | 'BAR' | null>(null);

  // Undo history (state snapshots within a turn)
  const [turnHistory, setTurnHistory] = useState<GameState[]>([]);
  const [autoPassTrigger, setAutoPassTrigger] = useState(0);

  // New game confirm modal
  const [showNewGameConfirm, setShowNewGameConfirm] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);

  // Auto-roll / auto-pass
  const autoPassTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoPassIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isInputLocked, setIsInputLocked] = useState(false);

  // AI State (driven by gameMode)
  const aiEnabled = gameMode === 'ai';
  const [aiColor] = useState<Player>('BLACK');
  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const gameRef = useRef(game);
  gameRef.current = game;

  // Son hamle göstergesi
  const [lastMove, setLastMove] = useState<{ from: number | 'BAR'; to: number | 'OFF' } | null>(null);
  const lastMoveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // FLIP animation
  const boardRef = useRef<HTMLDivElement>(null);
  const { scheduleFlip, isAnimating } = useFlipAnimation(boardRef);
  const moveQueueRef = useRef<AtomicMove[]>([]);
  const animatingPlayerRef = useRef<Player>(game.turn);
  const isUndoingRef = useRef(false);

  // ── Daily Reward Check on Menu ──
  useEffect(() => {
    if (screen === 'menu' && canClaimDaily()) {
      const t = setTimeout(() => setShowDailyReward(true), 500);
      return () => clearTimeout(t);
    }
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // 1. Calculate All Legal Sequence Chains
  const legalTurnMoves = useMemo(() => {
    if (game.dice.length === 0) return [];
    return generateLegalTurnMoves(game);
  }, [game]);

  // Game End detected? (must be before effects that reference winner)
  const winner = useMemo(() => {
    if (game.off.WHITE === 15) return "Beyaz";
    if (game.off.BLACK === 15) return "Siyah";
    return null;
  }, [game.off]);

  // ── Win Confetti & Economy ──
  useEffect(() => {
    if (winner && prevWinnerRef.current === null) {
      emitWinConfetti();
      playWin();

      if (!matchResultProcessedRef.current) {
        matchResultProcessedRef.current = true;

        if (gameMode === 'ai' && activeTheme) {
          const isPlayerWin = winner === "Beyaz";
          // Mars check: opponent bears off 0 checkers
          const opponentOff = isPlayerWin ? game.off.BLACK : game.off.WHITE;
          const isMars = opponentOff === 0;

          if (isPlayerWin) {
            // Calculate winnings
            const baseMultiplier = isMars ? 3 : 2;
            const streakBonus = getStreakMultiplier();
            const totalWinnings = Math.floor(currentStake * baseMultiplier * (1 + streakBonus));

            addCoins(totalWinnings);
            incrementStreak();

            setMatchCoinsWon(totalWinnings);
            setMatchIsMars(isMars);
            setMatchStreakAtWin(winStreak + 1);
            setMatchStreakBonus(streakBonus);

            recordWin(totalWinnings, isMars);
          } else {
            // Player lost — stake already deducted at game start
            resetStreak();
            setMatchCoinsWon(0);
            setMatchIsMars(isMars);
            setMatchStreakAtWin(0);
            setMatchStreakBonus(0);

            recordLoss(currentStake, isMars);
          }
        }

        // Show win modal after a brief delay
        setTimeout(() => setShowWinModal(true), 800);
      }
    }
    prevWinnerRef.current = winner;
  }, [winner]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2. Derive Valid "Next Step" Moves (Heads of chains)
  const validDetailedMoves = useMemo(() => {
    const moves = new Map<string, AtomicMove>();
    legalTurnMoves.forEach(seq => {
      if (seq.moves.length > 0) {
        const head = seq.moves[0];
        const key = `${head.from}-${head.to}`;
        moves.set(key, head);
      }
    });
    return moves;
  }, [legalTurnMoves]);

  // 3. Derived Sets for Highlighting
  const validSources = useMemo(() => {
    const sources = new Set<number | 'BAR'>();
    validDetailedMoves.forEach((_, key) => {
      const [fromStr] = key.split('-');
      if (fromStr === 'BAR') sources.add('BAR');
      else sources.add(parseInt(fromStr));
    });
    return sources;
  }, [validDetailedMoves]);

  const validDestinationsForSelected = useMemo(() => {
    const dests = new Map<number | 'OFF', {
      type: 'single' | 'multi',
      sequences: AtomicMove[][]
    }>();

    if (selectedSource === null) return dests;

    const relevantSequences = legalTurnMoves.filter(seq => {
      if (seq.moves.length === 0) return false;
      const first = seq.moves[0];
      if (selectedSource === 'BAR') return first.from === 'BAR';
      return first.from === selectedSource;
    });

    relevantSequences.forEach(seq => {
      let isContinuousChain = true;
      for (let i = 1; i < seq.moves.length; i++) {
        if (seq.moves[i].from !== seq.moves[i - 1].to) {
          isContinuousChain = false;
          break;
        }
      }

      if (!isContinuousChain) {
        let prefixLength = 1;
        for (let i = 1; i < seq.moves.length; i++) {
          if (seq.moves[i].from === seq.moves[i - 1].to) {
            prefixLength++;
          } else {
            break;
          }
        }
        const chain = seq.moves.slice(0, prefixLength);
        const lastMove = chain[chain.length - 1];
        const dest = lastMove.to;

        if (!dests.has(dest)) {
          dests.set(dest, { type: 'multi', sequences: [] });
        }
        dests.get(dest)!.sequences.push(chain);
        if (chain.length === 1) dests.get(dest)!.type = 'single';
      } else {
        const lastMove = seq.moves[seq.moves.length - 1];
        const dest = lastMove.to;

        if (!dests.has(dest)) {
          dests.set(dest, { type: 'multi', sequences: [] });
        }
        const entry = dests.get(dest)!;
        entry.sequences.push(seq.moves);
        if (seq.moves.length === 1) {
          entry.type = 'single';
        }
      }
    });

    return dests;
  }, [legalTurnMoves, selectedSource]);


  // Actions
  const showToast = useCallback((message: string) => {
    setToast({ message, key: Date.now() });
  }, []);

  // Auto-dismiss toast after 2s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const onNewGame = useCallback(() => {
    playClick();
    if (autoPassTimerRef.current) clearTimeout(autoPassTimerRef.current);
    if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
    setGame(createInitialState());
    setRolled(null);
    setSelectedSource(null);
    setShowNewGameConfirm(false);
    setIsInputLocked(false);
    setAiThinking(false);
    setShowWinModal(false);
    setTurnHistory([]);
    matchResultProcessedRef.current = false;
    prevWinnerRef.current = null;
  }, [playClick]);

  const doRoll = useCallback(() => {
    playDiceRoll();
    const pair = rollPair();
    setRolled(pair);
    const dice = expandDice(pair);
    setGame((g) => ({ ...g, dice }));
    setSelectedSource(null);
    setTurnHistory([]);

    const diceX = game.turn === 'WHITE' ? 72 : 28;
    const diceY = 50;
    setTimeout(() => {
      emitDiceSparks(diceX, diceY);
      if (pair[0] === pair[1]) {
        setTimeout(() => emitDoublesGold(diceX, diceY), 200);
      }
    }, 500);
  }, [game.turn, emitDiceSparks, emitDoublesGold, playDiceRoll]);

  const onEndTurn = useCallback(() => {
    if (autoPassTimerRef.current) clearTimeout(autoPassTimerRef.current);
    autoPassTimerRef.current = null;
    setGame(g => ({
      ...g,
      turn: getOpponent(g.turn),
      dice: []
    }));
    setRolled(null);
    setSelectedSource(null);
    setTurnHistory([]);
  }, []);

  // ── AUTO-ROLL ──
  useEffect(() => {
    if (winner) return;
    if (rolled !== null) return;

    setIsInputLocked(true);
    const t = setTimeout(() => {
      doRoll();
      setTimeout(() => setIsInputLocked(false), 300);
    }, 200);

    return () => clearTimeout(t);
  }, [rolled, winner, doRoll]);

  // AI turn flag
  const isAiTurn = aiEnabled && game.turn === aiColor && !winner;

  // ── UNIVERSAL AUTO-PASS ──
  useEffect(() => {
    if (!rolled) return;
    if (winner) return;

    if (autoPassIntervalRef.current) clearInterval(autoPassIntervalRef.current);

    const interval = setInterval(() => {
      if (isUndoingRef.current) return;
      if (isAnimating.current || moveQueueRef.current.length > 0) return;

      const g = gameRef.current;
      if (g.dice.length === 0) {
        clearInterval(interval);
        const nextPlayer = getOpponent(g.turn);
        const label = nextPlayer === 'WHITE' ? 'Beyaz' : 'Siyah';
        showToast(`Tur bitti — Sıra ${label}`);
        autoPassTimerRef.current = setTimeout(onEndTurn, 400);
        return;
      }

      const moves = generateLegalTurnMoves(g);
      if (moves.length === 0) {
        clearInterval(interval);
        const nextPlayer = getOpponent(g.turn);
        const label = nextPlayer === 'WHITE' ? 'Beyaz' : 'Siyah';
        showToast(`Hamle yok — Sıra ${label}`);
        autoPassTimerRef.current = setTimeout(onEndTurn, 1500);
      }
    }, 150);

    autoPassIntervalRef.current = interval;

    return () => {
      if (autoPassIntervalRef.current) {
        clearInterval(autoPassIntervalRef.current);
        autoPassIntervalRef.current = null;
      }
      if (autoPassTimerRef.current) {
        clearTimeout(autoPassTimerRef.current);
        autoPassTimerRef.current = null;
      }
    };
  }, [rolled, winner, onEndTurn, showToast, autoPassTrigger]);

  // Apply exactly one atomic move
  const applySingleMove = useCallback((move: AtomicMove) => {
    flushSync(() => {
      setGame(prev => {
        try {
          const prevBar = { ...prev.bar };
          let current = applyAtomicMove(prev, move);
          const idx = current.dice.indexOf(move.dieUsed);
          if (idx !== -1) {
            const newDice = [...current.dice];
            newDice.splice(idx, 1);
            current = { ...current, dice: newDice };
          }

          const opponent = getOpponent(prev.turn);
          if (current.bar[opponent] > prevBar[opponent]) {
            playCapture();
            const destIndex = typeof move.to === 'number' ? move.to : -1;
            if (destIndex >= 0) {
              const isTopHalf = destIndex >= 12;
              const col = isTopHalf ? destIndex - 12 : 11 - destIndex;
              const boardLeft = 12;
              const boardWidth = 72;
              const barGap = 3;
              let px: number;
              if (col < 6) {
                px = boardLeft + (col / 6) * (boardWidth / 2 - barGap);
              } else {
                px = boardLeft + boardWidth / 2 + barGap + ((col - 6) / 6) * (boardWidth / 2 - barGap);
              }
              const py = isTopHalf ? 30 : 70;
              setTimeout(() => emitCaptureImpact(px, py), 50);
            }
          }

          return current;
        } catch (err) {
          console.error('Move failed:', err);
          return prev;
        }
      });
    });
  }, [emitCaptureImpact, playCapture]);

  // Drain the move queue
  const drainQueueRef = useRef<() => void>(() => { });
  drainQueueRef.current = () => {
    const queue = moveQueueRef.current;
    if (queue.length === 0) return;

    const move = queue.shift()!;
    scheduleFlip(move, animatingPlayerRef.current, () => {
      playTap();
      drainQueueRef.current();
    });
    applySingleMove(move);
  };

  const onMoveSequence = useCallback((moves: AtomicMove[]) => {
    if (moves.length === 0) return;

    // Save current state for undo using the LIVE ref to avoid stale closures!
    setTurnHistory(prev => [...prev, gameRef.current]);

    animatingPlayerRef.current = gameRef.current.turn;
    moveQueueRef.current = moves.slice(1);

    const firstMove = moves[0];

    // Son hamle göstergesini güncelle
    if (lastMoveTimerRef.current) clearTimeout(lastMoveTimerRef.current);
    const lastAtomicMove = moves[moves.length - 1];
    const lmFrom = lastAtomicMove.from === 'BAR' ? 'BAR' : (lastAtomicMove.from as number);
    const lmTo = lastAtomicMove.to === 'OFF' ? 'OFF' : (lastAtomicMove.to as number);
    setLastMove({ from: lmFrom, to: lmTo });
    lastMoveTimerRef.current = setTimeout(() => setLastMove(null), 1800);

    scheduleFlip(firstMove, game.turn, () => {
      playTap();
      drainQueueRef.current();
    });
    applySingleMove(firstMove);
    setSelectedSource(null);
  }, [game.turn, scheduleFlip, applySingleMove, playTap]);

  // Auto-deselect if source becomes invalid
  useEffect(() => {
    if (selectedSource !== null && !validSources.has(selectedSource)) {
      setSelectedSource(null);
    }
  }, [validSources, selectedSource]);

  // ── AI AUTO-PLAY ──
  useEffect(() => {
    if (!isAiTurn) return;
    if (!rolled) return;

    let cancelled = false;

    const tryAiMove = () => {
      if (cancelled) return;
      if (isAnimating.current || moveQueueRef.current.length > 0) {
        aiTimerRef.current = setTimeout(tryAiMove, 150);
        return;
      }

      const g = gameRef.current;
      if (g.dice.length === 0) return;
      const moves = generateLegalTurnMoves(g);
      if (moves.length === 0) return;

      // İnsan gibi değişken düşünme süresi: 600ms + rastgele 0-800ms
      const thinkTime = 600 + Math.floor(Math.random() * 800);
      setAiThinking(true);
      aiTimerRef.current = setTimeout(() => {
        if (cancelled) return;
        const best = chooseBestTurnMove(gameRef.current);
        setAiThinking(false);

        if (best && best.moves.length > 0) {
          onMoveSequence(best.moves);
          // Hamleler arası değişken bekleme: 400ms + rastgele 0-500ms
          const betweenTime = 400 + Math.floor(Math.random() * 500);
          aiTimerRef.current = setTimeout(tryAiMove, betweenTime);
        }
      }, thinkTime);
    };

    // İlk hamle için biraz daha uzun bekleme (zar animasyonu bitmesi için)
    aiTimerRef.current = setTimeout(tryAiMove, 500);

    return () => {
      cancelled = true;
      if (aiTimerRef.current) {
        clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [isAiTurn, rolled, onMoveSequence]);

  // ── Screen handlers ──
  const handleRoomSelect = (mode: 'ai' | 'local', theme: BoardTheme) => {
    playClick();
    if (mode === 'local') {
      setGameMode(mode);
      setActiveTheme(theme);
      setCurrentStake(0);
      setCurrentPrize(0);
      onNewGame();
      setScreen('game');
    } else {
      // Open stake picker
      setPendingTheme(theme);
      setShowStakePicker(true);
    }
  };

  const handleStakeSelected = (stake: number, prize: number) => {
    playClick();
    if (!pendingTheme) return;

    if (deductCoins(stake)) {
      setCurrentStake(stake);
      setCurrentPrize(prize);
      setGameMode('ai');
      setActiveTheme(pendingTheme);
      onNewGame();
      setShowStakePicker(false);
      setPendingTheme(null);
      setScreen('game');
    } else {
      showToast('Yetersiz Bakiye!');
    }
  };

  const handlePlayAgain = () => {
    playClick();
    if (!activeTheme || gameMode !== 'ai') {
      onNewGame();
      setShowWinModal(false);
      return;
    }
    // Re-open stake picker for a new bet
    setPendingTheme(activeTheme);
    setShowWinModal(false);
    setShowStakePicker(true);
  };

  const handleShopPurchase = (diamondCost: number, coinReward: number): boolean => {
    playClick();
    if (deductDiamonds(diamondCost)) {
      addCoins(coinReward);
      showToast(`+${coinReward.toLocaleString()} jeton satın alındı!`);
      return true;
    }
    return false;
  };

  const handleBackToMenu = () => {
    playClick();
    setScreen('menu');
    setShowWinModal(false);
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setAiThinking(false);
  };

  // ── Render ──

  if (screen === 'splash') {
    return <SplashScreen onContinue={() => setScreen('menu')} />;
  }

  if (screen === 'menu') {
    return (
      <>
        <MainMenu onNavigate={(s) => setScreen(s)} onOpenShop={() => setShowShop(true)} />

        {/* Daily Reward Modal */}
        {showDailyReward && (
          <DailyRewardModal
            currentDay={dailyLogin.currentDay}
            lastClaimDate={dailyLogin.lastClaimDate}
            onClaim={claimDailyReward}
            onClose={() => setShowDailyReward(false)}
          />
        )}

        {/* Shop Modal */}
        {showShop && (
          <ShopModal
            currentDiamonds={diamonds}
            currentCoins={coins}
            onPurchase={handleShopPurchase}
            onClose={() => setShowShop(false)}
          />
        )}
      </>
    );
  }

  if (screen === 'play') {
    return (
      <>
        <PlayMenu onSelectMode={handleRoomSelect} onBack={() => setScreen('menu')} />

        {/* Stake Picker Modal */}
        {showStakePicker && pendingTheme && (
          <StakePickerModal
            roomName={pendingTheme.name}
            baseEntryFee={pendingTheme.entryFee}
            currentCoins={coins}
            onSelect={handleStakeSelected}
            onClose={() => {
              setShowStakePicker(false);
              setPendingTheme(null);
            }}
          />
        )}
      </>
    );
  }

  if (screen === 'stats') {
    return <StatsScreen onBack={() => setScreen('menu')} />;
  }

  if (screen === 'settings') {
    return <SettingsScreen onBack={() => setScreen('menu')} />;
  }

  // Game screen
  const isPlayerWin = winner === "Beyaz";

  return (
    <div className={`app-container app-container-game ${activeTheme?.id || ''}`}>
      <div className="game-card">

        {/* HUD */}
        <div className="hud">
          {/* Left: Black/AI Player Avatar */}
          <div className="hud-left">
            <div className={`player-avatar ${game.turn === 'BLACK' && !winner ? 'player-avatar-active' : ''}`}>
              <div className="player-avatar-circle player-avatar-black">
                {aiEnabled ? '🤖' : '⬛'}
              </div>
              <span className="player-avatar-name">{aiEnabled ? 'AI' : 'Siyah'}</span>
            </div>
          </div>

          <div className="hud-center">
            {activeTheme && (
              <div className="hud-room-info" style={{ textAlign: 'center', marginBottom: '2px' }}>
                <span style={{ color: 'var(--gold-400)', fontSize: '0.7rem', fontWeight: 'bold' }}>{activeTheme.name}</span>
              </div>
            )}

            {winner ? (
              <div className="winner-banner">🎉 {winner} Kazandı!</div>
            ) : (
              <div className="hud-resource-bar">
                {/* Coin */}
                <div className="hud-resource-pill hud-resource-coin" onClick={() => setShowShop(true)} title="Mağaza">
                  <span className="hud-resource-val hud-coin-val">{coins.toLocaleString()}</span>
                  <span className="hud-resource-emoji" style={{ marginLeft: 4 }}>🔥</span>
                </div>

                {/* Diamond */}
                <div className="hud-resource-pill hud-resource-diamond" onClick={() => setShowShop(true)} title="Mağaza">
                  <DiamondIcon size={14} />
                  <span className="hud-resource-val hud-diamond-val">{diamonds}</span>
                </div>

                {/* Win Streak */}
                {winStreak > 0 && (
                  <div className="hud-resource-pill hud-resource-streak">
                    <span className="hud-resource-emoji">🔥</span>
                    <span className="hud-resource-val hud-streak-val">{winStreak}</span>
                  </div>
                )}

                {/* Stake */}
                {currentStake > 0 && (
                  <div className="hud-resource-pill hud-resource-stake">
                    <span className="hud-resource-emoji">💰</span>
                    <span className="hud-resource-val hud-stake-val">{currentStake.toLocaleString()}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: White/Human Player Avatar + Actions */}
          <div className="hud-right">
            <div className={`player-avatar ${game.turn === 'WHITE' && !winner ? 'player-avatar-active' : ''}`}>
              <div className="player-avatar-circle player-avatar-white">
                👤
              </div>
              <span className="player-avatar-name">Sen</span>
            </div>

            <div className="hud-actions">
              <button 
                className="action-btn btn-primary btn-sm" 
                onClick={() => setShowNewGameConfirm(true)}
                style={{ fontFamily: "serif", fontWeight: "bold" }}
              >
                OKEY OYNA
              </button>
              <button className="action-btn btn-secondary btn-sm" onClick={handleBackToMenu}>
                ← MENÜ
              </button>
            </div>
          </div>
        </div>

        {/* AI Thinking Banner */}
        {aiThinking && (
          <div className="ai-thinking-banner">
            🤖 AI düşünüyor…
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div className="toast-banner" key={toast.key}>
            {toast.message}
          </div>
        )}

        {/* Board Area */}
        <div ref={boardRef} style={{ display: 'flex', justifyContent: 'center', flex: 1, minHeight: 0, position: 'relative' }}>
          <DiceTray
            rolled={rolled}
            turn={game.turn}
            gameWinner={winner}
            remainingDice={game.dice}
          />
          <GameBoard
            gameState={game}
            validSources={validSources}
            validDestinations={validDestinationsForSelected}
            selectedSource={selectedSource}
            onSelectSource={(src) => {
              if (isInputLocked || isAnimating.current || isAiTurn) return;
              setSelectedSource(src);
            }}
            onSelectDest={(dest) => {
              if (isInputLocked || isAnimating.current || isAiTurn) return;
              const destInfo = validDestinationsForSelected.get(dest);
              if (!destInfo || destInfo.sequences.length === 0) return;

              if (destInfo.type === 'single') {
                const seq = destInfo.sequences[0];
                if (seq.length > 0) {
                  onMoveSequence([seq[0]]);
                }
                return;
              }

              const from = selectedSource as From;
              const sameCheckerSeqs = deduplicateSequences(
                filterSameCheckerSequences(destInfo.sequences, from)
              );

              if (sameCheckerSeqs.length === 0) {
                const seq = destInfo.sequences[0];
                if (seq.length > 0) onMoveSequence([seq[0]]);
              } else {
                onMoveSequence(sameCheckerSeqs[0]);
              }
            }}
            lastMove={lastMove}
          />
        </div>

        {/* Game Controls Strip */}
        {rolled && !winner && !isAiTurn && (
          <div className="game-controls-strip">
            <button
              className="undo-pill"
              disabled={turnHistory.length === 0}
              onClick={() => {
                if (turnHistory.length === 0) return;
                if (isAnimating.current || moveQueueRef.current.length > 0) return;

                isUndoingRef.current = true;

                console.log('--- UNDO STARTED ---');
                console.log('Before Undo - currentPlayer:', game.turn);
                console.log('Before Undo - dice state:', game.dice);
                console.log('Before Undo - history length:', turnHistory.length);
                console.log('Before Undo - isUndoing:', isUndoingRef.current);

                // Cancel any pending auto-pass timers and intervals immediately
                if (autoPassIntervalRef.current) {
                  clearInterval(autoPassIntervalRef.current);
                  autoPassIntervalRef.current = null;
                }
                if (autoPassTimerRef.current) {
                  clearTimeout(autoPassTimerRef.current);
                  autoPassTimerRef.current = null;
                }
                playClick();

                const prevState = turnHistory[turnHistory.length - 1];

                // Force synchronous state update so gameRef is immediately correct
                flushSync(() => {
                  setTurnHistory(prev => prev.slice(0, -1));
                  gameRef.current = prevState; // Explicitly update ref to bypass any React render delays!
                  setGame(prevState);
                  setSelectedSource(null);
                  setLastMove(null);
                  setToast(null); // Clear any "Tur bitti" toast that might have just appeared
                });

                console.log('After Undo - currentPlayer (restored):', prevState.turn);
                console.log('After Undo - dice state (restored):', prevState.dice);
                console.log('After Undo - history length (new):', turnHistory.length - 1);

                // Re-enable tracking after state update flush + safety buffer
                setTimeout(() => {
                  isUndoingRef.current = false;
                  console.log('--- UNDO FINISHED (Tracking Re-enabled) ---');
                  setAutoPassTrigger(c => c + 1);
                }, 200);
              }}
            >
              <span className="undo-icon">↩</span>
              <span className="undo-label">Geri Al</span>
              {turnHistory.length > 0 && (
                <span className="undo-count">{turnHistory.length}</span>
              )}
            </button>
          </div>
        )}

        {/* Win Modal */}
        {showWinModal && winner && (
          <WinModal
            winner={winner}
            isPlayerWin={isPlayerWin}
            stake={currentStake}
            coinsWon={matchCoinsWon}
            isMars={matchIsMars}
            streakCount={matchStreakAtWin}
            streakBonus={matchStreakBonus}
            onPlayAgain={handlePlayAgain}
            onMainMenu={handleBackToMenu}
          />
        )}

        {/* Stake Picker in-game (for Play Again) */}
        {showStakePicker && pendingTheme && (
          <StakePickerModal
            roomName={pendingTheme.name}
            baseEntryFee={pendingTheme.entryFee}
            currentCoins={coins}
            onSelect={handleStakeSelected}
            onClose={() => {
              setShowStakePicker(false);
              setPendingTheme(null);
            }}
          />
        )}

        {/* Shop Modal in-game */}
        {showShop && (
          <ShopModal
            currentDiamonds={diamonds}
            currentCoins={coins}
            onPurchase={handleShopPurchase}
            onClose={() => setShowShop(false)}
          />
        )}

        {/* New Game Confirm Modal */}
        {showNewGameConfirm && (
          <div className="modal-overlay" onClick={() => setShowNewGameConfirm(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <h3>Yeni Oyun</h3>
              <p>Mevcut oyun sıfırlanacak. Bahsiniz kaybedilir. Emin misiniz?</p>
              <div className="modal-actions">
                <button className="action-btn btn-primary" onClick={() => {
                  onNewGame();
                  setCurrentStake(0);
                  setCurrentPrize(0);
                }}>
                  EVET
                </button>
                <button className="action-btn btn-secondary" onClick={() => setShowNewGameConfirm(false)}>
                  İPTAL
                </button>
              </div>
            </div>
          </div>
        )}


      </div>

      {/* Chat Panel */}
      <ChatPanel
        gameState={game}
        winner={winner}
        currentPlayer={game.turn}
        aiEnabled={aiEnabled}
        rolled={rolled}
      />

      {/* Particle Effects Layer */}
      <ParticleRenderer bursts={bursts} />
    </div>
  );
}
