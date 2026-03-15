import { useEffect, useCallback, useState } from 'react';

type SoundName = 'click' | 'wooden-tap' | 'capture' | 'dice-roll' | 'win';

const SOUND_URLS: Record<SoundName, string> = {
  'click': '/sounds/click.wav',
  'wooden-tap': '/sounds/wooden-tap.wav',
  'capture': '/sounds/capture.wav',
  'dice-roll': '/sounds/dice-roll.wav',
  'win': '/sounds/win.wav'
};

class AudioEngine {
  private static instance: AudioEngine;
  private audioContext: AudioContext | null = null;
  private buffers: Map<SoundName, AudioBuffer> = new Map();
  private initialized = false;

  public volume = 1.0;
  public enabled = true;

  private constructor() {
    this.loadSettings();
  }

  public static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  public init() {
    if (this.initialized) return;

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.initialized = true;
      this.loadAllSounds();
    } catch (e) {
      console.error('AudioContext not supported', e);
    }
  }

  private async loadAllSounds() {
    if (!this.audioContext) return;

    for (const [name, url] of Object.entries(SOUND_URLS)) {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
        this.buffers.set(name as SoundName, audioBuffer);
      } catch (err) {
        console.error(`Failed to load sound ${name} from ${url}:`, err);
      }
    }
  }

  public play(name: SoundName, pitchVariation = 0) {
    if (!this.enabled || !this.audioContext || this.volume <= 0) return;

    // Resume context if suspended (browser autoplay policy)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => { });
    }

    const buffer = this.buffers.get(name);
    if (!buffer) return;

    try {
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;

      // Add randomness to pitch if requested (for taps/rolls to sound less repetitive)
      if (pitchVariation > 0) {
        const detune = (Math.random() - 0.5) * 2 * pitchVariation * 100; // in cents
        source.detune.value = detune;
      }

      const gainNode = this.audioContext.createGain();
      // Apply linear to exponential curve for volume perception
      gainNode.gain.value = this.volume * this.volume;

      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      source.start(0);
    } catch (err) {
      console.error('Failed to play sound', err);
    }
  }

  public toggleEnabled() {
    this.enabled = !this.enabled;
    this.saveSettings();
    return this.enabled;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.saveSettings();
  }

  private loadSettings() {
    try {
      const saved = localStorage.getItem('hapi_audio_settings');
      if (saved) {
        const { volume, enabled } = JSON.parse(saved);
        if (typeof volume === 'number') this.volume = volume;
        if (typeof enabled === 'boolean') this.enabled = enabled;
      }
    } catch (e) {
      // ignore
    }
  }

  private saveSettings() {
    localStorage.setItem('hapi_audio_settings', JSON.stringify({
      volume: this.volume,
      enabled: this.enabled
    }));
  }
}

export function useAudio() {
  const engine = AudioEngine.getInstance();

  // Track state for UI updates
  const [enabled, setEnabled] = useState(engine.enabled);
  const [volume, setVolume] = useState(engine.volume);

  useEffect(() => {
    // Initialize interaction listener since AudioContext needs user gesture
    const initAudio = () => {
      engine.init();
      document.removeEventListener('click', initAudio);
      document.removeEventListener('touchstart', initAudio);
    };

    document.addEventListener('click', initAudio);
    document.addEventListener('touchstart', initAudio);

    return () => {
      document.removeEventListener('click', initAudio);
      document.removeEventListener('touchstart', initAudio);
    };
  }, []);

  const playClick = useCallback(() => engine.play('click'), []);
  const playTap = useCallback(() => engine.play('wooden-tap', 1), []);
  const playCapture = useCallback(() => engine.play('capture'), []);
  const playDiceRoll = useCallback(() => engine.play('dice-roll', 2), []);
  const playWin = useCallback(() => engine.play('win'), []);

  const toggleSound = useCallback(() => {
    const newState = engine.toggleEnabled();
    setEnabled(newState);
  }, []); // engine is a singleton

  const setSoundVolume = useCallback((vol: number) => {
    engine.setVolume(vol);
    setVolume(vol);
  }, []);

  return {
    enabled,
    volume,
    toggleSound,
    setSoundVolume,
    playClick,
    playTap,
    playCapture,
    playDiceRoll,
    playWin
  };
}
