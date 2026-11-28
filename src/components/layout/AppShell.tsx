'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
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
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] flex font-sans selection:bg-[var(--emerald-primary)] selection:text-white relative overflow-x-hidden transition-colors duration-300">
      {/* Soft Ambient Background Lighting (Apple Matte Glass Backdrop) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        {/* Top-left diffused sage/emerald glow */}
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full bg-[#87A091]/12 dark:bg-[#35B889]/8 blur-[130px] transition-colors duration-500" />
        {/* Bottom-right ambient depth glow */}
        <div className="absolute -bottom-40 -right-40 w-[700px] h-[700px] rounded-full bg-[#087F5B]/6 dark:bg-[#203D31]/30 blur-[150px] transition-colors duration-500" />
        {/* Mid subtle neutral glow */}
        <div className="absolute top-1/3 right-1/4 w-[450px] h-[450px] rounded-full bg-[#EAF0EC]/40 dark:bg-[#1A2620]/25 blur-[120px] transition-colors duration-500" />
      </div>

      {/* Sidebar Navigation */}
      <div className="relative z-30">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main App Layout */}
      <div className="relative z-10 flex-1 lg:pl-72 flex flex-col min-h-screen min-w-0">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        {/* Demo Mode Notice Banner - Refined Frosted Glass Pill Style */}
        {isDemoMode && (
          <div className="matte-glass-secondary border-b border-[var(--border-glass)] px-4 py-2 text-xs text-[var(--text-secondary)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--emerald-primary)] animate-pulse" />
              <span className="font-semibold text-[var(--text-primary)]">{t.common.demoMode}:</span>
              <span>{t.common.demoNotice}</span>
            </div>
          </div>
        )}

        {/* Dynamic Route Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Unified Floating Voice Assistant Button (Premium Frosted Glass Pill) */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setIsVoiceOpen(true)}
          className="group relative flex items-center gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 rounded-full bg-[var(--emerald-primary)]/90 hover:bg-[var(--emerald-hover)] dark:bg-[var(--emerald-primary)]/90 dark:hover:bg-[var(--emerald-hover)] text-white font-semibold text-sm backdrop-blur-xl border border-white/25 dark:border-emerald-300/25 shadow-[0_8px_30px_rgba(8,127,91,0.25)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.55)] transition-all duration-200 cursor-pointer overflow-hidden"
          aria-label="Open Voice Assistant"
        >
          {/* Subtle live soundwave glow ring */}
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-70" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
          </span>
          <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:scale-110 transition-transform duration-200" />
          <span className="font-semibold tracking-wide hidden sm:inline">Voice Assistant</span>
        </motion.button>
      </div>

      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
      />
    </div>
  );
}
