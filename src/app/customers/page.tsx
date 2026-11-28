'use client';

import React, { useState, useEffect } from 'react';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  SegmentedTabs,
  Modal,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Customer, CustomerTransaction } from '@/types/database';
import {
  Users,
  Plus,
  Search,
  MessageSquare,
  ArrowUpRight,
  ArrowDownLeft,
  ExternalLink,
  CheckCircle2,
  Clock
} from 'lucide-react';

export default function CustomersPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending'>('all');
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
    setCustomers(repository.getCustomers());
    const onUpdated = () => setCustomers(repository.getCustomers());
    window.addEventListener('vendora:data-updated', onUpdated);
    return () => window.removeEventListener('vendora:data-updated', onUpdated);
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
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.phone || '').includes(searchQuery);
    if (filterMode === 'pending') {
      return matchesSearch && (c.balance || 0) > 0;
    }
    return matchesSearch;
  });

  const pendingCustomersList = customers.filter(c => (c.balance || 0) > 0);
  const totalOutstanding = customers.reduce((sum, c) => sum + (c.balance || 0), 0);
  const topOverdue = [...pendingCustomersList]
    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
    .slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title={t.customers.title}
        subtitle="Manage credit khata accounts, record repayments, and send WhatsApp reminders"
        actions={
          <Button onClick={() => setIsAddCustomerOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>{t.customers.addCustomer}</span>
          </Button>
        }
      />

      {/* Compact Udhaar Summary Strip */}
      <Surface className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Total Outstanding Udhaar</span>
          <span className="text-xl font-semibold text-[var(--warn-text)] tabular-nums mt-0.5 block">
            {formatCurrency(totalOutstanding)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">Receivable across all khatas</span>
        </div>

        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Pending Customer Accounts</span>
          <span className="text-xl font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
            {pendingCustomersList.length} Customers
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">Ready for payment reminders</span>
        </div>

        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Registered Accounts</span>
          <span className="text-xl font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
            {customers.length} Total
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">Active store khata ledger</span>
        </div>
      </Surface>

      {/* Split Workspace: Customer Directory (Left 5 cols) + Customer Khata Statement (Right 7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Directory */}
        <Surface className="lg:col-span-5 overflow-hidden">
          <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-3 bg-[var(--bg-subtle)]/30">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search customer by name or phone..."
                className={`${inputClass} pl-9`}
                aria-label="Search customers"
              />
            </div>

            <SegmentedTabs
              value={filterMode}
              onChange={setFilterMode}
              options={[
                { id: 'all', label: 'All Customers', count: customers.length },
                { id: 'pending', label: 'Pending Udhaar', count: pendingCustomersList.length }
              ]}
            />
          </div>

          <div className="divide-y divide-[var(--border-subtle)] max-h-[600px] overflow-y-auto">
            {filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                No customers match your filter.
              </div>
            ) : (
              filteredCustomers.map(cust => {
                const isSelected = selectedCustomer?.id === cust.id;
                const balance = cust.balance || 0;
                const isHighDue = balance >= 4000;

                return (
                  <div
                    key={cust.id}
                    onClick={() => handleSelectCustomer(cust)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') handleSelectCustomer(cust);
                    }}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--brand-soft)] border-l-2 border-l-[var(--brand-primary)]'
                        : 'hover:bg-[var(--bg-subtle)]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {cust.name}
                        </h4>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {cust.phone || 'No phone number'}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-sm font-semibold tabular-nums block ${
                            isHighDue
                              ? 'text-[var(--error-text)]'
                              : balance > 0
                              ? 'text-[var(--warn-text)]'
                              : 'text-[var(--ok-text)]'
                          }`}
                        >
                          {formatCurrency(balance)}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {balance > 0 ? (isHighDue ? 'High due' : 'Pending') : 'Settled'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="truncate">{cust.notes || cust.address || 'Regular account'}</span>
                      {balance > 0 && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleOpenWhatsAppModal(cust);
                          }}
                          className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand-primary)] font-medium hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Remind</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Surface>

        {/* Right Detailed Khata Ledger */}
        <Surface className="lg:col-span-7 overflow-hidden min-h-[540px] flex flex-col">
          {selectedCustomer ? (
            <div className="flex-1 flex flex-col">
              {/* Customer Statement Header */}
              <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                      {selectedCustomer.name}
                    </h3>
                    <Badge tone="neutral">Khata #{selectedCustomer.id.slice(-4)}</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {selectedCustomer.phone} • {selectedCustomer.address || 'Address not recorded'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="amber"
                    size="sm"
                    onClick={() => setIsCreditModalOpen(true)}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Give Udhaar</span>
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsRepayModalOpen(true)}
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    <span>Receive Payment</span>
                  </Button>
                </div>
              </div>

              {/* Account Tally Strip */}
              <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 text-center">
                <div className="p-3.5">
                  <span className="text-[11px] text-[var(--text-muted)] block">Total Credit Given</span>
                  <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
                    {formatCurrency(selectedCustomer.total_credit || 0)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11px] text-[var(--text-muted)] block">Total Repaid</span>
                  <span className="text-sm font-semibold text-[var(--ok-text)] tabular-nums mt-0.5 block">
                    {formatCurrency(selectedCustomer.total_paid || 0)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11px] text-[var(--text-muted)] block">Outstanding Balance</span>
                  <span
                    className={`text-sm font-semibold tabular-nums mt-0.5 block ${
                      (selectedCustomer.balance || 0) > 0
                        ? 'text-[var(--warn-text)]'
                        : 'text-[var(--ok-text)]'
                    }`}
                  >
                    {formatCurrency(selectedCustomer.balance || 0)}
                  </span>
                </div>
              </div>

              {/* Chronological Transaction Ledger Table */}
              <div className="flex-1 overflow-x-auto">
                {customerTransactions.length === 0 ? (
                  <div className="text-center py-14 text-xs text-[var(--text-muted)]">
                    No credit or repayment entries recorded yet for {selectedCustomer.name}.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Entry</th>
                        <th className="px-4 py-2.5">Notes</th>
                        <th className="px-4 py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {customerTransactions.map(tx => (
                        <tr key={tx.id} className="hover:bg-[var(--bg-subtle)]/40">
                          <td className="px-4 py-2.5 text-[var(--text-muted)] whitespace-nowrap">
                            {new Date(tx.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: '2-digit'
                            })}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {tx.type === 'credit' ? (
                              <Badge tone="warning">
                                <Clock className="w-3 h-3" />
                                <span>Udhaar Given</span>
                              </Badge>
                            ) : (
                              <Badge tone="success">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>
                                  Repaid{tx.payment_method ? ` (${tx.payment_method.toUpperCase()})` : ''}
                                </span>
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                            {tx.notes || '-'}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                              tx.type === 'credit' ? 'text-[var(--warn-text)]' : 'text-[var(--ok-text)]'
                            }`}
                          >
                            {tx.type === 'credit' ? '+' : '-'} {formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* WhatsApp Reminder Footer */}
              {(selectedCustomer.balance || 0) > 0 && (
                <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--text-secondary)]">
                    Need to collect {formatCurrency(selectedCustomer.balance || 0)}?
                  </span>
                  <Button
                    size="sm"
                    onClick={() => handleOpenWhatsAppModal(selectedCustomer)}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Send WhatsApp Reminder</span>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center p-6 sm:p-8 space-y-6">
              <div className="text-center max-w-sm mx-auto space-y-2">
                <div className="w-10 h-10 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto text-[var(--text-muted)]">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Select a Customer Khata
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Choose any customer from the left list to review chronological credit history, record repayments, or send WhatsApp reminders.
                </p>
              </div>

              {topOverdue.length > 0 && (
                <div className="max-w-md mx-auto w-full border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    Quick Access — Highest Pending Balances
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {topOverdue.map(cust => (
                      <button
                        key={cust.id}
                        type="button"
                        onClick={() => handleSelectCustomer(cust)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-[var(--bg-subtle)]/50 transition-colors text-left"
                      >
                        <div>
                          <span className="font-medium text-[var(--text-primary)] block">
                            {cust.name}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">{cust.phone}</span>
                        </div>
                        <span className="font-semibold text-[var(--warn-text)] tabular-nums">
                          {formatCurrency(cust.balance || 0)} →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Surface>
      </div>

      {/* Give Credit Modal */}
      <Modal
        isOpen={isCreditModalOpen && Boolean(selectedCustomer)}
        onClose={() => setIsCreditModalOpen(false)}
        title={`Give Udhaar — ${selectedCustomer?.name || ''}`}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleGiveCredit} className="space-y-3.5">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Amount (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={txAmount}
              onChange={e => setTxAmount(e.target.value)}
              placeholder="e.g. 500"
              className={`${inputClass} font-semibold tabular-nums`}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Items / Notes
            </label>
            <input
              type="text"
              value={txNotes}
              onChange={e => setTxNotes(e.target.value)}
              placeholder="e.g. Atta, oil and sugar"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsCreditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="amber">
              Add Credit Entry
            </Button>
          </div>
        </form>
      </Modal>

      {/* Receive Repayment Modal */}
      <Modal
        isOpen={isRepayModalOpen && Boolean(selectedCustomer)}
        onClose={() => setIsRepayModalOpen(false)}
        title={`Receive Payment — ${selectedCustomer?.name || ''}`}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleReceiveRepayment} className="space-y-3.5">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Amount (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={txAmount}
              onChange={e => setTxAmount(e.target.value)}
              placeholder={`Pending: ₹${selectedCustomer?.balance || 0}`}
              className={`${inputClass} font-semibold tabular-nums`}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Payment Mode
            </label>
            <SegmentedTabs
              value={repayMethod}
              onChange={setRepayMethod}
              size="md"
              options={[
                { id: 'cash', label: 'Cash' },
                { id: 'upi', label: 'UPI / GPay' }
              ]}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Notes
            </label>
            <input
              type="text"
              value={txNotes}
              onChange={e => setTxNotes(e.target.value)}
              placeholder="e.g. Monthly khata settlement"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsRepayModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Payment</Button>
          </div>
        </form>
      </Modal>

      {/* WhatsApp Reminder Modal */}
      <Modal
        isOpen={isWhatsAppModalOpen && Boolean(selectedCustomer)}
        onClose={() => setIsWhatsAppModalOpen(false)}
        title="WhatsApp Payment Reminder"
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.name} (${selectedCustomer.phone}) • Due: ${formatCurrency(
                selectedCustomer.balance || 0
              )}`
            : ''
        }
        maxWidthClass="max-w-md"
      >
        {selectedCustomer && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                Message Text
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
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={() => setIsWhatsAppModalOpen(false)}>
                Close
              </Button>
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setIsWhatsAppModalOpen(false);
                  showToast('Opened WhatsApp reminder link!', 'success');
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white text-sm font-medium transition-colors"
              >
                <span>Open in WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Customer Modal */}
      <Modal
        isOpen={isAddCustomerOpen}
        onClose={() => setIsAddCustomerOpen(false)}
        title={t.customers.addCustomer}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleAddCustomer} className="space-y-3.5">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Customer Full Name *
            </label>
            <input
              type="text"
              required
              value={newCustName}
              onChange={e => setNewCustName(e.target.value)}
              placeholder="e.g. Ramesh Patel"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={newCustPhone}
              onChange={e => setNewCustPhone(e.target.value)}
              placeholder="+91 98250 12345"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Society / Address
            </label>
            <input
              type="text"
              value={newCustAddress}
              onChange={e => setNewCustAddress(e.target.value)}
              placeholder="e.g. B-14, Shanti Nagar"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Notes / Payment Terms
            </label>
            <input
              type="text"
              value={newCustNotes}
              onChange={e => setNewCustNotes(e.target.value)}
              placeholder="e.g. Monthly settlement on 1st"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsAddCustomerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Customer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
