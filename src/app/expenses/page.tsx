'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Expense, PaymentMethod } from '@/types/database';
import {
  CreditCard,
  Plus,
  Search,
  X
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

  // Form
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

  // Date filter boundaries
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const filteredExpenses = expenses.filter(e => {
    const matchesSearch =
      e.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.description || '').toLowerCase().includes(searchQuery.toLowerCase());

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t.expenses.title}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.expenses.subtitle}</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-md shadow-rose-700/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.expenses.addExpense}</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="matte-glass-card p-5 rounded-2xl">
          <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
            Filtered Operational Expenses
          </span>
          <span className="text-2xl font-bold font-mono text-[var(--color-error)] tabular-nums">
            <AnimatedNumber value={totalFilteredAmount} prefix="₹" />
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">Rent, electricity, freight & wages</p>
        </div>

        <div className="matte-glass-card p-5 rounded-2xl">
          <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
            Active Filter Category
          </span>
          <span className="text-2xl font-bold text-[var(--text-primary)] truncate block">
            {categoryFilter === 'all' ? 'All Categories' : categoryFilter}
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">Across Indian kirana operations</p>
        </div>

        <div className="matte-glass-card p-5 rounded-2xl">
          <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
            Recorded Expense Slips
          </span>
          <span className="text-2xl font-bold font-mono text-[var(--text-primary)] tabular-nums">
            <AnimatedNumber value={filteredExpenses.length} suffix=" Vouchers" />
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">Accounted for daily gross margin</p>
        </div>
      </div>

      {/* Table of Expenses with Filters */}
      <div className="matte-glass-primary rounded-3xl overflow-hidden transition-colors">
        {/* Search & Filter Bar */}
        <div className="p-4 border-b border-[var(--border-divider)] space-y-3">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search category or note..."
                className="w-full matte-glass-card rounded-xl pl-10 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]/20 focus:border-[var(--emerald-primary)]"
              />
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Showing <span className="font-bold text-[var(--text-primary)]">{filteredExpenses.length}</span> of {expenses.length} expenses
            </div>
          </div>

          {/* Filter Pills with Motion Slider */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-divider)] text-xs">
            {/* Date Filters */}
            <div className="flex items-center gap-1 overflow-x-auto py-1">
              <span className="text-[var(--text-muted)] font-bold uppercase text-[10px] mr-1">Period:</span>
              {[
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7days', label: 'Last 7D' },
                { id: '30days', label: 'Last 30D' }
              ].map(tab => {
                const isActive = dateFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setDateFilter(tab.id as any);
                      setCurrentPage(1);
                    }}
                    className={`relative px-3 py-1 rounded-lg font-semibold transition-colors duration-200 z-10 ${
                      isActive
                        ? 'text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="expenseDateFilterSlider"
                        className="absolute inset-0 bg-rose-600 rounded-lg shadow-xs"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto py-1">
              <span className="text-[var(--text-muted)] font-bold uppercase text-[10px] mr-1">Type:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'Transport & Logistics', label: 'Transport' },
                { id: 'Electricity & Utilities', label: 'Power/Light' },
                { id: 'Staff & Salary', label: 'Salary' },
                { id: 'Shop Maintenance', label: 'Maintenance' },
                { id: 'Packaging & Bags', label: 'Bags' },
                { id: 'Tea & Refreshments', label: 'Tea' }
              ].map(tab => {
                const isActive = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setCategoryFilter(tab.id);
                      setCurrentPage(1);
                    }}
                    className={`relative px-3 py-1 rounded-lg font-semibold transition-colors duration-200 z-10 ${
                      isActive
                        ? 'text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="expenseCategoryFilterSlider"
                        className="absolute inset-0 bg-[var(--text-primary)] rounded-lg shadow-xs opacity-90"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Expenses Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[var(--text-secondary)]">
            <thead className="bg-[var(--glass-secondary)] text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-divider)]">
              <tr>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Expense Date</th>
                <th className="px-6 py-4">Payment Method</th>
                <th className="px-6 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-divider)] font-medium">
              {paginatedExpenses.map(expense => (
                <tr key={expense.id} className="hover:bg-[var(--glass-secondary)] transition-colors">
                  <td className="px-6 py-4 font-bold text-[var(--text-primary)]">{expense.category}</td>
                  <td className="px-6 py-4 text-xs text-[var(--text-secondary)]">{expense.description || '-'}</td>
                  <td className="px-6 py-4 text-xs text-[var(--text-muted)] font-mono">{expense.expense_date}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold uppercase bg-[var(--glass-secondary)] text-[var(--text-secondary)] border border-[var(--border-glass)]">
                      {expense.payment_method}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold font-mono text-[var(--color-error)] text-right tabular-nums">
                    - {formatCurrency(expense.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 border-t border-[var(--border-divider)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-secondary)] bg-[var(--glass-secondary)]">
          <div>
            Showing <span className="font-bold text-[var(--text-primary)]">{(currentPage - 1) * pageSize + 1}</span> to{' '}
            <span className="font-bold text-[var(--text-primary)]">{Math.min(currentPage * pageSize, filteredExpenses.length)}</span> of{' '}
            <span className="font-bold text-[var(--text-primary)]">{filteredExpenses.length}</span> expense slips
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-glass)] bg-[var(--glass-secondary)] text-[var(--text-primary)] hover:bg-[var(--glass-primary)] disabled:opacity-40 font-semibold transition-colors"
            >
              Previous
            </button>
            <span className="px-2 font-bold text-[var(--text-primary)]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-glass)] bg-[var(--glass-secondary)] text-[var(--text-primary)] hover:bg-[var(--glass-primary)] disabled:opacity-40 font-semibold transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Expense Modal - Matte Glass Floating */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in">
          <div className="matte-glass-floating rounded-3xl p-6 max-w-sm w-full space-y-4 text-[var(--text-primary)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-divider)]">
              <h3 className="font-bold text-base text-[var(--text-primary)]">{t.expenses.addExpense}</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full matte-glass-card rounded-xl px-4 py-2.5 text-base font-bold text-[var(--text-primary)] font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                >
                  <option value="Electricity & Utilities" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Electricity & Utilities</option>
                  <option value="Transport & Logistics" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Transport & Logistics</option>
                  <option value="Staff & Salary" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Staff & Salary</option>
                  <option value="Shop Maintenance" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Shop Maintenance</option>
                  <option value="Rent" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Shop Rent</option>
                  <option value="Tea & Refreshments" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Tea & Refreshments</option>
                  <option value="Other" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Other Miscellaneous</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                >
                  <option value="cash" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Cash</option>
                  <option value="upi" className="bg-[var(--bg-main)] text-[var(--text-primary)]">UPI / GPay</option>
                  <option value="bank_transfer" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Expense Date</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={e => setExpenseDate(e.target.value)}
                  className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Notes / Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="e.g. APMC tempo auto freight charges"
                  className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md mt-2 transition-all"
              >
                Record Business Expense
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
