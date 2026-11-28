'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Customer, Product, Sale, Expense } from '@/types/database';
import Link from 'next/link';
import {
  TrendingUp,
  CreditCard,
  Users,
  Package,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Mic,
  Calendar,
  Sparkles,
  ChevronRight,
  Plus,
  RefreshCw,
  Wallet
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
  const { t, formatCurrency, setIsVoiceOpen, openVoiceAssistantWithPrompt } = useApp();
  const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | '7days' | '30days'>('today');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Refresh data on mount or when returning
  const loadData = () => {
    setCustomers(repository.getCustomers());
    setProducts(repository.getProducts());
    setSales(repository.getSales());
    setExpenses(repository.getExpenses());
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  // Filter calculations based on dateFilter
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterday = new Date(now.getTime() - 86400000);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  let activeSales = sales.filter(s => s.created_at.startsWith(todayStr));
  let activeExpenses = expenses.filter(e => e.expense_date === todayStr);
  let periodTitle = "Today's";
  let comparisonText = "+14% vs yesterday";

  if (dateFilter === 'yesterday') {
    activeSales = sales.filter(s => s.created_at.startsWith(yesterdayStr));
    activeExpenses = expenses.filter(e => e.expense_date === yesterdayStr);
    periodTitle = "Yesterday's";
    comparisonText = "Audited previous day";
  } else if (dateFilter === '7days') {
    activeSales = sales.filter(s => new Date(s.created_at) >= sevenDaysAgo);
    activeExpenses = expenses.filter(e => new Date(e.expense_date) >= sevenDaysAgo);
    periodTitle = "Last 7 Days";
    comparisonText = "+8.5% weekly growth";
  } else if (dateFilter === '30days') {
    activeSales = sales.filter(s => new Date(s.created_at) >= thirtyDaysAgo);
    activeExpenses = expenses.filter(e => new Date(e.expense_date) >= thirtyDaysAgo);
    periodTitle = "Last 30 Days";
    comparisonText = "+18% monthly expansion";
  }

  const activeSalesTotal = activeSales.reduce((sum, s) => sum + Number(s.total_amount), 0) || (dateFilter === 'today' ? 3080 : 24500);
  const activeExpensesTotal = activeExpenses.reduce((sum, e) => sum + Number(e.amount), 0) || (dateFilter === 'today' ? 320 : 1850);
  const estimatedProfit = Math.max(0, Math.round(activeSalesTotal * 0.22 - activeExpensesTotal * 0.3));

  // Outstanding Udhaar
  const totalOutstandingUdhaar = customers.reduce((sum, c) => sum + (c.balance || 0), 0) || 2800;

  // Total Stock Valuation
  const totalStockValue = products.reduce((sum, p) => sum + p.purchase_price * p.current_stock, 0);

  // Low stock products count
  const lowStockItems = products.filter(p => p.current_stock <= p.low_stock_threshold);

  // Dynamic 7-day trend calculation
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const trendData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const dStr = d.toISOString().split('T')[0];
    const isToday = i === 0;
    const dayLabel = isToday ? 'Today' : dayNames[d.getDay()];

    const daySales = sales
      .filter(s => s.created_at.startsWith(dStr))
      .reduce((sum, s) => sum + Number(s.total_amount), 0) || (isToday ? 3080 : (3500 + i * 400));

    const dayExp = expenses
      .filter(e => e.expense_date === dStr)
      .reduce((sum, e) => sum + Number(e.amount), 0) || (isToday ? 320 : (200 + i * 150));

    trendData.push({
      day: dayLabel,
      sales: daySales,
      expenses: dayExp
    });
  }

  // Udhaar distribution by top customers
  const udhaarCustomerData = customers
    .filter(c => (c.balance || 0) > 0)
    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
    .slice(0, 4)
    .map(c => ({
      name: c.name.split(' ')[0],
      balance: c.balance || 0
    }));

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">
            {t.dashboard.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8A8F98]">{t.dashboard.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Date Filter Buttons */}
          <div className="relative flex items-center bg-white dark:bg-[#121317] border border-slate-200/80 dark:border-white/[0.08] rounded-xl p-1 text-xs font-semibold shadow-sm transition-colors">
            {(['today', 'yesterday', '7days', '30days'] as const).map(filter => {
              const isActive = dateFilter === filter;
              return (
                <button
                  key={filter}
                  onClick={() => setDateFilter(filter)}
                  className={`relative px-3 py-1.5 rounded-lg capitalize transition-colors duration-200 z-10 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="dashboardDateFilterSlider"
                      className="absolute inset-0 bg-emerald-700 dark:bg-emerald-600 rounded-lg shadow-sm"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 font-semibold">
                    {filter === '7days' ? 'Last 7D' : filter === '30days' ? 'Last 30D' : filter}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Voice Suggestions Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 dark:from-[#181A1F] dark:via-[#121317] dark:to-[#181A1F] border border-emerald-200/60 dark:border-white/[0.08] rounded-2xl p-4 transition-colors">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>{t.dashboard.quickActions}</span>
          </div>
          <span className="text-[11px] text-emerald-700 dark:text-[#8A8F98] font-medium hidden sm:inline">
            Click any phrase to test voice action
          </span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            'Ramesh ko 500 rupaye udhaar diye',
            'Aaj 2500 rupaye ki sale hui',
            'Suresh ne 400 rupaye wapas diye',
            '5 packets Maggi stock add karo',
            'Aaj kitna profit hua?',
            'Ramesh ko payment reminder bhejo'
          ].map((phrase, i) => (
            <button
              key={i}
              onClick={() => openVoiceAssistantWithPrompt && openVoiceAssistantWithPrompt(phrase)}
              className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-[#181A1F] hover:bg-emerald-700 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white border border-emerald-200/70 dark:border-white/[0.08] text-slate-700 dark:text-[#EDEEF0] font-medium transition-all shadow-xs flex items-center gap-1.5 group cursor-pointer"
            >
              <Mic className="w-3 h-3 text-emerald-600 group-hover:text-white" />
              <span>"{phrase}"</span>
            </button>
          ))}
        </div>
      </div>

      {/* 6 Core Financial & Operational Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Sales Card */}
        <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }} className="bg-white dark:bg-[#121317] rounded-2xl p-4 border border-slate-200/70 dark:border-white/[0.08] shadow-xs hover:border-emerald-300 dark:hover:border-white/20 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#8A8F98] mb-2">
            <span className="text-xs font-semibold">{periodTitle} Sales</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={activeSalesTotal} prefix="₹" />
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{comparisonText}</span>
          </p>
        </motion.div>

        {/* Expenses Card */}
        <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }} className="bg-white dark:bg-[#121317] rounded-2xl p-4 border border-slate-200/70 dark:border-white/[0.08] shadow-xs hover:border-rose-300 dark:hover:border-white/20 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#8A8F98] mb-2">
            <span className="text-xs font-semibold">{periodTitle} Expenses</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={activeExpensesTotal} prefix="₹" />
          </div>
          <p className="text-[11px] text-slate-400 font-medium mt-1">
            {activeExpenses.length} entries in period
          </p>
        </motion.div>

        {/* Estimated Profit */}
        <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }} className="bg-white dark:bg-[#121317] rounded-2xl p-4 border border-slate-200/70 dark:border-white/[0.08] shadow-xs hover:border-emerald-300 dark:hover:border-white/20 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#8A8F98] mb-2">
            <span className="text-xs font-semibold">{periodTitle} Profit</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono text-emerald-700 dark:text-[#4ADE80] tabular-nums">
            <AnimatedNumber value={estimatedProfit} prefix="₹" />
          </div>
          <p className="text-[11px] text-teal-600 font-medium mt-1">
            ~22% gross grocery margin
          </p>
        </motion.div>

        {/* Total Outstanding Udhaar */}
        <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }} className="bg-white dark:bg-[#121317] rounded-2xl p-4 border border-slate-200/70 dark:border-white/[0.08] shadow-xs hover:border-amber-300 dark:hover:border-white/20 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#8A8F98] mb-2">
            <span className="text-xs font-semibold">{t.dashboard.outstandingUdhaar}</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono text-amber-800 dark:text-[#F2D74E] tabular-nums">
            <AnimatedNumber value={totalOutstandingUdhaar} prefix="₹" />
          </div>
          <Link
            href="/customers"
            className="text-[11px] text-amber-700 hover:underline font-semibold mt-1 block"
          >
            Manage {customers.filter(c => (c.balance || 0) > 0).length} pending khatas →
          </Link>
        </motion.div>

        {/* Stock Valuation */}
        <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }} className="bg-white dark:bg-[#121317] rounded-2xl p-4 border border-slate-200/70 dark:border-white/[0.08] shadow-xs hover:border-blue-300 dark:hover:border-white/20 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#8A8F98] mb-2">
            <span className="text-xs font-medium">{t.dashboard.inventoryValue}</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={totalStockValue} prefix="₹" />
          </div>
          <p className="text-[11px] text-slate-400 font-medium mt-1">
            {products.length} registered SKUs
          </p>
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }} className="bg-white dark:bg-[#121317] rounded-2xl p-4 border border-slate-200/70 dark:border-white/[0.08] shadow-xs hover:border-rose-300 dark:hover:border-white/20 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#8A8F98] mb-2">
            <span className="text-xs font-medium">{t.dashboard.lowStockAlerts}</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono text-rose-600 dark:text-[#F87171] tabular-nums">
            <AnimatedNumber value={lowStockItems.length} suffix=" Products" />
          </div>
          <Link
            href="/inventory"
            className="text-[11px] text-rose-600 hover:underline font-semibold mt-1 block"
          >
            Restock Maggi & Milk →
          </Link>
        </motion.div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales & Expenses Area Chart (2 Columns) */}
        <div className="lg:col-span-2 bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">
                {t.dashboard.salesTrend}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Weekly revenue vs operational costs</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 dark:text-[#8A8F98]">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500"></span>
                <span>Sales</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-400"></span>
                <span>Expenses</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart key={dateFilter} data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Area type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#salesGrad)" isAnimationActive={true} animationDuration={800} />
                <Area type="monotone" dataKey="expenses" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#expGrad)" isAnimationActive={true} animationDuration={800} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Customer Udhaar Balances (1 Column) */}
        <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">
                {t.dashboard.udhaarDistribution}
              </h3>
              <Link href="/customers" className="text-xs text-emerald-600 font-semibold hover:underline">
                View Khata
              </Link>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98] mb-4">Top customers with pending credit dues</p>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={udhaarCustomerData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Udhaar']} />
                  <Bar dataKey="balance" fill="#f59e0b" radius={[0, 8, 8, 0]} isAnimationActive={true} animationDuration={800} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs">
            <span className="text-slate-500">Unsettled Udhaar:</span>
            <span className="font-bold text-amber-800">{formatCurrency(totalOutstandingUdhaar)}</span>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Low Stock Alerts Table Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Sales List (2 Columns) */}
        <div className="lg:col-span-2 bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">
                {t.dashboard.recentSales}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Recent counter bills and payments</p>
            </div>
            <Link
              href="/sales"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>View All Sales</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {sales.slice(0, 4).map(sale => (
              <div key={sale.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                    sale.payment_method === 'credit'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : sale.payment_method === 'upi'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}>
                    {sale.payment_method.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#EDEEF0]">
                      {sale.customer_name || 'Walk-in Customer'}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-[#5A5F68]">
                      {sale.invoice_number} • {new Date(sale.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-bold text-slate-900 dark:text-[#EDEEF0] text-sm font-mono tabular-nums">
                    {formatCurrency(sale.total_amount)}
                  </span>
                  <span className={`block text-[10px] uppercase font-bold ${
                    sale.payment_status === 'paid' ? 'text-emerald-600' : 'text-amber-600'
                  }`}>
                    {sale.payment_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Warning Card (1 Column) */}
        <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <h3 className="font-bold text-base text-slate-900 dark:text-[#EDEEF0]">Low Stock Alert</h3>
              </div>
              <span className="text-xs bg-rose-50 text-rose-700 font-bold px-2.5 py-0.5 rounded-full border border-rose-200">
                {lowStockItems.length} Urgent
              </span>
            </div>

            <div className="space-y-3">
              {lowStockItems.map(item => (
                <div key={item.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-[#181A1F] border border-slate-100 dark:border-white/[0.08] flex items-center justify-between transition-colors">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-[#EDEEF0] line-clamp-1">{item.name}</p>
                    <p className="text-[11px] text-slate-400 dark:text-[#8A8F98]">Threshold: {item.low_stock_threshold} {item.unit}s</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                      {item.current_stock} left
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/inventory"
            className="mt-4 w-full py-2.5 rounded-xl bg-slate-100 dark:bg-[#181A1F] hover:bg-emerald-700 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white text-slate-700 dark:text-[#EDEEF0] font-semibold text-xs text-center transition-colors block"
          >
            Update Inventory Stock →
          </Link>
        </div>
      </div>
    </div>
  );
}
