'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Loader2, Volume2, Sparkles } from 'lucide-react';
import type { VoiceState } from '@/lib/assistant/useVoiceAssistant';

interface VoiceHeroOrbProps {
  voiceState: VoiceState;
  audioLevels: number[];
  isSpeaking?: boolean;
  onToggleMic: () => void;
  onInterruptSpeech: () => void;
  disabled?: boolean;
  isHandsFree?: boolean;
  onToggleHandsFree?: () => void;
  noiseLevel?: number; // 0 to 1
}

export function VoiceHeroOrb({
  voiceState,
  audioLevels,
  isSpeaking = false,
  onToggleMic,
  onInterruptSpeech,
  disabled = false,
  isHandsFree = false,
  onToggleHandsFree,
  noiseLevel = 0,
}: VoiceHeroOrbProps) {
  const isListening = voiceState === 'listening';
  const isThinking = voiceState === 'processing_speech' || voiceState === 'understanding';

  // Keyboard shortcut: Spacebar or 'm' toggles mic when not typing in an input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      const isInput = activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.getAttribute('contenteditable') === 'true';

      if (isInput) return;

      if (e.code === 'Space' || e.key.toLowerCase() === 'm') {
        e.preventDefault();
        if (isSpeaking) {
          onInterruptSpeech();
        } else {
          onToggleMic();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSpeaking, onInterruptSpeech, onToggleMic]);

  // Primary action when user clicks the orb
  const handleOrbClick = () => {
    if (isSpeaking) {
      onInterruptSpeech();
      return;
    }
    onToggleMic();
  };

  // State text and subtitle label
  const getStateMeta = () => {
    if (isSpeaking) {
      return {
        title: 'Assistant speaking...',
        subtitle: 'Tap orb to interrupt & speak',
        tone: 'brand',
      };
    }
    if (isListening) {
      return {
        title: 'Listening to your shop command...',
        subtitle: 'Speak in Hindi, Gujarati, Hinglish or English',
        tone: 'listening',
      };
    }
    if (isThinking) {
      return {
        title: 'Understanding command...',
        subtitle: 'Consulting store records & ledger',
        tone: 'thinking',
      };
    }
    if (voiceState === 'awaiting_confirmation') {
      return {
        title: 'Awaiting your confirmation',
        subtitle: 'Tap Confirm or speak "Haan kar do"',
        tone: 'warning',
      };
    }
    if (voiceState === 'error') {
      return {
        title: 'Tap to try speaking again',
        subtitle: 'Press Spacebar or click the mic orb',
        tone: 'neutral',
      };
    }
    return {
      title: 'Tap to speak or press Space',
      subtitle: 'Sales, Udhaar, Stock, Invoices or Profit',
      tone: 'neutral',
    };
  };

  const meta = getStateMeta();

  return (
    <div className="flex flex-col items-center justify-center select-none pt-1 pb-2">
      {/* Dynamic Voice State Label */}
      <div className="text-center mb-3 min-h-[38px] flex flex-col items-center justify-center" aria-live="polite">
        <div className="flex items-center gap-2">
          {/* Status Dot */}
          <span
            className={`w-2 h-2 rounded-full transition-colors duration-300 ${
              isListening
                ? 'bg-[var(--error-text)] animate-ping'
                : isThinking
                ? 'bg-[var(--warn-text)] animate-pulse'
                : isSpeaking
                ? 'bg-[var(--brand-primary)] animate-pulse'
                : 'bg-[var(--brand-primary)]'
            }`}
          />
          <h3 className="text-xs sm:text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            {meta.title}
          </h3>
        </div>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
          {meta.subtitle}
        </p>
      </div>

      {/* The Hero Orb Container */}
      <div className="relative flex items-center justify-center">
        {/* Pulsing listening radar rings */}
        <AnimatePresence>
          {isListening && (
            <>
              <motion.div
                initial={{ scale: 0.9, opacity: 0.8 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border-2 border-[var(--brand-primary)] pointer-events-none"
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0.6 }}
                animate={{ scale: 1.25, opacity: 0 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut', delay: 0.4 }}
                className="absolute inset-0 rounded-full bg-[var(--brand-soft)]/60 pointer-events-none"
              />
            </>
          )}

          {/* Thinking Shimmer Ring */}
          {isThinking && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-2.5 rounded-full border-2 border-dashed border-[var(--brand-primary)]/60 pointer-events-none"
            />
          )}

          {/* Assistant Speaking sound wave aura */}
          {isSpeaking && (
            <motion.div
              animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -inset-2 rounded-full bg-[var(--brand-soft)] pointer-events-none"
            />
          )}
        </AnimatePresence>

        {/* Ambient idle soft glow */}
        {!isListening && !isThinking && !isSpeaking && (
          <div className="absolute -inset-1.5 rounded-full bg-[var(--brand-soft)]/50 blur-sm pointer-events-none" />
        )}

        {/* Primary 88px Interactive Orb Button */}
        <button
          type="button"
          onClick={handleOrbClick}
          disabled={disabled || isThinking}
          aria-label={
            isSpeaking
              ? 'Interrupt assistant speech'
              : isListening
              ? 'Stop listening'
              : 'Tap to speak store command'
          }
          className={`relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center cursor-pointer shadow-xl border-2 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/30 active:scale-95 ${
            isListening
              ? 'bg-[var(--error-text)] border-[var(--error-border)] text-white shadow-[0_0_24px_rgba(185,28,28,0.35)] scale-105'
              : isSpeaking
              ? 'bg-[var(--brand-primary)] border-[var(--brand-border)] text-white shadow-[0_0_24px_rgba(21,115,71,0.4)]'
              : isThinking
              ? 'bg-[var(--bg-subtle)] border-[var(--border-strong)] text-[var(--text-secondary)] cursor-wait'
              : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] border-[var(--brand-border)] text-white hover:scale-105 shadow-[0_0_20px_rgba(21,115,71,0.25)]'
          }`}
        >
          {isListening ? (
            <div className="flex flex-col items-center justify-center">
              <MicOff className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-sm text-white" />
              <span className="text-[10px] font-bold uppercase tracking-wider mt-1 text-white/90">Stop</span>
            </div>
          ) : isSpeaking ? (
            <div className="flex flex-col items-center justify-center">
              <Volume2 className="w-7 h-7 sm:w-8 sm:h-8 animate-pulse text-white" />
              <span className="text-[10px] font-bold uppercase tracking-wider mt-1 text-white/90">Interrupt</span>
            </div>
          ) : isThinking ? (
            <div className="flex flex-col items-center justify-center">
              <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 animate-spin text-[var(--brand-primary)]" />
              <span className="text-[10px] font-bold uppercase tracking-wider mt-1 text-[var(--text-muted)]">Thinking</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center">
              <Mic className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-sm text-white" />
              <span className="text-[10px] font-bold uppercase tracking-wider mt-1 text-white/90">Speak</span>
            </div>
          )}
        </button>
      </div>

      {/* Live Audio Waveform or Sound Spectrum */}
      <div className="mt-3 flex items-center justify-center gap-1 h-6" aria-hidden="true">
        {isListening ? (
          // Real-time audio waveform from mic meter
          audioLevels.map((lvl, idx) => (
            <motion.span
              key={idx}
              animate={{ height: `${Math.max(4, Math.round(lvl * 26))}px` }}
              transition={{ duration: 0.08, ease: 'easeOut' }}
              className="w-1 rounded-full bg-[var(--brand-primary)]"
            />
          ))
        ) : isSpeaking ? (
          // Animated synthesized speech soundwaves
          [0.6, 0.9, 0.4, 1.0, 0.7, 0.3, 0.8, 0.5, 0.9, 0.4].map((v, i) => (
            <motion.span
              key={i}
              animate={{ height: [`${v * 8}px`, `${v * 24}px`, `${v * 8}px`] }}
              transition={{ duration: 0.6 + (i % 3) * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.06 }}
              className="w-1 rounded-full bg-[var(--brand-primary)]"
            />
          ))
        ) : isThinking ? (
          // Thinking shimmer wave
          [0.3, 0.6, 0.9, 0.6, 0.3].map((v, i) => (
            <motion.span
              key={i}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
              className="w-1.5 h-1.5 rounded-full bg-[var(--warn-text)]"
            />
          ))
        ) : (
          // Idle calm indicator
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[var(--brand-primary)]" />
            <span>Voice-first Kirana Assistant</span>
          </span>
        )}
      </div>

      {/* Optional Hands-free & Noise Indicator bar */}
      {onToggleHandsFree && (
        <div className="mt-1 flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={onToggleHandsFree}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
              isHandsFree
                ? 'bg-[var(--brand-soft)] border-[var(--brand-border)] text-[var(--brand-primary)]'
                : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title="Hands-free mode stays listening between commands for fast store counter transactions"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isHandsFree ? 'bg-[var(--brand-primary)]' : 'bg-[var(--text-muted)]'}`} />
            <span>Hands-Free {isHandsFree ? 'On' : 'Off'}</span>
          </button>

          {isListening && noiseLevel > 0 && (
            <div className="flex items-center gap-1" title="Shop background ambient noise level">
              <span className="text-[10px] text-[var(--text-muted)]">Noise:</span>
              <div className="w-12 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${noiseLevel > 0.7 ? 'bg-[var(--error-text)]' : 'bg-[var(--brand-primary)]'}`}
                  style={{ width: `${Math.round(noiseLevel * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
