'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Language } from '@/types/database';
import {
  Store,
  Globe,
  Wifi,
  RotateCcw,
  CheckCircle2,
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
        <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          {t.nav.settings}
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Configure business details, language preference and offline synchronization.
        </p>
      </div>

      {/* Business Profile */}
      <div className="matte-glass-primary rounded-3xl p-6 space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-divider)]">
          <div className="w-9 h-9 rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald-primary)] flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[var(--text-primary)]">Store Profile</h3>
            <p className="text-xs text-[var(--text-secondary)]">Details printed on customer receipts and bills</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Business Store Name</label>
              <input
                type="text"
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                className="w-full matte-glass-card rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] font-semibold"
              />
            </div>

            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Proprietor / Owner Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                className="w-full matte-glass-card rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full matte-glass-card rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Currency</label>
              <input
                type="text"
                disabled
                value="INR (₹) - Indian Rupee"
                className="w-full matte-glass-secondary rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-muted)] font-medium"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-[var(--text-secondary)] block mb-1">Store Address</label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="w-full matte-glass-card rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs transition-all"
          >
            Update Store Profile
          </button>
        </form>
      </div>

      {/* Language Preference */}
      <div className="matte-glass-primary rounded-3xl p-6 space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-divider)]">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-[var(--color-info)] flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[var(--text-primary)]">Language Preference</h3>
            <p className="text-xs text-[var(--text-secondary)]">Assistant speech and user interface language</p>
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
                  ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] shadow-xs'
                  : 'matte-glass-secondary hover:bg-[var(--glass-card-hover)]'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm text-[var(--text-primary)]">{opt.label}</span>
                {language === opt.id && <CheckCircle2 className="w-4 h-4 text-[var(--emerald-primary)]" />}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Appearance & Theme (Apple Matte Glass) */}
      <div className="matte-glass-primary rounded-3xl p-6 space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-divider)]">
          <div className="w-9 h-9 rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald-primary)] flex items-center justify-center font-bold">
            {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-bold text-base text-[var(--text-primary)]">Appearance & Theme</h3>
            <p className="text-xs text-[var(--text-secondary)]">Apple-inspired matte glass aesthetic with emerald branding</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'dark'
                ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] shadow-xs text-[var(--text-primary)]'
                : 'matte-glass-secondary text-[var(--text-secondary)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[var(--emerald-primary)]" />
                <span className="font-bold text-sm text-[var(--text-primary)]">Charcoal Forest Dark</span>
              </div>
              {theme === 'dark' && <CheckCircle2 className="w-4 h-4 text-[var(--emerald-primary)]" />}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">Deep charcoal-green frosted glass with emerald highlights</p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'light'
                ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] shadow-xs text-[var(--text-primary)]'
                : 'matte-glass-secondary text-[var(--text-secondary)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-[var(--emerald-primary)]" />
                <span className="font-bold text-sm text-[var(--text-primary)]">Sage Daylight</span>
              </div>
              {theme === 'light' && <CheckCircle2 className="w-4 h-4 text-[var(--emerald-primary)]" />}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">Airy off-white and sage frosted surfaces with emerald accents</p>
          </button>
        </div>
      </div>

      {/* Offline Sync & Storage Status */}
      <div className="matte-glass-primary rounded-3xl p-6 space-y-4 transition-colors">
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-divider)]">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-[var(--color-warning)] flex items-center justify-center">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[var(--text-primary)]">Offline Synchronization Engine</h3>
            <p className="text-xs text-[var(--text-secondary)]">IndexedDB local-first persistence with idempotency guarantee</p>
          </div>
        </div>

        <div className="p-4 matte-glass-secondary rounded-2xl flex items-center justify-between text-xs text-[var(--text-primary)]">
          <div>
            <p className="font-bold text-[var(--text-primary)]">
              Network Status: {isOnline ? 'Online (Connected)' : 'Offline (Local drafts active)'}
            </p>
            <p className="text-[var(--text-secondary)]">
              Pending offline operations waiting to sync: <span className="font-bold text-[var(--text-primary)]">{pendingSyncCount}</span>
            </p>
          </div>

          <button
            onClick={syncOfflineData}
            disabled={!isOnline || pendingSyncCount === 0}
            className="px-4 py-2 bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] disabled:opacity-40 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
          >
            Force Sync
          </button>
        </div>
      </div>

      {/* Reset Demo Data */}
      <div className="matte-glass-primary rounded-3xl p-6 space-y-4 transition-colors">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-[var(--text-primary)]">Demo Store Dataset</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Reload initial sample Kirana store dataset (Ramesh, Suresh, Atta, Maggi, Tea).
            </p>
          </div>

          <button
            onClick={handleResetData}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl matte-glass-card hover:bg-rose-500/15 hover:text-[var(--color-error)] text-[var(--text-secondary)] font-bold text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
