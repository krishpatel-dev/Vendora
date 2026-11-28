'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/context/AppContext';
import { useAuth } from '@/lib/context/AuthContext';
import { Language } from '@/types/database';
import {
  Menu,
  Globe,
  Wifi,
  WifiOff,
  RefreshCw,
  Sparkles,
  Store,
  User,
  LogOut,
  LogIn,
  Sun,
  Moon
} from 'lucide-react';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export function Header({ onToggleSidebar }: HeaderProps) {
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    isOnline,
    pendingSyncCount,
    syncOfflineData,
    isDemoMode,
    setIsDemoMode,
    business
  } = useApp();

  const { user, signOut, isConfigured } = useAuth();

  const storeName = user?.user_metadata?.store_name || business.name;
  const ownerName = user?.user_metadata?.full_name || 'Rajesh Kumar';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#0B0C0E]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between transition-colors duration-200">
      {/* Left: Mobile hamburger & Store details */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0] hover:bg-slate-100 dark:hover:bg-[#181A1F] transition-colors"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-100/80 dark:bg-[#181A1F] border border-emerald-200 dark:border-white/10 flex items-center justify-center text-emerald-700 dark:text-emerald-400 hidden sm:flex">
            <Store className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#EDEEF0] leading-tight flex items-center gap-2">
              <span>{storeName}</span>
              {isConfigured && (
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 font-mono">
                  Supabase
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98] hidden sm:block">
              {ownerName} • {business.address?.split(',')[0]}
            </p>
          </div>
        </div>
      </div>

      {/* Right Controls: Offline Status, Theme Toggle, Language & Auth */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0] hover:bg-slate-100 dark:hover:bg-[#181A1F] border border-slate-200/60 dark:border-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Theme"
        >
          <motion.div
            key={theme}
            initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 350, damping: 22 }}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-emerald-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </motion.div>
        </button>

        {/* Offline / Online Sync Status */}
        <div className="hidden sm:flex items-center">
          {isOnline ? (
            pendingSyncCount > 0 ? (
              <button
                onClick={syncOfflineData}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-medium hover:bg-amber-100 transition-colors"
                title="Click to sync offline changes"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400" />
                <span>{pendingSyncCount} {t.common.pendingSync}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 dark:bg-[#181A1F] text-slate-600 dark:text-[#8A8F98] border border-slate-200/60 dark:border-white/10 text-xs font-mono">
                <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden md:inline">{t.common.online}</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold">
              <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              <span>{t.common.offline}</span>
            </div>
          )}
        </div>

        {/* Multilingual Selector: English, Hindi, Gujarati */}
        <div className="relative flex items-center bg-slate-100/90 dark:bg-[#181A1F] rounded-full p-0.5 border border-slate-200/60 dark:border-white/10">
          <div className="pl-2 pr-1 text-slate-400 dark:text-[#5A5F68]">
            <Globe className="w-3.5 h-3.5" />
          </div>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            className="bg-transparent text-xs font-semibold text-slate-800 dark:text-[#EDEEF0] py-1 pr-2.5 pl-0.5 rounded-full cursor-pointer focus:outline-none"
            aria-label="Select Language"
          >
            <option value="en" className="dark:bg-[#121317] dark:text-[#EDEEF0]">English</option>
            <option value="hi" className="dark:bg-[#121317] dark:text-[#EDEEF0]">हिंदी (Hindi)</option>
            <option value="gu" className="dark:bg-[#121317] dark:text-[#EDEEF0]">ગુજરાતી (Gujarati)</option>
          </select>
        </div>

        {/* User Account / Sign In / Sign Out */}
        {user ? (
          <div className="flex items-center gap-2 pl-1 border-l border-slate-200 dark:border-white/10">
            <div className="w-8 h-8 rounded-full bg-emerald-700 dark:bg-emerald-600 text-white font-bold flex items-center justify-center text-xs font-mono" title={user.email || 'User'}>
              {(user.user_metadata?.full_name || user.email || 'U')[0].toUpperCase()}
            </div>
            <button
              onClick={() => signOut()}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#181A1F] transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-[#181A1F] hover:bg-slate-200 dark:hover:bg-[#181A1F]/80 text-slate-700 dark:text-[#EDEEF0] text-xs font-semibold border border-slate-200 dark:border-white/10 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
