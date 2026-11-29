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
  const { isVoiceOpen, setIsVoiceOpen, isVoiceListening, isDemoMode, stopSpeaking, t } = useApp();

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
        <main
          className={`flex-1 w-full mx-auto print:p-0 print:max-w-none ${
            pathname?.startsWith('/assistant')
              ? 'max-w-[1440px] px-3 sm:px-5 py-3 sm:py-4 pb-6'
              : 'max-w-6xl px-4 sm:px-6 py-6 pb-20 md:pb-24'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Persistent Voice Assistant Trigger (Hidden on AI Voice Assistant tab itself) */}
      {!pathname?.startsWith('/assistant') && (
        <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-30 print:hidden">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setIsVoiceOpen(true);
            }}
            className={`group flex items-center gap-2 md:gap-2.5 h-10 px-3.5 sm:px-4 md:h-12 md:px-5 rounded-full text-white text-xs md:text-sm font-medium shadow-lg border transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 cursor-pointer ${
              isVoiceListening
                ? 'bg-[var(--error-text)] border-[var(--error-border)] ring-4 ring-[var(--error-bg)]'
                : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] border-[var(--brand-border)]'
            }`}
            aria-label="Open Vendora Voice Assistant"
          >
            {/* Listening / Active Availability Indicator */}
            <span className="relative flex h-2 w-2 shrink-0">
              {isVoiceListening && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-85" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isVoiceListening ? 'bg-white' : 'bg-white/85'
                }`}
              />
            </span>

            <Mic className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
            <span className="sm:hidden">
              {isVoiceListening ? 'Listening' : 'Speak'}
            </span>
            <span className="hidden sm:inline">
              {isVoiceListening ? 'Listening...' : 'Voice Assistant'}
            </span>
          </button>
        </div>
      )}

      {/* Global Voice Interaction Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
      />
    </div>
  );
}
