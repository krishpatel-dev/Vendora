'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { WallpaperBackground } from './WallpaperBackground';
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
    <div className="min-h-screen bg-transparent text-[var(--text-primary)] flex font-sans selection:bg-[var(--emerald-primary)] selection:text-white relative overflow-x-hidden transition-colors duration-300 p-3 sm:p-4 lg:p-4">
      {/* Abstract 3D Curved Wallpaper Background (Matching Image 2 & 3) */}
      <WallpaperBackground />

      {/* Floating Sidebar Navigation */}
      <div className="relative z-30">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main App Layout Area */}
      <div className="relative z-10 flex-1 lg:pl-[272px] xl:pl-[304px] flex flex-col min-h-screen min-w-0">
        {/* Floating Top Navigation Header */}
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        {/* Floating Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="matte-glass-secondary rounded-xl sm:rounded-2xl border border-[var(--border-glass)] px-4 py-2.5 mb-4 text-xs text-[var(--text-secondary)] flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--emerald-primary)] animate-pulse" />
              <span className="font-semibold text-[var(--text-primary)]">{t.common.demoMode}:</span>
              <span>{t.common.demoNotice}</span>
            </div>
          </div>
        )}

        {/* Dynamic Route Content */}
        <main className="flex-1 w-full pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Unified Floating Voice Assistant Button (Matching Reference Image 2 & 3 Bottom-Right Pill) */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setIsVoiceOpen(true)}
          className="group relative flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-[#057A55]/70 hover:bg-[#057A55]/85 dark:bg-[#057A55]/70 dark:hover:bg-[#057A55]/85 text-white font-semibold text-sm backdrop-blur-2xl border border-white/35 dark:border-emerald-300/35 shadow-[0_8px_32px_rgba(5,122,85,0.35)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.65)] transition-all duration-200 cursor-pointer overflow-hidden"
          aria-label="Open Voice Assistant"
        >
          {/* Subtle live soundwave pulse */}
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
          </span>
          <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:scale-110 transition-transform duration-200" />
          <span className="font-semibold tracking-wide">Voice Assistant</span>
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
