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
  RotateCcw
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useVoiceAssistant, VoiceState } from '@/lib/assistant/useVoiceAssistant';
import { Button, Badge, inputClass, selectClass } from '@/components/ui/Primitives';
import { IntentType } from '@/types/assistant';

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
  awaiting_confirmation: 'Awaiting transaction confirmation',
  completed: 'Command completed',
  error: 'Needs attention'
};

const INTENT_DISPLAY: Record<IntentType, string> = {
  ADD_SALE: 'Record Sale Bill',
  ADD_CREDIT: 'Add Customer Udhaar',
  RECORD_REPAYMENT: 'Record Udhaar Payment',
  ADD_EXPENSE: 'Record Business Expense',
  UPDATE_INVENTORY: 'Update Stock Quantity',
  ADD_PRODUCT: 'Add New Product',
  ADD_CUSTOMER: 'Add New Customer',
  CHECK_SALES: 'Check Today’s Sales',
  CHECK_EXPENSES: 'Check Today’s Expenses',
  CHECK_UDHAAR: 'Check Pending Udhaar',
  CHECK_STOCK: 'Check Stock Levels',
  GET_BUSINESS_INSIGHT: 'Business Profit Insight',
  GENERATE_REPORT: 'Daily Closing Summary',
  SEND_PAYMENT_REMINDER: 'WhatsApp Payment Reminder',
  UNKNOWN: 'Unrecognized Request'
};

const EXAMPLE_COMMANDS = [
  'Aaj 2500 rupaye ki sale hui',
  'Ramesh ko 500 rupaye udhaar diye',
  'Suresh ne 400 rupaye wapas diye',
  '5 packets Maggi stock add karo',
  'Aaj 200 rupaye electricity ka expense hua',
  'Aaj kitna profit hua?'
];

export function VoiceCommandPanel({
  variant = 'hero',
  autoPrompt,
  onPromptConsumed
}: VoiceCommandPanelProps) {
  const { language, speakText } = useApp();
  const {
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
  } = useVoiceAssistant();

  const [manualText, setManualText] = useState('');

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
    const cmd = manualText.trim();
    setManualText('');
    processCommand(cmd);
  };

  const isListening = voiceState === 'listening';
  const isBusy = voiceState === 'processing_speech' || voiceState === 'understanding';
  const isHero = variant === 'hero';

  return (
    <div
      className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl ${
        variant === 'modal' ? 'border-0 rounded-none' : 'shadow-xs'
      }`}
    >
      {/* Top Bar: Heading (Hero) + Availability + Audio Toggle */}
      <div
        className={`px-5 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isHero ? 'bg-[var(--brand-soft)]/45' : 'bg-[var(--bg-subtle)]/40'
        }`}
      >
        <div>
          {isHero ? (
            <>
              <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)] tracking-tight">
                Your business, just a conversation away.
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                Speak naturally in Hindi, Gujarati, Hinglish or English.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Voice Command Center
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Speak naturally in Hindi, Gujarati, Hinglish or English.
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* Clear Microphone & Assistant Availability Status */}
          <Badge
            tone={
              micAvailability === 'denied' || micAvailability === 'unsupported'
                ? 'warning'
                : 'success'
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isListening
                  ? 'bg-[var(--error-text)] animate-ping'
                  : micAvailability === 'ready'
                  ? 'bg-[var(--ok-text)]'
                  : 'bg-[var(--warn-text)]'
              }`}
            />
            <span>
              {micAvailability === 'ready'
                ? 'Mic & Assistant Ready'
                : micAvailability === 'denied'
                ? 'Mic Blocked — Type Below'
                : micAvailability === 'unsupported'
                ? 'Voice Typing Mode'
                : 'Checking Mic...'}
            </span>
          </Badge>

          <button
            type="button"
            onClick={() => setIsTTSActive(!isTTSActive)}
            className={`h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isTTSActive
                ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
            title={isTTSActive ? 'Voice replies on' : 'Voice replies muted'}
          >
            {isTTSActive ? (
              <Volume2 className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{isTTSActive ? 'Voice On' : 'Muted'}</span>
          </button>
        </div>
      </div>

      {/* Core Voice Interaction Stage */}
      <div className={`${isHero ? 'p-5 sm:p-6' : 'p-4 sm:p-5'} space-y-5`}>
        {/* Mic Trigger + Live Audio Waveform + State Readout */}
        <div
          className={`rounded-xl border p-4 sm:p-5 transition-colors ${
            isListening
              ? 'bg-[var(--brand-soft)]/50 border-[var(--brand-border)]'
              : 'bg-[var(--bg-subtle)]/40 border-[var(--border-subtle)]'
          }`}
        >
          <div className="flex flex-col md:flex-row items-center gap-5">
            {/* Large Prominent Microphone Control */}
            <div className="flex flex-col items-center shrink-0">
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                disabled={isBusy}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center shadow-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 disabled:opacity-60 ${
                  isListening
                    ? 'bg-[var(--error-text)] text-white ring-4 ring-[var(--error-bg)] scale-105'
                    : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white hover:scale-[1.03] active:scale-[0.98]'
                }`}
                aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
              >
                {isListening ? (
                  <MicOff className="w-7 h-7 sm:w-8 sm:h-8" />
                ) : (
                  <Mic className="w-7 h-7 sm:w-8 sm:h-8" />
                )}
              </button>
              <span className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                {isListening ? 'Tap to stop' : 'Tap to speak'}
              </span>
            </div>

            {/* Waveform Visualizer + Real-Time State & Live Transcript */}
            <div className="flex-1 w-full min-w-0 space-y-3">
              {/* Status Line + Live Waveform Bars */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isListening
                        ? 'bg-[var(--error-text)] animate-pulse'
                        : isBusy
                        ? 'bg-[var(--warn-text)] animate-pulse'
                        : voiceState === 'completed'
                        ? 'bg-[var(--ok-text)]'
                        : voiceState === 'error'
                        ? 'bg-[var(--error-text)]'
                        : 'bg-[var(--brand-primary)]'
                    }`}
                  />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {STATE_LABELS[voiceState]}
                  </span>
                  {analysisResult && analysisResult.intent !== 'UNKNOWN' && (
                    <Badge tone="neutral">{INTENT_DISPLAY[analysisResult.intent]}</Badge>
                  )}
                </div>

                {/* Real-Time Animated Audio Waveform */}
                <div
                  className="flex items-center justify-center sm:justify-end gap-1 h-9 px-2"
                  aria-hidden="true"
                >
                  {audioLevels.map((lvl, idx) => (
                    <span
                      key={idx}
                      className={`w-1 rounded-full transition-all duration-75 ${
                        isListening
                          ? 'bg-[var(--brand-primary)]'
                          : isBusy
                          ? 'bg-[var(--warn-text)]/70 animate-pulse'
                          : 'bg-[var(--border-strong)]'
                      }`}
                      style={{
                        height: `${Math.round(Math.max(4, lvl * 34))}px`
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Live Speech Transcription & Interpretation Box */}
              <div className="min-h-[44px] rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-center justify-between gap-3">
                {transcript ? (
                  <p className="text-sm text-[var(--text-primary)] font-medium">
                    &ldquo;{transcript}&rdquo;
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Your spoken command and interpreted action will appear here in real time.
                  </p>
                )}

                {transcript && isListening && (
                  <Button size="sm" onClick={stopListening} className="shrink-0">
                    Done
                  </Button>
                )}
              </div>

              {/* Direct Text Input (Supports Desktop / No-Mic / Quiet Counter Use) */}
              <form onSubmit={handleSubmitText} className="flex items-center gap-2">
                <input
                  type="text"
                  value={manualText}
                  onChange={e => setManualText(e.target.value)}
                  placeholder="Or type command directly (e.g. Aaj 2500 rupaye ki sale hui)..."
                  className={inputClass}
                  aria-label="Type a voice or business command"
                />
                <Button
                  type="submit"
                  disabled={!manualText.trim() || isBusy}
                  aria-label="Run command"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Run</span>
                </Button>
              </form>
            </div>
          </div>
        </div>

        {/* First-Class Editable Transaction Confirmation Card */}
        {voiceState === 'awaiting_confirmation' && analysisResult && (
          <div className="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[var(--warn-text)] shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--warn-text)]">
                      Confirm Before Saving
                    </span>
                    <Badge tone="warning">{INTENT_DISPLAY[analysisResult.intent]}</Badge>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)] mt-1">
                    {analysisResult.confirmation_prompt[language] ||
                      analysisResult.confirmation_prompt.en}
                  </p>
                </div>
              </div>
            </div>

            {/* Editable Transaction Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[var(--bg-surface)] p-3.5 rounded-lg border border-[var(--border-subtle)]">
              {(editableEntities.customer_name !== undefined ||
                analysisResult.intent === 'ADD_CREDIT' ||
                analysisResult.intent === 'RECORD_REPAYMENT' ||
                analysisResult.intent === 'SEND_PAYMENT_REMINDER') && (
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={editableEntities.customer_name || ''}
                    onChange={e => updateEditableEntity('customer_name', e.target.value)}
                    className={`${inputClass} h-8 text-xs`}
                  />
                </div>
              )}

              {(editableEntities.product_name !== undefined ||
                analysisResult.intent === 'UPDATE_INVENTORY') && (
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Product
                  </label>
                  <input
                    type="text"
                    value={editableEntities.product_name || ''}
                    onChange={e => updateEditableEntity('product_name', e.target.value)}
                    className={`${inputClass} h-8 text-xs`}
                  />
                </div>
              )}

              {(editableEntities.amount !== undefined ||
                analysisResult.intent === 'ADD_SALE' ||
                analysisResult.intent === 'ADD_EXPENSE' ||
                analysisResult.intent === 'ADD_CREDIT' ||
                analysisResult.intent === 'RECORD_REPAYMENT') && (
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editableEntities.amount ?? ''}
                    onChange={e =>
                      updateEditableEntity('amount', Math.max(0, Number(e.target.value) || 0))
                    }
                    className={`${inputClass} h-8 text-xs font-semibold tabular-nums`}
                  />
                </div>
              )}

              {(editableEntities.quantity !== undefined ||
                analysisResult.intent === 'UPDATE_INVENTORY') && (
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editableEntities.quantity ?? ''}
                    onChange={e =>
                      updateEditableEntity('quantity', Math.max(1, Number(e.target.value) || 1))
                    }
                    className={`${inputClass} h-8 text-xs tabular-nums`}
                  />
                </div>
              )}

              {analysisResult.intent === 'ADD_EXPENSE' && (
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Category
                  </label>
                  <select
                    value={editableEntities.category || 'Shop Maintenance'}
                    onChange={e => updateEditableEntity('category', e.target.value)}
                    className={`${selectClass} h-8 text-xs w-full`}
                  >
                    <option value="Electricity & Utilities">Electricity & Utilities</option>
                    <option value="Transport & Logistics">Transport & Logistics</option>
                    <option value="Staff & Salary">Staff & Salary</option>
                    <option value="Shop Maintenance">Shop Maintenance</option>
                    <option value="Packaging & Bags">Packaging & Bags</option>
                    <option value="Tea & Refreshments">Tea & Refreshments</option>
                  </select>
                </div>
              )}

              {(analysisResult.intent === 'ADD_SALE' ||
                analysisResult.intent === 'RECORD_REPAYMENT') && (
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={editableEntities.payment_method || 'cash'}
                    onChange={e =>
                      updateEditableEntity(
                        'payment_method',
                        e.target.value as 'cash' | 'upi' | 'credit'
                      )
                    }
                    className={`${selectClass} h-8 text-xs w-full`}
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI / GPay</option>
                    {analysisResult.intent === 'ADD_SALE' && <option value="credit">Udhaar</option>}
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={editableEntities.notes || ''}
                  onChange={e => updateEditableEntity('notes', e.target.value)}
                  placeholder="Optional remark"
                  className={`${inputClass} h-8 text-xs`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={cancelConfirmation}>
                Cancel
              </Button>
              <Button size="sm" onClick={confirmTransaction}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirm & Save</span>
              </Button>
            </div>
          </div>
        )}

        {/* Command Completed Card (Instant Answer or Confirmed Mutation) */}
        {voiceState === 'completed' && executionResult && (
          <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[var(--ok-text)] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-[var(--text-primary)]">{executionResult.message}</p>
                {executionResult.whatsappUrl && (
                  <a
                    href={executionResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                  >
                    <span>Send via WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isTTSActive && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => speakText(executionResult.message, language)}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={resetAssistant}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Command</span>
              </Button>
            </div>
          </div>
        )}

        {/* Error / Unsupported Command State */}
        {voiceState === 'error' && errorMessage && (
          <div className="rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-[var(--error-text)] shrink-0 mt-0.5" />
              <p className="text-[var(--text-primary)] font-medium">{errorMessage}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={resetAssistant} className="shrink-0">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </Button>
          </div>
        )}

        {/* Compact Example Voice Commands */}
        <div className="space-y-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] block">
            Try saying naturally
          </span>
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_COMMANDS.map((phrase, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => processCommand(phrase)}
                disabled={isBusy}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] border border-[var(--border-subtle)] hover:border-[var(--brand-border)] text-xs text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
              >
                &ldquo;{phrase}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
