'use client';

import React from 'react';
import { VoiceCommandPanel } from '@/components/assistant/VoiceCommandPanel';

export default function AssistantPage() {
  return (
    <div className="w-full h-full">
      <VoiceCommandPanel variant="page" />
    </div>
  );
}
