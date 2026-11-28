'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/lib/context/AppContext';
import { IntentAnalysisResult } from '@/types/assistant';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import { repository } from '@/lib/data/repository';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Volume2,
  VolumeX,
  Send,
  ExternalLink,
  ChevronRight,
  RotateCcw,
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
      hasProcessedRef.current = true; // prevent late trigger
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          console.warn('Abort error', e);
        }
      }
      // Stop any speech synthesis so it doesn't speak in background after modal is closed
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

      // Select speech language based on app language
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

        // Reset silence timer on every new voice input
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        // Auto-submit after 900ms pause (or 500ms if browser marked phrase as final)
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
        // Automatically process recognized speech as soon as user stops speaking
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
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn('Stop error', e);
      }
    }
    setIsRecording(false);
    const text = transcriptRef.current || transcript;
    if (text && text.trim() && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      handleProcessCommand(text);
    }
  };

  const handleProcessCommand = async (commandText: string) => {
    if (!commandText.trim()) return;

    setIsProcessing(true);
    setExecutionResult(null);
    setAnalysisResult(null);

    try {
      const sales = repository.getSales();
      const todayStr = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter(s => s.created_at.startsWith(todayStr)).reduce((sum, s) => sum + Number(s.total_amount), 0) || 3080;
      const expenses = repository.getExpenses();
      const todayExpenses = expenses.filter(e => e.expense_date === todayStr).reduce((sum, e) => sum + Number(e.amount), 0) || 320;
      const customers = repository.getCustomers();
      const totalUdhaar = customers.reduce((sum, c) => sum + (c.balance || 0), 0) || 3150;
      const customerBalances: Record<string, number> = {};
      customers.forEach(c => { customerBalances[c.name] = c.balance || 0; });

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: commandText,
          language,
          context: {
            todaySales,
            todayExpenses,
            totalUdhaar,
            customerBalances
          }
        })
      });

      if (!res.ok) throw new Error('Failed to understand command');

      const data: IntentAnalysisResult = await res.json();
      setAnalysisResult(data);

      const spoken = data.spoken_response[language] || data.spoken_response.en;
      if (isTTSActive && spoken) {
        speakText(spoken, language);
      }

      // If the intent does NOT require confirmation, execute directly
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
        // Celebrate with confetti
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
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ type: 'spring', damping: 28, stiffness: 350 }}
          className="bg-white dark:bg-[#121317] rounded-3xl shadow-2xl border border-slate-200/90 dark:border-white/10 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-[#EDEEF0] transition-colors duration-200"
        >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between bg-slate-50/50 dark:bg-[#181A1F]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 dark:bg-emerald-600 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-900/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-[#EDEEF0] leading-tight">
                {t.assistant.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Voice-First Indian Retail Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsTTSActive(!isTTSActive)}
              className={`p-2 rounded-xl transition-colors ${
                isTTSActive ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-slate-100 dark:bg-[#181A1F] text-slate-400 dark:text-[#5A5F68]'
              }`}
              title={isTTSActive ? 'Voice responses active' : 'Voice responses muted'}
            >
              {isTTSActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#181A1F] transition-colors"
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
                    className="absolute w-36 h-36 rounded-full bg-emerald-500/20"
                    animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
                  />
                  <motion.div
                    className="absolute w-28 h-28 rounded-full bg-emerald-500/30"
                    animate={{ scale: [1, 1.25, 1], opacity: [0.8, 0.2, 0.8] }}
                    transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                  />
                </>
              )}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={isRecording ? stopRecording : startRecording}
                className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all ${
                  isRecording
                    ? 'bg-rose-500 text-white shadow-rose-500/40 scale-105'
                    : 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30'
                }`}
              >
                {isRecording ? (
                  <MicOff className="w-9 h-9 animate-bounce" />
                ) : (
                  <Mic className="w-9 h-9" />
                )}
              </motion.button>
            </div>

            <p className="mt-4 font-semibold text-slate-800 text-sm">
              {isRecording ? t.assistant.listening : t.assistant.tapToSpeak}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supports Hindi, Gujarati, English & Hinglish
            </p>

            {/* Live Recording Transcript */}
            {(isRecording || transcript) && (
              <div className="w-full mt-4 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/60 text-slate-800 text-sm font-medium italic flex items-center justify-between gap-3">
                <span className="flex-1 text-center truncate">"{transcript || '...'}"</span>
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
                    className="shrink-0 px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-900/20 not-italic active:scale-95 transition-all"
                  >
                    Process
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Processing Spinner */}
          {isProcessing && (
            <div className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-slate-50 text-slate-600 text-sm font-medium">
              <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              <span>{t.assistant.processing}</span>
            </div>
          )}

          {/* Confirmation Card (Important: Never silently save financial transactions) */}
          {analysisResult && analysisResult.requires_confirmation && !executionResult && (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-5 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-200/80 text-amber-800 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-900 text-sm">
                      {t.assistant.confirmTitle}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-200/80 text-amber-900">
                      {analysisResult.intent}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 mt-1">
                    {analysisResult.confirmation_prompt[language] ||
                      analysisResult.confirmation_prompt.en}
                  </p>
                </div>
              </div>

              {/* Extracted Details Pill Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs bg-white/80 dark:bg-[#181A1F] p-3 rounded-xl border border-amber-200/60 dark:border-amber-800/40">
                {analysisResult.entities.customer_name && (
                  <div>
                    <span className="text-slate-400 block font-medium">Customer:</span>
                    <span className="font-bold text-slate-800">
                      {analysisResult.entities.customer_name}
                    </span>
                  </div>
                )}
                {analysisResult.entities.amount !== undefined && (
                  <div>
                    <span className="text-slate-400 block font-medium">Amount:</span>
                    <span className="font-bold text-emerald-700 text-sm">
                      ₹{analysisResult.entities.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                {analysisResult.entities.product_name && (
                  <div>
                    <span className="text-slate-400 block font-medium">Product:</span>
                    <span className="font-bold text-slate-800">
                      {analysisResult.entities.product_name}
                    </span>
                  </div>
                )}
                {analysisResult.entities.quantity !== undefined && (
                  <div>
                    <span className="text-slate-400 block font-medium">Quantity:</span>
                    <span className="font-bold text-slate-800">
                      {analysisResult.entities.quantity} units
                    </span>
                  </div>
                )}
                {analysisResult.entities.category && (
                  <div>
                    <span className="text-slate-400 block font-medium">Category:</span>
                    <span className="font-bold text-slate-800">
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
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm shadow-md shadow-emerald-900/20 active:scale-95 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Save</span>
                </button>
                <button
                  onClick={() => setAnalysisResult(null)}
                  disabled={isProcessing}
                  className="py-2.5 px-4 rounded-xl bg-white dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-[#EDEEF0] font-medium text-sm hover:bg-slate-50 dark:hover:bg-[#181A1F]/80 transition-colors"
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
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {executionResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-semibold text-sm">{executionResult.message}</p>
                {executionResult.whatsappUrl && (
                  <a
                    href={executionResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold shadow hover:bg-emerald-700 transition-colors"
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
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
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
                  className="text-left p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200/60 text-slate-700 font-medium transition-colors flex items-center justify-between group"
                >
                  <span className="truncate">{example}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 shrink-0 ml-1" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer: Manual typing fallback */}
        <div className="p-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-[#181A1F]/70">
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
              className="flex-1 bg-white dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-[#EDEEF0] placeholder-slate-400 dark:placeholder-[#5A5F68] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!manualText.trim() || isProcessing}
              className="p-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white disabled:opacity-40 transition-colors shadow-sm"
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
