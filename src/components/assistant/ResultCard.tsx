'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Volume2,
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  AlertTriangle,
  Receipt,
  CheckCircle2,
  ExternalLink,
  Calendar,
  ChevronDown,
  Sparkles,
  IndianRupee,
  Clock,
} from 'lucide-react';
import { Button, Badge } from '@/components/ui/Primitives';
import { CommandCardItem } from '@/lib/assistant/useVoiceAssistant';
import { PeriodReportSummary, repository } from '@/lib/data/repository';
import { Customer, Product } from '@/types/database';

interface ResultCardProps {
  item: CommandCardItem;
  onReplaySpeech: (text: string) => void;
  onRunQuery: (phrase: string) => void;
}

function fmtInr(val: number): string {
  return `₹${Math.round(val || 0).toLocaleString('en-IN')}`;
}

function fmtShortDate(iso?: string | null): string {
  if (!iso) return 'No record';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function getLangBadgeLabel(lang: string): string {
  if (lang === 'hi') return 'HI';
  if (lang === 'gu') return 'GU';
  if (lang === 'hinglish') return 'HINGLISH';
  return 'EN';
}

function getPeriodChipText(period?: string | null, date?: string | null): string {
  if (date) return date;
  switch (period) {
    case 'yesterday':
      return 'Yesterday';
    case 'last_7d':
      return 'Last 7 days';
    case 'last_30d':
      return 'Last 30 days';
    case 'month':
      return 'This month';
    case 'year':
      return 'This year';
    case 'multi_year':
      return 'Out of range';
    case 'all':
      return 'All time';
    default:
      return 'Today';
  }
}

const TOPIC_MAP: Record<string, string> = {
  READ_SALES: 'Sales',
  READ_UDHAAR: 'Udhaar',
  READ_STOCK: 'Inventory',
  READ_EXPENSES: 'Expenses',
  READ_REPORT: 'Report',
  CREATE_SALE: 'Sale Saved',
  CREATE_CREDIT: 'Udhaar Added',
  CREATE_REPAYMENT: 'Repayment',
  ADD_STOCK: 'Stock Added',
  REDUCE_STOCK: 'Stock Reduced',
  CREATE_EXPENSE: 'Expense Saved',
  SEND_REMINDER: 'Reminder',
};

const PERIOD_SWITCH_OPTIONS = [
  { label: 'Today', querySuffix: 'today' },
  { label: 'Yesterday', querySuffix: 'yesterday' },
  { label: 'Last 7 days', querySuffix: 'in last 7 days' },
  { label: 'Last 30 days', querySuffix: 'in last 30 days' },
];

/**
 * Lightweight 7-day SVG sparkline computed from local repository sales.
 */
function DailySalesSparkline() {
  const points = useMemo(() => {
    const sales = repository.getSales();
    const days: { label: string; total: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayTotal = sales
        .filter((s) => (s.created_at || '').slice(0, 10) === ymd)
        .reduce((sum, s) => sum + Number(s.total_amount || 0), 0);
      days.push({ label: d.toLocaleDateString('en-IN', { weekday: 'short' }), total: dayTotal });
    }
    return days;
  }, []);

  const maxVal = Math.max(...points.map((p) => p.total), 1);
  const minVal = Math.min(...points.map((p) => p.total));
  const span = Math.max(maxVal - minVal, 1);
  const w = 136;
  const h = 38;
  const padY = 4;

  const coords = points.map((p, idx) => {
    const x = (idx / Math.max(points.length - 1, 1)) * w;
    const y = h - padY - ((p.total - minVal) / span) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const polylinePts = coords.join(' ');
  const areaPts = `0,${h} ${polylinePts} ${w},${h}`;

  return (
    <div className="flex flex-col items-end shrink-0" title="7-day daily sales trend">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
        <defs>
          <linearGradient id="vendoraSparkFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <polygon points={areaPts} fill="url(#vendoraSparkFill)" />
        <polyline
          fill="none"
          stroke="var(--brand-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePts}
        />
      </svg>
      <span className="text-[10px] text-[var(--text-muted)] mt-0.5">7-day trend</span>
    </div>
  );
}

function getContextualFollowUps(item: CommandCardItem): string[] {
  const { command } = item;
  const focus = command.entities.query_focus;

  if (command.action === 'READ_SALES' || command.action === 'READ_REPORT') {
    if (focus === 'comparison') {
      return ['Top 5 selling items', 'Aaj ki cash aur UPI sales alag batao', 'Aaj kitna profit hua?'];
    }
    if (focus === 'top_selling') {
      return ['Compare today vs yesterday sales', 'Which items are low on stock?', 'Total sales in last 7 days'];
    }
    return ['Compare with last week', 'Top 5 items', 'Who owes the most?'];
  }

  if (command.action === 'READ_UDHAAR' || command.action === 'CREATE_CREDIT' || command.action === 'CREATE_REPAYMENT') {
    if (focus === 'top_debtors' || focus === 'highest_debtor') {
      return ['Who paid in last 7 days?', 'Pichle 7 din me kitna udhar baki hai?', "Today's cash drawer"];
    }
    return ['Top 5 pending udhaar customers', 'Who paid in last 7 days?', 'Total sales today'];
  }

  if (command.action === 'READ_STOCK' || command.action === 'ADD_STOCK' || command.action === 'REDUCE_STOCK') {
    return ['Which items are low on stock?', 'Total stock valuation', 'Top 5 selling items'];
  }

  if (command.action === 'READ_EXPENSES' || command.action === 'CREATE_EXPENSE') {
    return ['Highest expense category', 'Aaj ka closing report banao', 'Compare today vs yesterday sales'];
  }

  return ['Total sales today', 'Who owes the most?', 'Low stock items'];
}

export function ResultCard({ item, onReplaySpeech, onRunQuery }: ResultCardProps) {
  const { command, executionResult } = item;
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const followUps = useMemo(() => getContextualFollowUps(item), [item]);

  if (!executionResult) return null;

  const data = executionResult.data as Record<string, unknown> | unknown[] | null | undefined;
  const e = command.entities;
  const topic = TOPIC_MAP[command.action] || 'Store Update';
  const periodLabel = getPeriodChipText(e.period, e.date);
  const langTag = getLangBadgeLabel(command.detected_language);
  const canSwitchPeriod = ['READ_SALES', 'READ_UDHAAR', 'READ_EXPENSES', 'READ_REPORT'].includes(command.action);

  const handleSwitchPeriod = (suffix: string) => {
    setPeriodMenuOpen(false);
    const baseTopic =
      command.action === 'READ_UDHAAR'
        ? 'Total udhaar summary'
        : command.action === 'READ_EXPENSES'
        ? 'Total expenses'
        : command.action === 'READ_REPORT'
        ? 'Business profit report'
        : 'Total sales';
    onRunQuery(`${baseTopic} ${suffix}`);
  };

  // Detect data shapes cleanly
  const isHorizonExceeded =
    Boolean(data && typeof data === 'object' && !Array.isArray(data) && (data as { exceedsHorizon?: boolean }).exceedsHorizon);

  const isPeriodReport =
    Boolean(
      data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        'totalSales' in data &&
        'cashSales' in data &&
        (command.action === 'READ_SALES' || command.action === 'READ_REPORT')
    );

  const isComparisonObj =
    Boolean(data && typeof data === 'object' && !Array.isArray(data) && 'todayRep' in data && 'yestRep' in data);

  const isSingleCustomer =
    Boolean(
      data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        'balance' in data &&
        'total_credit' in data &&
        command.action === 'READ_UDHAAR'
    );

  const isSingleProduct =
    Boolean(
      data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        'current_stock' in data &&
        'low_stock_threshold' in data &&
        (command.action === 'READ_STOCK' || command.action === 'ADD_STOCK' || command.action === 'REDUCE_STOCK' || command.action === 'UPDATE_PRODUCT')
    );

  const isProductList =
    Array.isArray(data) &&
    command.action === 'READ_STOCK' &&
    data.length > 0 &&
    typeof data[0] === 'object' &&
    data[0] !== null &&
    'current_stock' in data[0];

  const isCustomerDebtorList =
    Array.isArray(data) &&
    command.action === 'READ_UDHAAR' &&
    data.length > 0 &&
    typeof data[0] === 'object' &&
    data[0] !== null &&
    ('balance' in data[0] || 'taken' in data[0]);

  const isUdhaarPeriodSummary =
    Boolean(
      data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        'totalOutstandingUdhaar' in data &&
        command.action === 'READ_UDHAAR'
    );

  // Build Sales card metrics if applicable
  const renderSalesCardBody = () => {
    const report = isComparisonObj
      ? ((data as unknown as { todayRep: PeriodReportSummary }).todayRep)
      : (data as unknown as PeriodReportSummary);
    const yestReport = isComparisonObj
      ? ((data as unknown as { yestRep: PeriodReportSummary }).yestRep)
      : repository.getPeriodReport('yesterday');

    const total = Number(report.totalSales || 0);
    const cash = Number(report.cashSales || 0);
    const upi = Number(report.upiSales || 0);
    const credit = Number(report.creditSales || 0);
    const sumModes = Math.max(cash + upi + credit, 1);

    const cashPct = Math.round((cash / sumModes) * 100);
    const upiPct = Math.round((upi / sumModes) * 100);
    const creditPct = Math.max(0, 100 - cashPct - upiPct);

    // Delta vs yesterday when viewing today or comparison
    let deltaPct: number | null = null;
    if (isComparisonObj) {
      deltaPct = (data as { pct: number | null }).pct;
    } else if ((!e.period || e.period === 'today') && yestReport.totalSales > 0) {
      deltaPct = Math.round(((total - yestReport.totalSales) / yestReport.totalSales) * 100);
    }

    const isReportMode = command.action === 'READ_REPORT';

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {isReportMode ? 'Revenue & Net Profit' : `Total Sales (${periodLabel})`}
            </div>
            <div className="flex items-baseline gap-2.5 flex-wrap mt-0.5">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {fmtInr(isReportMode && e.query_focus === 'profit' ? report.estimatedProfit : total)}
              </span>

              {deltaPct !== null && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border tabular-nums ${
                    deltaPct >= 0
                      ? 'bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]'
                      : 'bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]'
                  }`}
                >
                  {deltaPct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {deltaPct >= 0 ? '▲' : '▼'} {Math.abs(deltaPct)}% vs yesterday
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 font-medium">
                <Receipt className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                {report.salesCount} bill{report.salesCount === 1 ? '' : 's'}
              </span>
              {report.salesCount > 0 && (
                <span>• Avg {fmtInr(total / report.salesCount)}/bill</span>
              )}
              {isReportMode && (
                <span>• Expenses: {fmtInr(report.totalExpenses)}</span>
              )}
            </div>
          </div>

          <DailySalesSparkline />
        </div>

        {/* Payment Method Stacked Bar + Zero-Blue Legend */}
        <div className="space-y-1.5 pt-1">
          <div className="w-full h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
            {cashPct > 0 && (
              <div
                style={{ width: `${cashPct}%` }}
                className="h-full bg-[var(--brand-primary)] transition-all duration-300"
                title={`Cash: ${fmtInr(cash)}`}
              />
            )}
            {upiPct > 0 && (
              <div
                style={{ width: `${upiPct}%` }}
                className="h-full bg-[#4A4840] dark:bg-[#A8A498] transition-all duration-300"
                title={`UPI: ${fmtInr(upi)}`}
              />
            )}
            {creditPct > 0 && (
              <div
                style={{ width: `${creditPct}%` }}
                className="h-full bg-[var(--warn-text)] transition-all duration-300"
                title={`Credit: ${fmtInr(credit)}`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--brand-primary)]" />
              <span>Cash: <strong className="text-[var(--text-primary)]">{fmtInr(cash)}</strong> ({cashPct}%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#4A4840] dark:bg-[#A8A498]" />
              <span>UPI: <strong className="text-[var(--text-primary)]">{fmtInr(upi)}</strong> ({upiPct}%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--warn-text)]" />
              <span>Credit: <strong className="text-[var(--text-primary)]">{fmtInr(credit)}</strong> ({creditPct}%)</span>
            </span>
          </div>
        </div>
      </div>
    );
  };

  // Single Customer Udhaar Card
  const renderSingleCustomerCard = () => {
    const cust = data as unknown as Customer;
    const txs = repository.getCustomerTransactions(cust.id);
    const lastRepay = txs.find((t) => t.type === 'repayment');
    const bal = Number(cust.balance || 0);

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[var(--brand-soft)] border border-[var(--brand-border)] flex items-center justify-center text-[var(--brand-primary)] font-bold text-sm shrink-0">
              {cust.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h4 className="text-base font-semibold text-[var(--text-primary)]">{cust.name}</h4>
              <p className="text-xs text-[var(--text-muted)]">{cust.phone || 'No phone saved'}</p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-medium">Amount Owed</div>
            <div className={`text-2xl font-bold tabular-nums ${bal > 0 ? 'text-[var(--warn-text)]' : 'text-[var(--ok-text)]'}`}>
              {fmtInr(bal)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
          <div className="p-2 rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)]">
            <span className="block text-[10px] text-[var(--text-muted)] uppercase">Total Credit</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">{fmtInr(cust.total_credit || 0)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)]">
            <span className="block text-[10px] text-[var(--text-muted)] uppercase">Total Paid</span>
            <span className="font-semibold text-[var(--ok-text)] tabular-nums">{fmtInr(cust.total_paid || 0)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)]">
            <span className="block text-[10px] text-[var(--text-muted)] uppercase">Last Payment</span>
            <span className="font-semibold text-[var(--text-primary)] truncate block">
              {lastRepay ? fmtShortDate(lastRepay.created_at) : 'None yet'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  // Multi-Customer Debtors / Credit Takers List Card
  const renderDebtorListCard = () => {
    const list = data as Array<Record<string, unknown>>;
    return (
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Users className="w-4 h-4 text-[var(--brand-primary)]" />
          <span>Customer Ledger Breakdown ({list.length})</span>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
          {list.slice(0, 6).map((c, idx) => {
            const name = String(c.name || 'Customer');
            const bal = Number(c.balance ?? c.currentBalance ?? 0);
            const taken = c.taken !== undefined ? Number(c.taken) : null;
            return (
              <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center justify-center text-[10px] font-semibold shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--text-primary)] truncate">{name}</div>
                    {taken !== null && (
                      <div className="text-[10px] text-[var(--text-muted)]">Taken in period: {fmtInr(taken)}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-semibold tabular-nums ${bal > 0 ? 'text-[var(--warn-text)]' : 'text-[var(--ok-text)]'}`}>
                    {fmtInr(bal)}
                  </span>
                  {bal > 0 && (
                    <button
                      type="button"
                      onClick={() => onRunQuery(`${name} paid ${bal} back`)}
                      className="text-[10px] px-2 py-1 rounded border border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors cursor-pointer"
                    >
                      Settle
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Single Product Stock Card
  const renderSingleProductCard = () => {
    const prod = data as unknown as Product;
    const stock = Number(prod.current_stock || 0);
    const threshold = Math.max(Number(prod.low_stock_threshold || 5), 1);
    const isOut = stock <= 0;
    const isLow = stock <= threshold;
    const maxBar = Math.max(threshold * 4, stock, 10);
    const fillPct = Math.min(100, Math.round((stock / maxBar) * 100));

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
              <Package className={`w-5 h-5 ${isLow ? 'text-[var(--warn-text)]' : 'text-[var(--brand-primary)]'}`} />
            </div>
            <div>
              <h4 className="text-base font-semibold text-[var(--text-primary)]">{prod.name}</h4>
              <p className="text-xs text-[var(--text-muted)]">{prod.category} • MRP {fmtInr(prod.selling_price)}</p>
            </div>
          </div>

          <Badge tone={isOut ? 'error' : isLow ? 'warning' : 'success'}>
            {isOut ? 'Out of Stock' : isLow ? 'Low Stock Warning' : 'In Stock'}
          </Badge>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">
              Current Stock: <strong className="text-[var(--text-primary)]">{stock} {prod.unit}</strong>
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">Alert ≤ {threshold} {prod.unit}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              style={{ width: `${fillPct}%` }}
              className={`h-full rounded-full transition-all duration-300 ${
                isOut ? 'bg-[var(--error-text)]' : isLow ? 'bg-[var(--warn-text)]' : 'bg-[var(--brand-primary)]'
              }`}
            />
          </div>
        </div>
      </div>
    );
  };

  // Multi-Product Stock List Card
  const renderProductListCard = () => {
    const prods = data as Product[];
    return (
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Package className="w-4 h-4 text-[var(--warn-text)]" />
          <span>Inventory Items ({prods.length})</span>
        </div>
        <div className="space-y-2">
          {prods.slice(0, 6).map((p) => {
            const stock = Number(p.current_stock || 0);
            const thresh = Math.max(Number(p.low_stock_threshold || 5), 1);
            const pct = Math.min(100, Math.round((stock / Math.max(thresh * 3, 1)) * 100));
            return (
              <div key={p.id} className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)] truncate">{p.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`font-semibold tabular-nums ${stock <= thresh ? 'text-[var(--error-text)]' : 'text-[var(--brand-primary)]'}`}>
                      {stock} {p.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRunQuery(`Add 10 ${p.unit} ${p.name}`)}
                      className="text-[10px] px-2 py-0.5 rounded border border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors cursor-pointer"
                    >
                      + Restock
                    </button>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, pct)}%` }}
                    className={`h-full rounded-full ${stock <= 0 ? 'bg-[var(--error-text)]' : stock <= thresh ? 'bg-[var(--warn-text)]' : 'bg-[var(--brand-primary)]'}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Udhaar Totals Hero Card
  const renderUdhaarSummaryCard = () => {
    const report = data as unknown as PeriodReportSummary;
    return (
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Pending Store Udhaar
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[var(--warn-text)] tabular-nums mt-0.5">
            {fmtInr(report.totalOutstandingUdhaar)}
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
            <span className="block text-[10px] text-[var(--text-muted)]">Given ({periodLabel})</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">{fmtInr(report.creditGivenInPeriod)}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[var(--ok-bg)] border border-[var(--ok-border)]">
            <span className="block text-[10px] text-[var(--ok-text)]">Collected</span>
            <span className="font-semibold text-[var(--ok-text)] tabular-nums">{fmtInr(report.creditCollectedInPeriod)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-2"
    >
      <div
        className={`rounded-xl border p-4 shadow-sm space-y-3 ${
          isHorizonExceeded
            ? 'border-[var(--warn-border)] bg-[var(--warn-bg)]/50'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
        }`}
      >
        {/* Top Metadata Row: Interpretation Chip + Language Tag + Inline Audio Replay */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap relative">
            {/* Interpretation Chip (tappable to adjust timeframe on queries) */}
            <button
              type="button"
              onClick={() => canSwitchPeriod && setPeriodMenuOpen(!periodMenuOpen)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                canSwitchPeriod
                  ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)] border-[var(--brand-border)] hover:bg-[var(--brand-primary)] hover:text-white cursor-pointer'
                  : 'bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)] cursor-default'
              }`}
              title={canSwitchPeriod ? 'Tap to change time period' : undefined}
            >
              {isHorizonExceeded ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
              <span>
                {topic} · {periodLabel}
              </span>
              {canSwitchPeriod && <ChevronDown className="w-3 h-3 opacity-80" />}
            </button>

            <Badge tone="neutral">{langTag}</Badge>

            {/* Period switcher popover */}
            {periodMenuOpen && (
              <div className="absolute left-0 top-8 z-20 w-40 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg p-1.5 space-y-1">
                {PERIOD_SWITCH_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSwitchPeriod(opt.querySuffix)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-3 h-3" />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {executionResult.whatsappUrl && (
              <a href={executionResult.whatsappUrl} target="_blank" rel="noreferrer">
                <Button variant="primary" size="sm">
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </a>
            )}
            <button
              type="button"
              onClick={() => onReplaySpeech(executionResult.message)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] hover:border-[var(--brand-border)] transition-colors cursor-pointer"
              aria-label="Replay voice answer"
              title="Replay audio"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Listen</span>
            </button>
          </div>
        </div>

        {/* Rich Visual Data Body */}
        {isHorizonExceeded ? (
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[var(--warn-text)] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{executionResult.message}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Did you mean one of these valid timeframes instead?
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onRunQuery('Total sales in last 7 days')}
                className="text-xs px-3 py-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--bg-surface)] hover:bg-[var(--brand-soft)] text-[var(--brand-primary)] font-medium transition-colors cursor-pointer"
              >
                Did you mean last 7 days?
              </button>
              <button
                type="button"
                onClick={() => onRunQuery('Total sales in last 30 days')}
                className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--brand-soft)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] font-medium transition-colors cursor-pointer"
              >
                Last 30 days
              </button>
              <button
                type="button"
                onClick={() => onRunQuery('Total sales this year')}
                className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--brand-soft)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] font-medium transition-colors cursor-pointer"
              >
                This year
              </button>
            </div>
          </div>
        ) : isPeriodReport ? (
          renderSalesCardBody()
        ) : isSingleCustomer ? (
          renderSingleCustomerCard()
        ) : isCustomerDebtorList ? (
          renderDebtorListCard()
        ) : isUdhaarPeriodSummary ? (
          renderUdhaarSummaryCard()
        ) : isSingleProduct ? (
          renderSingleProductCard()
        ) : isProductList ? (
          renderProductListCard()
        ) : null}

        {/* Original Spoken Sentence Caption (always shown concisely) */}
        {!isHorizonExceeded && (
          <div className="pt-2 border-t border-[var(--border-subtle)]/70 flex items-start gap-2">
            <IndianRupee className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {executionResult.message}
            </p>
          </div>
        )}
      </div>

      {/* Contextual Smart Follow-up Chips */}
      {!isHorizonExceeded && (
        <div className="flex flex-wrap items-center gap-1.5 pl-1">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] mr-1">
            <Sparkles className="w-3 h-3 text-[var(--brand-primary)]" />
            Next:
          </span>
          {followUps.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onRunQuery(chip)}
              className="min-h-[32px] text-xs px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--brand-soft)] hover:border-[var(--brand-border)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
