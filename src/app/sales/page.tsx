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
  Calendar,
  X,
  CreditCard,
  User,
  ShoppingBag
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
      showToast('Please add at least one item to the bill', 'error');
      return;
    }

    const selectedCust = customers.find(c => c.id === customerId);

    const newSale = repository.recordSale(
      {
        business_id: 'demo-business-001',
        customer_id: customerId || null,
        customer_name: selectedCust ? selectedCust.name : (customerName || 'Walk-in Customer'),
        total_amount: cartTotal,
        payment_method: paymentMethod,
        payment_status: paymentMethod === 'credit' ? 'pending' : 'paid',
        notes: 'Counter sales billing'
      },
      cartItems
    );

    showToast(`Bill ${newSale.invoice_number} created successfully!`, 'success');
    setIsModalOpen(false);
    setCartItems([]);
    setCustomerId('');
    setCustomerName('');
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">
            {t.sales.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8A8F98]">{t.sales.subtitle}</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 font-semibold text-sm shadow-md shadow-emerald-900/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.sales.newSale}</span>
        </button>
      </div>

      {/* Search, Filters and Summary */}
      <div className="bg-white dark:bg-[#121317] p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-3 transition-colors">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search invoice or customer..."
              className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/[0.08] rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-[#EDEEF0] placeholder-slate-400 dark:placeholder-[#5A5F68] focus:outline-none focus:ring-2 focus:ring-[#F2D74E]/30 focus:border-[#F2D74E]"
            />
          </div>

          <div className="text-xs text-slate-500 dark:text-[#8A8F98] font-medium">
            Total Bills: <span className="font-bold font-mono text-slate-800 dark:text-[#EDEEF0] tabular-nums"><AnimatedNumber value={filteredSales.length} /></span> (of {sales.length}) | Total Volume:{' '}
            <span className="font-bold text-emerald-700 dark:text-[#4ADE80] font-mono tabular-nums">
              <AnimatedNumber value={filteredSales.reduce((sum, s) => sum + Number(s.total_amount), 0)} prefix="₹" />
            </span>
          </div>
        </div>

        {/* Quick Filter Chips: Date & Payment Method */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-white/[0.06] text-xs">
          {/* Date Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <span className="text-slate-400 font-bold uppercase text-[10px] mr-1">Period:</span>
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
                      : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="salesDateFilterSlider"
                      className="absolute inset-0 bg-emerald-700 dark:bg-emerald-600 rounded-lg shadow-sm"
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
            <span className="text-slate-400 font-bold uppercase text-[10px] mr-1">Mode:</span>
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
                      : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="salesPaymentFilterSlider"
                      className="absolute inset-0 bg-slate-900 dark:bg-white/20 rounded-lg shadow-sm"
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

      {/* Sales Table */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600 dark:text-[#8A8F98]">
            <thead className="bg-slate-50/80 dark:bg-[#181A1F] text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A8F98] border-b border-slate-100 dark:border-white/[0.08]">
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
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] font-medium">
              {paginatedSales.map(sale => (
                <tr key={sale.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-[#EDEEF0]">{sale.invoice_number}</td>
                  <td className="px-6 py-4 text-slate-800 dark:text-[#EDEEF0] font-semibold">{sale.customer_name || 'Walk-in Customer'}</td>
                  <td className="px-6 py-4 text-xs text-slate-500 dark:text-[#8A8F98]">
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
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                        : sale.payment_method === 'upi'
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'
                    }`}>
                      {sale.payment_method}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-[#EDEEF0] font-mono tabular-nums">
                    {formatCurrency(sale.total_amount)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      sale.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="capitalize">{sale.payment_status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedInvoice(sale)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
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
        <div className="px-6 py-4 border-t border-slate-100 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-[#8A8F98] bg-slate-50/50 dark:bg-[#181A1F]/50">
          <div>
            Showing <span className="font-bold text-slate-800 dark:text-[#EDEEF0]">{(currentPage - 1) * pageSize + 1}</span> to{' '}
            <span className="font-bold text-slate-800 dark:text-[#EDEEF0]">{Math.min(currentPage * pageSize, filteredSales.length)}</span> of{' '}
            <span className="font-bold text-slate-800 dark:text-[#EDEEF0]">{filteredSales.length}</span> bills
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#181A1F] text-slate-700 dark:text-[#EDEEF0] hover:bg-slate-50 dark:hover:bg-[#181A1F]/80 disabled:opacity-40 font-semibold transition-colors"
            >
              Previous
            </button>
            <span className="px-2 font-bold text-slate-700 dark:text-[#EDEEF0]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#181A1F] text-slate-700 dark:text-[#EDEEF0] hover:bg-slate-50 dark:hover:bg-[#181A1F]/80 disabled:opacity-40 font-semibold transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* New Sale Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col text-slate-900 dark:text-[#EDEEF0]">
            <div className="p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-[#181A1F]">
              <h3 className="font-bold text-lg text-slate-900 dark:text-[#EDEEF0]">{t.sales.newSale}</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSale} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Customer selection */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                  Select Customer (Optional for Walk-in)
                </label>
                <select
                  value={customerId}
                  onChange={e => setCustomerId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Walk-in Customer (Counter)</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone || 'No phone'}) - Balance: ₹{c.balance || 0}
                    </option>
                  ))}
                </select>
              </div>

              {/* Add Items row */}
              <div className="p-4 bg-slate-50/80 dark:bg-[#181A1F] rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                  Add Product Item
                </span>
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-8">
                    <select
                      value={selectedProductId}
                      onChange={e => setSelectedProductId(e.target.value)}
                      className="w-full bg-white dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-[#EDEEF0]"
                    >
                      <option value="">Choose item...</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>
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
                      className="w-full bg-white dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-2 py-2 text-xs text-center text-slate-800 dark:text-[#EDEEF0]"
                    />
                  </div>
                  <div className="col-span-2">
                    <button
                      type="button"
                      onClick={handleAddItemToCart}
                      disabled={!selectedProductId}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Cart Items List */}
              {cartItems.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                    Items on Bill
                  </span>
                  <div className="divide-y divide-slate-100 bg-slate-50 rounded-2xl p-3 border border-slate-100 text-xs">
                    {cartItems.map((item, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-800">{item.product_name}</p>
                          <p className="text-slate-400">
                            {item.quantity} × ₹{item.unit_price}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-900">
                            ₹{item.total_price.toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="text-rose-500 hover:text-rose-700 font-bold"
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
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block">Total Amount</span>
                  <span className="text-xl font-bold text-emerald-700">
                    {formatCurrency(cartTotal)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(['cash', 'upi', 'credit'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMethod(mode)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        paymentMethod === mode
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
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
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-emerald-700/20 transition-all mt-4"
              >
                Save & Generate Bill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Printable View Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-md w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="text-center pb-4 border-b border-dashed border-slate-300">
              <h3 className="font-bold text-lg text-slate-900">Shree Ganesh General Store</h3>
              <p className="text-xs text-slate-500">Shop 12, Main Bazaar, Sector 4, Gandhinagar</p>
              <p className="text-xs text-slate-500">Phone: +91 98765 43210</p>
              <div className="mt-3 inline-block bg-slate-100 px-3 py-1 rounded-full text-xs font-bold text-slate-700">
                {selectedInvoice.invoice_number}
              </div>
            </div>

            <div className="text-xs space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>Date:</span>
                <span className="font-bold text-slate-800">
                  {new Date(selectedInvoice.created_at).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-bold text-slate-800">
                  {selectedInvoice.customer_name || 'Walk-in'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Payment Mode:</span>
                <span className="font-bold uppercase text-slate-800">
                  {selectedInvoice.payment_method}
                </span>
              </div>
            </div>

            <div className="py-2 border-t border-b border-dashed border-slate-200">
              <span className="text-xs font-bold block mb-2 text-slate-800">Items:</span>
              <div className="space-y-1.5 text-xs">
                {selectedInvoice.items?.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>
                    <span className="font-bold">₹{item.total_price}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between text-base font-bold text-slate-900 pt-2">
              <span>Total Bill:</span>
              <span className="text-emerald-700">{formatCurrency(selectedInvoice.total_amount)}</span>
            </div>

            <div className="text-center pt-2 text-[11px] text-slate-400">
              Thank you for shopping with us! Visit again.
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow hover:bg-emerald-700"
              >
                Print Receipt
              </button>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200"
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
