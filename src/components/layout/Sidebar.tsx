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
    { name: t.nav.customers, href: '/customers', icon: Users, badge: 'Udhaar' },
    { name: t.nav.inventory, href: '/inventory', icon: Package },
    { name: t.nav.invoices, href: '/invoices', icon: ScanLine, badge: 'OCR' },
    { name: t.nav.insights, href: '/insights', icon: Sparkles, badge: 'AI' },
    { name: t.nav.reports, href: '/reports', icon: FileSpreadsheet },
    { name: t.nav.settings, href: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white dark:bg-[#121317] border-r border-slate-200/80 dark:border-white/10 flex flex-col transition-all duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            {/* Darker Emerald Store Icon */}
            <div className="w-9 h-9 rounded-xl bg-emerald-700 dark:bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-900/20 flex-shrink-0 group-hover:scale-105 transition-transform">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-[650] text-xl tracking-tight text-slate-900 dark:text-[#EDEEF0]">Vendora</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-mono border border-emerald-200 dark:border-emerald-800/40">
                  AI
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#8A8F98] font-medium">Your Business, Smarter Every Day.</p>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-colors duration-200 ${
                  isActive
                    ? 'text-emerald-900 dark:text-[#EDEEF0] font-semibold'
                    : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-emerald-50 dark:bg-[#181A1F] border border-emerald-200/80 dark:border-white/10 rounded-xl shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 transition-colors ${
                      isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-[#5A5F68] group-hover:text-slate-600 dark:group-hover:text-[#8A8F98]'
                    }`}
                  />
                  <span>{item.name}</span>
                </div>

                {item.badge && (
                  <span
                    className={`relative z-10 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                        : 'bg-slate-100 dark:bg-[#181A1F] text-slate-500 dark:text-[#8A8F98]'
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
        <div className="p-4 border-t border-slate-100 dark:border-white/10 space-y-2">
          {isDemoMode && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-[#181A1F] border border-emerald-200/70 dark:border-white/10 flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-900 dark:text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-700 dark:bg-emerald-500" />
                {t.common.demoMode}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-[#8A8F98]">Offline Cache</span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-400 dark:text-[#5A5F68] px-1">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {isOnline ? t.common.synced : t.common.offline}
            </span>
            <span className="font-mono text-[10px]">v1.0.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
