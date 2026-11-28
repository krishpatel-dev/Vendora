'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { VoiceAssistantModal } from '@/components/assistant/VoiceAssistantModal';
import { useApp } from '@/lib/context/AppContext';
import { Mic } from 'lucide-react';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isVoiceOpen, setIsVoiceOpen, isDemoMode, t } = useApp();

  const isPublicPage = pathname === '/login' || pathname === '/signup';

  if (isPublicPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex relative overflow-x-hidden">
      {/* Navigation Sidebar */}
      <div className="print:hidden">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-60 print:pl-0 flex flex-col min-h-screen min-w-0">
        <div className="print:hidden">
          <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        </div>

        {/* Subtle Demo Status Strip */}
        {isDemoMode && (
          <div className="print:hidden bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] px-4 sm:px-6 py-1.5 text-xs text-[var(--text-secondary)] flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-primary)] shrink-0" />
            <span className="font-medium text-[var(--text-primary)]">{t.common.demoMode}:</span>
            <span className="truncate">{t.common.demoNotice}</span>
          </div>
        )}

        {/* Route Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-20 print:p-0 print:max-w-none">
          {children}
        </main>
      </div>

      {/* Compact, Non-Intrusive Voice Trigger */}
      <div className="fixed bottom-5 right-5 z-30 print:hidden">
        <button
          type="button"
          onClick={() => setIsVoiceOpen(true)}
          className="flex items-center gap-2 h-9 px-3.5 rounded-full bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white text-xs font-medium shadow-md border border-[var(--brand-border)] transition-all hover:shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 cursor-pointer"
          aria-label="Open Voice Assistant"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>Voice Assistant</span>
        </button>
      </div>

      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
      />
    </div>
  );
}
