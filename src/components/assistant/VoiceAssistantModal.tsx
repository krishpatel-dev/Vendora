'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { VoiceCommandPanel } from './VoiceCommandPanel';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VoiceAssistantModal({ isOpen, onClose }: VoiceAssistantModalProps) {
  const { initialPrompt, clearInitialPrompt } = useApp();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Vendora Voice Assistant"
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] relative"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          aria-label="Close voice assistant"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="overflow-y-auto flex-1 pr-0 sm:pr-0">
          <VoiceCommandPanel
            variant="modal"
            autoPrompt={initialPrompt}
            onPromptConsumed={clearInitialPrompt}
          />
        </div>
      </div>
    </div>
  );
}
