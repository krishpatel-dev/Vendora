'use client';

import React, { useState, useEffect } from 'react';
import {
  PageHeader,
  Surface,
  Button,
  SegmentedTabs,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { DailyReport } from '@/types/database';
import { Printer } from 'lucide-react';

export default function ReportsPage() {
  const { t, formatCurrency, business } = useApp();
  const [report, setReport] = useState<DailyReport | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const todayStr = new Date().toISOString().split('T')[0];
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  useEffect(() => {
    const refresh = () => setReport(repository.generateDailyReport(selectedDate));
    refresh();
    window.addEventListener('vendora:data-updated', refresh);
    return () => window.removeEventListener('vendora:data-updated', refresh);
  }, [selectedDate]);

  const handlePrint = () => {
    window.print();
  };

  const presetValue =
    selectedDate === todayStr ? todayStr : selectedDate === yesterdayStr ? yesterdayStr : '';

  const netUdhaarChange = report
    ? report.total_credit_given - report.total_credit_collected
    : 0;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header & Controls (Hidden in Print) */}
      <div className="print:hidden">
        <PageHeader
          title={t.reports.title}
          subtitle="Formal end-of-day cash drawer tally, payment breakdown, and udhaar movement statement"
          actions={
            <>
              <SegmentedTabs
                value={presetValue || todayStr}
                onChange={setSelectedDate}
                options={[
                  { id: todayStr, label: 'Today' },
                  { id: yesterdayStr, label: 'Yesterday' }
                ]}
              />
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className={`${inputClass} w-auto h-8 text-xs font-mono`}
                aria-label="Report date"
              />
              <Button size="sm" onClick={handlePrint}>
                <Printer className="w-3.5 h-3.5" />
                <span>{t.reports.printReport}</span>
              </Button>
            </>
          }
        />
      </div>

      {/* Formal Printable Accounting Sheet */}
      {report && (
        <Surface className="p-6 sm:p-8 space-y-7 print:border-none print:shadow-none print:rounded-none print:bg-white print:text-black print:p-0">
          {/* Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-5 border-b border-[var(--border-subtle)] print:border-neutral-300 gap-3">
            <div>
              <h1 className="text-lg font-semibold text-[var(--text-primary)] print:text-black">
                {business.name}
              </h1>
              <p className="text-xs text-[var(--text-secondary)] print:text-neutral-600 mt-0.5">
                {business.address} • Phone: {business.phone}
              </p>
            </div>
            <div className="sm:text-right">
              <span className="text-[11px] uppercase tracking-wider font-medium text-[var(--text-muted)] print:text-neutral-500 block">
                Daily Closing Statement
              </span>
              <span className="text-sm font-mono font-semibold text-[var(--text-primary)] print:text-black">
                Date: {report.report_date}
              </span>
            </div>
          </div>

          {/* 1. Core Financial Summary */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] print:text-neutral-600">
              1. Financial Summary
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-subtle)] print:border-neutral-300 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] print:divide-neutral-300">
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  Total Sales Turnover
                </span>
                <span className="text-lg font-semibold text-[var(--text-primary)] print:text-black tabular-nums mt-1 block">
                  {formatCurrency(report.total_sales)}
                </span>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  Total Expenses
                </span>
                <span className="text-lg font-semibold text-[var(--error-text)] print:text-black tabular-nums mt-1 block">
                  -{formatCurrency(report.total_expenses)}
                </span>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  Gross Profit (Est.)
                </span>
                <span className="text-lg font-semibold text-[var(--ok-text)] print:text-black tabular-nums mt-1 block">
                  {formatCurrency(report.gross_profit_estimate)}
                </span>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  Closing Stock Valuation
                </span>
                <span className="text-lg font-semibold text-[var(--text-primary)] print:text-black tabular-nums mt-1 block">
                  {formatCurrency(report.stock_valuation)}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Payment Mode Collection Breakdown (Zero Blue) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] print:text-neutral-600">
              2. Payment Mode Collection Breakdown
            </h3>
            <div className="border border-[var(--border-subtle)] print:border-neutral-300 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)] print:bg-neutral-100 text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] print:text-neutral-700 border-b border-[var(--border-subtle)] print:border-neutral-300">
                  <tr>
                    <th className="px-4 py-2.5">Collection Mode</th>
                    <th className="px-4 py-2.5">Account / Settlement</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] print:divide-neutral-300">
                  <tr>
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)] print:text-black">
                      Cash in Drawer (Galla)
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)] print:text-neutral-600">
                      Physical counter cash tally
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--ok-text)] print:text-black tabular-nums">
                      {formatCurrency(report.cash_sales)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)] print:text-black">
                      Digital UPI (GPay / PhonePe)
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)] print:text-neutral-600">
                      Settled directly to linked bank account
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--text-primary)] print:text-black tabular-nums">
                      {formatCurrency(report.upi_sales)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)] print:text-black">
                      Credit Sales (Udhaar Given)
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)] print:text-neutral-600">
                      Added to customer udhaar khata receivables
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--warn-text)] print:text-black tabular-nums">
                      {formatCurrency(report.credit_sales)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Customer Udhaar Settlement Movement */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] print:text-neutral-600">
              3. Customer Udhaar Movement
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--border-subtle)] print:border-neutral-300 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] print:divide-neutral-300">
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  New Credit Extended
                </span>
                <span className="text-base font-semibold text-[var(--warn-text)] print:text-black tabular-nums mt-1 block">
                  +{formatCurrency(report.total_credit_given)}
                </span>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  Udhaar Recovered Today
                </span>
                <span className="text-base font-semibold text-[var(--ok-text)] print:text-black tabular-nums mt-1 block">
                  -{formatCurrency(report.total_credit_collected)}
                </span>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--text-secondary)] print:text-neutral-600 block">
                  Net Daily Credit Change
                </span>
                <span className="text-base font-semibold text-[var(--text-primary)] print:text-black tabular-nums mt-1 block">
                  {netUdhaarChange >= 0 ? '+' : ''}
                  {formatCurrency(netUdhaarChange)}
                </span>
              </div>
            </div>
          </div>

          {/* Signoff Footer */}
          <div className="pt-6 border-t border-dashed border-[var(--border-strong)] print:border-neutral-400 flex flex-col sm:flex-row items-start sm:items-end justify-between text-xs text-[var(--text-secondary)] print:text-neutral-600 gap-6">
            <div>
              <p>
                Prepared & verified by:{' '}
                <span className="font-semibold text-[var(--text-primary)] print:text-black">
                  Rajesh Kumar (Proprietor)
                </span>
              </p>
              <p className="text-[11px] text-[var(--text-muted)] print:text-neutral-500 mt-0.5">
                Vendora Business Ledger Statement
              </p>
            </div>
            <div className="sm:text-right">
              <div className="h-8 border-b border-[var(--border-strong)] print:border-neutral-500 w-44 mb-1" />
              <span className="text-[11px] text-[var(--text-muted)] print:text-neutral-600">
                Proprietor Signature
              </span>
            </div>
          </div>
        </Surface>
      )}
    </div>
  );
}
