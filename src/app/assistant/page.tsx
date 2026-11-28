'use client';

import React from 'react';
import { PageHeader, Surface, Badge } from '@/components/ui/Primitives';
import { VoiceCommandPanel } from '@/components/assistant/VoiceCommandPanel';
import { useApp } from '@/lib/context/AppContext';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

export default function AssistantPage() {
  const { t, voiceHistory, clearVoiceHistory } = useApp();

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <PageHeader
        title={t.assistant.title}
        subtitle="Speak naturally in Hindi, Gujarati, Hinglish, or English across every store operation"
      />

      <VoiceCommandPanel variant="page" />

      {/* Live Voice Activity Log */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Recent Voice Command Log ({voiceHistory.length})
          </span>
          {voiceHistory.length > 0 && (
            <button
              type="button"
              onClick={clearVoiceHistory}
              className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Clear Log
            </button>
          )}
        </div>

        {voiceHistory.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            No voice commands recorded yet. Speak or run an example command above.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {voiceHistory.map(item => (
              <div
                key={item.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-[var(--text-primary)]">
                      &ldquo;{item.command}&rdquo;
                    </span>
                    <Badge tone="neutral">{item.intent}</Badge>
                    {item.page && (
                      <span className="text-[10px] text-[var(--text-muted)] font-mono">
                        {item.page}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">{item.summary}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {item.status === 'completed' ? (
                    <Badge tone="success">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Completed</span>
                    </Badge>
                  ) : item.status === 'awaiting_confirmation' ? (
                    <Badge tone="warning">
                      <Clock className="w-3 h-3" />
                      <span>Pending</span>
                    </Badge>
                  ) : item.status === 'clarification' ? (
                    <Badge tone="warning">
                      <Clock className="w-3 h-3" />
                      <span>Clarify</span>
                    </Badge>
                  ) : item.status === 'cancelled' ? (
                    <Badge tone="neutral">Cancelled</Badge>
                  ) : (
                    <Badge tone="error">
                      <XCircle className="w-3 h-3" />
                      <span>Error</span>
                    </Badge>
                  )}
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {item.timestamp}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Surface>
    </div>
  );
}
