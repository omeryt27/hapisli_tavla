import { useState, useEffect, useRef, useCallback } from 'react';
import './ChatPanel.css';
import type { GameState, Player } from '../core/types';

interface ChatMessage {
  id: number;
  sender: 'user' | 'ai';
  text: string;
  time: string;
}

interface ChatPanelProps {
  gameState: GameState;
  winner: string | null;
  currentPlayer: Player;
  aiEnabled: boolean;
  rolled: [number, number] | null;
}

// AI yorum havuzu — olaya göre
const AI_COMMENTS = {
  gameStart: [
    "Oyun başladı! Bol şans 🍀",
    "Hazır mısın? Başlıyoruz! 🎲",
    "Hapisli tavla zamanı! 💪",
  ],
  goodRoll: [
    "Zar sana güldü 😄",
    "Güzel zar! Değerlendir 🎯",
    "Şanslı atış! 🍀",
    "Bu zarla güzel hamle yapılır! ✨",
  ],
  doubles: [
    "Çift geldi! 🎉",
    "Çiftler! Harika fırsat 🔥",
    "Çift zar, büyük avantaj! 💥",
    "Çiftleri iyi kullan! 🎲🎲",
  ],
  normalMove: [
    "İyi hamle! 👍",
    "Devam et 💪",
    "Hmm, ilginç bir strateji...",
    "Akıllıca 🧠",
    "Dikkatli düşünüyorsun 🤔",
    "Güzel oynuyorsun!",
  ],
  capture: [
    "Yakaladın! Harika! 🎯",
    "Vurdu! 💥",
    "Güzel yakalama! 😎",
    "Rakip bara gitti! 🏠",
  ],
  aiTurn: [
    "Sıra bende... 🤖",
    "Düşünüyorum... 🧠",
    "Bir dakika bakalım... 🤔",
  ],
  playerInDanger: [
    "Dikkatli ol... 👀",
    "Tehlikeli bölge! ⚠️",
    "Açık bırakma sakın! 🛡️",
  ],
  winning: [
    "Yaklaşıyorsun! Devam 🏁",
    "Az kaldı, son hamle! 🎉",
    "Neredeyse kazandın! 🏆",
  ],
  losing: [
    "Kolay pes etme! 💪",
    "Henüz bitmedi! 🔄",
    "Geri dönüş yapabilirsin! 🌀",
  ],
  win: [
    "Tebrikler, kazandın! 🏆🎉",
    "Harika oynadın! Bravo! 🎊",
    "Şampiyonsun! 🥇",
  ],
  lose: [
    "Bu sefer olmadı... 😕",
    "Bir dahakine! 💪",
    "İyi mücadele ettik! 🤝",
  ],
};

function pickRandom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getTimeStr(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export function ChatPanel({ gameState, winner, currentPlayer, aiEnabled, rolled }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const msgIdRef = useRef(0);
  const lastCommentTurnRef = useRef<string>('');
  const hasStartedRef = useRef(false);

  const addAiMessage = useCallback((text: string) => {
    msgIdRef.current += 1;
    setMessages(prev => [...prev, {
      id: msgIdRef.current,
      sender: 'ai',
      text,
      time: getTimeStr(),
    }]);
  }, []);

  // Oyun başladığında karşılama mesajı
  useEffect(() => {
    if (!hasStartedRef.current && rolled) {
      hasStartedRef.current = true;
      setTimeout(() => addAiMessage(pickRandom(AI_COMMENTS.gameStart)), 800);
    }
  }, [rolled, addAiMessage]);

  // Zar atıldığında yorum
  useEffect(() => {
    if (!rolled) return;
    const turnKey = `${currentPlayer}-${rolled[0]}-${rolled[1]}-${gameState.dice.length}`;
    if (lastCommentTurnRef.current === turnKey) return;
    lastCommentTurnRef.current = turnKey;

    // Sadece arada sırada yorum yapması (her tur değil)
    if (Math.random() > 0.45) return;

    const isDoubles = rolled[0] === rolled[1];
    let comment: string;

    if (isDoubles) {
      comment = pickRandom(AI_COMMENTS.doubles);
    } else if (rolled[0] + rolled[1] >= 9) {
      comment = pickRandom(AI_COMMENTS.goodRoll);
    } else if (currentPlayer === 'BLACK' && aiEnabled) {
      comment = pickRandom(AI_COMMENTS.aiTurn);
    } else {
      comment = pickRandom(AI_COMMENTS.normalMove);
    }

    const delay = 1000 + Math.random() * 1500;
    setTimeout(() => addAiMessage(comment), delay);
  }, [rolled, currentPlayer, aiEnabled, gameState.dice.length, addAiMessage]);

  // Kazanma / kaybetme
  useEffect(() => {
    if (!winner) return;
    const isPlayerWin = winner === 'Beyaz';
    const delay = 1500;
    setTimeout(() => {
      addAiMessage(pickRandom(isPlayerWin ? AI_COMMENTS.win : AI_COMMENTS.lose));
    }, delay);
  }, [winner, addAiMessage]);

  // Yakalama tespiti (bar artışı)
  const prevBarRef = useRef({ WHITE: gameState.bar.WHITE, BLACK: gameState.bar.BLACK });
  useEffect(() => {
    const prevBar = prevBarRef.current;
    const captured = gameState.bar.WHITE > prevBar.WHITE || gameState.bar.BLACK > prevBar.BLACK;
    prevBarRef.current = { WHITE: gameState.bar.WHITE, BLACK: gameState.bar.BLACK };

    if (captured && Math.random() > 0.5) {
      setTimeout(() => addAiMessage(pickRandom(AI_COMMENTS.capture)), 600);
    }
  }, [gameState.bar.WHITE, gameState.bar.BLACK, addAiMessage]);

  // Auto-scroll — sadece mesaj container'ını kaydır, sayfayı değil
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;

    msgIdRef.current += 1;
    setMessages(prev => [...prev, {
      id: msgIdRef.current,
      sender: 'user',
      text,
      time: getTimeStr(),
    }]);
    setInput('');

    // AI cevabı
    const aiDelay = 800 + Math.random() * 1200;
    setTimeout(() => {
      const responses = [
        "Anlıyorum 😊",
        "İyi oyunlar! 🎲",
        "Oyuna odaklan! 💪",
        "Haha, doğru 😄",
        "Tabii ki! 👍",
        "Devam edelim! 🎯",
        "Hmm, ilginç 🤔",
      ];
      addAiMessage(pickRandom(responses));
    }, aiDelay);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <span className="chat-header-icon">💬</span>
        <span className="chat-header-title">Sohbet</span>
        <span className="chat-header-dot" />
      </div>

      {/* Messages */}
      <div className="chat-messages" ref={messagesContainerRef}>
        {messages.length === 0 && (
          <div className="chat-empty">
            <span className="chat-empty-icon">🎲</span>
            <span className="chat-empty-text">
              Oyun başladığında AI yorumları burada görünecek!
            </span>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`chat-msg chat-msg-${msg.sender}`}>
            <span className="chat-msg-sender">
              {msg.sender === 'ai' ? '🤖 AI' : '👤 Sen'}
            </span>
            <div className="chat-msg-bubble">{msg.text}</div>
            <span className="chat-msg-time">{msg.time}</span>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <input
          className="chat-input"
          type="text"
          placeholder="Mesaj yaz..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="chat-send-btn" onClick={handleSend} title="Gönder">
          ➤
        </button>
      </div>
    </div>
  );
}
