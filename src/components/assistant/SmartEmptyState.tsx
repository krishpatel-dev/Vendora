'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Users,
  Package,
  Receipt,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface SmartEmptyStateProps {
  onRunCommand: (phrase: string) => void;
}

type CategoryKey = 'sales' | 'udhaar' | 'stock' | 'expenses';

const CATEGORY_TABS: Array<{
  key: CategoryKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  phrases: Array<{ text: string; hint: string }>;
}> = [
  {
    key: 'sales',
    label: 'Sales',
    icon: TrendingUp,
    phrases: [
      { text: 'Aaj 2500 rupaye ki sale hui', hint: 'Record cash sale' },
      { text: 'Total sales in last 7 days', hint: 'Weekly breakdown' },
      { text: 'Compare today vs yesterday sales', hint: 'Daily growth' },
      { text: 'Top 5 selling items', hint: 'Best sellers' },
    ],
  },
  {
    key: 'udhaar',
    label: 'Udhaar',
    icon: Users,
    phrases: [
      { text: 'Ramesh ko 500 rupaye udhaar diye', hint: 'Add credit to khata' },
      { text: 'Ramesh ke 500 rupaye aa gaye', hint: 'Record repayment' },
      { text: 'Top 5 pending udhaar customers', hint: 'Who owes the most?' },
      { text: 'Last 7 din mein kitne logon se udhar baki hai', hint: 'Weekly credit ledger' },
    ],
  },
  {
    key: 'stock',
    label: 'Stock',
    icon: Package,
    phrases: [
      { text: '5 packets Maggi stock add karo', hint: 'Restock inventory' },
      { text: 'Which items are low on stock?', hint: 'Reorder alerts' },
      { text: 'Total stock valuation', hint: 'Shop inventory worth' },
      { text: 'Maggi ka kitna stock baki hai?', hint: 'Single item check' },
    ],
  },
  {
    key: 'expenses',
    label: 'Expenses',
    icon: Receipt,
    phrases: [
      { text: 'Aaj 200 rupaye electricity ka expense hua', hint: 'Log utility bill' },
      { text: 'Aaj ka closing report banao', hint: 'End-of-day summary' },
      { text: 'Aaj kitna profit hua?', hint: 'Net margin check' },
      { text: 'Highest expense category this month', hint: 'Cost breakdown' },
    ],
  },
];

export function SmartEmptyState({ onRunCommand }: SmartEmptyStateProps) {
  const [activeTab, setActiveTab] = useState<CategoryKey>('sales');

  const timeAware = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      return {
        greeting: 'Good morning! Ready for opening?',
        Icon: Sun,
        suggestions: ['Kal ki sale kitni thi?', 'Which items are low on stock?', 'Top 5 pending udhaar customers'],
      };
    }
    if (hour < 17) {
      return {
        greeting: 'Busy afternoon at the counter?',
        Icon: Sunset,
        suggestions: ['Aaj ki cash aur UPI sales alag batao', 'Pichle 7 din me kitna udhar baki hai?', 'Aaj kitna profit hua?'],
      };
    }
    return {
      greeting: 'Evening wrap-up time!',
      Icon: Moon,
      suggestions: ['Aaj ka closing report banao', 'Aaj kitna profit hua?', 'Top 5 pending udhaar customers'],
    };
  }, []);

  const currentCategory = CATEGORY_TABS.find((t) => t.key === activeTab) || CATEGORY_TABS[0];
  const TimeIcon = timeAware.Icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="py-4 sm:py-6 space-y-6 max-w-2xl mx-auto w-full"
    >
      {/* Hero Headline */}
      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-primary)] text-xs font-medium mb-1">
          <TimeIcon className="w-3.5 h-3.5" />
          <span>{timeAware.greeting}</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Your business, just a conversation away.
        </h3>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Speak in Hindi, Gujarati, Hinglish or English — tap any phrase below to run instantly.
        </p>
      </div>

      {/* Time-Aware Suggested Quick Actions */}
      <div className="space-y-2">
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <Sparkles className="w-3 h-3 text-[var(--brand-primary)]" />
          <span>Suggested for right now</span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {timeAware.suggestions.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => onRunCommand(phrase)}
              className="min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-sm font-medium px-3.5 py-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-soft)]/70 hover:bg-[var(--brand-primary)] text-[var(--brand-primary)] hover:text-white transition-all shadow-xs cursor-pointer"
            >
              <span>&ldquo;{phrase}&rdquo;</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-75 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-4 gap-1 sm:gap-1.5" role="tablist" aria-label="Example command categories">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 hidden xs:inline sm:inline" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="tabpanel">
          {currentCategory.phrases.map((item) => (
            <button
              key={item.text}
              type="button"
              onClick={() => onRunCommand(item.text)}
              className="min-h-[48px] text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/45 hover:bg-[var(--brand-soft)]/50 hover:border-[var(--brand-border)] transition-all cursor-pointer group flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] truncate">
                  &ldquo;{item.text}&rdquo;
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{item.hint}</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
