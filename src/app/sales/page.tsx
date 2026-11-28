'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Sale, Product, Customer } from '@/types/database';
import {
  TrendingUp,
  Plus,
  Search,
  Printer,
  CheckCircle2,
  X
} from 'lucide-react';

export default function SalesPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'upi' | 'credit'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Sale | null>(null);

  // Form State
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'credit'>('cash');
  const [cartItems, setCartItems] = useState<Array<{ product_id: string; product_name: string; quantity: number; unit_price: number; total_price: number }>>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQty, setItemQty] = useState(1);

  const loadData = () => {
    setSales(repository.getSales());
    setProducts(repository.getProducts());
    setCustomers(repository.getCustomers());
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter Sales based on search, payment mode, and date filter
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const filteredSales = sales.filter(s => {
    const matchesSearch =
      (s.customer_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.invoice_number.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPayment =
      paymentFilter === 'all' || s.payment_method === paymentFilter;

    let matchesDate = true;
    if (dateFilter === 'today') {
      matchesDate = s.created_at.startsWith(todayStr);
    } else if (dateFilter === 'yesterday') {
      matchesDate = s.created_at.startsWith(yesterdayStr);
    } else if (dateFilter === '7days') {
      matchesDate = new Date(s.created_at) >= sevenDaysAgo;
    } else if (dateFilter === '30days') {
      matchesDate = new Date(s.created_at) >= thirtyDaysAgo;
    }

    return matchesSearch && matchesPayment && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / pageSize));
  const paginatedSales = filteredSales.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleAddItemToCart = () => {
    const prod = products.find(p => p.id === selectedProductId);
    if (!prod) return;

    const existingIndex = cartItems.findIndex(i => i.product_id === prod.id);
    if (existingIndex > -1) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += itemQty;
      updated[existingIndex].total_price = updated[existingIndex].quantity * prod.selling_price;
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          product_id: prod.id,
          product_name: prod.name,
          quantity: itemQty,
          unit_price: prod.selling_price,
          total_price: prod.selling_price * itemQty
        }
      ]);
    }

    setSelectedProductId('');
    setItemQty(1);
  };

  const handleRemoveItem = (index: number) => {
    setCartItems(cartItems.filter((_, i) => i !== index));
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.total_price, 0);

  const handleCreateSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      showToast('Please add at least one product to the sale bill', 'error');
      return;
    }

    const selectedCust = customers.find(c => c.id === customerId);
    const saleItems = cartItems.map(item => ({
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: item.total_price
    }));

    const sale = repository.recordSale(
      {
        business_id: 'demo-business-001',
        customer_id: customerId || undefined,
        customer_name: selectedCust?.name || customerName || 'Walk-in Customer',
        total_amount: cartTotal,
        payment_method: paymentMethod,
        payment_status: paymentMethod === 'credit' ? 'pending' : 'paid'
      },
      saleItems
    );

    showToast(`Bill #${sale.invoice_number} created successfully!`, 'success');
    setIsModalOpen(false);
    setCartItems([]);
    setCustomerId('');
    setCustomerName('');
    setPaymentMethod('cash');
    loadData();
    setSelectedInvoice(sale);
  };

  const totalSalesAmount = filteredSales.reduce((sum, s) => sum + Number(s.total_amount), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t.sales.title}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.sales.subtitle}</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-semibold text-sm shadow-md shadow-[var(--emerald-primary)]/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.sales.newSale}</span>
        </button>
      </div>

      {/* Filter Bar & Search */}
      <div className="matte-glass-secondary p-4 rounded-2xl space-y-3">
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
              placeholder="Search invoice or customer..."
              className="w-full matte-glass-card rounded-xl pl-10 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]/20 focus:border-[var(--emerald-primary)]"
            />
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Total Bills: <span className="font-bold text-[var(--text-primary)]">{filteredSales.length}</span> (of {sales.length}) | Total Volume: <span className="font-bold font-mono text-[var(--emerald-primary)]">{formatCurrency(totalSalesAmount)}</span>
          </div>
        </div>

        {/* Filter Pills with Motion Slider */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-divider)] text-xs">
          {/* Date Range Filters */}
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
                      layoutId="salesDateFilterSlider"
                      className="absolute inset-0 bg-[var(--emerald-primary)] rounded-lg shadow-xs"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Payment Mode Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <span className="text-[var(--text-muted)] font-bold uppercase text-[10px] mr-1">Mode:</span>
            {[
              { id: 'all', label: 'All Modes' },
              { id: 'cash', label: 'Cash' },
              { id: 'upi', label: 'UPI' },
              { id: 'credit', label: 'Udhaar' }
            ].map(tab => {
              const isActive = paymentFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setPaymentFilter(tab.id as any);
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
                      layoutId="salesPaymentFilterSlider"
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

      {/* Sales Table - Matte Glass Surface */}
      <div className="matte-glass-primary rounded-3xl overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[var(--text-secondary)]">
            <thead className="bg-[var(--glass-secondary)] text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-divider)]">
              <tr>
                <th className="px-6 py-4">Invoice #</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Date & Time</th>
                <th className="px-6 py-4">Payment Mode</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-divider)] font-medium">
              {paginatedSales.map(sale => (
                <tr key={sale.id} className="hover:bg-[var(--glass-secondary)] transition-colors">
                  <td className="px-6 py-4 font-bold text-[var(--text-primary)]">{sale.invoice_number}</td>
                  <td className="px-6 py-4 text-[var(--text-primary)] font-semibold">{sale.customer_name || 'Walk-in Customer'}</td>
                  <td className="px-6 py-4 text-xs text-[var(--text-muted)]">
                    {new Date(sale.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}{' '}
                    •{' '}
                    {new Date(sale.created_at).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                      sale.payment_method === 'cash'
                        ? 'bg-[var(--emerald-soft)] text-[var(--emerald-primary)] border border-[var(--emerald-border)]'
                        : sale.payment_method === 'upi'
                        ? 'bg-blue-500/10 text-[var(--color-info)] border border-blue-500/20'
                        : 'bg-amber-500/10 text-[var(--color-warning)] border border-amber-500/20'
                    }`}>
                      {sale.payment_method}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-[var(--text-primary)] font-mono tabular-nums">
                    {formatCurrency(sale.total_amount)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      sale.payment_status === 'paid' ? 'text-[var(--color-success)]' : 'text-[var(--color-warning)]'
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="capitalize">{sale.payment_status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedInvoice(sale)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--emerald-primary)] hover:bg-[var(--emerald-soft)] transition-colors"
                      title="View & Print Bill"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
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
            <span className="font-bold text-[var(--text-primary)]">{Math.min(currentPage * pageSize, filteredSales.length)}</span> of{' '}
            <span className="font-bold text-[var(--text-primary)]">{filteredSales.length}</span> bills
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

      {/* New Sale Modal - Matte Glass Floating Container */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in">
          <div className="matte-glass-floating rounded-3xl w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col text-[var(--text-primary)]">
            <div className="p-6 border-b border-[var(--border-divider)] flex items-center justify-between bg-[var(--glass-secondary)]">
              <h3 className="font-bold text-lg text-[var(--text-primary)]">{t.sales.newSale}</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-secondary)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSale} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Customer selection */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1.5">
                  Select Customer (Optional for Walk-in)
                </label>
                <select
                  value={customerId}
                  onChange={e => setCustomerId(e.target.value)}
                  className="w-full matte-glass-card rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]/20 focus:border-[var(--emerald-primary)]"
                >
                  <option value="" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Walk-in Customer (Counter)</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id} className="bg-[var(--bg-main)] text-[var(--text-primary)]">
                      {c.name} ({c.phone || 'No phone'}) - Balance: ₹{c.balance || 0}
                    </option>
                  ))}
                </select>
              </div>

              {/* Add Items row */}
              <div className="p-4 matte-glass-secondary rounded-2xl space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                  Add Product Item
                </span>
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-8">
                    <select
                      value={selectedProductId}
                      onChange={e => setSelectedProductId(e.target.value)}
                      className="w-full matte-glass-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    >
                      <option value="" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Choose item...</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id} className="bg-[var(--bg-main)] text-[var(--text-primary)]">
                          {p.name} (₹{p.selling_price}) - {p.current_stock} in stock
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={itemQty}
                      onChange={e => setItemQty(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full matte-glass-card rounded-xl px-2 py-2 text-xs text-center text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="col-span-2">
                    <button
                      type="button"
                      onClick={handleAddItemToCart}
                      disabled={!selectedProductId}
                      className="w-full py-2 bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] disabled:opacity-50 text-white rounded-xl text-xs font-bold"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Cart Items List */}
              {cartItems.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Items on Bill
                  </span>
                  <div className="divide-y divide-[var(--border-divider)] matte-glass-secondary rounded-2xl p-3 text-xs">
                    {cartItems.map((item, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-[var(--text-primary)]">{item.product_name}</p>
                          <p className="text-[var(--text-muted)]">
                            {item.quantity} × ₹{item.unit_price}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[var(--text-primary)] font-mono">
                            ₹{item.total_price.toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="text-[var(--color-error)] hover:opacity-80 font-bold"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total & Payment Method */}
              <div className="pt-2 border-t border-[var(--border-divider)] flex items-center justify-between">
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Total Amount</span>
                  <span className="text-xl font-bold text-[var(--emerald-primary)] font-mono">
                    {formatCurrency(cartTotal)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 matte-glass-secondary p-1 rounded-xl">
                  {(['cash', 'upi', 'credit'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMethod(mode)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        paymentMethod === mode
                          ? 'bg-[var(--emerald-primary)] text-white shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={cartItems.length === 0}
                className="w-full py-3 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-[var(--emerald-primary)]/20 transition-all mt-4"
              >
                Save & Generate Bill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Printable View Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in">
          <div className="matte-glass-floating rounded-3xl p-6 max-w-md w-full space-y-4 text-[var(--text-primary)]">
            <div className="text-center pb-4 border-b border-dashed border-[var(--border-divider)]">
              <h3 className="font-bold text-lg text-[var(--text-primary)]">Shree Ganesh General Store</h3>
              <p className="text-xs text-[var(--text-secondary)]">Shop 12, Main Bazaar, Sector 4, Gandhinagar</p>
              <p className="text-xs text-[var(--text-secondary)]">Phone: +91 98765 43210</p>
              <div className="mt-3 inline-block bg-[var(--emerald-soft)] text-[var(--emerald-primary)] px-3 py-1 rounded-full text-xs font-bold font-mono border border-[var(--emerald-border)]">
                {selectedInvoice.invoice_number}
              </div>
            </div>

            <div className="text-xs space-y-1 text-[var(--text-secondary)]">
              <div className="flex justify-between">
                <span>Date:</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {new Date(selectedInvoice.created_at).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {selectedInvoice.customer_name || 'Walk-in'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Payment Mode:</span>
                <span className="font-bold uppercase text-[var(--text-primary)]">
                  {selectedInvoice.payment_method}
                </span>
              </div>
            </div>

            <div className="py-2 border-t border-b border-dashed border-[var(--border-divider)]">
              <span className="text-xs font-bold block mb-2 text-[var(--text-primary)]">Items:</span>
              <div className="space-y-1.5 text-xs">
                {selectedInvoice.items?.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>
                    <span className="font-bold font-mono">₹{item.total_price}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between text-base font-bold text-[var(--text-primary)] pt-2">
              <span>Total Bill:</span>
              <span className="text-[var(--emerald-primary)] font-mono">{formatCurrency(selectedInvoice.total_amount)}</span>
            </div>

            <div className="text-center pt-2 text-[11px] text-[var(--text-muted)]">
              Thank you for shopping with us! Visit again.
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-[var(--emerald-primary)] text-white rounded-xl text-xs font-bold shadow-sm hover:bg-[var(--emerald-hover)] transition-all"
              >
                Print Receipt
              </button>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 bg-[var(--glass-secondary)] text-[var(--text-primary)] rounded-xl text-xs font-bold hover:bg-[var(--glass-primary)] border border-[var(--border-glass)] transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
