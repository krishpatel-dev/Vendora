'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Language } from '@/types/database';
import {
  Settings,
  Store,
  Globe,
  Wifi,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Shield,
  Database,
  Sun,
  Moon
} from 'lucide-react';

export default function SettingsPage() {
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    t,
    isDemoMode,
    setIsDemoMode,
    isOnline,
    pendingSyncCount,
    syncOfflineData,
    business,
    profile,
    showToast
  } = useApp();

  const [businessName, setBusinessName] = useState(business.name);
  const [ownerName, setOwnerName] = useState(profile.full_name);
  const [phone, setPhone] = useState(business.phone || '');
  const [address, setAddress] = useState(business.address || '');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Business profile updated successfully!', 'success');
  };

  const handleResetData = () => {
    if (confirm('Reset demo store data back to original realistic Kirana dataset?')) {
      repository.resetAllData();
      showToast('All data has been reset to original sample dataset', 'info');
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">
          {t.nav.settings}
        </h2>
        <p className="text-sm text-slate-500 dark:text-[#8A8F98]">
          Configure business details, language preference and offline synchronization.
        </p>
      </div>

      {/* Business Profile */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">Store Profile</h3>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Details printed on customer receipts and bills</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-600 dark:text-[#8A8F98] block mb-1">Business Store Name</label>
              <input
                type="text"
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-[#EDEEF0] font-semibold"
              />
            </div>

            <div>
              <label className="font-bold text-slate-600 dark:text-[#8A8F98] block mb-1">Proprietor / Owner Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-[#EDEEF0] font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-600 dark:text-[#8A8F98] block mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-[#EDEEF0]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-600 dark:text-[#8A8F98] block mb-1">Currency</label>
              <input
                type="text"
                disabled
                value="INR (₹) - Indian Rupee"
                className="w-full bg-slate-100 dark:bg-[#181A1F]/50 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-500 dark:text-[#5A5F68] font-medium"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-[#8A8F98] block mb-1">Store Address</label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-[#EDEEF0]"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-700/20 transition-all"
          >
            Update Store Profile
          </button>
        </form>
      </div>

      {/* Language Preference */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">Language Preference</h3>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Assistant speech and user interface language</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'en', label: 'English', desc: 'English & Hinglish Voice Support' },
            { id: 'hi', label: 'हिंदी (Hindi)', desc: 'हिंदी एवं हिंग्लिश वॉयस सहायता' },
            { id: 'gu', label: 'ગુજરાતી (Gujarati)', desc: 'ગુજરાતી અને અંગ્રેજી બોલી સહાય' }
          ].map(opt => (
            <button
              key={opt.id}
              onClick={() => setLanguage(opt.id as Language)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                language === opt.id
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/60 shadow-xs'
                  : 'bg-slate-50 dark:bg-[#181A1F] border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-[#181A1F]/80'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm text-slate-900 dark:text-[#EDEEF0]">{opt.label}</span>
                {language === opt.id && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#8A8F98]">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Appearance & Theme (Dark/Light Mode) */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="w-9 h-9 rounded-xl bg-[#F2D74E]/15 text-[#1A1600] dark:text-[#F2D74E] flex items-center justify-center font-bold">
            {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">Appearance & Theme</h3>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Switch between dark graphite developer instrument and clean daylight mode</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'dark'
                ? 'bg-[#181A1F] border-[#F2D74E] shadow-xs text-[#EDEEF0]'
                : 'bg-slate-50 dark:bg-[#181A1F]/50 border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#8A8F98]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#F2D74E]" />
                <span className="font-bold text-sm">Graphite Dark (Default)</span>
              </div>
              {theme === 'dark' && <CheckCircle2 className="w-4 h-4 text-[#F2D74E]" />}
            </div>
            <p className="text-[11px] text-[#8A8F98]">#0B0C0E dark graphite surfaces with signal-yellow accents</p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'light'
                ? 'bg-amber-50 border-amber-400 shadow-xs text-slate-900'
                : 'bg-slate-50 dark:bg-[#181A1F]/50 border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#8A8F98]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-500" />
                <span className="font-bold text-sm">Retail Daylight</span>
              </div>
              {theme === 'light' && <CheckCircle2 className="w-4 h-4 text-amber-600" />}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#8A8F98]">High-contrast daylight theme for counter POS and bright displays</p>
          </button>
        </div>
      </div>

      {/* Offline Sync & Storage Status */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">Offline Synchronization Engine</h3>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">IndexedDB local-first persistence with idempotency guarantee</p>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-[#181A1F] rounded-2xl border border-slate-100 dark:border-white/10 flex items-center justify-between text-xs text-slate-800 dark:text-[#EDEEF0]">
          <div>
            <p className="font-bold text-slate-800 dark:text-[#EDEEF0]">
              Network Status: {isOnline ? 'Online (Connected)' : 'Offline (Local drafts active)'}
            </p>
            <p className="text-slate-500 dark:text-[#8A8F98]">
              Pending offline operations waiting to sync: <span className="font-bold">{pendingSyncCount}</span>
            </p>
          </div>

          <button
            onClick={syncOfflineData}
            disabled={!isOnline || pendingSyncCount === 0}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl font-bold text-xs shadow-xs"
          >
            Force Sync
          </button>
        </div>
      </div>

      {/* Reset Demo Data */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-4 transition-colors">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">Demo Store Dataset</h3>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">
              Reload initial sample Kirana store dataset (Ramesh, Suresh, Atta, Maggi, Tea).
            </p>
          </div>

          <button
            onClick={handleResetData}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#181A1F] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-400 hover:border-rose-200 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#EDEEF0] font-bold text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
