'use client';

import React, { useState } from 'react';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Language } from '@/types/database';
import {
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
    if (!businessName.trim() || !ownerName.trim()) {
      showToast('Business name and owner name are required', 'error');
      return;
    }
    showToast('Store profile updated successfully!', 'success');
  };

  const handleResetData = () => {
    if (confirm('Reset demo store data back to the initial Kirana dataset?')) {
      repository.resetAllData();
      showToast('Demo data restored to initial sample dataset', 'info');
      setTimeout(() => {
        window.location.reload();
      }, 450);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <PageHeader
        title={t.nav.settings}
        subtitle="Manage your store profile, regional language, appearance, and offline sync preferences"
      />

      {/* Section 1: Store Profile */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-[var(--border-subtle)]">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Store Profile</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Printed on customer receipts and daily closing tally sheets
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Business Store Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Proprietor / Owner Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Default Currency
              </label>
              <input
                type="text"
                disabled
                value="INR (₹) — Indian Rupee"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Store Address
            </label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit">Update Store Profile</Button>
          </div>
        </form>
      </Surface>

      {/* Section 2: Language & Voice Preference */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-[var(--border-subtle)]">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Language & Voice Preference
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Controls interface labels and speech recognition / spoken response language
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'en', label: 'English', desc: 'English & Hinglish commands' },
            { id: 'hi', label: 'हिंदी (Hindi)', desc: 'हिंदी और हिंग्लिश सहायता' },
            { id: 'gu', label: 'ગુજરાતી (Gujarati)', desc: 'ગુજરાતી અને અંગ્રેજી સહાય' }
          ].map(opt => {
            const selected = language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setLanguage(opt.id as Language);
                  showToast(`Language changed to ${opt.label}`, 'success');
                }}
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  selected
                    ? 'bg-[var(--brand-soft)] border-[var(--brand-border)]'
                    : 'bg-[var(--bg-subtle)]/50 border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm text-[var(--text-primary)]">{opt.label}</span>
                  {selected && <CheckCircle2 className="w-4 h-4 text-[var(--brand-primary)]" />}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </Surface>

      {/* Section 3: Appearance */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-[var(--border-subtle)]">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Appearance</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Choose light paper mode for daytime counter use or dark charcoal mode for low-light counters
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-3.5 rounded-lg border text-left transition-colors ${
              theme === 'light'
                ? 'bg-[var(--brand-soft)] border-[var(--brand-border)]'
                : 'bg-[var(--bg-subtle)]/50 border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-[var(--brand-primary)]" />
                <span className="font-medium text-sm text-[var(--text-primary)]">
                  Warm Daylight
                </span>
              </div>
              {theme === 'light' && <CheckCircle2 className="w-4 h-4 text-[var(--brand-primary)]" />}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Clean warm paper surfaces with high daytime readability
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-3.5 rounded-lg border text-left transition-colors ${
              theme === 'dark'
                ? 'bg-[var(--brand-soft)] border-[var(--brand-border)]'
                : 'bg-[var(--bg-subtle)]/50 border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[var(--brand-primary)]" />
                <span className="font-medium text-sm text-[var(--text-primary)]">
                  Warm Charcoal Dark
                </span>
              </div>
              {theme === 'dark' && <CheckCircle2 className="w-4 h-4 text-[var(--brand-primary)]" />}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Low-glare charcoal theme for evening closing and low light
            </p>
          </button>
        </div>
      </Surface>

      {/* Section 4: Offline Sync & Demo Dataset */}
      <Surface className="divide-y divide-[var(--border-subtle)]">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Offline Synchronization
              </h3>
              <Badge tone={isOnline ? 'success' : 'warning'}>
                {isOnline ? 'Online' : 'Offline Draft Mode'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Transactions save locally in IndexedDB first and sync when online. Pending operations:{' '}
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {pendingSyncCount}
              </span>
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={syncOfflineData}
            disabled={!isOnline || pendingSyncCount === 0}
          >
            Force Sync Now
          </Button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Reset Demo Dataset
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Restore the initial Kirana store dataset across customers, products, bills, and expenses.
            </p>
          </div>

          <Button variant="secondary" size="sm" onClick={handleResetData}>
            <RotateCcw className="w-3.5 h-3.5 text-[var(--error-text)]" />
            <span>Reset Data</span>
          </Button>
        </div>
      </Surface>
    </div>
  );
}
