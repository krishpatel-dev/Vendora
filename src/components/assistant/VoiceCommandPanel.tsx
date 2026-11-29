'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import {
  Mic,
  Volume2,
  VolumeX,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Pencil,
  X,
  HelpCircle,
  CheckCheck,
  MessageSquarePlus,
  History,
  MessageSquare,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Bell,
  BellOff,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { CommandCardItem, useVoiceAssistant } from '@/lib/assistant/useVoiceAssistant';
import { Button, Badge, inputClass, selectClass } from '@/components/ui/Primitives';
import { ActionType, CommandMatchOption, ExtractedCommandEntities, PaymentMethodEntity } from '@/lib/assistant/commandSchema';
import { VoiceHeroOrb } from './VoiceHeroOrb';
import { LiveTranscriptBanner } from './LiveTranscriptBanner';
import { ResultCard } from './ResultCard';
import { TodaySnapshotPanel } from './TodaySnapshotPanel';
import { SmartEmptyState } from './SmartEmptyState';

interface VoiceCommandPanelProps {
  variant?: 'hero' | 'modal' | 'page';
  autoPrompt?: string;
  onPromptConsumed?: () => void;
}

const ACTION_DISPLAY: Record<ActionType, string> = {
  CREATE_SALE: 'Record Sale',
  READ_SALES: 'Sales Lookup',
  UPDATE_SALE: 'Update Sale',
  DELETE_SALE: 'Delete Sale',
  CREATE_CUSTOMER: 'Add Customer',
  CREATE_CREDIT: 'Add Udhaar',
  CREATE_REPAYMENT: 'Udhaar Repayment',
  READ_UDHAAR: 'Udhaar Summary',
  UPDATE_CUSTOMER: 'Update Customer',
  DELETE_CUSTOMER: 'Remove Customer',
  UPDATE_TRANSACTION: 'Correct Ledger Entry',
  DELETE_TRANSACTION: 'Reverse Ledger Entry',
  CREATE_EXPENSE: 'Record Expense',
  READ_EXPENSES: 'Expense Lookup',
  UPDATE_EXPENSE: 'Update Expense',
  DELETE_EXPENSE: 'Delete Expense',
  CREATE_PRODUCT: 'Add Product',
  ADD_STOCK: 'Add Stock',
  REDUCE_STOCK: 'Reduce Stock',
  UPDATE_STOCK: 'Set Stock Level',
  UPDATE_PRODUCT: 'Update Product',
  ARCHIVE_PRODUCT: 'Archive Product',
  READ_STOCK: 'Stock Lookup',
  READ_REPORT: 'Profit & Business Report',
  SEND_REMINDER: 'Payment Reminder',
  CLARIFY: 'Clarification Needed',
  UNKNOWN: 'Unrecognized Request',
};

function getFriendlyErrorFallback(clause: string): { title: string; message: string; example: string } {
  const lower = clause.toLowerCase();
  if (/insurance|crypto|weather|cricket|movie|song/.test(lower)) {
    return {
      title: 'Outside shop scope',
      message: 'I can only help with your Kirana sales, udhaar, stock, and expenses.',
      example: 'Aaj kitna profit hua?',
    };
  }
  return {
    title: "Didn't quite catch that",
    message: 'Try speaking a clear amount, customer name, or product.',
    example: 'Aaj 2500 rupaye ki sale hui',
  };
}

function getLangShort(lang?: string): string {
  if (lang === 'hi') return 'HI';
  if (lang === 'gu') return 'GU';
  if (lang === 'hinglish') return 'HINGLISH';
  return 'EN';
}

export function VoiceCommandPanel({
  variant = 'page',
  autoPrompt,
  onPromptConsumed,
}: VoiceCommandPanelProps) {
  const { speakText, stopSpeaking, isSpeaking, isOnline } = useApp();
  const {
    voiceState,
    micAvailability,
    transcript,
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
  } = useVoiceAssistant();

  const [manualText, setManualText] = useState('');
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [isDesktopHistoryOpen, setIsDesktopHistoryOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoPrompt) {
      setManualText('');
      processCommand(autoPrompt);
      onPromptConsumed?.();
    }
  }, [autoPrompt, onPromptConsumed, processCommand]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, voiceState]);

  // Hands-free loop: automatically resume listening after completed read answers
  const prevSpeakingRef = useRef(isSpeaking);
  useEffect(() => {
    if (
      isHandsFree &&
      prevSpeakingRef.current &&
      !isSpeaking &&
      voiceState === 'completed' &&
      !variant.includes('modal')
    ) {
      const timer = setTimeout(() => {
        startListening();
      }, 450);
      prevSpeakingRef.current = isSpeaking;
      return () => clearTimeout(timer);
    }
    prevSpeakingRef.current = isSpeaking;
  }, [isHandsFree, isSpeaking, startListening, variant, voiceState]);

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    stopSpeaking();
    if (!manualText.trim()) return;
    const text = manualText;
    setManualText('');
    processCommand(text);
  };

  const handleMicToggle = () => {
    stopSpeaking();
    if (voiceState === 'listening') stopListening();
    else startListening();
  };

  const toggleEdit = (id: string) => {
    setEditingIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isListening = voiceState === 'listening';
  const isBusy = voiceState === 'processing_speech' || voiceState === 'understanding';
  const isModal = variant === 'modal';

  const latestAssistantItems = activeConversation
    ? [...activeConversation.messages].reverse().find((m) => m.role === 'assistant')?.items || []
    : [];
  const pendingCount = latestAssistantItems.filter((i) => i.status === 'pending_confirmation').length;

  return (
    <MotionConfig reducedMotion="user">
    <section
      aria-label="Voice Assistant Workspace"
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex shadow-xs ${
        isModal
          ? 'flex-col border-0 min-h-[480px]'
          : 'flex-col lg:flex-row h-[calc(100dvh-7.75rem)] min-h-[500px] lg:h-[calc(100dvh-5.5rem)] lg:min-h-[620px] max-h-[860px]'
      }`}
    >
      {/* ZONE 1 (Desktop Collapsible Drawer & Mobile Slide Drawer): Conversation History */}
      {!isModal && (
        <aside
          aria-label="Conversation History"
          className={`${
            showMobileHistory
              ? 'flex w-full border-b max-h-72'
              : isDesktopHistoryOpen
              ? 'hidden lg:flex lg:w-64 lg:border-r'
              : 'hidden'
          } shrink-0 flex-col border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 transition-all duration-200`}
        >
          <div className="p-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                startNewConversation();
                setShowMobileHistory(false);
              }}
              className="w-full justify-center min-h-[38px]"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </Button>
            {showMobileHistory && (
              <button
                type="button"
                onClick={() => setShowMobileHistory(false)}
                className="lg:hidden p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close history"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="px-3 py-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Past Chats ({conversations.length})
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
            {conversations.length === 0 ? (
              <div className="px-2.5 py-6 text-center text-xs text-[var(--text-muted)]">
                Your voice sessions will appear here automatically.
              </div>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1.5 rounded-xl px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)] font-medium border border-[var(--brand-border)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                    onClick={() => {
                      selectConversation(conv.id);
                      setShowMobileHistory(false);
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{conv.title}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {Math.ceil(conv.messages.length / 2)} turn(s)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        deleteConversation(conv.id);
                      }}
                      title="Delete conversation"
                      aria-label={`Delete conversation ${conv.title}`}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-[var(--error-bg)] hover:text-[var(--error-text)] transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* ZONE 2: Center Conversational Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative">
        {/* Workspace Header Bar */}
        <div className="px-3.5 sm:px-5 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2 min-w-0">
            {!isModal && (
              <>
                {/* Desktop History Drawer Toggle */}
                <button
                  type="button"
                  onClick={() => setIsDesktopHistoryOpen(!isDesktopHistoryOpen)}
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                  title={isDesktopHistoryOpen ? 'Collapse history drawer' : 'Open history drawer'}
                  aria-label="Toggle history drawer"
                >
                  {isDesktopHistoryOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
                </button>

                {/* Mobile History Toggle */}
                <button
                  type="button"
                  onClick={() => setShowMobileHistory(!showMobileHistory)}
                  className="lg:hidden inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Chats ({conversations.length})</span>
                </button>
              </>
            )}

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                {activeConversation ? activeConversation.title : 'Vendora AI Voice Assistant'}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate hidden sm:block">
                {activeConversation
                  ? 'Active shop conversation — ask follow-ups naturally'
                  : 'Hindi • Gujarati • Hinglish • English'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
            {activeConversation && !isModal && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={startNewConversation}
                className="min-h-[34px]"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Chat</span>
              </Button>
            )}

            {/* Online + Last Synced Indicator */}
            <div
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              title="Store data sync status"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-[var(--ok-text)]' : 'bg-[var(--warn-text)]'}`} />
              <span>{isOnline ? `Synced ${lastSyncedAt}` : 'Offline'}</span>
            </div>

            {/* Mic Availability Badge */}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                micAvailability === 'denied' || micAvailability === 'unsupported'
                  ? 'bg-[var(--error-bg)] text-[var(--error-text)] border-[var(--error-border)]'
                  : 'bg-[var(--brand-soft)] text-[var(--brand-primary)] border-[var(--brand-border)]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  micAvailability === 'denied' || micAvailability === 'unsupported'
                    ? 'bg-[var(--error-text)]'
                    : 'bg-[var(--brand-primary)]'
                }`}
              />
              {micAvailability === 'denied'
                ? 'Mic Blocked'
                : micAvailability === 'unsupported'
                ? 'Text Mode'
                : 'Mic Ready'}
            </span>

            {/* Soft Audio Cues Mute Toggle */}
            <button
              type="button"
              onClick={() => setIsSoundMuted(!isSoundMuted)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={isSoundMuted ? 'Unmute chime cues' : 'Mute chime cues'}
              aria-label={isSoundMuted ? 'Unmute chime cues' : 'Mute chime cues'}
            >
              {isSoundMuted ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            </button>

            {/* TTS Voice Replies Toggle */}
            <button
              type="button"
              onClick={() => {
                if (isTTSActive) stopSpeaking();
                setIsTTSActive(!isTTSActive);
              }}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={isTTSActive ? 'Mute voice replies' : 'Enable voice replies'}
            >
              {isTTSActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isTTSActive ? 'Voice On' : 'Muted'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Snapshot Horizontal Strip */}
        {!isModal && (
          <div className="lg:hidden">
            <TodaySnapshotPanel variant="strip" onQuickQuery={processCommand} />
          </div>
        )}

        {/* Main Scrollable Conversational Stream */}
        <div
          className={`flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 space-y-4 bg-[var(--bg-canvas)]/45 ${
            isModal ? 'max-h-[340px]' : ''
          }`}
        >
          {!activeConversation ? (
            <SmartEmptyState onRunCommand={processCommand} />
          ) : (
            <div className="space-y-4 max-w-3xl mx-auto w-full">
              {activeConversation.messages.map((msg) =>
                msg.role === 'user' ? (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex justify-end"
                  >
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[var(--brand-primary)] text-white px-4 py-2.5 shadow-sm">
                      <p className="text-sm leading-snug">{msg.text}</p>
                      <div className="flex items-center justify-end gap-2 mt-1">
                        {msg.detectedLanguage && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/20 text-white">
                            {getLangShort(msg.detectedLanguage)}
                          </span>
                        )}
                        <span className="text-[10px] text-white/75">{msg.timestamp}</span>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div key={msg.id} className="space-y-3">
                    {msg.items && msg.items.length > 0 ? (
                      msg.items.map((item, idx) => (
                        <CommandCardRenderer
                          key={item.id}
                          item={item}
                          index={idx}
                          totalCount={msg.items!.length}
                          isEditing={Boolean(editingIds[item.id])}
                          onToggleEdit={() => toggleEdit(item.id)}
                          onConfirm={() => confirmItem(item.id)}
                          onCancel={() => cancelItem(item.id)}
                          onUpdateEntity={(field, val) => updateItemEntity(item.id, field, val)}
                          onSelectClarification={(opt) => selectClarificationOption(item.id, opt)}
                          onReplaySpeech={(txt) => speakText(txt)}
                          onRunQuery={processCommand}
                          onRetryMic={startListening}
                        />
                      ))
                    ) : (
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)]">
                        {msg.text}
                      </div>
                    )}
                  </div>
                )
              )}

              {/* Skeleton Loader while Assistant is Thinking */}
              {isBusy && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5 animate-pulse">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-24 rounded-full bg-[var(--bg-subtle)]" />
                    <div className="h-4 w-10 rounded-full bg-[var(--bg-subtle)]" />
                  </div>
                  <div className="h-7 w-44 rounded-lg bg-[var(--bg-subtle)]" />
                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-subtle)]" />
                  <div className="h-3 w-3/4 rounded bg-[var(--bg-subtle)]" />
                </div>
              )}

              {pendingCount >= 2 && (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[var(--warn-bg)] border border-[var(--warn-border)]">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {pendingCount} actions awaiting confirmation.
                  </span>
                  <Button variant="primary" size="sm" onClick={confirmAllPending} className="min-h-[38px]">
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Confirm All ({pendingCount})</span>
                  </Button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Friendly Short Mic/Capture Error Card (Replaces long pink block) */}
          {errorMessage && (
            <div className="max-w-xl mx-auto rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-[var(--warn-text)] shrink-0" />
                <span className="text-[var(--text-primary)] font-medium truncate">{errorMessage}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => processCommand('Aaj kitni sale hui?')}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] cursor-pointer hidden sm:inline-block"
                >
                  Try: &ldquo;Aaj kitni sale hui?&rdquo;
                </button>
                <Button type="button" variant="primary" size="sm" onClick={startListening}>
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* 5-Second Floating Undo Toast Bar */}
        <AnimatePresence>
          {undoableAction && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              className="mx-4 mb-2 rounded-xl border border-[var(--ok-border)] bg-[var(--bg-surface)] shadow-lg overflow-hidden max-w-md self-center w-[calc(100%-2rem)]"
              role="status"
              aria-live="polite"
            >
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[var(--ok-text)] shrink-0" />
                  <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                    Saved: {undoableAction.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={undoLastConfirmed}
                    className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-[var(--warn-bg)] border border-[var(--warn-border)] text-[var(--warn-text)] text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={dismissUndo}
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Dismiss undo notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
                className="h-1 bg-[var(--brand-primary)]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Sticky Voice-First Hero Area */}
        <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2">
          <LiveTranscriptBanner transcript={transcript} isListening={isListening} />

          <VoiceHeroOrb
            voiceState={voiceState}
            audioLevels={audioLevels}
            isSpeaking={isSpeaking}
            onToggleMic={handleMicToggle}
            onInterruptSpeech={stopSpeaking}
            disabled={isBusy}
            isHandsFree={isHandsFree}
            onToggleHandsFree={() => setIsHandsFree(!isHandsFree)}
            noiseLevel={noiseLevel}
          />

          {/* Compact Accessible Text Fallback */}
          <div className="max-w-xl mx-auto w-full pt-0.5">
            <form onSubmit={handleSubmitText} className="flex items-center gap-2">
              <input
                type="text"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={
                  activeConversation?.pendingCommand
                    ? 'Reply to clarify or continue...'
                    : 'Or type command (e.g. Aaj 2500 rupaye ki sale hui)...'
                }
                className={`${inputClass} min-h-[42px]`}
                disabled={isBusy}
              />
              <Button
                type="submit"
                variant="secondary"
                size="md"
                disabled={!manualText.trim() || isBusy}
                className="shrink-0 min-h-[42px]"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* ZONE 3 (Desktop Right Column): Live Store Snapshot */}
      {!isModal && <TodaySnapshotPanel variant="sidebar" onQuickQuery={processCommand} />}
    </section>
    </MotionConfig>
  );
}

interface CommandCardRendererProps {
  item: CommandCardItem;
  index: number;
  totalCount: number;
  isEditing: boolean;
  onToggleEdit: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onUpdateEntity: (
    field: keyof ExtractedCommandEntities,
    val: string | number | null
  ) => void;
  onSelectClarification: (option: CommandMatchOption) => void;
  onReplaySpeech: (text: string) => void;
  onRunQuery: (phrase: string) => void;
  onRetryMic: () => void;
}

function CommandCardRenderer({
  item,
  index,
  totalCount,
  isEditing,
  onToggleEdit,
  onConfirm,
  onCancel,
  onUpdateEntity,
  onSelectClarification,
  onReplaySpeech,
  onRunQuery,
  onRetryMic,
}: CommandCardRendererProps) {
  const { command, status, preview, executionResult } = item;
  const e = command.entities;

  // 1. Friendly Clarifier Card
  if (status === 'clarification') {
    return (
      <div className="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <HelpCircle className="w-4 h-4 text-[var(--warn-text)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {totalCount > 1 ? `Action #${index + 1}: ` : ''}Clarification Needed
            </span>
            <Badge tone="warning">{getLangShort(command.detected_language)}</Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Dismiss
          </Button>
        </div>

        <p className="text-sm text-[var(--text-primary)] font-medium">{command.spoken_response}</p>

        {command.clarification_options.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {command.clarification_options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectClarification(opt)}
                className="min-h-[44px] text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)]/50 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">{opt.label}</div>
                {opt.sublabel && (
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{opt.sublabel}</div>
                )}
              </button>
            ))}
          </div>
        )}

        {command.missing_information.includes('amount') && (
          <div className="flex items-center gap-2 max-w-xs">
            <input
              type="number"
              min="1"
              placeholder="Enter amount (₹) & press Enter"
              className={inputClass}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter') {
                  const val = Number((ev.target as HTMLInputElement).value);
                  if (val > 0) {
                    onSelectClarification({
                      id: 'manual_amount',
                      label: `₹${val}`,
                      entitiesPatch: { amount: val },
                    });
                  }
                }
              }}
            />
          </div>
        )}
      </div>
    );
  }

  // 2. Visual Result Card (Replaces plain text answers)
  if (status === 'confirmed' && executionResult) {
    return (
      <ResultCard
        item={item}
        onReplaySpeech={onReplaySpeech}
        onRunQuery={onRunQuery}
      />
    );
  }

  // 3. Cancelled State
  if (status === 'cancelled') {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 px-4 py-2.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>
          Cancelled / Undone: <strong>{preview.title}</strong>
        </span>
        <Badge tone="neutral">Reverted</Badge>
      </div>
    );
  }

  // 4. Short, Friendly Error Card (Replaces long pink error wall)
  if (status === 'error' || command.action === 'UNKNOWN') {
    const friendly = getFriendlyErrorFallback(command.clause);
    const msgText = executionResult?.message || friendly.message;
    return (
      <div className="rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)]/70 p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--error-text)] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[var(--error-text)]">{friendly.title}</p>
              <p className="text-sm text-[var(--text-primary)] mt-0.5">{msgText}</p>
            </div>
          </div>
          <Badge tone="neutral">{getLangShort(command.detected_language)}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onRunQuery(friendly.example)}
            className="min-h-[36px] text-xs px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] hover:border-[var(--brand-border)] transition-colors cursor-pointer"
          >
            Try: &ldquo;{friendly.example}&rdquo;
          </button>
          <Button type="button" variant="primary" size="sm" onClick={onRetryMic} className="min-h-[36px]">
            <Mic className="w-3.5 h-3.5" />
            <span>Retry</span>
          </Button>
        </div>
      </div>
    );
  }

  // 5. Confirmation Card (Write mutations with editable customer, amount, date, item)
  const needsCustomerEdit =
    e.customer_name !== undefined ||
    command.action === 'CREATE_CREDIT' ||
    command.action === 'CREATE_REPAYMENT' ||
    command.action === 'CREATE_CUSTOMER' ||
    command.action === 'CREATE_SALE';

  const needsProductEdit =
    e.product_name !== undefined ||
    command.action === 'ADD_STOCK' ||
    command.action === 'REDUCE_STOCK' ||
    command.action === 'UPDATE_STOCK' ||
    command.action === 'CREATE_PRODUCT';

  return (
    <div className="rounded-xl border-2 border-[var(--brand-border)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-4 h-4 text-[var(--brand-primary)]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
            {totalCount > 1 ? `Action ${index + 1}/${totalCount} • ` : ''}
            Confirm {ACTION_DISPLAY[command.action]}
          </span>
          <Badge tone="neutral">{getLangShort(command.detected_language)}</Badge>
          {preview.impactTone === 'danger' && <Badge tone="error">Destructive / Reversal</Badge>}
        </div>

        <button
          type="button"
          onClick={onToggleEdit}
          className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Pencil className="w-3 h-3" />
          <span>{isEditing ? 'Done' : 'Edit Details'}</span>
        </button>
      </div>

      {/* Preview Before -> After Impact Box */}
      <div className="rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-[var(--text-primary)]">{preview.title}</div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">&ldquo;{command.clause}&rdquo;</div>
        </div>
        <div className="flex items-center gap-2 text-xs tabular-nums flex-wrap">
          {preview.before && (
            <span className="text-[var(--text-muted)] line-through decoration-[var(--border-strong)]">
              {preview.before}
            </span>
          )}
          {preview.after && (
            <span className="font-bold text-[var(--brand-primary)]">→ {preview.after}</span>
          )}
        </div>
      </div>

      {/* Editable Write Fields (Customer, Amount, Date, Item, Mode) */}
      {isEditing && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs pt-1 bg-[var(--bg-subtle)]/40 p-3 rounded-xl border border-[var(--border-subtle)]">
          {needsCustomerEdit && (
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={e.customer_name || ''}
                onChange={(ev) => onUpdateEntity('customer_name', ev.target.value)}
                placeholder="Customer name"
                className={inputClass}
              />
            </div>
          )}

          {needsProductEdit && (
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
                Product / Item
              </label>
              <input
                type="text"
                value={e.product_name || ''}
                onChange={(ev) => onUpdateEntity('product_name', ev.target.value)}
                placeholder="Product name"
                className={inputClass}
              />
            </div>
          )}

          {(e.amount !== undefined ||
            command.action === 'CREATE_SALE' ||
            command.action === 'CREATE_CREDIT' ||
            command.action === 'CREATE_REPAYMENT' ||
            command.action === 'CREATE_EXPENSE') && (
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                value={e.amount ?? ''}
                onChange={(ev) => onUpdateEntity('amount', ev.target.value ? Number(ev.target.value) : null)}
                className={inputClass}
              />
            </div>
          )}

          {(e.quantity !== undefined || needsProductEdit) && (
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
                Quantity
              </label>
              <input
                type="number"
                value={e.quantity ?? ''}
                onChange={(ev) => onUpdateEntity('quantity', ev.target.value ? Number(ev.target.value) : null)}
                className={inputClass}
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
              Date
            </label>
            <input
              type="date"
              value={e.date || new Date().toISOString().slice(0, 10)}
              onChange={(ev) => onUpdateEntity('date', ev.target.value || null)}
              className={inputClass}
            />
          </div>

          {(command.action === 'CREATE_SALE' ||
            command.action === 'UPDATE_SALE' ||
            command.action === 'CREATE_EXPENSE' ||
            command.action === 'CREATE_REPAYMENT') && (
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
                Payment Mode
              </label>
              <select
                value={e.payment_method || 'cash'}
                onChange={(ev) => onUpdateEntity('payment_method', ev.target.value as PaymentMethodEntity)}
                className={`${selectClass} w-full`}
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="credit">Udhaar Credit</option>
                <option value="mixed">Split / Mixed</option>
              </select>
            </div>
          )}

          {e.category !== undefined && (
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] uppercase mb-1">
                Category
              </label>
              <input
                type="text"
                value={e.category || ''}
                onChange={(ev) => onUpdateEntity('category', ev.target.value)}
                className={inputClass}
              />
            </div>
          )}
        </div>
      )}

      {/* Primary Action Buttons (min 44px touch targets) */}
      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
        <p className="text-xs text-[var(--text-secondary)]">{command.spoken_response}</p>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant={preview.impactTone === 'danger' ? 'destructive' : 'primary'}
            size="md"
            onClick={onConfirm}
            className="min-h-[44px] px-5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirm & Save</span>
          </Button>
          <Button variant="secondary" size="md" onClick={onCancel} className="min-h-[44px]">
            <X className="w-4 h-4" />
            <span>Cancel</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
