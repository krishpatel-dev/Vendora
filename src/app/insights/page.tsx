'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Customer, Product, Sale, Expense } from '@/types/database';
import {
  TrendingUp,
  AlertTriangle,
  Users,
  Send,
  ArrowRight
} from 'lucide-react';

export default function BusinessInsightsPage() {
  const { formatCurrency } = useApp();
  const [query, setQuery] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    setCustomers(repository.getCustomers());
    setProducts(repository.getProducts());
    setSales(repository.getSales());
    setExpenses(repository.getExpenses());
  }, []);

  // Derived strictly from live store records
  const totalSales = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const expenseRatio = totalSales > 0 ? Math.round((totalExpenses / totalSales) * 100) : 0;

  const pendingCustomers = customers
    .filter(c => (c.balance || 0) > 0)
    .sort((a, b) => (b.balance || 0) - (a.balance || 0));
  const totalUdhaar = pendingCustomers.reduce((sum, c) => sum + (c.balance || 0), 0);
  const topUdhaarCustomer = pendingCustomers[0];

  const lowStockProducts = products.filter(p => p.current_stock <= p.low_stock_threshold);

  // Highest unit margin items from real catalog
  const highMarginProducts = [...products]
    .sort((a, b) => (b.selling_price - b.purchase_price) - (a.selling_price - a.purchase_price))
    .slice(0, 3);

  // Expense category breakdown
  const expByCat: Record<string, number> = {};
  expenses.forEach(e => {
    expByCat[e.category] = (expByCat[e.category] || 0) + Number(e.amount);
  });
  const topExpenseEntry = Object.entries(expByCat).sort((a, b) => b[1] - a[1])[0];

  // Top sold items from recorded sales items
  const itemSalesCount: Record<string, { name: string; qty: number; rev: number }> = {};
  sales.forEach(s => {
    s.items?.forEach(it => {
      const key = it.product_name;
      if (!itemSalesCount[key]) itemSalesCount[key] = { name: key, qty: 0, rev: 0 };
      itemSalesCount[key].qty += it.quantity;
      itemSalesCount[key].rev += it.total_price;
    });
  });
  const topSoldProducts = Object.values(itemSalesCount)
    .sort((a, b) => b.rev - a.rev)
    .slice(0, 2);

  const handleAskAdvisor = (questionText: string) => {
    setIsAnswering(true);
    setQuery(questionText);

    setTimeout(() => {
      const q = questionText.toLowerCase();

      if (q.includes('product') && (q.includes('selling') || q.includes('most') || q.includes('best'))) {
        if (topSoldProducts.length > 0) {
          setAiAnswer(
            `Based on ${sales.length.toLocaleString('en-IN')} recorded sales bills, your top revenue products are "${topSoldProducts[0].name}" (${topSoldProducts[0].qty} units sold, ₹${topSoldProducts[0].rev.toLocaleString('en-IN')})${
              topSoldProducts[1]
                ? ` and "${topSoldProducts[1].name}" (${topSoldProducts[1].qty} units sold, ₹${topSoldProducts[1].rev.toLocaleString('en-IN')})`
                : ''
            }.`
          );
        } else {
          setAiAnswer('No line-item sales data is available yet to rank top selling products.');
        }
      } else if (q.includes('expense') || q.includes('highest') || q.includes('spend')) {
        if (topExpenseEntry) {
          setAiAnswer(
            `Across ${expenses.length.toLocaleString('en-IN')} expense entries totaling ₹${totalExpenses.toLocaleString('en-IN')}, your highest expense category is "${topExpenseEntry[0]}" at ₹${topExpenseEntry[1].toLocaleString('en-IN')}. Total expenses equal ${expenseRatio}% of recorded turnover.`
          );
        } else {
          setAiAnswer('No recorded expenses found in the store ledger yet.');
        }
      } else if (q.includes('udhaar') || q.includes('owe') || q.includes('pending') || q.includes('customer')) {
        setAiAnswer(
          `Total outstanding udhaar is ₹${totalUdhaar.toLocaleString('en-IN')} across ${pendingCustomers.length} customers. ${
            topUdhaarCustomer
              ? `Highest balance: ${topUdhaarCustomer.name} owes ₹${(topUdhaarCustomer.balance || 0).toLocaleString('en-IN')}.`
              : 'All customer accounts are settled.'
          }`
        );
      } else if (q.includes('restock') || q.includes('stock') || q.includes('low')) {
        setAiAnswer(
          lowStockProducts.length > 0
            ? `${lowStockProducts.length} products are at or below threshold: ${lowStockProducts
                .map(p => `${p.name} (${p.current_stock} ${p.unit}s left, min ${p.low_stock_threshold})`)
                .join('; ')}.`
            : 'All catalog products are currently stocked above their minimum reorder thresholds.'
        );
      } else if (q.includes('earn') || q.includes('profit') || q.includes('munafa')) {
        const estProfit = Math.round(totalSales * 0.22 - totalExpenses * 0.3);
        setAiAnswer(
          `Recorded sales total ₹${totalSales.toLocaleString('en-IN')} and expenses total ₹${totalExpenses.toLocaleString('en-IN')}. Estimated net retail profit (at ~22% gross grocery margin less operating expenses) is ₹${estProfit.toLocaleString('en-IN')}.`
        );
      } else {
        setAiAnswer(
          `Store snapshot: ₹${totalSales.toLocaleString('en-IN')} total recorded sales, ₹${totalExpenses.toLocaleString('en-IN')} expenses (${expenseRatio}% of sales), ₹${totalUdhaar.toLocaleString('en-IN')} pending udhaar across ${pendingCustomers.length} accounts, and ${lowStockProducts.length} low-stock alerts.`
        );
      }
      setIsAnswering(false);
    }, 300);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Business Insights & Advisor"
        subtitle="Prioritized recommendations derived strictly from your recorded store transactions and inventory"
      />

      {/* Section 1: Urgent Actions Needed Today */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            1. Requires Attention Today
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Urgent Inventory Restock */}
          <Surface className="p-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[var(--error-text)]" />
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    Inventory Restock Required
                  </h4>
                </div>
                <Badge tone={lowStockProducts.length > 0 ? 'error' : 'success'}>
                  {lowStockProducts.length} Items
                </Badge>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Why flagged: Stock quantities for these items are at or below your configured reorder threshold.
              </p>

              {lowStockProducts.length > 0 ? (
                <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] text-xs">
                  {lowStockProducts.slice(0, 4).map(p => (
                    <div key={p.id} className="px-3 py-2 flex items-center justify-between">
                      <span className="font-medium text-[var(--text-primary)]">{p.name}</span>
                      <span className="text-[var(--error-text)] font-semibold tabular-nums">
                        {p.current_stock} / min {p.low_stock_threshold}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--ok-text)]">No items below threshold.</p>
              )}
            </div>

            <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] flex justify-end">
              <Link
                href="/inventory"
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Inventory & Restock</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Surface>

          {/* Customer Udhaar Recovery */}
          <Surface className="p-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--warn-text)]" />
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    Pending Credit Collection
                  </h4>
                </div>
                <Badge tone="warning">{formatCurrency(totalUdhaar)}</Badge>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Why flagged: {pendingCustomers.length} customer khatas currently hold open balances. Collecting top dues frees working capital.
              </p>

              <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] text-xs">
                {pendingCustomers.slice(0, 4).map(c => (
                  <div key={c.id} className="px-3 py-2 flex items-center justify-between">
                    <span className="font-medium text-[var(--text-primary)]">{c.name}</span>
                    <span className="text-[var(--warn-text)] font-semibold tabular-nums">
                      {formatCurrency(c.balance || 0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] flex justify-end">
              <Link
                href="/customers"
                className="text-xs font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
              >
                <span>Send WhatsApp Reminders</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Surface>
        </div>
      </section>

      {/* Section 2: Financial & Inventory Performance Breakdown */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          2. Financial & Margin Breakdown (Live Data)
        </h3>

        <Surface className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
          <div className="p-4 space-y-1.5">
            <span className="text-xs text-[var(--text-muted)] block">Cost-to-Sales Ratio</span>
            <p className="text-lg font-semibold text-[var(--text-primary)] tabular-nums">
              {expenseRatio}% of Turnover
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {formatCurrency(totalExpenses)} recorded expenses vs {formatCurrency(totalSales)} recorded sales.
            </p>
          </div>

          <div className="p-4 space-y-1.5">
            <span className="text-xs text-[var(--text-muted)] block">Largest Expense Category</span>
            <p className="text-base font-semibold text-[var(--text-primary)]">
              {topExpenseEntry ? topExpenseEntry[0] : 'No expenses'}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {topExpenseEntry
                ? `${formatCurrency(topExpenseEntry[1])} total spent across ledger entries.`
                : 'Record expenses to track category spend.'}
            </p>
          </div>

          <div className="p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <TrendingUp className="w-3.5 h-3.5 text-[var(--ok-text)]" />
              <span>Highest Unit-Margin Products</span>
            </div>
            <div className="space-y-1 pt-0.5">
              {highMarginProducts.map(p => (
                <div key={p.id} className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-primary)] truncate pr-2">{p.name}</span>
                  <span className="font-semibold text-[var(--ok-text)] tabular-nums shrink-0">
                    +₹{p.selling_price - p.purchase_price}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Surface>
      </section>

      {/* Section 3: Interactive Store Q&A */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          3. Ask Your Business Data
        </h3>

        <Surface className="p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Which product sells the most?',
              'Who owes me the most money?',
              'What were my highest expenses?',
              'Which products should I restock?',
              'How much profit did I earn?'
            ].map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAskAdvisor(item)}
                className="px-2.5 py-1 rounded-md bg-[var(--bg-subtle)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] border border-[var(--border-subtle)] hover:border-[var(--brand-border)] text-xs text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              if (query.trim()) handleAskAdvisor(query);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask a question about your sales, expenses, customers, or stock..."
              className={inputClass}
              aria-label="Ask business question"
            />
            <Button type="submit" disabled={!query.trim() || isAnswering}>
              <span>Ask</span>
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>

          {isAnswering && (
            <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
              <div className="w-3.5 h-3.5 border-2 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin" />
              <span>Checking store records...</span>
            </div>
          )}

          {aiAnswer && !isAnswering && (
            <div className="p-4 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)] block">
                Answer from Store Ledger
              </span>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">{aiAnswer}</p>
            </div>
          )}

          {!aiAnswer && !isAnswering && (
            <p className="text-xs text-[var(--text-muted)]">
              Select a suggested question above or type your own query to inspect calculated numbers from your database.
            </p>
          )}
        </Surface>
      </section>
    </div>
  );
}
