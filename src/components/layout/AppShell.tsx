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
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0C0E] text-slate-900 dark:text-[#EDEEF0] flex font-sans selection:bg-emerald-700 selection:text-white dark:selection:bg-emerald-600 transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main App Layout */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen min-w-0">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        {/* Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/40 px-4 py-2 text-xs text-emerald-900 dark:text-emerald-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-500 animate-ping"></span>
              <span className="font-semibold">{t.common.demoMode}:</span>
              <span>{t.common.demoNotice}</span>
            </div>
          </div>
        )}

        {/* Dynamic Route Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Unified Floating Voice Assistant Button (Optimized for both Desktop & Mobile) */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.06, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsVoiceOpen(true)}
          className="group relative flex items-center gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 font-semibold text-sm shadow-xl shadow-emerald-950/25 hover:shadow-2xl transition-all duration-200 cursor-pointer overflow-hidden"
          aria-label="Open Voice Assistant"
        >
          {/* Subtle live soundwave glow ring */}
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
          </span>
          <Mic className="w-5 h-5 text-white group-hover:scale-110 transition-transform duration-200" />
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
