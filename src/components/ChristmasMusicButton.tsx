import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Snowflake } from 'lucide-react';

interface PianoNoteEvent {
  freq: number;
  beats: number;
  leftHand?: number[];
}

// Soft, lightweight felt-piano arrangement of "Noite Feliz" (Silent Night) in C major
const PIANO_SEQUENCE: PianoNoteEvent[] = [
  { freq: 392.0, beats: 1.5, leftHand: [130.81] },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, leftHand: [196.0] },

  { freq: 392.0, beats: 1.5, leftHand: [130.81] },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, leftHand: [196.0] },

  { freq: 587.33, beats: 2.0, leftHand: [196.0] },
  { freq: 587.33, beats: 1.0 },
  { freq: 493.88, beats: 3.0, leftHand: [146.83] },

  { freq: 523.25, beats: 2.0, leftHand: [130.81] },
  { freq: 523.25, beats: 1.0 },
  { freq: 392.0, beats: 3.0, leftHand: [196.0] },

  { freq: 440.0, beats: 2.0, leftHand: [174.61] },
  { freq: 440.0, beats: 1.0 },
  { freq: 523.25, beats: 1.5, leftHand: [220.0] },
  { freq: 493.88, beats: 0.5 },
  { freq: 440.0, beats: 1.0 },

  { freq: 392.0, beats: 1.5, leftHand: [130.81] },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, leftHand: [196.0] },

  { freq: 440.0, beats: 2.0, leftHand: [174.61] },
  { freq: 440.0, beats: 1.0 },
  { freq: 523.25, beats: 1.5, leftHand: [220.0] },
  { freq: 493.88, beats: 0.5 },
  { freq: 440.0, beats: 1.0 },

  { freq: 392.0, beats: 1.5, leftHand: [130.81] },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, leftHand: [196.0] },

  { freq: 587.33, beats: 2.0, leftHand: [196.0] },
  { freq: 587.33, beats: 1.0 },
  { freq: 698.46, beats: 1.5, leftHand: [174.61] },
  { freq: 587.33, beats: 0.5 },
  { freq: 493.88, beats: 1.0 },

  { freq: 523.25, beats: 3.0, leftHand: [130.81] },
  { freq: 659.25, beats: 3.0, leftHand: [196.0] },

  { freq: 523.25, beats: 1.5, leftHand: [130.81] },
  { freq: 392.0, beats: 0.5 },
  { freq: 329.63, beats: 1.0 },
  { freq: 392.0, beats: 1.5, leftHand: [196.0] },
  { freq: 349.23, beats: 0.5 },
  { freq: 293.66, beats: 1.0 },

  { freq: 261.63, beats: 4.5, leftHand: [130.81] },
];

const BEAT_DURATION_SEC = 0.72;

export const ChristmasMusicButton: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const noteIndexRef = useRef(0);
  const isPlayingRef = useRef(false);
  const userPausedRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const stopAudioLoop = () => {
    isPlayingRef.current = false;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (masterGainRef.current && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      masterGainRef.current.gain.setTargetAtTime(0.0001, now, 0.14);
    }
  };

  // Lightweight 2-node soft felt piano voice (routed through a single shared warm filter)
  const playSoftPianoNote = (
    ctx: AudioContext,
    destination: AudioNode,
    freq: number,
    sustainSec: number,
    velocity: number,
    isBass = false
  ) => {
    const start = ctx.currentTime;
    const releaseTail = Math.min(2.2, Math.max(0.85, sustainSec + 0.55));

    const osc = ctx.createOscillator();
    const voiceGain = ctx.createGain();

    osc.type = isBass ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    voiceGain.gain.setValueAtTime(0.0001, start);
    voiceGain.gain.linearRampToValueAtTime(velocity, start + 0.025);
    voiceGain.gain.exponentialRampToValueAtTime(velocity * 0.35, start + Math.min(0.45, releaseTail * 0.45));
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, start + releaseTail);

    osc.connect(voiceGain);
    voiceGain.connect(destination);

    osc.onended = () => {
      osc.disconnect();
      voiceGain.disconnect();
    };

    osc.start(start);
    osc.stop(start + releaseTail + 0.04);
  };

  const scheduleNextNote = () => {
    if (!isPlayingRef.current || !audioCtxRef.current || !masterGainRef.current) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const ctx = audioCtxRef.current;
    const note = PIANO_SEQUENCE[noteIndexRef.current];
    const durationSec = note.beats * BEAT_DURATION_SEC;

    playSoftPianoNote(ctx, masterGainRef.current, note.freq, durationSec, 0.085, false);

    if (note.leftHand && note.leftHand.length > 0) {
      playSoftPianoNote(ctx, masterGainRef.current, note.leftHand[0], durationSec * 1.25, 0.045, true);
    }

    noteIndexRef.current = (noteIndexRef.current + 1) % PIANO_SEQUENCE.length;

    timerRef.current = window.setTimeout(() => {
      scheduleNextNote();
    }, durationSec * 1000);
  };

  const ensureAudioContext = () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.65, ctx.currentTime);

      // Single shared warm felt-piano low-pass filter (avoids per-note filters & delay loops)
      const warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.setValueAtTime(1050, ctx.currentTime);
      warmFilter.Q.setValueAtTime(0.45, ctx.currentTime);

      master.connect(warmFilter);
      warmFilter.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = master;
    }

    return audioCtxRef.current;
  };

  const startAudioLoop = async () => {
    if (isPlayingRef.current) return true;
    const ctx = ensureAudioContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if ((ctx.state as string) !== 'running') {
      return false;
    }

    if (masterGainRef.current) {
      const now = ctx.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      masterGainRef.current.gain.setTargetAtTime(0.65, now, 0.08);
    }

    isPlayingRef.current = true;
    setIsPlaying(true);
    scheduleNextNote();
    return true;
  };

  // Lazy start on first user interaction (zero AudioContext cost during page load) & pause when tab is hidden
  useEffect(() => {
    let unlocked = false;

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };

    const handleFirstInteraction = async (event: Event) => {
      if (unlocked || userPausedRef.current) return;
      if (buttonRef.current && event.target instanceof Node && buttonRef.current.contains(event.target)) {
        return;
      }
      unlocked = true;
      removeUnlockListeners();
      await startAudioLoop();
    };

    const handleVisibilityChange = () => {
      if (document.hidden && isPlayingRef.current) {
        stopAudioLoop();
        setIsPlaying(false);
      }
    };

    window.addEventListener('pointerdown', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { capture: true, passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      removeUnlockListeners();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopAudioLoop();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const togglePlay = async () => {
    if (isPlaying) {
      userPausedRef.current = true;
      stopAudioLoop();
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      await startAudioLoop();
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={togglePlay}
      aria-label={isPlaying ? 'Pausar piano natalino' : 'Tocar piano natalino'}
      aria-pressed={isPlaying}
      title={isPlaying ? 'Pausar piano de Natal' : 'Tocar piano de Natal'}
      className="fixed bottom-20 left-3 z-40 inline-flex items-center gap-2 rounded-full border border-[#F9A8D4]/75 bg-[#3A140A]/90 px-3 py-2 text-xs font-medium text-[#FFF5F8] shadow-lg backdrop-blur-sm transition-transform duration-200 hover:scale-105 hover:bg-[#4F2012] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B60] lg:bottom-4 lg:left-4 lg:px-3.5"
    >
      <Snowflake
        className={`h-3.5 w-3.5 text-[#F9A8D4] ${isPlaying ? 'animate-spin' : ''}`}
        style={isPlaying ? { animationDuration: '6s' } : undefined}
        aria-hidden="true"
      />
      <Music className="h-3.5 w-3.5 text-[#FEF08A]" aria-hidden="true" />
      <span className="hidden sm:inline whitespace-nowrap">
        {isPlaying ? 'Piano de Natal' : 'Som Natalino'}
      </span>
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#D81B60] text-white">
        {isPlaying ? (
          <Pause className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Play className="h-3 w-3 translate-x-[0.5px]" aria-hidden="true" />
        )}
      </span>
    </button>
  );
};
