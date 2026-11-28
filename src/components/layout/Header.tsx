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
  RefreshCw,
  Store,
  LogOut,
  LogIn,
  Sun,
  Moon,
  ChevronDown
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
    business
  } = useApp();

  const { user, signOut, isConfigured } = useAuth();

  const storeName = user?.user_metadata?.store_name || business.name || 'Shree Ganesh General Store & Kirana';
  const ownerName = user?.user_metadata?.full_name || 'Rajesh Kumar';

  return (
    <header className="h-16 matte-glass-primary rounded-2xl border border-[var(--border-glass)] shadow-sm px-4 sm:px-6 flex items-center justify-between transition-colors duration-200 mb-3.5">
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
              {ownerName} • Shop 12
            </p>
          </div>
        </div>
      </div>

      {/* Right Controls: Theme Toggle, Online Status, Language & Auth */}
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
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--glass-secondary)] text-[var(--text-secondary)] border border-[var(--border-glass)] text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-[var(--emerald-primary)] animate-pulse" />
                <span>Online</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-[var(--color-warning)] border border-amber-500/20 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Offline</span>
            </div>
          )}
        </div>

        {/* Language Selector */}
        <div className="relative flex items-center">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--glass-secondary)] border border-[var(--border-glass)] text-xs text-[var(--text-secondary)] font-medium">
            <Globe className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <select
              value={language}
              onChange={e => setLanguage(e.target.value as Language)}
              className="bg-transparent text-xs text-[var(--text-primary)] font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="en" className="dark:bg-[#161B22] dark:text-white">English</option>
              <option value="hi" className="dark:bg-[#161B22] dark:text-white">हिंदी (Hindi)</option>
              <option value="gu" className="dark:bg-[#161B22] dark:text-white">ગુજરાતી (Gujarati)</option>
              <option value="hinglish" className="dark:bg-[#161B22] dark:text-white">Hinglish</option>
            </select>
          </div>
        </div>

        {/* Auth / Sign In Button */}
        {user ? (
          <button
            onClick={() => signOut()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--glass-secondary)] hover:bg-rose-500/10 hover:text-[var(--color-error)] border border-[var(--border-glass)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
            title="Sign out of account"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--glass-secondary)] hover:bg-[var(--glass-primary)] border border-[var(--border-glass)] text-xs font-semibold text-[var(--text-primary)] transition-colors shadow-xs"
          >
            <LogIn className="w-3.5 h-3.5 text-[var(--emerald-primary)]" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
