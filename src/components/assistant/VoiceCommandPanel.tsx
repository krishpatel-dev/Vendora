'use client';

import React, { useState, useEffect } from 'react';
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
  RotateCcw,
  Pencil,
  X,
  HelpCircle,
  CheckCheck,
  Cpu,
  Sparkles,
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
  completed: 'Completed',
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
  DELETE_TRANSACTION: 'Reverse Ledger Entry',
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
  'Ramesh ke 500 rupaye aa gaye, aaj 2500 ki sale hui, aur 5 Maggi packets stock mein add kar do',
  'Pichle 7 din me kitna udhar baki hai?',
];

export function VoiceCommandPanel({
  variant = 'hero',
  autoPrompt,
  onPromptConsumed,
}: VoiceCommandPanelProps) {
  const { speakText } = useApp();
  const {
    voiceState,
    micAvailability,
    transcript,
    audioLevels,
    isTTSActive,
    setIsTTSActive,
    providerUsed,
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
    resetAssistant,
  } = useVoiceAssistant();

  const [manualText, setManualText] = useState('');
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (autoPrompt) {
      setManualText(autoPrompt);
      processCommand(autoPrompt);
      onPromptConsumed?.();
    }
  }, [autoPrompt, onPromptConsumed, processCommand]);

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    processCommand(manualText);
    setManualText('');
  };

  const handleMicToggle = () => {
    if (voiceState === 'listening') stopListening();
    else startListening();
  };

  const toggleEdit = (id: string) => {
    setEditingIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isListening = voiceState === 'listening';
  const isBusy = voiceState === 'processing_speech' || voiceState === 'understanding';
  const isHero = variant === 'hero';
  const pendingCount = commandItems.filter((i) => i.status === 'pending_confirmation').length;

  return (
    <section
      aria-label="Voice Command Center"
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
        variant === 'modal' ? 'p-5 sm:p-6 border-0' : isHero ? 'p-5 sm:p-7' : 'p-5 sm:p-6'
      }`}
    >
      {/* Top Status Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2
            className={`${
              isHero ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
            } font-semibold tracking-tight text-[var(--text-primary)]`}
          >
            Your business, just a conversation away.
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Speak naturally in Hindi, Gujarati, Hinglish or English — including multi-action sentences.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
          <Badge tone="neutral">
            {providerUsed === 'gemini' ? (
              <Sparkles className="w-3 h-3 text-[var(--accent)]" />
            ) : (
              <Cpu className="w-3 h-3 text-[var(--accent)]" />
            )}
            <span>{providerUsed === 'gemini' ? 'Gemini AI' : 'Hybrid Local NLU'}</span>
          </Badge>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
              micAvailability === 'denied' || micAvailability === 'unsupported'
                ? 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/20'
                : 'bg-[var(--accent-soft)] text-[var(--accent-strong)] border-[var(--accent)]/20'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                micAvailability === 'denied' || micAvailability === 'unsupported'
                  ? 'bg-[var(--danger)]'
                  : 'bg-[var(--accent)]'
              }`}
            />
            {micAvailability === 'denied'
              ? 'Mic Blocked'
              : micAvailability === 'unsupported'
              ? 'Text Fallback Ready'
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

      {/* Interactive Mic + Real-Time Waveform + Input */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5">
        <div className="flex flex-col md:flex-row items-center gap-5">
          {/* Mic Button */}
          <div className="flex flex-col items-center shrink-0">
            <div className="relative flex items-center justify-center">
              {isListening && (
                <span className="absolute inset-0 -m-2 rounded-full border-2 border-[var(--accent)]/40 animate-ping" />
              )}
              <button
                type="button"
                onClick={handleMicToggle}
                disabled={isBusy}
                aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm focus:outline-none focus:ring-4 focus:ring-[var(--accent)]/25 ${
                  isListening
                    ? 'bg-[var(--danger)] text-white scale-105'
                    : isBusy
                    ? 'bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-wait'
                    : 'bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-white'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-7 h-7 sm:w-8 sm:h-8" />
                ) : (
                  <Mic className="w-7 h-7 sm:w-8 sm:h-8" />
                )}
              </button>
            </div>
            <span className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
              {isListening ? 'Listening — tap to stop' : isBusy ? 'Processing...' : 'Tap to speak'}
            </span>
          </div>

          {/* State Indicator, Live Waveform & Text Bar */}
          <div className="flex-1 w-full min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isListening
                      ? 'bg-[var(--danger)] animate-pulse'
                      : voiceState === 'awaiting_confirmation'
                      ? 'bg-[var(--warning)]'
                      : voiceState === 'completed'
                      ? 'bg-[var(--accent)]'
                      : voiceState === 'error'
                      ? 'bg-[var(--danger)]'
                      : 'bg-[var(--text-muted)]'
                  }`}
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {STATE_LABELS[voiceState]}
                </span>
              </div>

              <div className="flex items-center gap-[3px] h-7 px-2" aria-hidden="true">
                {audioLevels.map((lvl, idx) => (
                  <span
                    key={idx}
                    className={`w-[3px] rounded-full transition-all duration-100 ${
                      isListening
                        ? 'bg-[var(--accent)]'
                        : isBusy
                        ? 'bg-[var(--warning)]'
                        : 'bg-[var(--border-strong)]'
                    }`}
                    style={{ height: `${Math.round(lvl * 26)}px` }}
                  />
                ))}
              </div>
            </div>

            {transcript && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <p className="text-sm font-medium text-[var(--text-primary)] leading-snug">
                  &ldquo;{transcript}&rdquo;
                </p>
              </div>
            )}

            <form onSubmit={handleSubmitText} className="flex items-center gap-2">
              <input
                type="text"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Type or speak (e.g. Ramesh ke 500 aa gaye, aaj 2500 ki sale hui...)"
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
                <span>Run</span>
              </Button>
            </form>
          </div>
        </div>

        {/* Multi-Command & Single Command Action Cards */}
        {commandItems.length > 0 && (
          <div className="mt-4 space-y-3">
            {pendingCount >= 2 && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[var(--warning-soft)] border border-[var(--warning)]/25">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  Detected {commandItems.length} separate actions ({pendingCount} awaiting confirmation). Review each below:
                </span>
                <Button variant="primary" size="sm" onClick={confirmAllPending}>
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Confirm All ({pendingCount})</span>
                </Button>
              </div>
            )}

            {commandItems.map((item, idx) => (
              <CommandCard
                key={item.id}
                item={item}
                index={idx}
                totalCount={commandItems.length}
                isEditing={Boolean(editingIds[item.id])}
                onToggleEdit={() => toggleEdit(item.id)}
                onConfirm={() => confirmItem(item.id)}
                onCancel={() => cancelItem(item.id)}
                onUpdateEntity={(field, val) => updateItemEntity(item.id, field, val)}
                onSelectClarification={(opt) => selectClarificationOption(item.id, opt)}
                onReplaySpeech={(txt) => speakText(txt)}
              />
            ))}

            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={resetAssistant}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear & Start New Command</span>
              </Button>
            </div>
          </div>
        )}

        {errorMessage && commandItems.length === 0 && (
          <div className="mt-4 rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[var(--text-primary)]">
              <AlertTriangle className="w-4 h-4 text-[var(--danger)] shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={resetAssistant}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </Button>
          </div>
        )}
      </div>

      {/* Example Voice Phrases */}
      <div className="mt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mb-2">
          Try saying naturally
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_COMMANDS.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => processCommand(phrase)}
              className="text-left text-xs px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 hover:bg-[var(--accent-soft)] hover:border-[var(--accent)]/30 text-[var(--text-secondary)] hover:text-[var(--accent-strong)] transition-colors cursor-pointer"
            >
              &ldquo;{phrase}&rdquo;
            </button>
          ))}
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
      <div className="rounded-lg border border-[var(--warning)]/35 bg-[var(--warning-soft)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <HelpCircle className="w-4 h-4 text-[var(--warning)] shrink-0" />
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
                className="text-left p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">{opt.label}</div>
                {opt.sublabel && (
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{opt.sublabel}</div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Allow direct numeric entry if amount clarification was requested */}
        {command.missing_information.includes('amount') && (
          <div className="flex items-center gap-2 max-w-xs">
            <input
              type="number"
              min="1"
              placeholder="Enter amount (₹)"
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
      <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)]/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-[var(--accent-strong)] shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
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
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-4 py-2.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>
          Cancelled: <strong>{preview.title}</strong>
        </span>
        <Badge tone="neutral">Cancelled</Badge>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] p-3.5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-[var(--danger)]">{ACTION_DISPLAY[command.action]}</p>
            <p className="text-sm text-[var(--text-primary)] mt-0.5">
              {executionResult?.message || command.spoken_response}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Pending Confirmation Card
  return (
    <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-strong)]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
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

      {/* Previous vs Proposed Change Summary */}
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
            <span className="font-semibold text-[var(--accent-strong)]">→ {preview.after}</span>
          )}
        </div>
      </div>

      {/* Editable Fields (always visible when Edit toggled) */}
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
