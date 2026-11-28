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
import { Sale, Product, Customer } from '@/types/database';
import {
  Plus,
  Search,
  Printer,
  CheckCircle2,
  Clock,
  Receipt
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

  // New Sale Form State
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'credit'>('cash');
  const [cartItems, setCartItems] = useState<
    Array<{ product_id: string; product_name: string; quantity: number; unit_price: number; total_price: number }>
  >([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQty, setItemQty] = useState(1);

  const loadData = () => {
    setSales(repository.getSales());
    setProducts(repository.getProducts());
    setCustomers(repository.getCustomers());
  };

  useEffect(() => {
    loadData();
    const onUpdated = () => loadData();
    window.addEventListener('vendora:data-updated', onUpdated);
    return () => window.removeEventListener('vendora:data-updated', onUpdated);
  }, []);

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
  const cashVolume = filteredSales
    .filter(s => s.payment_method === 'cash')
    .reduce((sum, s) => sum + Number(s.total_amount), 0);
  const upiVolume = filteredSales
    .filter(s => s.payment_method === 'upi')
    .reduce((sum, s) => sum + Number(s.total_amount), 0);
  const creditVolume = filteredSales
    .filter(s => s.payment_method === 'credit')
    .reduce((sum, s) => sum + Number(s.total_amount), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title={t.sales.title}
        subtitle="Create counter bills, track payment modes, and print customer receipts"
        actions={
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>{t.sales.newSale}</span>
          </Button>
        }
      />

      {/* Compact Inline Summary Strip */}
      <Surface className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Filtered Billing Volume</span>
          <span className="text-lg font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
            {formatCurrency(totalSalesAmount)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            {filteredSales.length} invoices
          </span>
        </div>
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Cash Received</span>
          <span className="text-lg font-semibold text-[var(--ok-text)] tabular-nums mt-0.5 block">
            {formatCurrency(cashVolume)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">Counter drawer</span>
        </div>
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Digital UPI</span>
          <span className="text-lg font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
            {formatCurrency(upiVolume)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">GPay / PhonePe</span>
        </div>
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Credit / Udhaar Sales</span>
          <span className="text-lg font-semibold text-[var(--warn-text)] tabular-nums mt-0.5 block">
            {formatCurrency(creditVolume)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">Added to customer khatas</span>
        </div>
      </Surface>

      {/* Main Billing Table Surface */}
      <Surface className="overflow-hidden">
        {/* Search & Filter Controls */}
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
                placeholder="Search invoice # or customer name..."
                className={`${inputClass} pl-9`}
                aria-label="Search invoices"
              />
            </div>

            <div className="text-xs text-[var(--text-secondary)] tabular-nums">
              Showing <span className="font-semibold text-[var(--text-primary)]">{filteredSales.length}</span> of {sales.length} bills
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

            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Mode:
              </span>
              <SegmentedTabs
                tone="neutral"
                value={paymentFilter}
                onChange={v => {
                  setPaymentFilter(v);
                  setCurrentPage(1);
                }}
                options={[
                  { id: 'all', label: 'All' },
                  { id: 'cash', label: 'Cash' },
                  { id: 'upi', label: 'UPI' },
                  { id: 'credit', label: 'Udhaar' }
                ]}
              />
            </div>
          </div>
        </div>

        {/* Bills Table */}
        {paginatedSales.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Receipt className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">No matching bills found</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Try clearing your search query or switching date/payment filters.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setPaymentFilter('all');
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
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Payment Mode</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {paginatedSales.map(sale => (
                  <tr
                    key={sale.id}
                    className="hover:bg-[var(--bg-subtle)]/40 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {sale.invoice_number}
                    </td>
                    <td className="px-5 py-3 text-sm font-medium text-[var(--text-primary)]">
                      {sale.customer_name || 'Walk-in Customer'}
                    </td>
                    <td className="px-5 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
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
                    <td className="px-5 py-3 whitespace-nowrap">
                      <PaymentModeBadge mode={sale.payment_method} />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                      {formatCurrency(sale.total_amount)}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {sale.payment_status === 'paid' ? (
                        <Badge tone="success">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Paid</span>
                        </Badge>
                      ) : (
                        <Badge tone="warning">
                          <Clock className="w-3 h-3" />
                          <span className="capitalize">{sale.payment_status}</span>
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedInvoice(sale)}
                        title="View and print receipt"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Button>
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
            Showing <span className="font-medium text-[var(--text-primary)]">{filteredSales.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{' '}
            <span className="font-medium text-[var(--text-primary)]">{Math.min(currentPage * pageSize, filteredSales.length)}</span> of{' '}
            <span className="font-medium text-[var(--text-primary)]">{filteredSales.length}</span> bills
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

      {/* New Sale Bill Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t.sales.newSale}
        subtitle="Add items and choose customer payment method"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateSale} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
              Customer (Leave default for counter walk-in)
            </label>
            <select
              value={customerId}
              onChange={e => setCustomerId(e.target.value)}
              className={`${selectClass} w-full`}
            >
              <option value="">Walk-in Customer (Counter)</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone || 'No phone'}) — Bal: ₹{c.balance || 0}
                </option>
              ))}
            </select>
          </div>

          {/* Add Product Item Row */}
          <div className="p-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] space-y-2.5">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Add Item to Bill
            </span>
            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-7 sm:col-span-8">
                <select
                  value={selectedProductId}
                  onChange={e => setSelectedProductId(e.target.value)}
                  className={`${selectClass} w-full text-xs`}
                >
                  <option value="">Choose product...</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.selling_price}) • {p.current_stock} left
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-3 sm:col-span-2">
                <input
                  type="number"
                  min={1}
                  value={itemQty}
                  onChange={e => setItemQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className={`${inputClass} text-center px-2`}
                  aria-label="Item quantity"
                />
              </div>
              <div className="col-span-2">
                <Button
                  type="button"
                  onClick={handleAddItemToCart}
                  disabled={!selectedProductId}
                  className="w-full px-2"
                >
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Cart Items */}
          {cartItems.length > 0 && (
            <div className="border border-[var(--border-subtle)] rounded-lg overflow-hidden">
              <div className="divide-y divide-[var(--border-subtle)] text-xs">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">{item.product_name}</p>
                      <p className="text-[var(--text-muted)]">
                        {item.quantity} × ₹{item.unit_price}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                        ₹{item.total_price.toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-[var(--error-text)] hover:underline text-xs font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Total & Payment Mode */}
          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs text-[var(--text-muted)] block">Total Bill Amount</span>
              <span className="text-xl font-semibold text-[var(--brand-primary)] tabular-nums">
                {formatCurrency(cartTotal)}
              </span>
            </div>

            <SegmentedTabs
              value={paymentMethod}
              onChange={setPaymentMethod}
              size="md"
              options={[
                { id: 'cash', label: 'Cash' },
                { id: 'upi', label: 'UPI' },
                { id: 'credit', label: 'Udhaar' }
              ]}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={cartItems.length === 0}>
              Save & Generate Bill
            </Button>
          </div>
        </form>
      </Modal>

      {/* Printable Receipt Modal */}
      <Modal
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title="Tax & Counter Receipt"
        subtitle={selectedInvoice ? `Invoice ${selectedInvoice.invoice_number}` : ''}
        maxWidthClass="max-w-md"
      >
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="text-center pb-3 border-b border-dashed border-[var(--border-strong)]">
              <h4 className="font-semibold text-base text-[var(--text-primary)]">
                Shree Ganesh General Store & Kirana
              </h4>
              <p className="text-xs text-[var(--text-secondary)]">
                Shop 12, Main Bazaar, Sector 4, Gandhinagar
              </p>
              <p className="text-xs text-[var(--text-muted)]">Phone: +91 98765 43210</p>
              <div className="mt-2 inline-block px-2.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-mono font-medium border border-[var(--border-subtle)]">
                {selectedInvoice.invoice_number}
              </div>
            </div>

            <div className="text-xs space-y-1.5 text-[var(--text-secondary)]">
              <div className="flex justify-between">
                <span>Date & Time:</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {new Date(selectedInvoice.created_at).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {selectedInvoice.customer_name || 'Walk-in Customer'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Payment Mode:</span>
                <PaymentModeBadge mode={selectedInvoice.payment_method} />
              </div>
            </div>

            <div className="py-2.5 border-t border-b border-dashed border-[var(--border-strong)]">
              <div className="flex justify-between text-[11px] font-medium uppercase text-[var(--text-muted)] mb-2">
                <span>Item Details</span>
                <span>Total</span>
              </div>
              <div className="space-y-1.5 text-xs">
                {selectedInvoice.items?.map((item, i) => (
                  <div key={i} className="flex justify-between gap-2">
                    <span className="text-[var(--text-primary)]">
                      {item.product_name} × {item.quantity}
                    </span>
                    <span className="font-medium tabular-nums text-[var(--text-primary)]">
                      ₹{item.total_price.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center text-base font-semibold text-[var(--text-primary)]">
              <span>Grand Total</span>
              <span className="text-[var(--brand-primary)] tabular-nums">
                {formatCurrency(selectedInvoice.total_amount)}
              </span>
            </div>

            <p className="text-center text-[11px] text-[var(--text-muted)]">
              Thank you for shopping with us. Visit again!
            </p>

            <div className="flex gap-2 pt-2">
              <Button onClick={() => window.print()} className="flex-1">
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </Button>
              <Button variant="secondary" onClick={() => setSelectedInvoice(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
