'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Button,
  Badge,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { IntentAnalysisResult } from '@/types/assistant';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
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

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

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

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef<string>('');
  const hasProcessedRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleProcessCommand = React.useCallback(async (commandText: string) => {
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
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error processing voice command', 'error');
    } finally {
      setIsProcessing(false);
    }
  }, [isTTSActive, language, showToast, speakText]);

  useEffect(() => {
    if (initialPrompt && isOpen) {
      setManualText(initialPrompt);
      handleProcessCommand(initialPrompt);
    }
  }, [initialPrompt, isOpen, handleProcessCommand]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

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
        } catch {
          // ignore abort errors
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

    const w = window as SpeechWindow;
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Speech Recognition not supported in this browser. Please type command.', 'info');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN';

      recognition.onstart = () => setIsRecording(true);

      recognition.onresult = event => {
        let current = '';
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
          if (event.results[i].isFinal) isFinal = true;
        }
        transcriptRef.current = current;
        setTranscript(current);

        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

        silenceTimerRef.current = setTimeout(() => {
          if (transcriptRef.current && transcriptRef.current.trim() && !hasProcessedRef.current) {
            hasProcessedRef.current = true;
            try {
              recognition.stop();
            } catch {
              // ignore stop error
            }
            setIsRecording(false);
            handleProcessCommand(transcriptRef.current);
          }
        }, isFinal ? 500 : 900);
      };

      recognition.onerror = event => {
        setIsRecording(false);
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (event.error === 'not-allowed') {
          showToast('Microphone access denied. You can type commands below.', 'error');
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        const text = transcriptRef.current;
        if (text && text.trim() && !hasProcessedRef.current) {
          hasProcessedRef.current = true;
          handleProcessCommand(text);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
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
      } catch {
        // ignore stop error
      }
    }
    setIsRecording(false);
    const text = transcriptRef.current;
    if (text && text.trim() && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      handleProcessCommand(text);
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
          particleCount: 60,
          spread: 55,
          origin: { y: 0.65 }
        });

        const successSpoken =
          language === 'hi'
            ? 'लेन-देन सुरक्षित कर लिया गया है।'
            : language === 'gu'
            ? 'વ્યવહાર સાચવી લેવામાં આવ્યો છે.'
            : 'Transaction successfully recorded.';

        if (isTTSActive) speakText(successSpoken, language);
      }
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Execution error', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[var(--text-primary)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-subtle)]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--brand-primary)] text-white flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)] leading-tight">
                {t.assistant.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">Hindi, Gujarati, Hinglish & English</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsTTSActive(!isTTSActive)}
              className={`p-1.5 rounded-lg border transition-colors ${
                isTTSActive
                  ? 'bg-[var(--brand-soft)] border-[var(--brand-border)] text-[var(--brand-primary)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
              title={isTTSActive ? 'Voice responses active' : 'Voice responses muted'}
              aria-label="Toggle spoken voice response"
            >
              {isTTSActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              aria-label="Close voice assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Microphone Trigger */}
          <div className="flex flex-col items-center justify-center py-2">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-16 h-16 rounded-full flex items-center justify-center shadow-md transition-all cursor-pointer ${
                isRecording
                  ? 'bg-[var(--error-text)] text-white ring-4 ring-[var(--error-bg)] scale-105'
                  : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white'
              }`}
              aria-label={isRecording ? 'Stop recording' : 'Start speaking'}
            >
              {isRecording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            <p className="mt-3 font-medium text-sm text-[var(--text-primary)]">
              {isRecording ? t.assistant.listening : t.assistant.tapToSpeak}
            </p>

            {/* Live Transcript */}
            {(isRecording || transcript) && (
              <div className="w-full mt-3 px-3.5 py-2.5 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-xs text-[var(--text-primary)] flex items-center justify-between gap-2">
                <span className="flex-1 truncate">&ldquo;{transcript || 'Listening...'}&rdquo;</span>
                {transcript && !isProcessing && (
                  <Button
                    size="sm"
                    onClick={() => {
                      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                      if (recognitionRef.current) {
                        try {
                          recognitionRef.current.stop();
                        } catch {
                          // ignore stop error
                        }
                      }
                      setIsRecording(false);
                      handleProcessCommand(transcript);
                    }}
                  >
                    Process
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Processing */}
          {isProcessing && (
            <div className="flex items-center justify-center gap-2.5 p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
              <div className="w-3.5 h-3.5 border-2 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin" />
              <span>{t.assistant.processing}</span>
            </div>
          )}

          {/* Confirmation Card */}
          {analysisResult && analysisResult.requires_confirmation && !executionResult && (
            <div className="rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[var(--warn-text)] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[var(--warn-text)] text-xs">
                      {t.assistant.confirmTitle}
                    </span>
                    <Badge tone="warning">{analysisResult.intent}</Badge>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)] mt-1">
                    {analysisResult.confirmation_prompt[language] ||
                      analysisResult.confirmation_prompt.en}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-[var(--bg-surface)] p-3 rounded-lg border border-[var(--border-subtle)]">
                {analysisResult.entities.customer_name && (
                  <div>
                    <span className="text-[var(--text-muted)] block">Customer:</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {analysisResult.entities.customer_name}
                    </span>
                  </div>
                )}
                {analysisResult.entities.amount !== undefined && (
                  <div>
                    <span className="text-[var(--text-muted)] block">Amount:</span>
                    <span className="font-semibold text-[var(--ok-text)] tabular-nums">
                      ₹{analysisResult.entities.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                {analysisResult.entities.product_name && (
                  <div>
                    <span className="text-[var(--text-muted)] block">Product:</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {analysisResult.entities.product_name}
                    </span>
                  </div>
                )}
                {analysisResult.entities.quantity !== undefined && (
                  <div>
                    <span className="text-[var(--text-muted)] block">Quantity:</span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                      {analysisResult.entities.quantity} units
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAnalysisResult(null)}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button size="sm" onClick={handleConfirmAction} disabled={isProcessing}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm & Save</span>
                </Button>
              </div>
            </div>
          )}

          {/* Execution Result */}
          {executionResult && (
            <div
              className={`rounded-lg p-3.5 border flex items-start gap-2.5 ${
                executionResult.success
                  ? 'bg-[var(--ok-bg)] border-[var(--ok-border)]'
                  : 'bg-[var(--error-bg)] border-[var(--error-border)]'
              }`}
            >
              {executionResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--ok-text)] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-[var(--error-text)] shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-xs">
                <p className="font-medium text-[var(--text-primary)]">{executionResult.message}</p>
                {executionResult.whatsappUrl && (
                  <a
                    href={executionResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[var(--brand-primary)] font-semibold hover:underline"
                  >
                    <span>Open in WhatsApp</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Suggested Examples */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] block">
              {t.assistant.saySomethingLike}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {[
                t.assistant.example1,
                t.assistant.example2,
                t.assistant.example3,
                t.assistant.example4
              ].map((example, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const cleaned = example.replace(/"/g, '');
                    setTranscript(cleaned);
                    handleProcessCommand(cleaned);
                  }}
                  className="text-left px-3 py-2 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors flex items-center justify-between"
                >
                  <span className="truncate">{example}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 ml-1" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Manual Typing Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40">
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
              placeholder="Or type command (e.g., Ramesh ko 500 udhaar diye)..."
              className={inputClass}
            />
            <Button type="submit" disabled={!manualText.trim() || isProcessing} aria-label="Send command">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
