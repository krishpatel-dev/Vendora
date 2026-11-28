'use client';

import React from 'react';
import { motion } from 'framer-motion';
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
  Sparkles,
  FileSpreadsheet,
  Settings,
  Store
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { t, isOnline, isDemoMode } = useApp();

  const navItems = [
    { name: t.nav.dashboard, href: '/dashboard', icon: LayoutDashboard },
    { name: t.nav.sales, href: '/sales', icon: TrendingUp },
    { name: t.nav.expenses, href: '/expenses', icon: CreditCard },
    { name: t.nav.customers, href: '/customers', icon: Users, badge: 'UDHAAR' },
    { name: t.nav.inventory, href: '/inventory', icon: Package },
    { name: t.nav.invoices, href: '/invoices', icon: ScanLine, badge: 'OCR' },
    { name: t.nav.insights, href: '/insights', icon: Sparkles, badge: 'AI' },
    { name: t.nav.reports, href: '/reports', icon: FileSpreadsheet },
    { name: t.nav.settings, href: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop with Frosted Blur */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-md lg:hidden transition-opacity"
        />
      )}

      {/* Floating Sidebar Container - Matching Reference Image 2 & 3 */}
      <aside
        className={`fixed top-3.5 bottom-3.5 left-3.5 z-40 w-64 xl:w-72 matte-glass-sidebar rounded-[26px] border border-[var(--border-glass)] flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 overflow-hidden shadow-2xl ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-[var(--border-glass)] flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            {/* Emerald Store Icon */}
            <div className="w-9 h-9 rounded-xl bg-[var(--emerald-primary)] flex items-center justify-center text-white shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-[650] text-xl tracking-tight text-[var(--text-primary)]">Vendora</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[var(--emerald-soft)] text-[var(--emerald-primary)] font-mono border border-[var(--emerald-border)]">
                  AI
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] font-medium">Your Business, Smarter Every Day.</p>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3.5 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'text-[var(--emerald-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-secondary)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-[#E8F5E9] dark:bg-[#132A20] border border-[var(--emerald-border)] rounded-xl"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 transition-colors ${
                      isActive ? 'text-[var(--emerald-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                    }`}
                  />
                  <span>{item.name}</span>
                </div>

                {item.badge && (
                  <span
                    className={`relative z-10 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-[var(--emerald-primary)] text-white'
                        : 'bg-[var(--glass-secondary)] text-[var(--text-secondary)] border border-[var(--border-glass)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer / Status / Demo Badge */}
        <div className="p-4 border-t border-[var(--border-glass)] space-y-2">
          {isDemoMode && (
            <div className="p-2.5 rounded-xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--emerald-primary)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--emerald-primary)]" />
                {t.common.demoMode}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">Offline Cache</span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[var(--color-success)]' : 'bg-[var(--color-warning)]'}`} />
              <span>All changes synced</span>
            </span>
            <span className="font-mono text-[10px]">v1.0.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
