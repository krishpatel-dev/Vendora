'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Customer, CustomerTransaction } from '@/types/database';
import {
  Users,
  Plus,
  Search,
  Phone,
  MessageSquare,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Filter,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  FileText,
  X,
  CreditCard
} from 'lucide-react';

export default function CustomersPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPendingOnly, setFilterPendingOnly] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerTransactions, setCustomerTransactions] = useState<CustomerTransaction[]>([]);

  // Modals state
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [isRepayModalOpen, setIsRepayModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);

  // Form Fields
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustNotes, setNewCustNotes] = useState('');

  const [txAmount, setTxAmount] = useState('');
  const [txNotes, setTxNotes] = useState('');
  const [repayMethod, setRepayMethod] = useState<'cash' | 'upi'>('cash');

  const [customWAMessage, setCustomWAMessage] = useState('');
  const [waLink, setWaLink] = useState('');

  const loadData = () => {
    const list = repository.getCustomers();
    setCustomers(list);
    if (selectedCustomer) {
      const refreshed = list.find(c => c.id === selectedCustomer.id);
      if (refreshed) {
        setSelectedCustomer(refreshed);
        setCustomerTransactions(repository.getCustomerTransactions(refreshed.id));
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerTransactions(repository.getCustomerTransactions(customer.id));
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;

    const added = repository.addCustomer({
      business_id: 'demo-business-001',
      name: newCustName,
      phone: newCustPhone || '+91 98000 00000',
      address: newCustAddress,
      notes: newCustNotes
    });

    showToast(`Added customer ${added.name}`, 'success');
    setIsAddCustomerOpen(false);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustAddress('');
    setNewCustNotes('');
    loadData();
    handleSelectCustomer(added);
  };

  const handleGiveCredit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const amount = parseFloat(txAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    repository.recordCustomerCredit(selectedCustomer.id, amount, txNotes || 'Khata udhaar entry');
    showToast(`Added ₹${amount} udhaar for ${selectedCustomer.name}`, 'success');
    setIsCreditModalOpen(false);
    setTxAmount('');
    setTxNotes('');
    loadData();
  };

  const handleReceiveRepayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const amount = parseFloat(txAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    repository.recordCustomerRepayment(selectedCustomer.id, amount, repayMethod, txNotes || 'Udhaar repayment');
    showToast(`Recorded ₹${amount} payment from ${selectedCustomer.name}`, 'success');
    setIsRepayModalOpen(false);
    setTxAmount('');
    setTxNotes('');
    loadData();
  };

  const handleOpenWhatsAppModal = (cust: Customer) => {
    const { reminder, whatsappUrl } = repository.createWhatsAppReminder(cust.id);
    setSelectedCustomer(cust);
    setCustomWAMessage(reminder.message_text);
    setWaLink(whatsappUrl);
    setIsWhatsAppModalOpen(true);
  };

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.phone || '').includes(searchQuery);
    if (filterPendingOnly) {
      return matchesSearch && (c.balance || 0) > 0;
    }
    return matchesSearch;
  });

  const totalOutstanding = customers.reduce((sum, c) => sum + (c.balance || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">
            {t.customers.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8A8F98]">{t.customers.subtitle}</p>
        </div>

        <button
          onClick={() => setIsAddCustomerOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 font-semibold text-sm shadow-md shadow-emerald-900/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.customers.addCustomer}</span>
        </button>
      </div>

      {/* Summary KPI Cards for Udhaar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#121317] p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8A8F98] block mb-1">
            Total Outstanding Udhaar
          </span>
          <span className="text-2xl font-bold font-mono text-amber-700 dark:text-[#F2D74E] tabular-nums">
            <AnimatedNumber value={totalOutstanding} prefix="₹" />
          </span>
          <p className="text-xs text-slate-400 dark:text-[#5A5F68] mt-1">Across all registered customers</p>
        </div>

        <div className="bg-white dark:bg-[#121317] p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8A8F98] block mb-1">
            Customers with Pending Dues
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={customers.filter(c => (c.balance || 0) > 0).length} suffix=" Customers" />
          </span>
          <p className="text-xs text-slate-400 dark:text-[#5A5F68] mt-1">Ready for WhatsApp payment reminders</p>
        </div>

        <div className="bg-white dark:bg-[#121317] p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8A8F98] block mb-1">
            Total Registered Customers
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={customers.length} suffix=" Accounts" />
          </span>
          <p className="text-xs text-slate-400 dark:text-[#5A5F68] mt-1">Verified khata accounts</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-[#121317] p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col sm:flex-row gap-4 items-center justify-between transition-colors">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search customer by name or phone..."
            className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/[0.08] rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-[#EDEEF0] placeholder-slate-400 dark:placeholder-[#5A5F68] focus:outline-none focus:ring-2 focus:ring-[#F2D74E]/30 focus:border-[#F2D74E]"
          />
        </div>

        <div className="relative flex items-center bg-slate-100 dark:bg-[#181A1F] border border-slate-200/80 dark:border-white/[0.08] rounded-xl p-1 text-xs font-semibold">
          {[
            { id: false, label: 'All Customers' },
            { id: true, label: 'Pending Udhaar Only' }
          ].map(opt => {
            const isActive = filterPendingOnly === opt.id;
            return (
              <button
                key={String(opt.id)}
                onClick={() => setFilterPendingOnly(opt.id)}
                className={`relative px-3 py-1.5 rounded-lg transition-colors duration-200 z-10 ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="customerFilterSlider"
                    className="absolute inset-0 bg-emerald-700 dark:bg-emerald-600 rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Customer List (Left) + Detailed Ledger Timeline (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customer Directory List */}
        <div className="lg:col-span-5 space-y-3">
          {filteredCustomers.map(cust => {
            const isSelected = selectedCustomer?.id === cust.id;
            const balance = cust.balance || 0;

            return (
              <div
                key={cust.id}
                onClick={() => handleSelectCustomer(cust)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/60 shadow-sm'
                    : 'bg-white dark:bg-[#121317] border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#181A1F] text-slate-700 dark:text-[#EDEEF0] border border-transparent dark:border-white/10 font-bold flex items-center justify-center text-sm">
                      {cust.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-[#EDEEF0]">{cust.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-[#8A8F98]">{cust.phone || 'No phone'}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 dark:text-[#5A5F68] block font-medium">Pending Udhaar</span>
                    <span
                      className={`text-sm font-bold ${
                        balance > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatCurrency(balance)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100/80 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-[#8A8F98]">
                  <span className="truncate max-w-[200px]">{cust.notes || cust.address || 'Regular account'}</span>
                  {balance > 0 && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        handleOpenWhatsAppModal(cust);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] flex items-center gap-1 shadow-xs"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>Reminder</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Customer Detailed Statement / Ledger Panel */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col min-h-[500px] transition-colors">
          {selectedCustomer ? (
            <div className="space-y-6 flex-1 flex flex-col">
              {/* Selected Customer Header & Quick Ledger Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-white/10 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-[#EDEEF0]">{selectedCustomer.name}</h3>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#181A1F] text-slate-600 dark:text-[#8A8F98] border border-slate-200 dark:border-white/10 font-semibold">
                      Khata #{selectedCustomer.id.slice(-4)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedCustomer.phone} • {selectedCustomer.address || 'Address not set'}
                  </p>
                </div>

                {/* Quick Give Udhaar / Receive Repayment Action Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsCreditModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>+ Give Udhaar</span>
                  </button>

                  <button
                    onClick={() => setIsRepayModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    <span>✓ Receive Payment</span>
                  </button>
                </div>
              </div>

              {/* Tally Metrics for this Customer */}
              <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50/80 dark:bg-[#181A1F] rounded-2xl border border-slate-100 dark:border-white/[0.08] text-center">
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Credit Given</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-[#EDEEF0]">
                    {formatCurrency(selectedCustomer.total_credit || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Paid Back</span>
                  <span className="text-sm font-bold text-emerald-700">
                    {formatCurrency(selectedCustomer.total_paid || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Current Balance</span>
                  <span className="text-base font-bold text-amber-700">
                    {formatCurrency(selectedCustomer.balance || 0)}
                  </span>
                </div>
              </div>

              {/* Transaction Ledger Timeline */}
              <div className="flex-1 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {t.customers.ledgerHistory}
                </h4>

                {customerTransactions.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm">
                    No transactions recorded for this customer yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {customerTransactions.map(tx => (
                      <div
                        key={tx.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                          tx.type === 'credit'
                            ? 'bg-amber-50/40 dark:bg-amber-950/25 border-amber-200/60 dark:border-amber-800/40'
                            : 'bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-200/60 dark:border-emerald-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                              tx.type === 'credit'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {tx.type === 'credit' ? '↑' : '↓'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 dark:text-[#EDEEF0]">
                              {tx.type === 'credit' ? 'Credit Added (Udhaar)' : 'Repayment Received'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[#8A8F98]">
                              {tx.notes} •{' '}
                              {new Date(tx.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short'
                              })}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`text-sm font-bold ${
                              tx.type === 'credit' ? 'text-amber-800' : 'text-emerald-700'
                            }`}
                          >
                            {tx.type === 'credit' ? '+' : '-'} {formatCurrency(tx.amount)}
                          </span>
                          {tx.payment_method && (
                            <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                              Via {tx.payment_method}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* WhatsApp Reminder Bar */}
              {(selectedCustomer.balance || 0) > 0 && (
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs text-slate-500">
                    Send formal reminder via WhatsApp:
                  </div>
                  <button
                    onClick={() => handleOpenWhatsAppModal(selectedCustomer)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp Reminder</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <Users className="w-12 h-12 text-slate-300 mb-3" />
              <p className="font-medium text-slate-600">No customer selected</p>
              <p className="text-xs">Click a customer from the left list to view their ledger statement.</p>
            </div>
          )}
        </div>
      </div>

      {/* Give Credit Modal */}
      {isCreditModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-sm w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Give Udhaar to {selectedCustomer.name}
              </h3>
              <button
                onClick={() => setIsCreditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGiveCredit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={txAmount}
                  onChange={e => setTxAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Items / Notes</label>
                <input
                  type="text"
                  value={txNotes}
                  onChange={e => setTxNotes(e.target.value)}
                  placeholder="e.g. Atta, refined oil and sugar"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow transition-colors mt-2"
              >
                Add Credit Entry
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Receive Repayment Modal */}
      {isRepayModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-sm w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Receive Payment from {selectedCustomer.name}
              </h3>
              <button
                onClick={() => setIsRepayModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReceiveRepayment} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={txAmount}
                  onChange={e => setTxAmount(e.target.value)}
                  placeholder={`Pending: ₹${selectedCustomer.balance || 0}`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Payment Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRepayMethod('cash')}
                    className={`py-2 rounded-xl text-xs font-bold ${
                      repayMethod === 'cash'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setRepayMethod('upi')}
                    className={`py-2 rounded-xl text-xs font-bold ${
                      repayMethod === 'upi'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    UPI / GPay
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Notes</label>
                <input
                  type="text"
                  value={txNotes}
                  onChange={e => setTxNotes(e.target.value)}
                  placeholder="e.g. Cleared monthly bill"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition-colors mt-2"
              >
                Confirm Payment Received
              </button>
            </form>
          </div>
        </div>
      )}

      {/* WhatsApp Reminder Modal */}
      {isWhatsAppModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-md w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 font-bold">
                <MessageSquare className="w-5 h-5" />
                <span>WhatsApp Payment Reminder</span>
              </div>
              <button
                onClick={() => setIsWhatsAppModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Reminder for <span className="font-bold text-slate-800">{selectedCustomer.name}</span>{' '}
              ({selectedCustomer.phone}) • Pending:{' '}
              <span className="font-bold text-amber-700">
                {formatCurrency(selectedCustomer.balance || 0)}
              </span>
            </p>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Customizable Message Text
              </label>
              <textarea
                rows={4}
                value={customWAMessage}
                onChange={e => {
                  setCustomWAMessage(e.target.value);
                  const phone = selectedCustomer.phone?.replace(/[^0-9]/g, '') || '';
                  const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;
                  setWaLink(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(e.target.value)}`);
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="text-[11px] text-slate-400 italic">
              Note: Clicking will open WhatsApp directly with this prefilled message for the customer.
            </div>

            <div className="flex gap-2 pt-2">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setIsWhatsAppModalOpen(false);
                  showToast('Opened WhatsApp link for customer reminder!', 'success');
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <span>Send via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={() => setIsWhatsAppModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-sm w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">{t.customers.addCustomer}</h3>
              <button
                onClick={() => setIsAddCustomerOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={e => setNewCustName(e.target.value)}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={newCustPhone}
                  onChange={e => setNewCustPhone(e.target.value)}
                  placeholder="+91 98250 12345"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Society / Address</label>
                <input
                  type="text"
                  value={newCustAddress}
                  onChange={e => setNewCustAddress(e.target.value)}
                  placeholder="e.g. B-14, Shanti Nagar"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Notes / Terms</label>
                <input
                  type="text"
                  value={newCustNotes}
                  onChange={e => setNewCustNotes(e.target.value)}
                  placeholder="e.g. Pays every month on 1st"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow mt-2"
              >
                Save Customer Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
