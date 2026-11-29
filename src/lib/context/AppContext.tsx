'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language, Business, Profile } from '@/types/database';
import { VoiceActivityItem } from '@/types/assistant';
import { translations } from '@/lib/i18n/translations';
import { initialDemoBusiness, initialDemoProfile } from '@/lib/data/mockData';
import { syncEngine } from '@/lib/offline/sync';

interface AppContextType {
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: typeof translations.en;
  isDemoMode: boolean;
  setIsDemoMode: (val: boolean) => void;
  isOnline: boolean;
  pendingSyncCount: number;
  syncOfflineData: () => Promise<void>;
  isVoiceOpen: boolean;
  setIsVoiceOpen: (val: boolean) => void;
  isVoiceListening: boolean;
  setIsVoiceListening: (val: boolean) => void;
  openVoiceAssistantWithPrompt?: (prompt?: string) => void;
  initialPrompt?: string;
  clearInitialPrompt: () => void;
  voiceHistory: VoiceActivityItem[];
  logVoiceActivity: (item: VoiceActivityItem) => void;
  clearVoiceHistory: () => void;
  business: Business;
  profile: Profile;
  formatCurrency: (amount: number) => string;
  speakText: (text: string, lang?: Language) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
}

const VOICE_HISTORY_KEY = 'vendora_voice_history';

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<'dark' | 'light'>('light');
  const [language, setLanguageState] = useState<Language>('en');
  const [isDemoMode, setIsDemoModeState] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isVoiceOpen, setIsVoiceOpen] = useState<boolean>(false);
  const [isVoiceListening, setIsVoiceListening] = useState<boolean>(false);
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined);
  const [voiceHistory, setVoiceHistory] = useState<VoiceActivityItem[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Load preferences and persisted voice history on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('vendora_theme') as 'dark' | 'light' | null;
      const initialTheme = savedTheme || 'light';
      setThemeState(initialTheme);
      document.documentElement.classList.toggle('dark', initialTheme === 'dark');

      const savedLang = localStorage.getItem('vendora_lang') as Language;
      if (savedLang && ['en', 'hi', 'gu'].includes(savedLang)) {
        setLanguageState(savedLang);
      }

      const savedDemo = localStorage.getItem('vendora_demo_mode');
      if (savedDemo !== null) {
        setIsDemoModeState(savedDemo === 'true');
      }

      try {
        const savedHistory = localStorage.getItem(VOICE_HISTORY_KEY);
        if (savedHistory) {
          const parsed = JSON.parse(savedHistory);
          if (Array.isArray(parsed)) {
            setVoiceHistory(parsed.slice(0, 20));
          }
        }
      } catch {
        // ignore storage parse error
      }

      const unsubscribe = syncEngine.subscribe((online, pendingCount) => {
        setIsOnline(online);
        setPendingSyncCount(pendingCount);
      });

      return () => unsubscribe();
    }
  }, []);

  const setTheme = (newTheme: 'dark' | 'light') => {
    setThemeState(newTheme);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vendora_theme', newTheme);
      document.documentElement.classList.toggle('dark', newTheme === 'dark');
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vendora_lang', lang);
    }
  };

  const setIsDemoMode = (val: boolean) => {
    setIsDemoModeState(val);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vendora_demo_mode', String(val));
    }
  };

  const syncOfflineData = async () => {
    const res = await syncEngine.syncPendingOperations();
    showToast(`Synced ${res.synced} operations (${res.failed} pending)`, res.failed > 0 ? 'info' : 'success');
  };

  const openVoiceAssistantWithPrompt = (prompt?: string) => {
    setInitialPrompt(prompt);
    setIsVoiceOpen(true);
  };

  const clearInitialPrompt = () => {
    setInitialPrompt(undefined);
  };

  const logVoiceActivity = (item: VoiceActivityItem) => {
    setVoiceHistory(prev => {
      const idx = prev.findIndex(existing => existing.id === item.id);
      const next =
        idx >= 0
          ? prev.map(existing => (existing.id === item.id ? item : existing))
          : [item, ...prev].slice(0, 20);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(VOICE_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
  };

  const clearVoiceHistory = () => {
    setVoiceHistory([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(VOICE_HISTORY_KEY);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const [isSpeaking, setIsSpeaking] = useState(false);

  const stopSpeaking = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } catch {
      // ignore
    }
  };

  const speakText = (text: string, lang: Language = language) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'hi' ? 'hi-IN' : lang === 'gu' ? 'gu-IN' : 'en-IN';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  const t = translations[language] || translations.en;

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        language,
        setLanguage,
        t,
        isDemoMode,
        setIsDemoMode,
        isOnline,
        pendingSyncCount,
        syncOfflineData,
        isVoiceOpen,
        setIsVoiceOpen,
        isVoiceListening,
        setIsVoiceListening,
        openVoiceAssistantWithPrompt,
        initialPrompt,
        clearInitialPrompt,
        voiceHistory,
        logVoiceActivity,
        clearVoiceHistory,
        business: initialDemoBusiness,
        profile: initialDemoProfile,
        formatCurrency,
        speakText,
        stopSpeaking,
        isSpeaking,
        showToast,
        toast
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-16 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-5 sm:bottom-16 md:right-6 md:bottom-20 z-50 flex items-center gap-3 px-4 py-2.5 rounded-lg shadow-lg border text-xs font-medium transition-all ${
            toast.type === 'error'
              ? 'bg-[var(--error-bg)] border-[var(--error-border)] text-[var(--error-text)]'
              : toast.type === 'info'
              ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
              : 'bg-[var(--ok-bg)] border-[var(--ok-border)] text-[var(--ok-text)]'
          }`}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="text-xs opacity-70 hover:opacity-100 ml-1 px-1"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
