'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { DailyReport } from '@/types/database';
import {
  FileSpreadsheet,
  Printer,
  Calendar,
  CheckCircle2,
  RefreshCw,
  Wallet,
  TrendingUp,
  CreditCard,
  Users,
  Package
} from 'lucide-react';

export default function ReportsPage() {
  const { t, formatCurrency, showToast, business } = useApp();
  const [report, setReport] = useState<DailyReport | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const loadReport = (dateStr?: string) => {
    const rep = repository.generateDailyReport(dateStr || selectedDate);
    setReport(rep);
  };

  useEffect(() => {
    loadReport();
  }, [selectedDate]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">
            {t.reports.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8A8F98]">{t.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Date Presets */}
          <div className="relative flex items-center bg-white dark:bg-[#121317] border border-slate-200/80 dark:border-white/[0.08] rounded-xl p-1 text-xs font-semibold shadow-xs">
            {[
              { id: new Date().toISOString().split('T')[0], label: 'Today' },
              { id: new Date(Date.now() - 86400000).toISOString().split('T')[0], label: 'Yesterday' }
            ].map(preset => {
              const isActive = selectedDate === preset.id;
              return (
                <button
                  key={preset.label}
                  onClick={() => setSelectedDate(preset.id)}
                  className={`relative px-3 py-1.5 rounded-lg transition-colors duration-200 z-10 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="reportsDateSlider"
                      className="absolute inset-0 bg-emerald-700 dark:bg-emerald-600 rounded-lg shadow-sm"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10">{preset.label}</span>
                </button>
              );
            })}
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="bg-white dark:bg-[#181A1F] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#EDEEF0] focus:outline-none"
          />

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-900/20 active:scale-95 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>{t.reports.printReport}</span>
          </button>
        </div>
      </div>

      {/* Main Printable Closing Document Sheet */}
      {report && (
        <div className="bg-white dark:bg-[#121317] rounded-3xl p-8 border border-slate-200 dark:border-white/[0.08] shadow-sm space-y-8 print:border-none print:shadow-none print:dark:bg-white print:dark:text-black transition-colors">
          {/* Shop Header */}
          <div className="text-center pb-6 border-b border-dashed border-slate-200 dark:border-white/10 space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">{business.name}</h1>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">{business.address}</p>
            <p className="text-xs text-slate-500 dark:text-[#8A8F98]">Phone: {business.phone} • GST/Shop Act Registered</p>
            <div className="mt-3 inline-block px-4 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-emerald-800/40">
              Daily Closing Evening Tally • Date: {report.report_date}
            </div>
          </div>

          {/* Core Tally 4x2 Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181A1F] border border-slate-100 dark:border-white/[0.08]">
              <span className="text-xs text-slate-500 dark:text-[#8A8F98] block mb-1">Total Sales (Turnover)</span>
              <span className="text-xl font-bold text-slate-900 dark:text-[#EDEEF0] font-mono tabular-nums"><AnimatedNumber value={report.total_sales} prefix="₹" /></span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181A1F] border border-slate-100 dark:border-white/[0.08]">
              <span className="text-xs text-slate-500 dark:text-[#8A8F98] block mb-1">Total Expenses</span>
              <span className="text-xl font-bold text-rose-600 font-mono tabular-nums">- <AnimatedNumber value={report.total_expenses} prefix="₹" /></span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181A1F] border border-slate-100 dark:border-white/[0.08]">
              <span className="text-xs text-slate-500 dark:text-[#8A8F98] block mb-1">Gross Profit (Est.)</span>
              <span className="text-xl font-bold text-emerald-700 dark:text-[#4ADE80] font-mono tabular-nums"><AnimatedNumber value={report.gross_profit_estimate} prefix="₹" /></span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181A1F] border border-slate-100 dark:border-white/[0.08]">
              <span className="text-xs text-slate-500 dark:text-[#8A8F98] block mb-1">Stock Valuation</span>
              <span className="text-xl font-bold text-slate-900 dark:text-[#EDEEF0] font-mono tabular-nums"><AnimatedNumber value={report.stock_valuation} prefix="₹" /></span>
            </div>
          </div>

          {/* Payment Mode Breakdown */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 dark:text-[#8A8F98]">
              Payment Mode Collection Breakdown
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-semibold">
              <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/40 flex justify-between items-center text-slate-800 dark:text-[#EDEEF0]">
                <span>Cash in Drawer (Galla):</span>
                <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300 font-mono tabular-nums"><AnimatedNumber value={report.cash_sales} prefix="₹" /></span>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-800/40 flex justify-between items-center text-slate-800 dark:text-[#EDEEF0]">
                <span>Digital UPI (GPay/PhonePe):</span>
                <span className="text-sm font-bold text-blue-800 dark:text-blue-300 font-mono tabular-nums"><AnimatedNumber value={report.upi_sales} prefix="₹" /></span>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-800/40 flex justify-between items-center text-slate-800 dark:text-[#EDEEF0]">
                <span>Credit Sales (Udhaar Given):</span>
                <span className="text-sm font-bold text-amber-800 dark:text-amber-300 font-mono tabular-nums"><AnimatedNumber value={report.credit_sales} prefix="₹" /></span>
              </div>
            </div>
          </div>

          {/* Udhaar Ledger Settlement for the Day */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 dark:text-[#8A8F98]">
              Customer Udhaar Movement Today
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-800/40 flex justify-between items-center text-slate-800 dark:text-[#EDEEF0]">
                <span>New Udhaar Extended to Customers:</span>
                <span className="text-sm font-bold text-amber-800 dark:text-amber-300 font-mono tabular-nums"><AnimatedNumber value={report.total_credit_given} prefix="₹" /></span>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/40 flex justify-between items-center text-slate-800 dark:text-[#EDEEF0]">
                <span>Udhaar Payments Recovered Today:</span>
                <span className="text-sm font-bold text-emerald-700 dark:text-[#4ADE80] font-mono tabular-nums"><AnimatedNumber value={report.total_credit_collected} prefix="₹" /></span>
              </div>
            </div>
          </div>

          {/* Daily Closing Signoff */}
          <div className="pt-8 border-t border-dashed border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-[#8A8F98] gap-4">
            <div>
              <p>Verified and closed by: <span className="font-bold text-slate-800 dark:text-[#EDEEF0]">Rajesh Kumar (Proprietor)</span></p>
              <p className="text-[11px] text-slate-400 dark:text-[#5A5F68]">Generated automatically by Vendora AI Assistant</p>
            </div>
            <div className="text-center sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0">
              <div className="h-10 border-b border-slate-300 dark:border-white/20 w-44 mb-1"></div>
              <span>Owner Signature</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
