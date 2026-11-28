'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/lib/context/AppContext';
import { IntentAnalysisResult } from '@/types/assistant';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
  Send,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  X
} from 'lucide-react';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VoiceAssistantModal({ isOpen, onClose }: VoiceAssistantModalProps) {
  const { language, t, speakText, showToast, initialPrompt } = useApp();

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualText, setManualText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<IntentAnalysisResult | null>(null);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [isTTSActive, setIsTTSActive] = useState(true);

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>('');
  const hasProcessedRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialPrompt && isOpen) {
      setManualText(initialPrompt);
      handleProcessCommand(initialPrompt);
    }
  }, [initialPrompt, isOpen]);

  // Clean state when modal closes
  useEffect(() => {
    if (!isOpen) {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      hasProcessedRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          console.warn('Abort error', e);
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsRecording(false);
      setTranscript('');
      transcriptRef.current = '';
      setAnalysisResult(null);
      setExecutionResult(null);
    }
  }, [isOpen]);

  const startRecording = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setExecutionResult(null);
    setAnalysisResult(null);
    setTranscript('');
    transcriptRef.current = '';
    hasProcessedRef.current = false;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Speech Recognition not supported in this browser. Please type command.', 'info');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      if (language === 'hi') {
        recognition.lang = 'hi-IN';
      } else if (language === 'gu') {
        recognition.lang = 'gu-IN';
      } else {
        recognition.lang = 'en-IN';
      }

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let current = '';
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            isFinal = true;
          }
        }
        transcriptRef.current = current;
        setTranscript(current);

        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        silenceTimerRef.current = setTimeout(() => {
          if (transcriptRef.current && transcriptRef.current.trim() && !hasProcessedRef.current) {
            hasProcessedRef.current = true;
            try {
              recognition.stop();
            } catch (e) {}
            setIsRecording(false);
            handleProcessCommand(transcriptRef.current);
          }
        }, isFinal ? 500 : 900);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
        if (event.error === 'not-allowed') {
          showToast('Microphone access denied. You can type commands below.', 'error');
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
        const text = transcriptRef.current;
        if (text && text.trim() && !hasProcessedRef.current) {
          hasProcessedRef.current = true;
          handleProcessCommand(text);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setIsRecording(false);
    const text = transcriptRef.current;
    if (text && text.trim() && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      handleProcessCommand(text);
    }
  };

  const handleProcessCommand = async (commandText: string) => {
    if (!commandText || !commandText.trim()) return;

    setIsProcessing(true);
    setAnalysisResult(null);
    setExecutionResult(null);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: commandText,
          language
        })
      });

      if (!res.ok) throw new Error('Failed to understand command');

      const data: IntentAnalysisResult = await res.json();
      setAnalysisResult(data);

      const spoken = data.spoken_response[language] || data.spoken_response.en;
      if (isTTSActive && spoken) {
        speakText(spoken, language);
      }

      if (!data.requires_confirmation && data.intent !== 'UNKNOWN') {
        const result = await executeConfirmedIntent(data, language);
        setExecutionResult(result);
      }
    } catch (err: any) {
      showToast(err.message || 'Error processing voice command', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!analysisResult) return;

    setIsProcessing(true);
    try {
      const result = await executeConfirmedIntent(analysisResult, language);
      setExecutionResult(result);

      if (result.success) {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 }
        });

        const successSpoken = language === 'hi'
          ? 'लेन-देन सुरक्षित कर लिया गया है।'
          : language === 'gu'
          ? 'વ્યવહાર સાચવી લેવામાં આવ્યો છે.'
          : 'Transaction successfully recorded.';

        if (isTTSActive) {
          speakText(successSpoken, language);
        }
      }
    } catch (e: any) {
      showToast(e.message || 'Execution error', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className="matte-glass-floating rounded-3xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] text-[var(--text-primary)] transition-colors duration-200"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-divider)] flex items-center justify-between bg-[var(--glass-secondary)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[var(--emerald-primary)] text-white flex items-center justify-center font-bold shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] leading-tight">
                    {t.assistant.title}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">Voice-First Indian Retail Assistant</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsTTSActive(!isTTSActive)}
                  className={`p-2 rounded-xl transition-colors ${
                    isTTSActive
                      ? 'bg-[var(--emerald-soft)] text-[var(--emerald-primary)]'
                      : 'matte-glass-secondary text-[var(--text-muted)]'
                  }`}
                  title={isTTSActive ? 'Voice responses active' : 'Voice responses muted'}
                >
                  {isTTSActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>

                <button
                  onClick={onClose}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-secondary)] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Main Microphone Action Center */}
              <div className="flex flex-col items-center justify-center py-4">
                <div className="relative flex items-center justify-center">
                  {isRecording && (
                    <>
                      <motion.div
                        className="absolute w-36 h-36 rounded-full bg-[var(--emerald-primary)]/20"
                        animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                        transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
                      />
                      <motion.div
                        className="absolute w-28 h-28 rounded-full bg-[var(--emerald-primary)]/30"
                        animate={{ scale: [1, 1.25, 1], opacity: [0.8, 0.2, 0.8] }}
                        transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                      />
                    </>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-xl transition-all ${
                      isRecording
                        ? 'bg-rose-500 text-white shadow-rose-500/40 scale-105'
                        : 'bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white shadow-[0_8px_24px_rgba(8,127,91,0.3)]'
                    }`}
                  >
                    {isRecording ? (
                      <MicOff className="w-9 h-9 animate-bounce" />
                    ) : (
                      <Mic className="w-9 h-9" />
                    )}
                  </motion.button>
                </div>

                <p className="mt-4 font-semibold text-[var(--text-primary)] text-sm">
                  {isRecording ? t.assistant.listening : t.assistant.tapToSpeak}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Supports Hindi, Gujarati, English & Hinglish
                </p>

                {/* Live Recording Transcript */}
                {(isRecording || transcript) && (
                  <div className="w-full mt-4 p-3 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-[var(--text-primary)] text-sm font-medium italic flex items-center justify-between gap-3">
                    <span className="flex-1 text-center truncate">&ldquo;{transcript || '...'}&rdquo;</span>
                    {transcript && !isProcessing && (
                      <button
                        onClick={() => {
                          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                          if (recognitionRef.current) {
                            try { recognitionRef.current.stop(); } catch (e) {}
                          }
                          setIsRecording(false);
                          handleProcessCommand(transcript);
                        }}
                        className="shrink-0 px-3 py-1 rounded-lg bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs not-italic active:scale-95 transition-all"
                      >
                        Process
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Processing Spinner */}
              {isProcessing && (
                <div className="flex items-center justify-center gap-3 p-4 rounded-2xl matte-glass-secondary text-[var(--text-secondary)] text-sm font-medium">
                  <div className="w-4 h-4 border-2 border-[var(--emerald-primary)] border-t-transparent rounded-full animate-spin" />
                  <span>{t.assistant.processing}</span>
                </div>
              )}

              {/* Confirmation Card */}
              {analysisResult && analysisResult.requires_confirmation && !executionResult && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-4 animate-in fade-in zoom-in-95">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-[var(--color-warning)] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--color-warning)] text-sm">
                          {t.assistant.confirmTitle}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/20 text-[var(--color-warning)] font-mono">
                          {analysisResult.intent}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--text-primary)] mt-1">
                        {analysisResult.confirmation_prompt[language] ||
                          analysisResult.confirmation_prompt.en}
                      </p>
                    </div>
                  </div>

                  {/* Extracted Details Pill Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs matte-glass-card p-3 rounded-xl border border-amber-500/20">
                    {analysisResult.entities.customer_name && (
                      <div>
                        <span className="text-[var(--text-muted)] block font-medium">Customer:</span>
                        <span className="font-bold text-[var(--text-primary)]">
                          {analysisResult.entities.customer_name}
                        </span>
                      </div>
                    )}
                    {analysisResult.entities.amount !== undefined && (
                      <div>
                        <span className="text-[var(--text-muted)] block font-medium">Amount:</span>
                        <span className="font-bold text-[var(--emerald-primary)] font-mono text-sm">
                          ₹{analysisResult.entities.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                    {analysisResult.entities.product_name && (
                      <div>
                        <span className="text-[var(--text-muted)] block font-medium">Product:</span>
                        <span className="font-bold text-[var(--text-primary)]">
                          {analysisResult.entities.product_name}
                        </span>
                      </div>
                    )}
                    {analysisResult.entities.quantity !== undefined && (
                      <div>
                        <span className="text-[var(--text-muted)] block font-medium">Quantity:</span>
                        <span className="font-bold text-[var(--text-primary)] font-mono">
                          {analysisResult.entities.quantity} units
                        </span>
                      </div>
                    )}
                    {analysisResult.entities.category && (
                      <div>
                        <span className="text-[var(--text-muted)] block font-medium">Category:</span>
                        <span className="font-bold text-[var(--text-primary)]">
                          {analysisResult.entities.category}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={handleConfirmAction}
                      disabled={isProcessing}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-semibold text-sm shadow-xs active:scale-95 transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm & Save</span>
                    </button>
                    <button
                      onClick={() => setAnalysisResult(null)}
                      disabled={isProcessing}
                      className="py-2.5 px-4 rounded-xl matte-glass-secondary border border-[var(--border-glass)] text-[var(--text-secondary)] font-medium text-sm hover:bg-[var(--glass-card-hover)] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Execution Result Banner */}
              {executionResult && (
                <div
                  className={`rounded-2xl p-4 border flex items-start gap-3 animate-in fade-in ${
                    executionResult.success
                      ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] text-[var(--emerald-primary)]'
                      : 'bg-rose-500/10 border-rose-500/20 text-[var(--color-error)]'
                  }`}
                >
                  {executionResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--emerald-primary)] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-[var(--color-error)] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-[var(--text-primary)]">{executionResult.message}</p>
                    {executionResult.whatsappUrl && (
                      <a
                        href={executionResult.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1.5 rounded-lg bg-[var(--emerald-primary)] text-white text-xs font-semibold shadow-xs hover:bg-[var(--emerald-hover)] transition-colors"
                      >
                        <span>Open in WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Quick Example Voice Chips */}
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                  {t.assistant.saySomethingLike}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    t.assistant.example1,
                    t.assistant.example2,
                    t.assistant.example3,
                    t.assistant.example4,
                    t.assistant.example5,
                    t.assistant.example6
                  ].map((example, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const cleaned = example.replace(/"/g, '');
                        setTranscript(cleaned);
                        handleProcessCommand(cleaned);
                      }}
                      className="text-left p-2.5 rounded-xl matte-glass-card hover:bg-[var(--emerald-soft)] hover:text-[var(--emerald-primary)] text-[var(--text-primary)] font-medium transition-colors flex items-center justify-between group"
                    >
                      <span className="truncate">{example}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--emerald-primary)] shrink-0 ml-1" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer: Manual typing fallback */}
            <div className="p-4 border-t border-[var(--border-divider)] bg-[var(--glass-secondary)]">
              <form
                onSubmit={e => {
                  e.preventDefault();
                  handleProcessCommand(manualText);
                  setManualText('');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={manualText}
                  onChange={e => setManualText(e.target.value)}
                  placeholder="Or type command here (e.g., Ramesh ko 500 udhaar diye)..."
                  className="flex-1 matte-glass-card rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]/20 focus:border-[var(--emerald-primary)]"
                />
                <button
                  type="submit"
                  disabled={!manualText.trim() || isProcessing}
                  className="p-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white disabled:opacity-40 transition-colors shadow-xs"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
