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
  Store,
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
    business
  } = useApp();

  const { user, signOut, isConfigured } = useAuth();

  const storeName = user?.user_metadata?.store_name || business.name;
  const ownerName = user?.user_metadata?.full_name || 'Rajesh Kumar';

  return (
    <header className="sticky top-0 z-20 h-16 matte-glass-primary border-b border-[var(--border-glass)] px-4 sm:px-6 flex items-center justify-between transition-colors duration-200">
      {/* Left: Mobile hamburger & Store details */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-secondary)] transition-colors"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--emerald-soft)] border border-[var(--emerald-border)] flex items-center justify-center text-[var(--emerald-primary)] hidden sm:flex">
            <Store className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-tight flex items-center gap-2">
              <span>{storeName}</span>
              {isConfigured && (
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-[var(--emerald-soft)] text-[var(--emerald-primary)] border border-[var(--emerald-border)] font-mono">
                  Supabase
                </span>
              )}
            </h1>
            <p className="text-xs text-[var(--text-muted)] hidden sm:block">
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
          className="p-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--glass-secondary)] hover:bg-[var(--glass-primary)] border border-[var(--border-glass)] transition-all focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Theme"
        >
          <motion.div
            key={theme}
            initial={{ rotate: -90, scale: 0.7, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 350, damping: 22 }}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--emerald-primary)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--text-primary)]" />
            )}
          </motion.div>
        </button>

        {/* Offline / Online Sync Status */}
        <div className="hidden sm:flex items-center">
          {isOnline ? (
            pendingSyncCount > 0 ? (
              <button
                onClick={syncOfflineData}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-[var(--color-warning)] border border-amber-500/20 text-xs font-medium hover:bg-amber-500/20 transition-colors"
                title="Click to sync offline changes"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{pendingSyncCount} {t.common.pendingSync}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--glass-secondary)] text-[var(--text-secondary)] border border-[var(--border-glass)] text-xs font-mono">
                <Wifi className="w-3.5 h-3.5 text-[var(--emerald-primary)]" />
                <span className="hidden md:inline">{t.common.online}</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-[var(--color-warning)] border border-amber-500/30 text-xs font-semibold">
              <WifiOff className="w-3.5 h-3.5" />
              <span>{t.common.offline}</span>
            </div>
          )}
        </div>

        {/* Multilingual Selector: English, Hindi, Gujarati */}
        <div className="relative flex items-center bg-[var(--glass-secondary)] rounded-full p-0.5 border border-[var(--border-glass)]">
          <div className="pl-2 pr-1 text-[var(--text-muted)]">
            <Globe className="w-3.5 h-3.5" />
          </div>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            className="bg-transparent text-xs font-semibold text-[var(--text-primary)] py-1 pr-2.5 pl-0.5 rounded-full cursor-pointer focus:outline-none"
            aria-label="Select Language"
          >
            <option value="en" className="bg-[var(--bg-main)] text-[var(--text-primary)]">English</option>
            <option value="hi" className="bg-[var(--bg-main)] text-[var(--text-primary)]">हिंदी (Hindi)</option>
            <option value="gu" className="bg-[var(--bg-main)] text-[var(--text-primary)]">ગુજરાતી (Gujarati)</option>
          </select>
        </div>

        {/* User Account / Sign In / Sign Out */}
        {user ? (
          <div className="flex items-center gap-2 pl-1 border-l border-[var(--border-divider)]">
            <div className="w-8 h-8 rounded-full bg-[var(--emerald-primary)] text-white font-bold flex items-center justify-center text-xs font-mono" title={user.email || 'User'}>
              {(user.user_metadata?.full_name || user.email || 'U')[0].toUpperCase()}
            </div>
            <button
              onClick={() => signOut()}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--color-error)] hover:bg-[var(--glass-secondary)] transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--glass-secondary)] hover:bg-[var(--glass-primary)] text-[var(--text-primary)] text-xs font-semibold border border-[var(--border-glass)] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-[var(--emerald-primary)]" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
