'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import { ExtractedEntities, IntentAnalysisResult, IntentType } from '@/types/assistant';

export type VoiceState =
  | 'ready'
  | 'listening'
  | 'processing_speech'
  | 'understanding'
  | 'awaiting_confirmation'
  | 'completed'
  | 'error';

export type MicAvailability = 'checking' | 'ready' | 'denied' | 'unsupported';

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
  webkitAudioContext?: typeof AudioContext;
};

const BAR_COUNT = 24;
const IDLE_BARS = Array.from({ length: BAR_COUNT }, (_, i) => {
  const center = (BAR_COUNT - 1) / 2;
  const dist = Math.abs(i - center) / center;
  return Number((0.18 + (1 - dist) * 0.14).toFixed(2));
});

export interface PeriodQueryContext {
  kind: 'today' | 'yesterday' | 'days' | 'all';
  days?: number;
  labelEn: string;
  labelHi: string;
  labelGu: string;
  sales: number;
  expenses: number;
  profit: number;
  creditGiven: number;
  creditRepaid: number;
  udhaarPending: number;
  customerPeriodBalances: Record<string, { creditGiven: number; creditRepaid: number; netPending: number }>;
}

function detectRequestedTimeframe(text: string): {
  kind: 'today' | 'yesterday' | 'days' | 'all';
  days?: number;
  labelEn: string;
  labelHi: string;
  labelGu: string;
} | null {
  const lower = text.toLowerCase();

  // Check explicit N days / weeks / months
  const dayMatch = lower.match(/(\d+)\s*(?:din|dino|dinon|day|days)\b/i);
  if (dayMatch) {
    const days = Math.max(1, parseInt(dayMatch[1], 10));
    return {
      kind: 'days',
      days,
      labelEn: `in the last ${days} days`,
      labelHi: `पिछले ${days} दिनों में`,
      labelGu: `છેલ્લા ${days} દિવસમાં`
    };
  }

  const weekMatch = lower.match(/(\d+)?\s*(?:hafta|hafte|week|weeks)\b/i);
  if (weekMatch) {
    const weeks = weekMatch[1] ? Math.max(1, parseInt(weekMatch[1], 10)) : 1;
    const days = weeks * 7;
    return {
      kind: 'days',
      days,
      labelEn: weeks === 1 ? 'in the last 7 days' : `in the last ${days} days`,
      labelHi: `पिछले ${days} दिनों में`,
      labelGu: `છેલ્લા ${days} દિવસમાં`
    };
  }

  const monthMatch = lower.match(/(\d+)?\s*(?:mahina|mahine|month|months)\b/i);
  if (monthMatch) {
    const months = monthMatch[1] ? Math.max(1, parseInt(monthMatch[1], 10)) : 1;
    const days = months * 30;
    return {
      kind: 'days',
      days,
      labelEn: `in the last ${days} days`,
      labelHi: `पिछले ${days} दिनों में`,
      labelGu: `છેલ્લા ${days} દિવસમાં`
    };
  }

  if (/\b(yesterday|kal|beete\s+kal|कल|ગઈકાલે)\b/i.test(lower)) {
    return {
      kind: 'yesterday',
      days: 1,
      labelEn: 'yesterday',
      labelHi: 'कल',
      labelGu: 'ગઈકાલે'
    };
  }

  if (/\b(today|aaj|aaje|आज|આજે)\b/i.test(lower)) {
    return {
      kind: 'today',
      days: 1,
      labelEn: 'today',
      labelHi: 'आज',
      labelGu: 'આજે'
    };
  }

  if (/\b(all\s*time|lifetime|overall|total\s+ab\s+tak|hamesha)\b/i.test(lower)) {
    return {
      kind: 'all',
      labelEn: 'across all time',
      labelHi: 'अब तक कुल',
      labelGu: 'અત્યાર સુધીમાં કુલ'
    };
  }

  return null;
}

function buildLiveStoreContext(currentPage: string, commandText = '') {
  const customers = repository.getCustomers();
  const products = repository.getProducts();
  const sales = repository.getSales();
  const expenses = repository.getExpenses();
  const transactions = repository.getCustomerTransactions();

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split('T')[0];

  const todaySales = sales
    .filter(s => s.created_at.startsWith(todayStr))
    .reduce((sum, s) => sum + Number(s.total_amount), 0);
  const todayExpenses = expenses
    .filter(e => e.expense_date === todayStr)
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const totalUdhaar = customers.reduce((sum, c) => sum + (c.balance || 0), 0);
  const estimatedProfit = Math.max(0, Math.round(todaySales * 0.22 - todayExpenses * 0.3));
  const lowStock = products.filter(p => p.current_stock <= p.low_stock_threshold);

  const customerBalances: Record<string, number> = {};
  customers.forEach(c => {
    if ((c.balance || 0) > 0) {
      customerBalances[c.name] = c.balance || 0;
    }
  });

  // Compute timeframe-specific totals when user asks about a period (e.g. "pichle 7 din mein")
  const timeframe = detectRequestedTimeframe(commandText);
  let periodQuery: PeriodQueryContext | undefined;

  if (timeframe) {
    const inPeriod = (isoOrDate: string) => {
      if (timeframe.kind === 'all') return true;
      if (timeframe.kind === 'today') return isoOrDate.startsWith(todayStr);
      if (timeframe.kind === 'yesterday') return isoOrDate.startsWith(yesterdayStr);
      const cutoffMs = now.getTime() - (timeframe.days || 7) * 86400000;
      return new Date(isoOrDate).getTime() >= cutoffMs;
    };

    const pSales = sales
      .filter(s => inPeriod(s.created_at))
      .reduce((sum, s) => sum + Number(s.total_amount), 0);
    const pExpenses = expenses
      .filter(e => inPeriod(e.expense_date))
      .reduce((sum, e) => sum + Number(e.amount), 0);
    const pProfit = Math.max(0, Math.round(pSales * 0.22 - pExpenses * 0.3));

    const pTx = transactions.filter(tx => inPeriod(tx.created_at));
    const creditGiven = pTx
      .filter(tx => tx.type === 'credit')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
    const creditRepaid = pTx
      .filter(tx => tx.type === 'repayment')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
    const udhaarPending = Math.max(0, creditGiven - creditRepaid);

    const customerPeriodBalances: Record<string, { creditGiven: number; creditRepaid: number; netPending: number }> = {};
    customers.forEach(c => {
      const custTx = pTx.filter(tx => tx.customer_id === c.id);
      if (custTx.length > 0) {
        const cGiven = custTx
          .filter(tx => tx.type === 'credit')
          .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
        const cRepaid = custTx
          .filter(tx => tx.type === 'repayment')
          .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
        customerPeriodBalances[c.name] = {
          creditGiven: cGiven,
          creditRepaid: cRepaid,
          netPending: Math.max(0, cGiven - cRepaid)
        };
      }
    });

    periodQuery = {
      ...timeframe,
      sales: pSales,
      expenses: pExpenses,
      profit: pProfit,
      creditGiven,
      creditRepaid,
      udhaarPending,
      customerPeriodBalances
    };
  }

  return {
    todaySales,
    todayExpenses,
    totalUdhaar,
    estimatedProfit,
    lowStockCount: lowStock.length,
    lowStockNames: lowStock.map(p => p.name),
    customerBalances,
    currentPage,
    periodQuery
  };
}

export function useVoiceAssistant() {
  const pathname = usePathname();
  const {
    language,
    speakText,
    showToast,
    setIsVoiceListening,
    logVoiceActivity
  } = useApp();

  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [micAvailability, setMicAvailability] = useState<MicAvailability>('checking');
  const [transcript, setTranscript] = useState('');
  const [audioLevels, setAudioLevels] = useState<number[]>(IDLE_BARS);
  const [isTTSActive, setIsTTSActive] = useState(true);
  const [analysisResult, setAnalysisResult] = useState<IntentAnalysisResult | null>(null);
  const [editableEntities, setEditableEntities] = useState<ExtractedEntities>({});
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeLogId, setActiveLogId] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef<string>('');
  const hasProcessedRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevels(IDLE_BARS);
    setIsVoiceListening(false);
  }, [setIsVoiceListening]);

  const startAudioMonitor = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const w = window as SpeechWindow;
      const AudioCtx = window.AudioContext || w.webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);

      const updateFrame = () => {
        analyser.getByteFrequencyData(freqData);
        const levels: number[] = [];
        for (let i = 0; i < BAR_COUNT; i++) {
          const binIndex = Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * freqData.length));
          const normalized = freqData[binIndex] / 255;
          levels.push(Number(Math.max(0.14, normalized).toFixed(2)));
        }
        setAudioLevels(levels);
        rafRef.current = requestAnimationFrame(updateFrame);
      };
      rafRef.current = requestAnimationFrame(updateFrame);
      setMicAvailability('ready');
    } catch {
      // SpeechRecognition can still operate or user can type
    }
  }, []);

  // Detect SpeechRecognition availability on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as SpeechWindow;
    const hasSpeech = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    setMicAvailability(hasSpeech ? 'ready' : 'unsupported');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      stopAudioMonitor();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopAudioMonitor]);

  const formatNowTime = () =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const processCommand = useCallback(
    async (commandText: string) => {
      const cleaned = commandText.trim();
      if (!cleaned) return;

      setTranscript(cleaned);
      setVoiceState('processing_speech');
      setErrorMessage(null);
      setExecutionResult(null);
      setAnalysisResult(null);

      // Brief tick into understanding state while calling NLU
      setVoiceState('understanding');

      const logId = `voice-${Date.now()}`;
      setActiveLogId(logId);

      try {
        const liveContext = buildLiveStoreContext(pathname || '/dashboard', cleaned);
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            language,
            context: liveContext
          })
        });

        if (!res.ok) {
          throw new Error('Could not process voice command. Please try again.');
        }

        const data: IntentAnalysisResult = await res.json();
        setAnalysisResult(data);
        setEditableEntities({ ...data.entities });

        const spoken = data.spoken_response[language] || data.spoken_response.en;
        if (isTTSActive && spoken) {
          speakText(spoken, language);
        }

        if (data.intent === 'UNKNOWN') {
          const fallbackMsg =
            data.confirmation_prompt[language] || data.confirmation_prompt.en;
          setErrorMessage(fallbackMsg);
          setVoiceState('error');
          logVoiceActivity({
            id: logId,
            command: cleaned,
            intent: 'UNKNOWN',
            summary: 'Command outside store ledger scope',
            status: 'error',
            timestamp: formatNowTime(),
            page: pathname
          });
          return;
        }

        if (data.requires_confirmation) {
          setVoiceState('awaiting_confirmation');
          logVoiceActivity({
            id: logId,
            command: cleaned,
            intent: data.intent,
            summary:
              data.confirmation_prompt[language] || data.confirmation_prompt.en,
            status: 'awaiting_confirmation',
            timestamp: formatNowTime(),
            page: pathname
          });
          return;
        }

        // Read-only query: execute immediately without confirmation
        const result = await executeConfirmedIntent(data, language);
        setExecutionResult(result);
        setVoiceState('completed');
        logVoiceActivity({
          id: logId,
          command: cleaned,
          intent: data.intent,
          summary: result.message,
          status: result.success ? 'completed' : 'error',
          timestamp: formatNowTime(),
          page: pathname
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error understanding voice command';
        setErrorMessage(msg);
        setVoiceState('error');
        showToast(msg, 'error');
        logVoiceActivity({
          id: logId,
          command: cleaned,
          intent: 'UNKNOWN',
          summary: msg,
          status: 'error',
          timestamp: formatNowTime(),
          page: pathname
        });
      }
    },
    [isTTSActive, language, logVoiceActivity, pathname, showToast, speakText]
  );

  const startListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    const w = window as SpeechWindow;
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMicAvailability('unsupported');
      setErrorMessage(
        'Live browser speech recognition is unavailable here. Type any Hindi, Gujarati, or English command below.'
      );
      setVoiceState('error');
      return;
    }

    setExecutionResult(null);
    setAnalysisResult(null);
    setErrorMessage(null);
    setTranscript('');
    transcriptRef.current = '';
    hasProcessedRef.current = false;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN';

      recognition.onstart = () => {
        setVoiceState('listening');
        setIsVoiceListening(true);
        startAudioMonitor();
      };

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
          if (transcriptRef.current.trim() && !hasProcessedRef.current) {
            hasProcessedRef.current = true;
            setVoiceState('processing_speech');
            try {
              recognition.stop();
            } catch {
              // ignore stop error
            }
            stopAudioMonitor();
            processCommand(transcriptRef.current);
          }
        }, isFinal ? 450 : 950);
      };

      recognition.onerror = event => {
        stopAudioMonitor();
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicAvailability('denied');
          setErrorMessage('Microphone permission denied. Allow mic access or type your command below.');
          setVoiceState('error');
        } else if (event.error === 'no-speech') {
          setErrorMessage('No speech detected. Tap the microphone and speak clearly.');
          setVoiceState('error');
        } else {
          setErrorMessage(`Speech error (${event.error}). Please try again or type below.`);
          setVoiceState('error');
        }
      };

      recognition.onend = () => {
        stopAudioMonitor();
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        const text = transcriptRef.current;
        if (text.trim() && !hasProcessedRef.current) {
          hasProcessedRef.current = true;
          processCommand(text);
        } else if (!hasProcessedRef.current) {
          setVoiceState(prev => (prev === 'listening' ? 'ready' : prev));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      stopAudioMonitor();
      setVoiceState('error');
      setErrorMessage('Unable to initialize microphone. Please type your command below.');
    }
  }, [language, processCommand, setIsVoiceListening, startAudioMonitor, stopAudioMonitor]);

  const stopListening = useCallback(() => {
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
    stopAudioMonitor();

    const text = transcriptRef.current.trim();
    if (text && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      processCommand(text);
    } else if (!hasProcessedRef.current) {
      setVoiceState('ready');
    }
  }, [processCommand, stopAudioMonitor]);

  const updateEditableEntity = useCallback(
    <K extends keyof ExtractedEntities>(key: K, value: ExtractedEntities[K]) => {
      setEditableEntities(prev => ({
        ...prev,
        [key]: value
      }));
    },
    []
  );

  const confirmTransaction = useCallback(async () => {
    if (!analysisResult) return;
    setVoiceState('understanding');

    const modifiedAnalysis: IntentAnalysisResult = {
      ...analysisResult,
      entities: { ...analysisResult.entities, ...editableEntities }
    };

    try {
      const result = await executeConfirmedIntent(modifiedAnalysis, language);
      setExecutionResult(result);
      setVoiceState(result.success ? 'completed' : 'error');

      if (!result.success) {
        setErrorMessage(result.message);
      } else {
        confetti({ particleCount: 65, spread: 55, origin: { y: 0.65 } });
        const successSpoken =
          language === 'hi'
            ? 'लेन-देन सुरक्षित कर लिया गया है।'
            : language === 'gu'
            ? 'વ્યવહાર સાચવી લેવામાં આવ્યો છે.'
            : 'Transaction saved successfully.';
        if (isTTSActive) speakText(successSpoken, language);
      }

      if (activeLogId) {
        logVoiceActivity({
          id: activeLogId,
          command: transcript || analysisResult.confirmation_prompt.en,
          intent: analysisResult.intent,
          summary: result.message,
          status: result.success ? 'completed' : 'error',
          timestamp: formatNowTime(),
          page: pathname
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Execution failed';
      setErrorMessage(msg);
      setVoiceState('error');
      showToast(msg, 'error');
    }
  }, [
    activeLogId,
    analysisResult,
    editableEntities,
    isTTSActive,
    language,
    logVoiceActivity,
    pathname,
    showToast,
    speakText,
    transcript
  ]);

  const cancelConfirmation = useCallback(() => {
    if (activeLogId && analysisResult) {
      logVoiceActivity({
        id: activeLogId,
        command: transcript || 'Voice transaction',
        intent: analysisResult.intent as IntentType,
        summary: 'Cancelled before saving',
        status: 'cancelled',
        timestamp: formatNowTime(),
        page: pathname
      });
    }
    setAnalysisResult(null);
    setEditableEntities({});
    setExecutionResult(null);
    setErrorMessage(null);
    setVoiceState('ready');
  }, [activeLogId, analysisResult, logVoiceActivity, pathname, transcript]);

  const resetAssistant = useCallback(() => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }
    stopAudioMonitor();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTranscript('');
    transcriptRef.current = '';
    setAnalysisResult(null);
    setEditableEntities({});
    setExecutionResult(null);
    setErrorMessage(null);
    setVoiceState('ready');
  }, [stopAudioMonitor]);

  return {
    voiceState,
    micAvailability,
    transcript,
    audioLevels,
    isTTSActive,
    setIsTTSActive,
    analysisResult,
    editableEntities,
    updateEditableEntity,
    executionResult,
    errorMessage,
    startListening,
    stopListening,
    processCommand,
    confirmTransaction,
    cancelConfirmation,
    resetAssistant
  };
}
