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
  notifyStoreDataUpdated,
} from '@/lib/assistant/executor';
import {
  ConversationContext,
  detectLanguage,
  parseTranscriptLocally,
  StoreNluContext,
} from '@/lib/assistant/nluEngine';
import { interpretVoiceControlReply } from '@/lib/assistant/voiceControl';
import {
  CommandMatchOption,
  ExtractedCommandEntities,
  isMutationAction,
  ParsedCommandBatch,
  StructuredCommand,
} from '@/lib/assistant/commandSchema';
import { audioCues } from '@/lib/assistant/audioCues';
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

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  detectedLanguage?: string;
  items?: CommandCardItem[];
}

export interface UndoableAction {
  id: string;
  cardId: string;
  label: string;
  action: StructuredCommand['action'];
  command: StructuredCommand;
  recordData: unknown;
}

export interface ConversationSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ConversationMessage[];
  pendingCommand?: StructuredCommand | null;
  lastCustomerId?: string | null;
  lastCustomerName?: string | null;
  lastProductId?: string | null;
  lastProductName?: string | null;
  lastPeriod?: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all' | null;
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

const CONVERSATIONS_STORAGE_KEY = 'vendora_voice_conversations_v1';
const ACTIVE_CONVERSATION_STORAGE_KEY = 'vendora_voice_active_conv_v1';
const CONVERSATIONS_UPDATED_EVENT = 'vendora-conversations-updated';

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

function loadStoredConversations(): ConversationSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConversationSession[]) : [];
  } catch {
    return [];
  }
}

function saveStoredConversations(sessions: ConversationSession[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(sessions.slice(0, 50)));
    window.dispatchEvent(new CustomEvent(CONVERSATIONS_UPDATED_EVENT));
  } catch {
    // ignore storage quota failures
  }
}

export function useVoiceAssistant() {
  const pathname = usePathname();
  const { language, speakText, stopSpeaking, showToast, setIsVoiceListening, logVoiceActivity } = useApp();

  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [micAvailability, setMicAvailability] = useState<MicAvailability>('checking');
  const [transcript, setTranscript] = useState('');
  const [audioLevels, setAudioLevels] = useState<number[]>(IDLE_BARS);
  const [isTTSActive, setIsTTSActive] = useState(true);
  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const [isHandsFree, setIsHandsFree] = useState(false);
  const [undoableAction, setUndoableAction] = useState<UndoableAction | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('Just now');
  const [conversations, setConversations] = useState<ConversationSession[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [commandItems, setCommandItems] = useState<CommandCardItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const isListeningRef = useRef(false);

  // Hydrate conversation threads from localStorage on client mount & keep in sync across components
  useEffect(() => {
    const syncFromStorage = () => {
      const list = loadStoredConversations();
      setConversations(list);
      const savedActive = localStorage.getItem(ACTIVE_CONVERSATION_STORAGE_KEY);
      if (savedActive && list.some((c) => c.id === savedActive)) {
        setActiveConversationId(savedActive);
      }
    };
    syncFromStorage();
    window.addEventListener(CONVERSATIONS_UPDATED_EVENT, syncFromStorage);
    return () => window.removeEventListener(CONVERSATIONS_UPDATED_EVENT, syncFromStorage);
  }, []);

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || null;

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
      // Fallback when AudioContext is blocked
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAudioMeter();
      recognitionRef.current?.abort();
    };
  }, [stopAudioMeter]);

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

  const buildStoreContext = useCallback((): StoreNluContext => {
    let conversationCtx: ConversationContext | null = null;
    if (activeConversation) {
      conversationCtx = {
        pendingCommand: activeConversation.pendingCommand || null,
        lastCustomerId: activeConversation.lastCustomerId || null,
        lastCustomerName: activeConversation.lastCustomerName || null,
        lastProductId: activeConversation.lastProductId || null,
        lastProductName: activeConversation.lastProductName || null,
        lastPeriod: activeConversation.lastPeriod || null,
        recentTurns: activeConversation.messages.slice(-6).map((m) => ({
          role: m.role,
          text: m.text,
        })),
      };
    }

    return {
      customers: repository.getCustomers().slice(0, 120),
      products: repository.getProducts().slice(0, 120),
      sales: repository.getSales().slice(0, 60),
      expenses: repository.getExpenses().slice(0, 60),
      transactions: repository.getCustomerTransactions().slice(0, 100),
      preferredLanguage: language,
      conversation: conversationCtx,
    };
  }, [activeConversation, language]);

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

  const persistSessionUpdate = useCallback((updater: (prev: ConversationSession[]) => ConversationSession[]) => {
    setConversations((prev) => {
      const next = updater(prev);
      saveStoredConversations(next);
      return next;
    });
  }, []);

  const startNewConversation = useCallback(() => {
    isListeningRef.current = false;
    stopAudioMeter();
    recognitionRef.current?.abort();
    setActiveConversationId(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(ACTIVE_CONVERSATION_STORAGE_KEY);
    }
    setTranscript('');
    setCommandItems([]);
    setErrorMessage(null);
    setVoiceState('ready');
  }, [stopAudioMeter]);

  const selectConversation = useCallback(
    (conversationId: string) => {
      isListeningRef.current = false;
      stopAudioMeter();
      recognitionRef.current?.abort();
      const target = conversations.find((c) => c.id === conversationId);
      if (!target) return;
      setActiveConversationId(conversationId);
      if (typeof window !== 'undefined') {
        localStorage.setItem(ACTIVE_CONVERSATION_STORAGE_KEY, conversationId);
      }
      setTranscript('');
      setErrorMessage(null);
      const lastAssistantMsg = [...target.messages].reverse().find((m) => m.role === 'assistant');
      const items = lastAssistantMsg?.items || [];
      setCommandItems(items);
      refreshGlobalVoiceState(items);
    },
    [conversations, refreshGlobalVoiceState, stopAudioMeter]
  );

  const deleteConversation = useCallback(
    (conversationId: string) => {
      persistSessionUpdate((prev) => prev.filter((c) => c.id !== conversationId));
      if (activeConversationId === conversationId) {
        startNewConversation();
      }
    },
    [activeConversationId, persistSessionUpdate, startNewConversation]
  );

  const syncCardStateIntoActiveConversation = useCallback(
    (updatedItem: CommandCardItem, clearPending: boolean) => {
      if (!activeConversationId) return;
      persistSessionUpdate((prev) =>
        prev.map((conv) => {
          if (conv.id !== activeConversationId) return conv;
          return {
            ...conv,
            updatedAt: new Date().toISOString(),
            pendingCommand: clearPending ? null : conv.pendingCommand,
            messages: conv.messages.map((msg) =>
              msg.items
                ? {
                    ...msg,
                    items: msg.items.map((it) => (it.id === updatedItem.id ? updatedItem : it)),
                  }
                : msg
            ),
          };
        })
      );
    },
    [activeConversationId, persistSessionUpdate]
  );

  const appendUserMessageToActiveConversation = useCallback(
    (text: string) => {
      if (!activeConversationId) return;
      const ts = Date.now();
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg: ConversationMessage = {
        id: `msg_u_${ts}`,
        role: 'user',
        text,
        timestamp: timeLabel,
      };
      persistSessionUpdate((prev) =>
        prev.map((conv) =>
          conv.id === activeConversationId
            ? {
                ...conv,
                updatedAt: new Date().toISOString(),
                messages: [...conv.messages, userMsg],
              }
            : conv
        )
      );
    },
    [activeConversationId, persistSessionUpdate]
  );

  const findCardById = useCallback(
    (cardId: string): CommandCardItem | undefined => {
      const inCurrent = commandItems.find((i) => i.id === cardId);
      if (inCurrent) return inCurrent;
      if (!activeConversation) return undefined;
      for (const msg of activeConversation.messages) {
        const hit = msg.items?.find((i) => i.id === cardId);
        if (hit) return hit;
      }
      return undefined;
    },
    [activeConversation, commandItems]
  );

  const updateItemEntity = useCallback(
    (cardId: string, field: keyof ExtractedCommandEntities, value: string | number | null) => {
      const target = findCardById(cardId);
      if (!target) return;
      const updatedEntities: ExtractedCommandEntities = {
        ...target.command.entities,
        [field]: value,
        ...(field === 'customer_name' ? { customer_id: null } : {}),
        ...(field === 'product_name' ? { product_id: null } : {}),
      };
      const updatedCmd: StructuredCommand = {
        ...target.command,
        entities: updatedEntities,
      };
      const updatedItem: CommandCardItem = {
        ...target,
        command: updatedCmd,
        preview: getCommandDiffPreview(updatedCmd),
      };
      setCommandItems((prev) => prev.map((it) => (it.id === cardId ? updatedItem : it)));
      syncCardStateIntoActiveConversation(updatedItem, false);
    },
    [findCardById, syncCardStateIntoActiveConversation]
  );

  const selectClarificationOption = useCallback(
    (cardId: string, option: CommandMatchOption) => {
      const target = findCardById(cardId);
      if (!target) return;
      const nextAction = option.actionOverride || target.command.action;
      const patchedEntities: ExtractedCommandEntities = {
        ...target.command.entities,
        ...(option.entitiesPatch || {}),
      };
      const updatedCmd: StructuredCommand = {
        ...target.command,
        action: nextAction === 'CLARIFY' ? 'CREATE_REPAYMENT' : nextAction,
        entities: patchedEntities,
        clarification_required: false,
        requires_confirmation: true,
        missing_information: [],
        clarification_options: [],
      };
      const updatedItem: CommandCardItem = {
        ...target,
        command: updatedCmd,
        status: 'pending_confirmation',
        preview: getCommandDiffPreview(updatedCmd),
      };
      setCommandItems((prev) => {
        const next = prev.map((it) => (it.id === cardId ? updatedItem : it));
        refreshGlobalVoiceState(next);
        return next;
      });
      syncCardStateIntoActiveConversation(updatedItem, true);
      if (isTTSActive) {
        speakText(updatedItem.preview.after ? `${updatedItem.preview.title}. Please confirm.` : 'Please confirm this action.');
      }
    },
    [findCardById, isTTSActive, refreshGlobalVoiceState, speakText, syncCardStateIntoActiveConversation]
  );

  useEffect(() => {
    audioCues.setMuted(isSoundMuted);
  }, [isSoundMuted]);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoableAction(null);
  }, []);

  const undoLastConfirmed = useCallback(() => {
    if (!undoableAction) return;
    const { action, recordData, command, cardId } = undoableAction;
    const rec = recordData as Record<string, unknown> | null;

    let reversed = false;
    if (action === 'CREATE_SALE' && rec?.id) {
      repository.deleteSale(String(rec.id), 'Undone via 5-second Voice Undo');
      reversed = true;
    } else if ((action === 'CREATE_CREDIT' || action === 'CREATE_REPAYMENT') && rec?.id) {
      repository.deleteCustomerTransaction(String(rec.id), 'Undone via 5-second Voice Undo');
      reversed = true;
    } else if (action === 'CREATE_EXPENSE' && rec?.id) {
      repository.deleteExpense(String(rec.id), 'Undone via 5-second Voice Undo');
      reversed = true;
    } else if ((action === 'ADD_STOCK' || action === 'REDUCE_STOCK') && rec?.id) {
      const qty = Number(command.entities.quantity || 0);
      if (qty > 0) {
        repository.updateStock(
          String(rec.id),
          action === 'ADD_STOCK' ? -qty : qty,
          'Undone via 5-second Voice Undo',
          'adjustment'
        );
        reversed = true;
      }
    }

    if (reversed) {
      notifyStoreDataUpdated();
      const target = findCardById(cardId);
      if (target) {
        const reverted: CommandCardItem = { ...target, status: 'cancelled' };
        setCommandItems((prev) => prev.map((it) => (it.id === cardId ? reverted : it)));
        syncCardStateIntoActiveConversation(reverted, true);
      }
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      showToast('Action undone — store ledger restored.', 'info');
      if (isTTSActive) speakText('Action undone.');
    } else {
      showToast('Could not undo this operation automatically.', 'error');
    }

    dismissUndo();
  }, [dismissUndo, findCardById, isTTSActive, showToast, speakText, syncCardStateIntoActiveConversation, undoableAction]);

  const confirmItem = useCallback(
    async (cardId: string) => {
      const target = findCardById(cardId);
      if (!target || target.status !== 'pending_confirmation') return;

      const execRes = await executeStructuredCommand(target.command, language, target.idempotencyKey);
      const updatedItem: CommandCardItem = {
        ...target,
        status: execRes.success ? 'confirmed' : 'error',
        executionResult: execRes,
      };

      setCommandItems((prev) => {
        const next = prev.map((it) => (it.id === cardId ? updatedItem : it));
        refreshGlobalVoiceState(next);
        return next;
      });
      syncCardStateIntoActiveConversation(updatedItem, true);

      if (execRes.success) {
        audioCues.playSuccess();
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (!execRes.deduplicated) {
          confetti({ particleCount: 40, spread: 50, origin: { y: 0.72 } });
          if (['CREATE_SALE', 'CREATE_CREDIT', 'CREATE_REPAYMENT', 'CREATE_EXPENSE', 'ADD_STOCK', 'REDUCE_STOCK'].includes(target.command.action)) {
            if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
            setUndoableAction({
              id: `undo_${Date.now()}`,
              cardId,
              label: target.preview.title,
              action: target.command.action,
              command: target.command,
              recordData: execRes.data,
            });
            undoTimerRef.current = setTimeout(() => {
              setUndoableAction(null);
            }, 5000);
          }
        }
        showToast(execRes.message, 'success');
        if (isTTSActive) speakText(execRes.message);
        recordActivity({
          command: target.command.clause,
          intent: toLegacyIntent(target.command.action),
          summary: execRes.message,
          status: 'completed',
          page: pathname,
        });
      } else {
        showToast(execRes.message, 'error');
        if (isTTSActive) speakText(execRes.message);
        recordActivity({
          command: target.command.clause,
          intent: toLegacyIntent(target.command.action),
          summary: execRes.message,
          status: 'error',
          page: pathname,
        });
      }
    },
    [
      findCardById,
      isTTSActive,
      language,
      pathname,
      recordActivity,
      refreshGlobalVoiceState,
      showToast,
      speakText,
      syncCardStateIntoActiveConversation,
    ]
  );

  const cancelItem = useCallback(
    (cardId: string) => {
      const target = findCardById(cardId);
      if (!target) return;
      const updatedItem: CommandCardItem = { ...target, status: 'cancelled' };
      setCommandItems((prev) => {
        const next = prev.map((it) => (it.id === cardId ? updatedItem : it));
        refreshGlobalVoiceState(next);
        return next;
      });
      syncCardStateIntoActiveConversation(updatedItem, true);

      recordActivity({
        command: target.command.clause,
        intent: toLegacyIntent(target.command.action),
        summary: `Cancelled: ${target.preview.title}`,
        status: 'cancelled',
        page: pathname,
      });
      showToast('Action cancelled — no records changed.', 'info');
      if (isTTSActive) speakText('Cancelled. No records were changed.');
    },
    [findCardById, isTTSActive, pathname, recordActivity, refreshGlobalVoiceState, showToast, speakText, syncCardStateIntoActiveConversation]
  );

  const processCommand = useCallback(
    async (text: string) => {
      stopSpeaking();
      const cleaned = text.trim();
      if (!cleaned) return;

      setTranscript('');
      setErrorMessage(null);

      // Check if the user spoke a confirmation, cancellation, edit, or option selection for active cards!
      const conversationCards = activeConversation
        ? activeConversation.messages.flatMap((m) => m.items || [])
        : [];
      const activePool = conversationCards.length > 0 ? conversationCards : commandItems;
      const pendingCards = activePool.filter((i) => i.status === 'pending_confirmation');
      const clarificationCards = activePool.filter((i) => i.status === 'clarification');

      const directive = interpretVoiceControlReply(cleaned, pendingCards, clarificationCards);
      if (directive) {
        appendUserMessageToActiveConversation(cleaned);
        if (directive.type === 'confirm') {
          for (const id of directive.targetIds) {
            await confirmItem(id);
          }
          return;
        }
        if (directive.type === 'cancel') {
          for (const id of directive.targetIds) {
            cancelItem(id);
          }
          return;
        }
        if (directive.type === 'select_option') {
          selectClarificationOption(directive.cardId, directive.option);
          return;
        }
        if (directive.type === 'edit') {
          updateItemEntity(directive.cardId, directive.field, directive.value);
          if (isTTSActive) {
            speakText(`Updated ${directive.field.replace('_', ' ')} to ${directive.value}. Please confirm when ready.`);
          }
          return;
        }
      }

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
        batch = parseTranscriptLocally(cleaned, storeCtx);
      }

      const timestampSeed = Date.now();
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
          const isMissingAiKey = batch.fallback_reason === 'local_no_api_key';
          const unknownMsg = isMissingAiKey
            ? `${cmd.spoken_response} (GEMINI_API_KEY not set — running local offline NLU.)`
            : cmd.spoken_response;
          resolvedItems.push({
            id: cardId,
            idempotencyKey,
            command: cmd,
            status: 'error',
            preview: getCommandDiffPreview(cmd),
            executionResult: { success: false, message: unknownMsg },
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
      refreshGlobalVoiceState(resolvedItems);

      // Update active conversation or create new conversation immediately when user speaks!
      const userMsg: ConversationMessage = {
        id: `msg_u_${timestampSeed}`,
        role: 'user',
        text: cleaned,
        timestamp: timeLabel,
        detectedLanguage: resolvedItems[0]?.command.detected_language || detectLanguage(cleaned, language),
      };
      const assistantMsg: ConversationMessage = {
        id: `msg_a_${timestampSeed}`,
        role: 'assistant',
        text: spokenMessages.join(' '),
        timestamp: timeLabel,
        items: resolvedItems,
      };

      const clarifyItem = resolvedItems.find((r) => r.status === 'clarification');
      const primaryEntities = resolvedItems[0]?.command.entities;

      const convId = activeConversationId || `conv_${timestampSeed}`;
      if (!activeConversationId) {
        setActiveConversationId(convId);
        if (typeof window !== 'undefined') {
          localStorage.setItem(ACTIVE_CONVERSATION_STORAGE_KEY, convId);
        }
      }

      persistSessionUpdate((prev) => {
        const existing = prev.find((c) => c.id === convId);
        const nowIso = new Date().toISOString();
        const nextPending = clarifyItem ? clarifyItem.command : null;
        const nextCustomerId = primaryEntities?.customer_id ?? existing?.lastCustomerId ?? null;
        const nextCustomerName = primaryEntities?.customer_name ?? existing?.lastCustomerName ?? null;
        const nextProductId = primaryEntities?.product_id ?? existing?.lastProductId ?? null;
        const nextProductName = primaryEntities?.product_name ?? existing?.lastProductName ?? null;
        const nextPeriod = primaryEntities?.period ?? existing?.lastPeriod ?? null;

        if (!existing) {
          const title = cleaned.length > 44 ? `${cleaned.slice(0, 44)}...` : cleaned;
          const created: ConversationSession = {
            id: convId,
            title,
            createdAt: nowIso,
            updatedAt: nowIso,
            messages: [userMsg, assistantMsg],
            pendingCommand: nextPending,
            lastCustomerId: nextCustomerId,
            lastCustomerName: nextCustomerName,
            lastProductId: nextProductId,
            lastProductName: nextProductName,
            lastPeriod: nextPeriod,
          };
          return [created, ...prev];
        }

        const updated: ConversationSession = {
          ...existing,
          updatedAt: nowIso,
          messages: [...existing.messages, userMsg, assistantMsg],
          pendingCommand: nextPending,
          lastCustomerId: nextCustomerId,
          lastCustomerName: nextCustomerName,
          lastProductId: nextProductId,
          lastProductName: nextProductName,
          lastPeriod: nextPeriod,
        };
        return [updated, ...prev.filter((c) => c.id !== convId)];
      });

      if (isTTSActive && spokenMessages.length > 0) {
        speakText(spokenMessages[0]);
      }
    },
    [
      activeConversation,
      activeConversationId,
      appendUserMessageToActiveConversation,
      buildStoreContext,
      cancelItem,
      commandItems,
      confirmItem,
      isTTSActive,
      language,
      pathname,
      persistSessionUpdate,
      recordActivity,
      refreshGlobalVoiceState,
      selectClarificationOption,
      speakText,
      stopSpeaking,
      updateItemEntity,
    ]
  );

  const startListening = useCallback(() => {
    stopSpeaking();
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

    recognition.onstart = () => {
      isListeningRef.current = true;
      setVoiceState('listening');
      audioCues.playMicStart();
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
  }, [language, processCommand, startAudioMeter, stopAudioMeter, stopSpeaking]);

  const stopListening = useCallback(() => {
    stopSpeaking();
    audioCues.playMicStop();
    isListeningRef.current = false;
    stopAudioMeter();
    recognitionRef.current?.stop();
  }, [stopAudioMeter, stopSpeaking]);

  const confirmAllPending = useCallback(async () => {
    const conversationCards = activeConversation
      ? activeConversation.messages.flatMap((m) => m.items || [])
      : [];
    const pool = conversationCards.length > 0 ? conversationCards : commandItems;
    const pendingIds = pool.filter((i) => i.status === 'pending_confirmation').map((i) => i.id);
    for (const id of pendingIds) {
      await confirmItem(id);
    }
  }, [activeConversation, commandItems, confirmItem]);

  const noiseLevel =
    voiceState === 'listening'
      ? Math.min(1, audioLevels.reduce((s, v) => s + v, 0) / Math.max(audioLevels.length, 1))
      : 0;

  return {
    voiceState,
    micAvailability,
    transcript,
    setTranscript,
    audioLevels,
    noiseLevel,
    isTTSActive,
    setIsTTSActive,
    isSoundMuted,
    setIsSoundMuted,
    isHandsFree,
    setIsHandsFree,
    undoableAction,
    undoLastConfirmed,
    dismissUndo,
    lastSyncedAt,
    conversations,
    activeConversation,
    activeConversationId,
    commandItems,
    errorMessage,
    startListening,
    stopListening,
    processCommand,
    updateItemEntity,
    selectClarificationOption,
    confirmItem,
    confirmAllPending,
    cancelItem,
    startNewConversation,
    selectConversation,
    deleteConversation,
  };
}
