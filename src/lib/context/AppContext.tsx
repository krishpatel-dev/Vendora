'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language, Business, Profile } from '@/types/database';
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
  openVoiceAssistantWithPrompt?: (prompt?: string) => void;
  initialPrompt?: string;
  business: Business;
  profile: Profile;
  formatCurrency: (amount: number) => string;
  speakText: (text: string, lang?: Language) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark');
  const [language, setLanguageState] = useState<Language>('en');
  const [isDemoMode, setIsDemoModeState] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isVoiceOpen, setIsVoiceOpen] = useState<boolean>(false);
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Load preferences from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('vendora_theme') as 'dark' | 'light' | null;
      const initialTheme = savedTheme || 'dark';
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

      // Subscribe to offline sync engine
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
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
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

  const speakText = (text: string, lang: Language = language) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (lang === 'hi') {
        utterance.lang = 'hi-IN';
      } else if (lang === 'gu') {
        utterance.lang = 'gu-IN';
      } else {
        utterance.lang = 'en-IN';
      }
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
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
        openVoiceAssistantWithPrompt,
        initialPrompt,
        business: initialDemoBusiness,
        profile: initialDemoProfile,
        formatCurrency,
        speakText,
        showToast,
        toast
      }}
    >
      {children}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all transform animate-in fade-in slide-in-from-bottom-3 ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : toast.type === 'info'
              ? 'bg-blue-50 border-blue-200 text-blue-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="text-xs opacity-70 hover:opacity-100 ml-2"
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
