'use client';

import React from 'react';
import { PageHeader } from '@/components/ui/Primitives';
import { VoiceCommandPanel } from '@/components/assistant/VoiceCommandPanel';
import { useApp } from '@/lib/context/AppContext';

export default function AssistantPage() {
  const { t } = useApp();

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <PageHeader
        title={t.assistant.title}
        subtitle="Speak naturally in Hindi, Gujarati, Hinglish, or English across every store operation"
      />

      <VoiceCommandPanel variant="page" />
    </div>
  );
}
