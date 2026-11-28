'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import {
  CommandDiffPreview,
  ExecutionResult,
  executeStructuredCommand,
  getCommandDiffPreview,
} from '@/lib/assistant/executor';
import { parseTranscriptLocally, StoreNluContext } from '@/lib/assistant/nluEngine';
import {
  CommandMatchOption,
  ExtractedCommandEntities,
  isMutationAction,
  ParsedCommandBatch,
  StructuredCommand,
} from '@/lib/assistant/commandSchema';
import { IntentType } from '@/types/assistant';

export type VoiceState =
  | 'ready'
  | 'listening'
  | 'processing_speech'
  | 'understanding'
  | 'awaiting_confirmation'
  | 'completed'
  | 'error';

export type MicAvailability = 'checking' | 'ready' | 'denied' | 'unsupported';

export interface CommandCardItem {
  id: string;
  idempotencyKey: string;
  command: StructuredCommand;
  status: 'pending_confirmation' | 'clarification' | 'confirmed' | 'cancelled' | 'error';
  preview: CommandDiffPreview;
  executionResult?: ExecutionResult;
}

export interface ConversationTurn {
  id: string;
  transcript: string;
  provider: 'local' | 'gemini';
  timestamp: string;
  items: CommandCardItem[];
}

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

function toLegacyIntent(action: StructuredCommand['action']): IntentType {
  const mapping: Partial<Record<StructuredCommand['action'], IntentType>> = {
    CREATE_SALE: 'ADD_SALE',
    CREATE_EXPENSE: 'ADD_EXPENSE',
    CREATE_CUSTOMER: 'ADD_CUSTOMER',
    CREATE_CREDIT: 'ADD_CREDIT',
    CREATE_REPAYMENT: 'RECORD_REPAYMENT',
    CREATE_PRODUCT: 'ADD_PRODUCT',
    ADD_STOCK: 'UPDATE_INVENTORY',
    REDUCE_STOCK: 'UPDATE_INVENTORY',
    UPDATE_STOCK: 'UPDATE_INVENTORY',
    READ_STOCK: 'CHECK_STOCK',
    READ_SALES: 'CHECK_SALES',
    READ_EXPENSES: 'CHECK_EXPENSES',
    READ_UDHAAR: 'CHECK_UDHAAR',
    READ_REPORT: 'GET_BUSINESS_INSIGHT',
    SEND_REMINDER: 'SEND_PAYMENT_REMINDER',
  };
  return mapping[action] || 'UNKNOWN';
}

export function useVoiceAssistant() {
  const pathname = usePathname();
  const { language, speakText, showToast, setIsVoiceListening, logVoiceActivity } = useApp();

  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [micAvailability, setMicAvailability] = useState<MicAvailability>('checking');
  const [transcript, setTranscript] = useState('');
  const [audioLevels, setAudioLevels] = useState<number[]>(IDLE_BARS);
  const [isTTSActive, setIsTTSActive] = useState(true);
  const [providerUsed, setProviderUsed] = useState<'local' | 'gemini'>('local');
  const [commandItems, setCommandItems] = useState<CommandCardItem[]>([]);
  const [conversationHistory, setConversationHistory] = useState<ConversationTurn[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const isListeningRef = useRef(false);

  useEffect(() => {
    setIsVoiceListening(voiceState === 'listening');
  }, [voiceState, setIsVoiceListening]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sw = window as SpeechWindow;
    const supported = Boolean(sw.SpeechRecognition || sw.webkitSpeechRecognition);
    if (!supported) {
      setMicAvailability('unsupported');
      return;
    }
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setMicAvailability(status.state === 'denied' ? 'denied' : 'ready');
          status.onchange = () => {
            setMicAvailability(status.state === 'denied' ? 'denied' : 'ready');
          };
        })
        .catch(() => setMicAvailability('ready'));
    } else {
      setMicAvailability('ready');
    }
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevels(IDLE_BARS);
  }, []);

  const startAudioMeter = useCallback(async () => {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as SpeechWindow).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      analyserRef.current = analyser;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!analyserRef.current || !isListeningRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const bars = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const bin = dataArray[idx % dataArray.length] || 0;
          return Number(Math.max(0.16, Math.min(1, 0.16 + (bin / 255) * 0.84)).toFixed(2));
        });
        setAudioLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Fall back cleanly if OS blocks direct AudioContext stream
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAudioMeter();
      recognitionRef.current?.abort();
    };
  }, [stopAudioMeter]);

  const buildStoreContext = useCallback((): StoreNluContext => {
    return {
      customers: repository.getCustomers().slice(0, 120),
      products: repository.getProducts().slice(0, 120),
      sales: repository.getSales().slice(0, 60),
      expenses: repository.getExpenses().slice(0, 60),
      transactions: repository.getCustomerTransactions().slice(0, 100),
      preferredLanguage: language,
    };
  }, [language]);

  const recordActivity = useCallback(
    (item: Omit<import('@/types/assistant').VoiceActivityItem, 'id' | 'timestamp'>) => {
      logVoiceActivity({
        ...item,
        id: `va_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    },
    [logVoiceActivity]
  );

  const refreshGlobalVoiceState = useCallback((items: CommandCardItem[]) => {
    const hasClarify = items.some((i) => i.status === 'clarification');
    const hasPending = items.some((i) => i.status === 'pending_confirmation');
    if (hasPending || hasClarify) {
      setVoiceState('awaiting_confirmation');
      return;
    }
    const anyError = items.every((i) => i.status === 'error');
    if (anyError && items.length > 0) {
      setVoiceState('error');
    } else if (items.length > 0) {
      setVoiceState('completed');
    } else {
      setVoiceState('ready');
    }
  }, []);

  const processCommand = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      setTranscript(cleaned);
      setErrorMessage(null);
      setVoiceState('understanding');

      const storeCtx = buildStoreContext();
      let batch: ParsedCommandBatch;

      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            language,
            context: storeCtx,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        batch = (await res.json()) as ParsedCommandBatch;
      } catch {
        // Offline-first resilience: parse deterministically right in the browser!
        batch = parseTranscriptLocally(cleaned, storeCtx);
      }

      setProviderUsed(batch.provider);

      const timestampSeed = Date.now();
      const resolvedItems: CommandCardItem[] = [];
      const spokenMessages: string[] = [];

      for (let i = 0; i < batch.commands.length; i++) {
        const cmd = batch.commands[i];
        const cardId = `${cmd.id}_${timestampSeed}_${i}`;
        const idempotencyKey = `voice_${timestampSeed}_${i}_${cmd.action}_${cleaned.length}`;

        if (cmd.clarification_required || cmd.action === 'CLARIFY') {
          resolvedItems.push({
            id: cardId,
            idempotencyKey,
            command: cmd,
            status: 'clarification',
            preview: getCommandDiffPreview(cmd),
          });
          spokenMessages.push(cmd.spoken_response);
          recordActivity({
            command: cmd.clause,
            intent: toLegacyIntent(cmd.action),
            summary: cmd.spoken_response,
            status: 'clarification',
            page: pathname,
          });
          continue;
        }

        if (cmd.action === 'UNKNOWN') {
          resolvedItems.push({
            id: cardId,
            idempotencyKey,
            command: cmd,
            status: 'error',
            preview: getCommandDiffPreview(cmd),
            executionResult: { success: false, message: cmd.spoken_response },
          });
          spokenMessages.push(cmd.spoken_response);
          recordActivity({
            command: cmd.clause,
            intent: 'UNKNOWN',
            summary: 'Command needs clearer store context',
            status: 'error',
            page: pathname,
          });
          continue;
        }

        // Read queries & reminders run immediately without mutating DB
        if (!cmd.requires_confirmation && !isMutationAction(cmd.action)) {
          const execRes = await executeStructuredCommand(cmd, language, idempotencyKey);
          resolvedItems.push({
            id: cardId,
            idempotencyKey,
            command: cmd,
            status: execRes.success ? 'confirmed' : 'error',
            preview: getCommandDiffPreview(cmd),
            executionResult: execRes,
          });
          spokenMessages.push(execRes.message);
          recordActivity({
            command: cmd.clause,
            intent: toLegacyIntent(cmd.action),
            summary: execRes.message,
            status: execRes.success ? 'completed' : 'error',
            page: pathname,
          });
          continue;
        }

        // All mutations ALWAYS stop at confirmation first
        const preview = getCommandDiffPreview(cmd);
        resolvedItems.push({
          id: cardId,
          idempotencyKey,
          command: { ...cmd, requires_confirmation: true },
          status: 'pending_confirmation',
          preview,
        });
        spokenMessages.push(cmd.spoken_response);
        recordActivity({
          command: cmd.clause,
          intent: toLegacyIntent(cmd.action),
          summary: preview.after ? `${preview.title} (${preview.after})` : cmd.spoken_response,
          status: 'awaiting_confirmation',
          page: pathname,
        });
      }

      setCommandItems(resolvedItems);
      setConversationHistory((prev) => [
        {
          id: `turn_${timestampSeed}`,
          transcript: cleaned,
          provider: batch.provider,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          items: resolvedItems,
        },
        ...prev.slice(0, 19),
      ]);

      refreshGlobalVoiceState(resolvedItems);

      if (isTTSActive && spokenMessages.length > 0) {
        speakText(spokenMessages[0]);
      }
    },
    [buildStoreContext, isTTSActive, language, recordActivity, pathname, refreshGlobalVoiceState, speakText]
  );

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    const sw = window as SpeechWindow;
    const SpeechRecognitionClass = sw.SpeechRecognition || sw.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setMicAvailability('unsupported');
      setVoiceState('error');
      setErrorMessage('Browser speech recognition is unavailable. Type or tap a command below.');
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new SpeechRecognitionClass();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN';

    transcriptRef.current = '';
    setTranscript('');
    setErrorMessage(null);
    setCommandItems([]);

    recognition.onstart = () => {
      isListeningRef.current = true;
      setVoiceState('listening');
      startAudioMeter();
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      transcriptRef.current = combined;
      setTranscript(combined);
    };

    recognition.onerror = (event) => {
      isListeningRef.current = false;
      stopAudioMeter();
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicAvailability('denied');
        setVoiceState('error');
        setErrorMessage('Microphone permission denied. Please allow mic access or type below.');
      } else if (event.error === 'no-speech') {
        setVoiceState('error');
        setErrorMessage('No speech heard. Tap the mic and speak clearly.');
      } else if (event.error !== 'aborted') {
        setVoiceState('error');
        setErrorMessage(`Voice capture issue (${event.error}). Try typing below.`);
      }
    };

    recognition.onend = () => {
      isListeningRef.current = false;
      stopAudioMeter();
      const finalSpeech = transcriptRef.current.trim();
      if (finalSpeech) {
        setVoiceState('processing_speech');
        setTimeout(() => {
          processCommand(finalSpeech);
        }, 120);
      } else {
        setVoiceState((curr) => (curr === 'listening' ? 'ready' : curr));
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      isListeningRef.current = false;
      stopAudioMeter();
      setVoiceState('error');
      setErrorMessage('Could not start microphone.');
    }
  }, [language, processCommand, startAudioMeter, stopAudioMeter]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    stopAudioMeter();
    recognitionRef.current?.stop();
  }, [stopAudioMeter]);

  const updateItemEntity = useCallback(
    (cardId: string, field: keyof ExtractedCommandEntities, value: string | number | null) => {
      setCommandItems((prev) =>
        prev.map((item) => {
          if (item.id !== cardId) return item;
          const updatedCmd: StructuredCommand = {
            ...item.command,
            entities: {
              ...item.command.entities,
              [field]: value,
            },
          };
          return {
            ...item,
            command: updatedCmd,
            preview: getCommandDiffPreview(updatedCmd),
          };
        })
      );
    },
    []
  );

  const selectClarificationOption = useCallback(
    (cardId: string, option: CommandMatchOption) => {
      setCommandItems((prev) => {
        const next = prev.map((item) => {
          if (item.id !== cardId) return item;
          const nextAction = option.actionOverride || item.command.action;
          const patchedEntities: ExtractedCommandEntities = {
            ...item.command.entities,
            ...(option.entitiesPatch || {}),
          };
          const updatedCmd: StructuredCommand = {
            ...item.command,
            action: nextAction === 'CLARIFY' ? 'CREATE_REPAYMENT' : nextAction,
            entities: patchedEntities,
            clarification_required: false,
            requires_confirmation: true,
            missing_information: [],
            clarification_options: [],
          };
          return {
            ...item,
            command: updatedCmd,
            status: 'pending_confirmation' as const,
            preview: getCommandDiffPreview(updatedCmd),
          };
        });
        refreshGlobalVoiceState(next);
        return next;
      });
    },
    [refreshGlobalVoiceState]
  );

  const confirmItem = useCallback(
    async (cardId: string) => {
      const target = commandItems.find((i) => i.id === cardId);
      if (!target || target.status !== 'pending_confirmation') return;

      const execRes = await executeStructuredCommand(target.command, language, target.idempotencyKey);

      setCommandItems((prev) => {
        const next = prev.map((item) =>
          item.id === cardId
            ? {
                ...item,
                status: execRes.success ? ('confirmed' as const) : ('error' as const),
                executionResult: execRes,
              }
            : item
        );
        refreshGlobalVoiceState(next);
        return next;
      });

      if (execRes.success) {
        if (!execRes.deduplicated) {
          confetti({ particleCount: 40, spread: 50, origin: { y: 0.72 } });
        }
        showToast(execRes.message, 'success');
        if (isTTSActive) speakText(execRes.message);
        recordActivity({
          command: target.command.clause || transcript,
          intent: toLegacyIntent(target.command.action),
          summary: execRes.message,
          status: 'completed',
          page: pathname,
        });
      } else {
        showToast(execRes.message, 'error');
        if (isTTSActive) speakText(execRes.message);
        recordActivity({
          command: target.command.clause || transcript,
          intent: toLegacyIntent(target.command.action),
          summary: execRes.message,
          status: 'error',
          page: pathname,
        });
      }
    },
    [
      commandItems,
      isTTSActive,
      language,
      recordActivity,
      pathname,
      refreshGlobalVoiceState,
      showToast,
      speakText,
      transcript,
    ]
  );

  const confirmAllPending = useCallback(async () => {
    const pendingIds = commandItems.filter((i) => i.status === 'pending_confirmation').map((i) => i.id);
    for (const id of pendingIds) {
      await confirmItem(id);
    }
  }, [commandItems, confirmItem]);

  const cancelItem = useCallback(
    (cardId: string) => {
      const target = commandItems.find((i) => i.id === cardId);
      setCommandItems((prev) => {
        const next = prev.map((item) =>
          item.id === cardId ? { ...item, status: 'cancelled' as const } : item
        );
        refreshGlobalVoiceState(next);
        return next;
      });
      if (target) {
        recordActivity({
          command: target.command.clause || transcript,
          intent: toLegacyIntent(target.command.action),
          summary: `Cancelled: ${target.preview.title}`,
          status: 'cancelled',
          page: pathname,
        });
      }
      showToast('Action cancelled — no records changed.', 'info');
    },
    [commandItems, recordActivity, pathname, refreshGlobalVoiceState, showToast, transcript]
  );

  const resetAssistant = useCallback(() => {
    isListeningRef.current = false;
    stopAudioMeter();
    recognitionRef.current?.abort();
    setVoiceState('ready');
    setTranscript('');
    setCommandItems([]);
    setErrorMessage(null);
  }, [stopAudioMeter]);

  return {
    voiceState,
    micAvailability,
    transcript,
    setTranscript,
    audioLevels,
    isTTSActive,
    setIsTTSActive,
    providerUsed,
    commandItems,
    conversationHistory,
    errorMessage,
    startListening,
    stopListening,
    processCommand,
    updateItemEntity,
    selectClarificationOption,
    confirmItem,
    confirmAllPending,
    cancelItem,
    resetAssistant,
  };
}
