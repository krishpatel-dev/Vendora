'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { VoiceCommandPanel } from '@/components/assistant/VoiceCommandPanel';
import {
  Surface,
  Button,
  Badge,
  SegmentedTabs,
  PaymentModeBadge
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Customer, Product, Sale, Expense } from '@/types/database';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  Mic
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export default function DashboardPage() {
  const {
    t,
    formatCurrency,
    theme,
    voiceHistory,
    clearVoiceHistory
  } = useApp();

  const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | '7days' | '30days'>('today');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const loadData = useCallback(() => {
    setCustomers(repository.getCustomers());
    setProducts(repository.getProducts());
    setSales(repository.getSales());
    setExpenses(repository.getExpenses());
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 4000);
    const onDataUpdated = () => loadData();
    window.addEventListener('vendora:data-updated', onDataUpdated);
    return () => {
      clearInterval(interval);
      window.removeEventListener('vendora:data-updated', onDataUpdated);
    };
  }, [loadData]);

  // Period filtering
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterday = new Date(now.getTime() - 86400000);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  let activeSales = sales.filter(s => s.created_at.startsWith(todayStr));
  let activeExpenses = expenses.filter(e => e.expense_date === todayStr);
  let periodLabel = "Today's";

  if (dateFilter === 'yesterday') {
    activeSales = sales.filter(s => s.created_at.startsWith(yesterdayStr));
    activeExpenses = expenses.filter(e => e.expense_date === yesterdayStr);
    periodLabel = "Yesterday's";
  } else if (dateFilter === '7days') {
    activeSales = sales.filter(s => new Date(s.created_at) >= sevenDaysAgo);
    activeExpenses = expenses.filter(e => new Date(e.expense_date) >= sevenDaysAgo);
    periodLabel = 'Last 7 Days';
  } else if (dateFilter === '30days') {
    activeSales = sales.filter(s => new Date(s.created_at) >= thirtyDaysAgo);
    activeExpenses = expenses.filter(e => new Date(e.expense_date) >= thirtyDaysAgo);
    periodLabel = 'Last 30 Days';
  }

  const activeSalesTotal = activeSales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const activeExpensesTotal = activeExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const estimatedProfit = Math.round(activeSalesTotal * 0.22 - activeExpensesTotal * 0.3);

  const yesterdaySalesTotal = sales
    .filter(s => s.created_at.startsWith(yesterdayStr))
    .reduce((sum, s) => sum + Number(s.total_amount), 0);
  const salesDeltaPct =
    dateFilter === 'today' && yesterdaySalesTotal > 0
      ? Math.round(((activeSalesTotal - yesterdaySalesTotal) / yesterdaySalesTotal) * 100)
      : null;

  const pendingCustomers = customers.filter(c => (c.balance || 0) > 0);
  const totalOutstandingUdhaar = pendingCustomers.reduce((sum, c) => sum + (c.balance || 0), 0);
  const totalStockValue = products.reduce(
    (sum, p) => sum + p.purchase_price * p.current_stock,
    0
  );
  const lowStockItems = products.filter(p => p.current_stock <= p.low_stock_threshold);

  // 7-day trend chart series
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const trendData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const dStr = d.toISOString().split('T')[0];
    const dayLabel = i === 0 ? 'Today' : dayNames[d.getDay()];

    const daySales = sales
      .filter(s => s.created_at.startsWith(dStr))
      .reduce((sum, s) => sum + Number(s.total_amount), 0);
    const dayExp = expenses
      .filter(e => e.expense_date === dStr)
      .reduce((sum, e) => sum + Number(e.amount), 0);

    trendData.push({
      day: dayLabel,
      sales: daySales,
      expenses: dayExp
    });
  }

  const top5Udhaar = [...pendingCustomers]
    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
    .slice(0, 5);

  const udhaarChartData = top5Udhaar.map(c => ({
    name: c.name.split(' ')[0],
    balance: c.balance || 0
  }));

  // Warm Neutral & Forest Green Chart Tokens (Zero Blue)
  const isDark = theme === 'dark';
  const salesColor = isDark ? '#229963' : '#157347';
  const expenseColor = isDark ? '#EA5858' : '#B91C1C';
  const amberColor = isDark ? '#E59A32' : '#D97706';
  const gridColor = isDark ? 'rgba(244, 243, 238, 0.08)' : 'rgba(28, 27, 24, 0.07)';
  const axisColor = '#858278';

  return (
    <div className="space-y-6">
      {/* HERO: VOICE COMMAND CENTER (Primary Feature, 30-40% Initial Viewport) */}
      <VoiceCommandPanel variant="hero" />

      {/* RECENT VOICE ACTIVITY (Actual Executed / Logged Commands Only) */}
      <Surface className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mic className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Recent Voice Activity
            </h3>
            {voiceHistory.length > 0 && (
              <Badge tone="neutral">{voiceHistory.length}</Badge>
            )}
          </div>
          {voiceHistory.length > 0 && (
            <button
              type="button"
              onClick={clearVoiceHistory}
              className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              Clear Log
            </button>
          )}
        </div>

        {voiceHistory.length === 0 ? (
          <div className="px-5 py-4 text-xs text-[var(--text-muted)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              No voice commands run in this session yet. Tap the microphone above or try any suggested phrase to see real-time command logs here.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] max-h-56 overflow-y-auto">
            {voiceHistory.slice(0, 6).map(item => (
              <div
                key={item.id}
                className="px-4 sm:px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[var(--bg-subtle)]/35 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-[var(--text-primary)]">
                      &ldquo;{item.command}&rdquo;
                    </span>
                    <Badge tone="neutral">{item.intent}</Badge>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {item.status === 'completed' ? (
                    <Badge tone="success">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Completed</span>
                    </Badge>
                  ) : item.status === 'awaiting_confirmation' ? (
                    <Badge tone="warning">
                      <Clock className="w-3 h-3" />
                      <span>Pending Confirm</span>
                    </Badge>
                  ) : item.status === 'cancelled' ? (
                    <Badge tone="neutral">Cancelled</Badge>
                  ) : (
                    <Badge tone="error">
                      <XCircle className="w-3 h-3" />
                      <span>Attention</span>
                    </Badge>
                  )}
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {item.timestamp}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Surface>

      {/* SECONDARY SECTION: LIVE BUSINESS ANALYTICS & LEDGER SNAPSHOT */}
      <div className="space-y-5 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)] tracking-tight">
              Live Store Overview
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Updated automatically from voice commands and counter bills
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <SegmentedTabs
              value={dateFilter}
              onChange={setDateFilter}
              options={[
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7days', label: 'Last 7D' },
                { id: '30days', label: 'Last 30D' }
              ]}
            />
            <Link href="/sales">
              <Button size="sm" variant="secondary">
                <Plus className="w-3.5 h-3.5" />
                <span>Manual Sale</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Business Summary Strip */}
        <Surface className="overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
            <Link
              href="/sales"
              className="p-4 hover:bg-[var(--bg-subtle)]/50 transition-colors group block"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>{periodLabel} Sales</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--brand-primary)]" />
              </div>
              <div className="mt-1 text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                <AnimatedNumber value={activeSalesTotal} prefix="₹" />
              </div>
              <div className="mt-1 flex items-center gap-1 text-xs">
                {salesDeltaPct !== null ? (
                  salesDeltaPct >= 0 ? (
                    <span className="inline-flex items-center gap-1 text-[var(--ok-text)] font-medium">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>+{salesDeltaPct}% vs yesterday</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--warn-text)] font-medium">
                      <TrendingDown className="w-3.5 h-3.5" />
                      <span>{salesDeltaPct}% vs yesterday</span>
                    </span>
                  )
                ) : (
                  <span className="text-[var(--text-muted)]">{activeSales.length} counter bills</span>
                )}
              </div>
            </Link>

            <Link
              href="/reports"
              className="p-4 hover:bg-[var(--bg-subtle)]/50 transition-colors group block"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>{periodLabel} Est. Profit</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--brand-primary)]" />
              </div>
              <div
                className={`mt-1 text-xl font-semibold tabular-nums ${
                  estimatedProfit >= 0 ? 'text-[var(--ok-text)]' : 'text-[var(--error-text)]'
                }`}
              >
                <AnimatedNumber value={estimatedProfit} prefix={estimatedProfit < 0 ? '-₹' : '₹'} />
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                ~22% retail margin net of costs
              </div>
            </Link>

            <Link
              href="/customers"
              className="p-4 hover:bg-[var(--bg-subtle)]/50 transition-colors group block"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>Outstanding Udhaar</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--warn-text)]" />
              </div>
              <div className="mt-1 text-xl font-semibold text-[var(--warn-text)] tabular-nums">
                <AnimatedNumber value={totalOutstandingUdhaar} prefix="₹" />
              </div>
              <div className="mt-1 text-xs text-[var(--warn-text)] font-medium">
                {pendingCustomers.length} customers pending
              </div>
            </Link>

            <Link
              href="/inventory"
              className="p-4 hover:bg-[var(--bg-subtle)]/50 transition-colors group block"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>Low Stock Alerts</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--error-text)]" />
              </div>
              <div
                className={`mt-1 text-xl font-semibold tabular-nums ${
                  lowStockItems.length > 0 ? 'text-[var(--error-text)]' : 'text-[var(--ok-text)]'
                }`}
              >
                <AnimatedNumber value={lowStockItems.length} suffix=" Items" />
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                {lowStockItems.length > 0 ? (
                  <span className="text-[var(--error-text)] font-medium">Below reorder level</span>
                ) : (
                  <span className="text-[var(--ok-text)]">All stock healthy</span>
                )}
              </div>
            </Link>
          </div>

          <div className="bg-[var(--bg-subtle)]/60 border-t border-[var(--border-subtle)] px-4 py-2 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <Link href="/expenses" className="hover:underline flex items-center gap-2 text-[var(--text-secondary)]">
                <span>{periodLabel} Expenses:</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(activeExpensesTotal)}
                </span>
                <span className="text-[var(--text-muted)]">({activeExpenses.length} entries)</span>
              </Link>

              <Link href="/inventory" className="hover:underline flex items-center gap-2 text-[var(--text-secondary)]">
                <span>Stock Valuation:</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(totalStockValue)}
                </span>
                <span className="text-[var(--text-muted)]">({products.length} SKUs)</span>
              </Link>
            </div>

            <Link
              href="/reports"
              className="text-[var(--brand-primary)] font-medium hover:underline inline-flex items-center gap-1"
            >
              <span>Daily Closing Report</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Surface>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Surface className="lg:col-span-8 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.dashboard.salesTrend}
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  Daily sales revenue compared with recorded shop expenses
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: salesColor }} />
                  Sales
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: expenseColor }} />
                  Expenses
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  key={`${dateFilter}-${theme}`}
                  data={trendData}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="salesFillVoiceDash" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={salesColor} stopOpacity={0.14} />
                      <stop offset="95%" stopColor={salesColor} stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="expFillVoiceDash" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={expenseColor} stopOpacity={0.10} />
                      <stop offset="95%" stopColor={expenseColor} stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke={axisColor}
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: gridColor }}
                  />
                  <YAxis
                    stroke={axisColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={v => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      `₹${Number(val ?? 0).toLocaleString('en-IN')}`,
                      name === 'sales' ? 'Sales' : 'Expenses'
                    ]}
                    contentStyle={{
                      backgroundColor: isDark ? '#1A1916' : '#FFFFFF',
                      borderRadius: '8px',
                      border: `1px solid ${isDark ? '#2E2C27' : '#E4E1D8'}`,
                      color: isDark ? '#F4F3EE' : '#1C1B18',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke={salesColor}
                    strokeWidth={2}
                    fill="url(#salesFillVoiceDash)"
                    isAnimationActive={true}
                    animationDuration={450}
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke={expenseColor}
                    strokeWidth={1.75}
                    fill="url(#expFillVoiceDash)"
                    isAnimationActive={true}
                    animationDuration={450}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Surface>

          <Surface className="lg:col-span-4 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  Top 5 Pending Udhaar
                </h4>
                <Link
                  href="/customers"
                  className="text-xs font-medium text-[var(--brand-primary)] hover:underline"
                >
                  Open Khata →
                </Link>
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                Highest customer credit balances due
              </p>

              <div className="h-32 w-full mb-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={udhaarChartData}
                    layout="vertical"
                    margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={64}
                      stroke={isDark ? '#B2AFA5' : '#57554D'}
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={val => [`₹${Number(val ?? 0).toLocaleString('en-IN')}`, 'Due']}
                      contentStyle={{
                        backgroundColor: isDark ? '#1A1916' : '#FFFFFF',
                        borderRadius: '8px',
                        border: `1px solid ${isDark ? '#2E2C27' : '#E4E1D8'}`,
                        color: isDark ? '#F4F3EE' : '#1C1B18',
                        fontSize: '12px'
                      }}
                    />
                    <Bar
                      dataKey="balance"
                      fill={amberColor}
                      radius={[0, 4, 4, 0]}
                      barSize={12}
                      isAnimationActive={true}
                      animationDuration={450}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {top5Udhaar.map(cust => (
                  <Link
                    key={cust.id}
                    href="/customers"
                    className="py-1.5 flex items-center justify-between text-xs hover:bg-[var(--bg-subtle)]/50 px-1 -mx-1 rounded transition-colors"
                  >
                    <span className="font-medium text-[var(--text-primary)] truncate pr-2">
                      {cust.name}
                    </span>
                    <span className="font-semibold text-[var(--warn-text)] tabular-nums shrink-0">
                      {formatCurrency(cust.balance || 0)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </Surface>
        </div>

        {/* Bottom Tables: Recent Bills + Low Stock Reorder */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Surface className="lg:col-span-7 overflow-hidden">
            <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Recent Sales Bills
              </h4>
              <Link
                href="/sales"
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
              >
                <span>All Sales</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5">Invoice</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Mode</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {sales.slice(0, 5).map(sale => (
                    <tr key={sale.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-medium text-[var(--text-primary)]">
                        {sale.invoice_number}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        {sale.customer_name || 'Walk-in Customer'}
                      </td>
                      <td className="px-4 py-2.5">
                        <PaymentModeBadge mode={sale.payment_method} />
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatCurrency(sale.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          <Surface className="lg:col-span-5 overflow-hidden">
            <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  Low Stock Reorder List
                </h4>
                {lowStockItems.length > 0 && (
                  <Badge tone="error">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{lowStockItems.length}</span>
                  </Badge>
                )}
              </div>
              <Link
                href="/inventory"
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
              >
                <span>Inventory</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5 text-right">Stock</th>
                    <th className="px-4 py-2.5 text-right">Min</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {lowStockItems.slice(0, 5).map(item => (
                    <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                        <span className="line-clamp-1">{item.name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[var(--error-text)] tabular-nums whitespace-nowrap">
                        {item.current_stock} {item.unit}s
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                        {item.low_stock_threshold}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}
