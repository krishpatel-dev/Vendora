'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic } from 'lucide-react';

interface LiveTranscriptBannerProps {
  transcript: string;
  isListening: boolean;
}

export function LiveTranscriptBanner({ transcript, isListening }: LiveTranscriptBannerProps) {
  if (!transcript && !isListening) return null;

  const words = transcript ? transcript.split(' ').filter(Boolean) : [];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-xl mx-auto rounded-2xl border border-[var(--brand-border)] bg-[var(--bg-surface)] shadow-lg p-3.5 sm:p-4 my-2"
        role="region"
        aria-live="polite"
        aria-label="Live voice transcription"
      >
        <div className="flex items-center gap-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--brand-primary)] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--brand-primary)]" />
          </span>
          <Mic className="w-3.5 h-3.5 shrink-0" />
          <span>Live Hearing:</span>
        </div>

        <div className="text-sm sm:text-base font-medium text-[var(--text-primary)] leading-relaxed min-h-[28px] flex flex-wrap gap-1 items-baseline">
          {words.length === 0 ? (
            <span className="text-[var(--text-muted)] italic text-xs sm:text-sm">
              Listening for your voice... speak now (e.g. &ldquo;Aaj 2500 rupaye ki sale hui&rdquo;)
            </span>
          ) : (
            words.map((word, idx) => (
              <motion.span
                key={`${idx}-${word}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
                className={idx === words.length - 1 ? 'text-[var(--brand-primary)] font-semibold' : ''}
              >
                {word}
              </motion.span>
            ))
          )}
          {isListening && (
            <span className="inline-block w-1.5 h-4 bg-[var(--brand-primary)] animate-pulse ml-0.5 align-middle rounded-sm" />
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
