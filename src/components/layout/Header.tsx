'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context/AppContext';
import { useAuth } from '@/lib/context/AuthContext';
import { Language } from '@/types/database';
import {
  Menu,
  Globe,
  RefreshCw,
  LogOut,
  LogIn,
  Sun,
  Moon
} from 'lucide-react';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export function Header({ onToggleSidebar }: HeaderProps) {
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
    <header className="sticky top-0 z-20 h-14 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Hamburger & Store Info */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {storeName}
            </h1>
            {isConfigured && (
              <span className="hidden md:inline-block text-[10px] uppercase font-medium px-1.5 py-0.5 rounded bg-[var(--brand-soft)] text-[var(--brand-primary)] border border-[var(--brand-border)]">
                Connected
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] hidden sm:block truncate">
            {ownerName} • Shop 12
          </p>
        </div>
      </div>

      {/* Right: Sync Status, Language, Theme, Auth */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Connection / Sync indicator */}
        <div className="hidden sm:flex items-center">
          {isOnline ? (
            pendingSyncCount > 0 ? (
              <button
                type="button"
                onClick={syncOfflineData}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[var(--warn-bg)] text-[var(--warn-text)] border border-[var(--warn-border)] text-xs font-medium hover:opacity-90 transition-opacity"
                title="Click to sync offline changes"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{pendingSyncCount} {t.common.pendingSync}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok-text)]" />
                <span>Online</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[var(--warn-bg)] text-[var(--warn-text)] border border-[var(--warn-border)] text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--warn-text)]" />
              <span>Offline</span>
            </div>
          )}
        </div>

        {/* Language Selector */}
        <label className="relative flex items-center h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors">
          <Globe className="w-3.5 h-3.5 text-[var(--text-muted)] mr-1.5 shrink-0" />
          <span className="sr-only">Select Language</span>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            className="bg-transparent text-xs text-[var(--text-primary)] font-medium focus:outline-none cursor-pointer pr-1"
            aria-label="Language selector"
          >
            <option value="en" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">English</option>
            <option value="hi" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">हिंदी</option>
            <option value="gu" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">ગુજરાતી</option>
          </select>
        </label>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[var(--warn-text)]" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--text-secondary)]" />
          )}
        </button>

        {/* Auth Button */}
        {user ? (
          <button
            type="button"
            onClick={() => signOut()}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--error-bg)] hover:text-[var(--error-text)] hover:border-[var(--error-border)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
