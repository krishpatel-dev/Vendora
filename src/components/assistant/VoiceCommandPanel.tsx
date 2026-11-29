'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ExternalLink,
  Pencil,
  X,
  HelpCircle,
  CheckCheck,
  MessageSquarePlus,
  History,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { CommandCardItem, useVoiceAssistant, VoiceState } from '@/lib/assistant/useVoiceAssistant';
import { Button, Badge, inputClass, selectClass } from '@/components/ui/Primitives';
import { ActionType, CommandMatchOption, PaymentMethodEntity } from '@/lib/assistant/commandSchema';

interface VoiceCommandPanelProps {
  variant?: 'hero' | 'modal' | 'page';
  autoPrompt?: string;
  onPromptConsumed?: () => void;
}

const STATE_LABELS: Record<VoiceState, string> = {
  ready: 'Ready to listen',
  listening: 'Listening...',
  processing_speech: 'Processing speech...',
  understanding: 'Understanding command...',
  awaiting_confirmation: 'Awaiting confirmation',
  completed: 'Ready',
  error: 'Needs attention',
};

const ACTION_DISPLAY: Record<ActionType, string> = {
  CREATE_SALE: 'Record Sale',
  READ_SALES: 'Sales Lookup',
  UPDATE_SALE: 'Update Sale',
  DELETE_SALE: 'Delete Sale',
  CREATE_CUSTOMER: 'New Customer',
  CREATE_CREDIT: 'Add Udhaar',
  CREATE_REPAYMENT: 'Udhaar Repayment',
  READ_UDHAAR: 'Udhaar Summary',
  UPDATE_CUSTOMER: 'Update Customer',
  UPDATE_TRANSACTION: 'Correct Ledger Entry',
  DELETE_CUSTOMER: 'Archive Customer',
  DELETE_TRANSACTION: 'Clear / Remove Udhaar',
  CREATE_EXPENSE: 'Log Expense',
  READ_EXPENSES: 'Expenses Summary',
  UPDATE_EXPENSE: 'Update Expense',
  DELETE_EXPENSE: 'Delete Expense',
  CREATE_PRODUCT: 'Add New Product',
  ADD_STOCK: 'Add Stock',
  REDUCE_STOCK: 'Reduce Stock',
  READ_STOCK: 'Inventory Check',
  UPDATE_STOCK: 'Set Stock Level',
  UPDATE_PRODUCT: 'Update Product',
  ARCHIVE_PRODUCT: 'Archive Product',
  READ_REPORT: 'Profit & Closing',
  SEND_REMINDER: 'WhatsApp Reminder',
  CLARIFY: 'Clarification Needed',
  UNKNOWN: 'Unrecognized Request',
};

const EXAMPLE_COMMANDS = [
  'Aaj 2500 rupaye ki sale hui',
  'Ramesh ko 500 rupaye udhaar diye',
  'Ramesh ka udhaar khatam ho gaya',
  'Paanch packet Maggi stock mein add kar do',
  'Remove last 7 day\'s udhar',
  'Pichle 7 din me kitna udhar baki hai?',
];

export function VoiceCommandPanel({
  variant = 'page',
  autoPrompt,
  onPromptConsumed,
}: VoiceCommandPanelProps) {
  const { speakText, stopSpeaking } = useApp();
  const {
    voiceState,
    micAvailability,
    transcript,
    audioLevels,
    isTTSActive,
    setIsTTSActive,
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
  }, [activeConversation?.messages.length]);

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
    <section
      aria-label="Voice Assistant Workspace"
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex ${
        isModal ? 'flex-col border-0 min-h-[480px]' : 'flex-col md:flex-row min-h-[620px]'
      }`}
    >
      {/* Conversation History Sidebar (ChatGPT / Gemini style) */}
      {!isModal && (
        <aside
          className={`${
            showMobileHistory ? 'flex' : 'hidden md:flex'
          } w-full md:w-64 shrink-0 flex-col border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55`}
        >
          <div className="p-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                startNewConversation();
                setShowMobileHistory(false);
              }}
              className="w-full justify-center"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>New Conversation</span>
            </Button>
          </div>

          <div className="px-3 py-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Conversations ({conversations.length})
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1 max-h-60 md:max-h-[540px]">
            {conversations.length === 0 ? (
              <div className="px-2.5 py-6 text-center text-xs text-[var(--text-muted)]">
                Your voice conversations will appear here as you chat.
              </div>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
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
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--error-bg)] hover:text-[var(--error-text)] transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* Main Conversational Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2 min-w-0">
            {!isModal && (
              <button
                type="button"
                onClick={() => setShowMobileHistory(!showMobileHistory)}
                className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>History ({conversations.length})</span>
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                {activeConversation ? activeConversation.title : 'AI Voice Assistant'}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {activeConversation
                  ? 'Active conversation context preserved — reply naturally or start a new chat'
                  : 'Speak naturally in Hindi, Gujarati, Hinglish or English'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isModal && (
              <Button type="button" variant="secondary" size="sm" onClick={startNewConversation}>
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </Button>
            )}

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

            <button
              type="button"
              onClick={() => setIsTTSActive(!isTTSActive)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={isTTSActive ? 'Mute voice replies' : 'Enable voice replies'}
            >
              {isTTSActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isTTSActive ? 'Voice On' : 'Muted'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Chat Thread OR Clean Empty Start View */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[var(--bg-canvas)]/45 ${isModal ? 'max-h-[340px]' : 'max-h-[430px]'}`}>
          {!activeConversation ? (
            <div className="py-4 sm:py-8 space-y-5 max-w-2xl mx-auto">
              <div className="text-center space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Your business, just a conversation away.
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  Speak or type in Hindi, Gujarati, Hinglish or English — follow-up questions stay in context until you start a new conversation.
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mb-2 text-center">
                  Try saying naturally
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {EXAMPLE_COMMANDS.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => processCommand(phrase)}
                      className="text-left text-xs px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--brand-soft)] hover:border-[var(--brand-border)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                    >
                      &ldquo;{phrase}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {activeConversation.messages.map((msg) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[var(--brand-primary)] text-white px-4 py-2.5 shadow-sm">
                      <p className="text-sm leading-snug">{msg.text}</p>
                      <span className="block text-[10px] text-white/75 mt-1 text-right">{msg.timestamp}</span>
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="space-y-2.5 max-w-[95%]">
                    {msg.items && msg.items.length > 0 ? (
                      msg.items.map((item, idx) => (
                        <CommandCard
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

              {pendingCount >= 2 && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[var(--warn-bg)] border border-[var(--warn-border)]">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {pendingCount} actions awaiting confirmation in this step.
                  </span>
                  <Button variant="primary" size="sm" onClick={confirmAllPending}>
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Confirm All ({pendingCount})</span>
                  </Button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {errorMessage && (
            <div className="rounded-lg border border-[var(--error-border)] bg-[var(--error-bg)] p-3 flex items-center gap-2.5 text-xs text-[var(--text-primary)]">
              <AlertTriangle className="w-4 h-4 text-[var(--error-text)] shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Sticky Bottom Voice & Text Composer */}
        <div className="p-3.5 sm:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  isListening
                    ? 'bg-[var(--error-text)] animate-pulse'
                    : voiceState === 'awaiting_confirmation'
                    ? 'bg-[var(--warn-text)]'
                    : voiceState === 'completed'
                    ? 'bg-[var(--brand-primary)]'
                    : voiceState === 'error'
                    ? 'bg-[var(--error-text)]'
                    : 'bg-[var(--text-muted)]'
                }`}
              />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {STATE_LABELS[voiceState]}
              </span>
              {transcript && (
                <span className="text-xs text-[var(--text-primary)] italic truncate max-w-[220px] sm:max-w-md">
                  &ldquo;{transcript}&rdquo;
                </span>
              )}
            </div>

            <div className="flex items-center gap-[3px] h-5" aria-hidden="true">
              {audioLevels.map((lvl, idx) => (
                <span
                  key={idx}
                  className={`w-[3px] rounded-full transition-all duration-100 ${
                    isListening
                      ? 'bg-[var(--brand-primary)]'
                      : isBusy
                      ? 'bg-[var(--warn-text)]'
                      : 'bg-[var(--border-strong)]'
                  }`}
                  style={{ height: `${Math.round(lvl * 20)}px` }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Clearly visible Forest-Green Mic Trigger */}
            <div className="relative flex items-center justify-center shrink-0">
              {isListening && (
                <span className="absolute inset-0 -m-1.5 rounded-full border-2 border-[var(--error-text)]/45 animate-ping" />
              )}
              <button
                type="button"
                onClick={handleMicToggle}
                disabled={isBusy}
                aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
                title={isListening ? 'Stop listening' : 'Tap to speak'}
                className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md border focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/25 ${
                  isListening
                    ? 'bg-[var(--error-text)] border-[var(--error-border)] text-white scale-105'
                    : isBusy
                    ? 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-wait'
                    : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] border-[var(--brand-border)] text-white'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                ) : (
                  <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                )}
              </button>
            </div>

            <form onSubmit={handleSubmitText} className="flex-1 flex items-center gap-2 min-w-0">
              <input
                type="text"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={
                  activeConversation?.pendingCommand
                    ? 'Reply to continue this conversation...'
                    : 'Tap the mic or type a command (e.g. Aaj 2500 rupaye ki sale hui)...'
                }
                className={inputClass}
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!manualText.trim() || isBusy}
                className="shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

interface CommandCardProps {
  item: CommandCardItem;
  index: number;
  totalCount: number;
  isEditing: boolean;
  onToggleEdit: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onUpdateEntity: (
    field: 'amount' | 'quantity' | 'price' | 'payment_method' | 'category' | 'customer_name' | 'product_name',
    val: string | number | null
  ) => void;
  onSelectClarification: (opt: CommandMatchOption) => void;
  onReplaySpeech: (text: string) => void;
}

function CommandCard({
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
}: CommandCardProps) {
  const { command, status, preview, executionResult } = item;
  const e = command.entities;

  if (status === 'clarification') {
    return (
      <div className="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <HelpCircle className="w-4 h-4 text-[var(--warn-text)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {totalCount > 1 ? `Action #${index + 1}: ` : ''}Clarification Needed
            </span>
            <Badge tone="warning">{command.detected_language.toUpperCase()}</Badge>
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
                className="text-left p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)]/50 transition-colors cursor-pointer"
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
              placeholder="Enter amount (₹) and press Enter"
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

  if (status === 'confirmed' && executionResult) {
    return (
      <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-[var(--ok-text)] shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ok-text)]">
                {ACTION_DISPLAY[command.action]}
              </span>
              <Badge tone="neutral">{command.module}</Badge>
            </div>
            <p className="text-sm font-medium text-[var(--text-primary)]">{executionResult.message}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {executionResult.whatsappUrl && (
            <a href={executionResult.whatsappUrl} target="_blank" rel="noreferrer">
              <Button variant="primary" size="sm">
                <span>Open WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </a>
          )}
          <Button variant="secondary" size="sm" onClick={() => onReplaySpeech(executionResult.message)}>
            <Volume2 className="w-3.5 h-3.5" />
            <span>Replay</span>
          </Button>
        </div>
      </div>
    );
  }

  if (status === 'cancelled') {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 px-4 py-2.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>
          Cancelled: <strong>{preview.title}</strong>
        </span>
        <Badge tone="neutral">Cancelled</Badge>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] p-3.5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[var(--error-text)] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-[var(--error-text)]">{ACTION_DISPLAY[command.action]}</p>
            <p className="text-sm text-[var(--text-primary)] mt-0.5">
              {executionResult?.message || command.spoken_response}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-4 h-4 text-[var(--brand-primary)]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
            {totalCount > 1 ? `Action ${index + 1}/${totalCount} • ` : ''}
            {ACTION_DISPLAY[command.action]}
          </span>
          <Badge tone="neutral">{command.detected_language.toUpperCase()}</Badge>
          {preview.impactTone === 'danger' && <Badge tone="error">Destructive / Reversal</Badge>}
        </div>

        <button
          type="button"
          onClick={onToggleEdit}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Pencil className="w-3 h-3" />
          <span>{isEditing ? 'Done Editing' : 'Edit'}</span>
        </button>
      </div>

      <div className="rounded-lg bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
            <span className="font-semibold text-[var(--brand-primary)]">→ {preview.after}</span>
          )}
        </div>
      </div>

      {isEditing && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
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

          {(e.quantity !== undefined ||
            command.action === 'ADD_STOCK' ||
            command.action === 'REDUCE_STOCK' ||
            command.action === 'UPDATE_STOCK') && (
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
                className={selectClass}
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

      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
        <p className="text-xs text-[var(--text-secondary)]">{command.spoken_response}</p>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant={preview.impactTone === 'danger' ? 'destructive' : 'primary'} size="sm" onClick={onConfirm}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Confirm</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={onCancel}>
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
