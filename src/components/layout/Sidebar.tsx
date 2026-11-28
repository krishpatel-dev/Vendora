'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/lib/context/AppContext';
import {
  LayoutDashboard,
  TrendingUp,
  CreditCard,
  Users,
  Package,
  ScanLine,
  Lightbulb,
  FileSpreadsheet,
  Settings,
  Store,
  Mic,
  X
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { t, isOnline, isDemoMode } = useApp();

  const navItems = [
    { name: t.nav.assistant, href: '/assistant', icon: Mic },
    { name: t.nav.dashboard, href: '/dashboard', icon: LayoutDashboard },
    { name: t.nav.sales, href: '/sales', icon: TrendingUp },
    { name: t.nav.expenses, href: '/expenses', icon: CreditCard },
    { name: t.nav.customers, href: '/customers', icon: Users },
    { name: t.nav.inventory, href: '/inventory', icon: Package },
    { name: t.nav.invoices, href: '/invoices', icon: ScanLine },
    { name: t.nav.insights, href: '/insights', icon: Lightbulb },
    { name: t.nav.reports, href: '/reports', icon: FileSpreadsheet },
    { name: t.nav.settings, href: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Docked Sidebar Rail */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Clean Brand Identity */}
        <div className="h-14 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <Link href="/assistant" onClick={onClose} className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-[var(--brand-primary)] flex items-center justify-center text-white shrink-0">
              <Store className="w-4 h-4 stroke-[2]" />
            </div>
            <div className="leading-tight">
              <span className="font-semibold text-[15px] tracking-tight text-[var(--text-primary)] block">
                Vendora
              </span>
              <span className="text-[11px] text-[var(--text-muted)] block">
                Kirana & Retail Ledger
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Navigation List */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
          {navItems.map(item => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                  isActive
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)] font-medium'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 stroke-[1.75] ${
                    isActive ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Compact Status Footer */}
        <div className="px-4 py-3 border-t border-[var(--border-subtle)] space-y-1.5 text-xs">
          {isDemoMode && (
            <div className="flex items-center justify-between text-[11px] text-[var(--brand-primary)] font-medium">
              <span>Demo dataset active</span>
              <span className="text-[var(--text-muted)] font-normal">Local</span>
            </div>
          )}
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOnline ? 'bg-[var(--ok-text)]' : 'bg-[var(--warn-text)]'
                }`}
              />
              <span>{isOnline ? 'Synced locally' : 'Offline mode'}</span>
            </span>
            <span className="tabular-nums">v1.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
