'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { DailyReport } from '@/types/database';
import {
  Printer
} from 'lucide-react';

export default function ReportsPage() {
  const { t, formatCurrency, business } = useApp();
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
          <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t.reports.title}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Date Presets with Motion Slider */}
          <div className="relative flex items-center matte-glass-secondary rounded-xl p-1 text-xs font-semibold">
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
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="reportsDateSlider"
                      className="absolute inset-0 bg-[var(--emerald-primary)] rounded-lg shadow-xs"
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
            className="matte-glass-card rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] focus:outline-none"
          />

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-md shadow-[var(--emerald-primary)]/20 active:scale-95 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>{t.reports.printReport}</span>
          </button>
        </div>
      </div>

      {/* Main Printable Closing Document Sheet */}
      {report && (
        <div className="matte-glass-primary rounded-3xl p-8 border border-[var(--border-glass)] space-y-8 print:border-none print:shadow-none print:bg-white print:text-black transition-colors">
          {/* Shop Header */}
          <div className="text-center pb-6 border-b border-dashed border-[var(--border-divider)] space-y-1">
            <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">{business.name}</h1>
            <p className="text-xs text-[var(--text-secondary)]">{business.address}</p>
            <p className="text-xs text-[var(--text-secondary)]">Phone: {business.phone} • GST/Shop Act Registered</p>
            <div className="mt-3 inline-block px-4 py-1 rounded-full bg-[var(--emerald-soft)] text-[var(--emerald-primary)] border border-[var(--emerald-border)] font-bold text-xs font-mono">
              Daily Closing Evening Tally • Date: {report.report_date}
            </div>
          </div>

          {/* Core Tally 4x2 Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl matte-glass-secondary">
              <span className="text-xs text-[var(--text-secondary)] block mb-1">Total Sales (Turnover)</span>
              <span className="text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums"><AnimatedNumber value={report.total_sales} prefix="₹" /></span>
            </div>

            <div className="p-4 rounded-2xl matte-glass-secondary">
              <span className="text-xs text-[var(--text-secondary)] block mb-1">Total Expenses</span>
              <span className="text-xl font-bold text-[var(--color-error)] font-mono tabular-nums">- <AnimatedNumber value={report.total_expenses} prefix="₹" /></span>
            </div>

            <div className="p-4 rounded-2xl matte-glass-secondary">
              <span className="text-xs text-[var(--text-secondary)] block mb-1">Gross Profit (Est.)</span>
              <span className="text-xl font-bold text-[var(--emerald-primary)] font-mono tabular-nums"><AnimatedNumber value={report.gross_profit_estimate} prefix="₹" /></span>
            </div>

            <div className="p-4 rounded-2xl matte-glass-secondary">
              <span className="text-xs text-[var(--text-secondary)] block mb-1">Stock Valuation</span>
              <span className="text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums"><AnimatedNumber value={report.stock_valuation} prefix="₹" /></span>
            </div>
          </div>

          {/* Payment Mode Breakdown */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[var(--text-muted)]">
              Payment Mode Collection Breakdown
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-semibold">
              <div className="p-4 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] flex justify-between items-center text-[var(--text-primary)]">
                <span>Cash in Drawer (Galla):</span>
                <span className="text-sm font-bold text-[var(--emerald-primary)] font-mono tabular-nums"><AnimatedNumber value={report.cash_sales} prefix="₹" /></span>
              </div>
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex justify-between items-center text-[var(--text-primary)]">
                <span>Digital UPI (GPay/PhonePe):</span>
                <span className="text-sm font-bold text-[var(--color-info)] font-mono tabular-nums"><AnimatedNumber value={report.upi_sales} prefix="₹" /></span>
              </div>
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex justify-between items-center text-[var(--text-primary)]">
                <span>Credit Sales (Udhaar Given):</span>
                <span className="text-sm font-bold text-[var(--color-warning)] font-mono tabular-nums"><AnimatedNumber value={report.credit_sales} prefix="₹" /></span>
              </div>
            </div>
          </div>

          {/* Udhaar Ledger Settlement for the Day */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[var(--text-muted)]">
              Customer Udhaar Movement Today
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex justify-between items-center text-[var(--text-primary)]">
                <span>New Udhaar Extended to Customers:</span>
                <span className="text-sm font-bold text-[var(--color-warning)] font-mono tabular-nums"><AnimatedNumber value={report.total_credit_given} prefix="₹" /></span>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] flex justify-between items-center text-[var(--text-primary)]">
                <span>Udhaar Payments Recovered Today:</span>
                <span className="text-sm font-bold text-[var(--emerald-primary)] font-mono tabular-nums"><AnimatedNumber value={report.total_credit_collected} prefix="₹" /></span>
              </div>
            </div>
          </div>

          {/* Daily Closing Signoff */}
          <div className="pt-8 border-t border-dashed border-[var(--border-divider)] flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--text-secondary)] gap-4">
            <div>
              <p>Verified and closed by: <span className="font-bold text-[var(--text-primary)]">Rajesh Kumar (Proprietor)</span></p>
              <p className="text-[11px] text-[var(--text-muted)]">Generated automatically by Vendora AI Assistant</p>
            </div>
            <div className="text-center sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0">
              <div className="h-10 border-b border-[var(--border-glass)] w-44 mb-1"></div>
              <span className="text-[11px] text-[var(--text-muted)]">Owner Signature</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
