'use client';

import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import { repository } from '@/lib/data/repository';
import { STORE_DATA_UPDATED_EVENT } from '@/lib/assistant/executor';

interface TodaySnapshotPanelProps {
  variant?: 'sidebar' | 'strip';
  onQuickQuery?: (phrase: string) => void;
}

interface SnapshotData {
  todaySales: number;
  todayBills: number;
  deltaPct: number | null;
  cashCollected: number;
  pendingUdhaar: number;
  pendingCustomersCount: number;
  lowStockCount: number;
  todayExpenses: number;
  updatedAt: string;
}

function fmtInr(val: number): string {
  return `₹${Math.round(val || 0).toLocaleString('en-IN')}`;
}

function computeSnapshot(): SnapshotData {
  const todayRep = repository.getPeriodReport('today');
  const yestRep = repository.getPeriodReport('yesterday');
  const todayStr = new Date().toISOString().slice(0, 10);

  const cashRepaymentsToday = repository
    .getCustomerTransactions()
    .filter(
      (t) =>
        t.type === 'repayment' &&
        (!t.payment_method || t.payment_method === 'cash') &&
        (t.created_at || '').slice(0, 10) === todayStr
    )
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const pendingCustomersCount = repository.getCustomers().filter((c) => Number(c.balance || 0) > 0).length;

  const deltaPct =
    yestRep.totalSales > 0
      ? Math.round(((todayRep.totalSales - yestRep.totalSales) / yestRep.totalSales) * 100)
      : null;

  return {
    todaySales: todayRep.totalSales,
    todayBills: todayRep.salesCount,
    deltaPct,
    cashCollected: todayRep.cashSales + cashRepaymentsToday,
    pendingUdhaar: todayRep.totalOutstandingUdhaar,
    pendingCustomersCount,
    lowStockCount: todayRep.lowStockProducts.length,
    todayExpenses: todayRep.totalExpenses,
    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export function TodaySnapshotPanel({ variant = 'sidebar', onQuickQuery }: TodaySnapshotPanelProps) {
  const [data, setData] = useState<SnapshotData | null>(null);
  const [pulseUpdate, setPulseUpdate] = useState(false);

  useEffect(() => {
    setData(computeSnapshot());

    const handleStoreUpdate = () => {
      setData(computeSnapshot());
      setPulseUpdate(true);
      setTimeout(() => setPulseUpdate(false), 1200);
    };

    window.addEventListener(STORE_DATA_UPDATED_EVENT, handleStoreUpdate);
    return () => window.removeEventListener(STORE_DATA_UPDATED_EVENT, handleStoreUpdate);
  }, []);

  if (!data) {
    return variant === 'strip' ? (
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-14 w-32 shrink-0 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
        ))}
      </div>
    ) : (
      <div className="space-y-3 p-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
        ))}
      </div>
    );
  }

  if (variant === 'strip') {
    return (
      <div
        className="flex items-center gap-2 overflow-x-auto px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/45 no-scrollbar"
        aria-label="Today's live store snapshot"
      >
        <button
          type="button"
          onClick={() => onQuickQuery?.('Total sales today')}
          className="shrink-0 min-w-[132px] text-left px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-border)] transition-colors cursor-pointer"
        >
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Today Sales</div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">{fmtInr(data.todaySales)}</span>
            {data.deltaPct !== null && (
              <span className={`text-[10px] font-semibold ${data.deltaPct >= 0 ? 'text-[var(--ok-text)]' : 'text-[var(--warn-text)]'}`}>
                {data.deltaPct >= 0 ? '▲' : '▼'}{Math.abs(data.deltaPct)}%
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onQuickQuery?.('Today cash drawer summary')}
          className="shrink-0 min-w-[116px] text-left px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-border)] transition-colors cursor-pointer"
        >
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Cash Galla</div>
          <div className="text-sm font-bold text-[var(--brand-primary)] tabular-nums mt-0.5">{fmtInr(data.cashCollected)}</div>
        </button>

        <button
          type="button"
          onClick={() => onQuickQuery?.('Top 5 pending udhaar customers')}
          className="shrink-0 min-w-[126px] text-left px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--warn-border)] transition-colors cursor-pointer"
        >
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Pending Udhaar</div>
          <div className="text-sm font-bold text-[var(--warn-text)] tabular-nums mt-0.5">{fmtInr(data.pendingUdhaar)}</div>
        </button>

        <button
          type="button"
          onClick={() => onQuickQuery?.('Which items are low on stock?')}
          className="shrink-0 min-w-[110px] text-left px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--error-border)] transition-colors cursor-pointer"
        >
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Low Stock</div>
          <div className="text-sm font-bold text-[var(--error-text)] tabular-nums mt-0.5">{data.lowStockCount} items</div>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Today's Live Snapshot"
      className="hidden lg:flex w-72 shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-subtle)]/35 flex-col"
    >
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${pulseUpdate ? 'bg-[var(--brand-primary)] animate-ping' : 'bg-[var(--ok-text)]'}`} />
            <span>Today Snapshot</span>
          </h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Live updates on every confirmation</p>
        </div>
        <button
          type="button"
          onClick={() => setData(computeSnapshot())}
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          title="Refresh snapshot"
          aria-label="Refresh snapshot"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3.5 space-y-2.5 flex-1 overflow-y-auto">
        {/* Today Sales Card */}
        <button
          type="button"
          onClick={() => onQuickQuery?.('Compare today vs yesterday sales')}
          className={`w-full text-left p-3 rounded-xl border bg-[var(--bg-surface)] transition-all cursor-pointer group ${
            pulseUpdate ? 'border-[var(--brand-primary)] ring-2 ring-[var(--brand-soft)]' : 'border-[var(--border-subtle)] hover:border-[var(--brand-border)]'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>TODAY&apos;S SALES</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[var(--brand-primary)] transition-opacity" />
          </div>
          <div className="text-xl font-bold text-[var(--text-primary)] tabular-nums mt-1">
            {fmtInr(data.todaySales)}
          </div>
          <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px]">
            <span className="text-[var(--text-secondary)]">{data.todayBills} bill(s)</span>
            {data.deltaPct !== null && (
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  data.deltaPct >= 0 ? 'text-[var(--ok-text)]' : 'text-[var(--warn-text)]'
                }`}
              >
                {data.deltaPct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {data.deltaPct >= 0 ? '+' : ''}{data.deltaPct}%
              </span>
            )}
          </div>
        </button>

        {/* Cash in Drawer */}
        <button
          type="button"
          onClick={() => onQuickQuery?.("Today's cash drawer summary")}
          className="w-full text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-border)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
              CASH IN GALLA
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[var(--brand-primary)] transition-opacity" />
          </div>
          <div className="text-lg font-bold text-[var(--brand-primary)] tabular-nums mt-1">
            {fmtInr(data.cashCollected)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Expenses today: {fmtInr(data.todayExpenses)}
          </div>
        </button>

        {/* Pending Udhaar */}
        <button
          type="button"
          onClick={() => onQuickQuery?.('Top 5 pending udhaar customers')}
          className="w-full text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--warn-border)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[var(--warn-text)]" />
              PENDING UDHAAR
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[var(--warn-text)] transition-opacity" />
          </div>
          <div className="text-lg font-bold text-[var(--warn-text)] tabular-nums mt-1">
            {fmtInr(data.pendingUdhaar)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Across {data.pendingCustomersCount} customer(s)
          </div>
        </button>

        {/* Low Stock Alert */}
        <button
          type="button"
          onClick={() => onQuickQuery?.('Which items are low on stock?')}
          className="w-full text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--error-border)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[var(--error-text)]" />
              LOW STOCK ALERTS
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[var(--error-text)] transition-opacity" />
          </div>
          <div className="text-lg font-bold text-[var(--error-text)] tabular-nums mt-1">
            {data.lowStockCount} items
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Tap to view items needing restock
          </div>
        </button>
      </div>

      <div className="px-4 py-2 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] flex items-center justify-between">
        <span>Synced locally</span>
        <span>{data.updatedAt}</span>
      </div>
    </aside>
  );
}
