'use client';

import React, { useState, useEffect } from 'react';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  SegmentedTabs,
  PaymentModeBadge,
  Modal,
  inputClass,
  selectClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Expense, PaymentMethod } from '@/types/database';
import {
  Plus,
  Search,
  CreditCard
} from 'lucide-react';

export default function ExpensesPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Add Expense Form
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Shop Maintenance');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);

  const loadData = () => {
    setExpenses(repository.getExpenses());
  };

  useEffect(() => {
    loadData();
    const onUpdated = () => loadData();
    window.addEventListener('vendora:data-updated', onUpdated);
    return () => window.removeEventListener('vendora:data-updated', onUpdated);
  }, []);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast('Please enter a valid expense amount', 'error');
      return;
    }

    repository.recordExpense({
      business_id: 'demo-business-001',
      category,
      amount: parsedAmount,
      payment_method: paymentMethod,
      description: description || `${category} expense`,
      expense_date: expenseDate
    });

    showToast(`Recorded expense of ₹${parsedAmount}`, 'success');
    setIsModalOpen(false);
    setAmount('');
    setDescription('');
    loadData();
  };

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const filteredExpenses = expenses.filter(e => {
    const noteText = (e.description || e.notes || '').toLowerCase();
    const matchesSearch =
      e.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      noteText.includes(searchQuery.toLowerCase());

    const matchesCategory =
      categoryFilter === 'all' || e.category === categoryFilter;

    let matchesDate = true;
    if (dateFilter === 'today') {
      matchesDate = e.expense_date === todayStr;
    } else if (dateFilter === 'yesterday') {
      matchesDate = e.expense_date === yesterdayStr;
    } else if (dateFilter === '7days') {
      matchesDate = new Date(e.expense_date) >= sevenDaysAgo;
    } else if (dateFilter === '30days') {
      matchesDate = new Date(e.expense_date) >= thirtyDaysAgo;
    }

    return matchesSearch && matchesCategory && matchesDate;
  });

  const totalFilteredAmount = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / pageSize));
  const paginatedExpenses = filteredExpenses.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Compute top expense category breakdown for filtered results
  const categoryTotals: Record<string, number> = {};
  filteredExpenses.forEach(e => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + Number(e.amount);
  });
  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title={t.expenses.title}
        subtitle="Track operational costs, utilities, freight, and staff payments"
        actions={
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>{t.expenses.addExpense}</span>
          </Button>
        }
      />

      {/* Clean Expense Summary & Category Breakdown Strip */}
      <Surface className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Filtered Spend</span>
          <span className="text-xl font-semibold text-[var(--error-text)] tabular-nums mt-0.5 block">
            {formatCurrency(totalFilteredAmount)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Across {filteredExpenses.length} vouchers
          </span>
        </div>

        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Selected Category</span>
          <span className="text-base font-semibold text-[var(--text-primary)] truncate mt-1 block">
            {categoryFilter === 'all' ? 'All Expense Categories' : categoryFilter}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            {dateFilter === 'all' ? 'All recorded history' : `Period: ${dateFilter}`}
          </span>
        </div>

        <div className="md:col-span-2 p-4">
          <span className="text-xs text-[var(--text-muted)] block mb-2">
            Top Spending Categories (Filtered)
          </span>
          {topCategories.length === 0 ? (
            <span className="text-xs text-[var(--text-muted)]">No expense breakdown available</span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {topCategories.map(([cat, amt]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat === categoryFilter ? 'all' : cat);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md border text-xs flex items-center gap-2 transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[var(--brand-soft)] border-[var(--brand-border)] text-[var(--brand-primary)] font-medium'
                      : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatCurrency(amt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Surface>

      {/* Main Expenses Register Table */}
      <Surface className="overflow-hidden">
        {/* Search & Filters */}
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search category or description..."
                className={`${inputClass} pl-9`}
                aria-label="Search expenses"
              />
            </div>

            <div className="text-xs text-[var(--text-secondary)] tabular-nums">
              Showing <span className="font-semibold text-[var(--text-primary)]">{filteredExpenses.length}</span> of {expenses.length} vouchers
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Period:
              </span>
              <SegmentedTabs
                value={dateFilter}
                onChange={v => {
                  setDateFilter(v);
                  setCurrentPage(1);
                }}
                options={[
                  { id: 'all', label: 'All Time' },
                  { id: 'today', label: 'Today' },
                  { id: 'yesterday', label: 'Yesterday' },
                  { id: '7days', label: 'Last 7D' },
                  { id: '30days', label: 'Last 30D' }
                ]}
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Category:
              </label>
              <select
                value={categoryFilter}
                onChange={e => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className={`${selectClass} h-8 text-xs`}
                aria-label="Filter by expense category"
              >
                <option value="all">All Categories</option>
                <option value="Electricity & Utilities">Electricity & Utilities</option>
                <option value="Transport & Logistics">Transport & Logistics</option>
                <option value="Staff & Salary">Staff & Salary</option>
                <option value="Shop Maintenance">Shop Maintenance</option>
                <option value="Packaging & Bags">Packaging & Bags</option>
                <option value="Tea & Refreshments">Tea & Refreshments</option>
                <option value="Stock & Wholesale Purchase">Stock & Wholesale Purchase</option>
                <option value="Rent">Shop Rent</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table Content */}
        {paginatedExpenses.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <CreditCard className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">No matching expenses recorded</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Adjust your date range or category filter, or record a new shop expense.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setDateFilter('all');
                setCurrentPage(1);
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Description / Note</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Payment Mode</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {paginatedExpenses.map(expense => (
                  <tr key={expense.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <Badge tone="neutral" className="text-[var(--text-primary)] font-medium">
                        {expense.category}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">
                      {expense.description || expense.notes || 'Operational expense'}
                    </td>
                    <td className="px-5 py-3 text-xs text-[var(--text-muted)] font-mono whitespace-nowrap">
                      {expense.expense_date}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <PaymentModeBadge mode={expense.payment_method} />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[var(--error-text)] tabular-nums whitespace-nowrap">
                      -{formatCurrency(expense.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
          <div className="tabular-nums">
            Showing <span className="font-medium text-[var(--text-primary)]">{filteredExpenses.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{' '}
            <span className="font-medium text-[var(--text-primary)]">{Math.min(currentPage * pageSize, filteredExpenses.length)}</span> of{' '}
            <span className="font-medium text-[var(--text-primary)]">{filteredExpenses.length}</span> vouchers
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="px-2 font-medium text-[var(--text-primary)] tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      </Surface>

      {/* Add Expense Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t.expenses.addExpense}
        subtitle="Log operational expenses for accurate daily net margin"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddExpense} className="space-y-3.5 text-sm">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Amount (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="e.g. 500"
              className={`${inputClass} font-semibold tabular-nums`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className={`${selectClass} w-full`}
              >
                <option value="Electricity & Utilities">Electricity & Utilities</option>
                <option value="Transport & Logistics">Transport & Logistics</option>
                <option value="Staff & Salary">Staff & Salary</option>
                <option value="Shop Maintenance">Shop Maintenance</option>
                <option value="Packaging & Bags">Packaging & Bags</option>
                <option value="Rent">Shop Rent</option>
                <option value="Tea & Refreshments">Tea & Refreshments</option>
                <option value="Other">Other Miscellaneous</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Payment Mode
              </label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                className={`${selectClass} w-full`}
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI / GPay</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Expense Date
            </label>
            <input
              type="date"
              value={expenseDate}
              onChange={e => setExpenseDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Notes / Description
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. Tempo freight charges from APMC market"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Save Expense Voucher
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
