'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Product, UnitType } from '@/types/database';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  ArrowUpDown,
  Filter,
  CheckCircle2,
  X,
  Edit2,
  TrendingDown
} from 'lucide-react';

export default function InventoryPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLowStockOnly, setFilterLowStockOnly] = useState(false);

  // Modals state
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [stockChangeQty, setStockChangeQty] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('Grains & Flours');
  const [unit, setUnit] = useState<UnitType>('packet');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [currentStock, setCurrentStock] = useState('');
  const [threshold, setThreshold] = useState('5');

  const loadData = () => {
    setProducts(repository.getProducts());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const added = repository.addProduct({
      business_id: 'demo-business-001',
      name,
      sku: sku || `SKU-${Date.now().toString().slice(-4)}`,
      category,
      unit,
      purchase_price: parseFloat(purchasePrice) || 0,
      selling_price: parseFloat(sellingPrice) || 0,
      current_stock: parseFloat(currentStock) || 0,
      low_stock_threshold: parseFloat(threshold) || 5
    });

    showToast(`Added product "${added.name}" to inventory!`, 'success');
    setIsAddProductOpen(false);
    setName('');
    setSku('');
    setPurchasePrice('');
    setSellingPrice('');
    setCurrentStock('');
    loadData();
  };

  const handleStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    const change = parseFloat(stockChangeQty);
    if (isNaN(change)) return;

    const updated = repository.updateStock(adjustingProduct.id, change, 'Manual stock update');
    showToast(`Stock updated for ${adjustingProduct.name}`, 'success');
    setAdjustingProduct(null);
    setStockChangeQty('');
    loadData();
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterLowStockOnly) {
      return matchesSearch && p.current_stock <= p.low_stock_threshold;
    }
    return matchesSearch;
  });

  const lowStockCount = products.filter(p => p.current_stock <= p.low_stock_threshold).length;
  const totalValuation = products.reduce((sum, p) => sum + p.purchase_price * p.current_stock, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight">
            {t.inventory.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8A8F98]">{t.inventory.subtitle}</p>
        </div>

        <button
          onClick={() => setIsAddProductOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 font-semibold text-sm shadow-md shadow-emerald-900/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.inventory.addProduct}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#121317] p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8A8F98] block mb-1">
            Total Inventory Valuation (Cost)
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={totalValuation} prefix="₹" />
          </span>
          <p className="text-xs text-slate-400 dark:text-[#5A5F68] mt-1">Total wholesale stock value in store</p>
        </div>

        <div className="bg-white dark:bg-[#121317] p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8A8F98] block mb-1">
            Total Unique SKUs
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 dark:text-[#EDEEF0] tabular-nums">
            <AnimatedNumber value={products.length} suffix=" Products" />
          </span>
          <p className="text-xs text-slate-400 dark:text-[#5A5F68] mt-1">Across 6 retail categories</p>
        </div>

        <div className="bg-white dark:bg-[#121317] p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs transition-colors">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8A8F98] block mb-1">
            Low Stock Alerts
          </span>
          <span className="text-2xl font-bold font-mono text-rose-600 dark:text-[#F87171] tabular-nums">
            <AnimatedNumber value={lowStockCount} suffix=" Items" />
          </span>
          <p className="text-xs text-slate-400 dark:text-[#5A5F68] mt-1">Running below safety reorder threshold</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#121317] p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col sm:flex-row gap-4 items-center justify-between transition-colors">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search product, brand or SKU..."
            className="w-full bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/[0.08] rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-[#EDEEF0] placeholder-slate-400 dark:placeholder-[#5A5F68] focus:outline-none focus:ring-2 focus:ring-[#F2D74E]/30 focus:border-[#F2D74E]"
          />
        </div>

        <div className="relative flex items-center bg-slate-100 dark:bg-[#181A1F] border border-slate-200/80 dark:border-white/[0.08] rounded-xl p-1 text-xs font-semibold">
          {[
            { id: false, label: 'All Products' },
            { id: true, label: 'Low Stock Alerts' }
          ].map(opt => {
            const isActive = filterLowStockOnly === opt.id;
            return (
              <button
                key={String(opt.id)}
                onClick={() => setFilterLowStockOnly(opt.id)}
                className={`relative px-3 py-1.5 rounded-lg transition-colors duration-200 z-10 flex items-center gap-1.5 ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-[#8A8F98] hover:text-slate-900 dark:hover:text-[#EDEEF0]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="inventoryFilterSlider"
                    className="absolute inset-0 bg-emerald-700 dark:bg-emerald-600 rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                {opt.id && <AlertTriangle className="w-3.5 h-3.5 relative z-10" />}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white dark:bg-[#121317] rounded-3xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600 dark:text-[#8A8F98]">
            <thead className="bg-slate-50/80 dark:bg-[#181A1F] text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A8F98] border-b border-slate-100 dark:border-white/[0.08]">
              <tr>
                <th className="px-6 py-4">Product Name</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Cost Price</th>
                <th className="px-6 py-4">Selling Price</th>
                <th className="px-6 py-4">Gross Margin</th>
                <th className="px-6 py-4">Stock Remaining</th>
                <th className="px-6 py-4 text-right">Quick Stock +/-</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] font-medium">
              {filteredProducts.map(prod => {
                const isLow = prod.current_stock <= prod.low_stock_threshold;
                const margin = prod.selling_price - prod.purchase_price;
                const marginPercent = Math.round((margin / (prod.selling_price || 1)) * 100);

                return (
                  <tr key={prod.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-[#EDEEF0] block">{prod.name}</span>
                        <span className="text-xs text-slate-400 dark:text-[#5A5F68]">{prod.sku}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600 dark:text-[#8A8F98]">
                      {prod.category}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700 dark:text-[#EDEEF0]">
                      {formatCurrency(prod.purchase_price)}
                    </td>
                    <td className="px-6 py-4 font-bold text-emerald-800 dark:text-[#4ADE80]">
                      {formatCurrency(prod.selling_price)}
                    </td>
                    <td className="px-6 py-4 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                      +{formatCurrency(margin)} ({marginPercent}%)
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold text-sm ${
                            isLow ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-[#EDEEF0]'
                          }`}
                        >
                          {prod.current_stock} {prod.unit}s
                        </span>
                        {isLow && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            Low Stock!
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setAdjustingProduct(prod)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#181A1F] hover:bg-emerald-50 dark:hover:bg-white/[0.08] hover:text-emerald-700 dark:hover:text-[#EDEEF0] text-slate-700 dark:text-[#EDEEF0] border border-transparent dark:border-white/10 text-xs font-bold transition-colors"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-sm w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">Adjust Stock Quantity</h3>
                <p className="text-xs text-slate-500">{adjustingProduct.name}</p>
              </div>
              <button
                onClick={() => setAdjustingProduct(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 text-xs text-slate-600">
              Current stock: <span className="font-bold">{adjustingProduct.current_stock} {adjustingProduct.unit}s</span>
            </div>

            <form onSubmit={handleStockAdjustment} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Quantity to Add or Deduct (Use +5 to add, -3 to deduct)
                </label>
                <input
                  type="number"
                  required
                  value={stockChangeQty}
                  onChange={e => setStockChangeQty(e.target.value)}
                  placeholder="e.g. +10 or -5"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-base font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {[5, 10, 20, 50].map(qty => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setStockChangeQty(String(qty))}
                    className="py-1.5 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-xs hover:bg-emerald-100"
                  >
                    +{qty}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow mt-2"
              >
                Confirm Stock Adjustment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 max-w-md w-full space-y-4 text-slate-900 dark:text-[#EDEEF0]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">{t.inventory.addProduct}</h3>
              <button
                onClick={() => setIsAddProductOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Fortune Mustard Oil 1L"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  >
                    <option value="Grains & Flours">Grains & Flours</option>
                    <option value="Oils & Ghee">Oils & Ghee</option>
                    <option value="Sugar & Salt">Sugar & Salt</option>
                    <option value="Snacks & Packaged Food">Snacks & Packaged Food</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Personal Care">Personal Care</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Unit</label>
                  <select
                    value={unit}
                    onChange={e => setUnit(e.target.value as UnitType)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  >
                    <option value="packet">Packet</option>
                    <option value="kg">Kg</option>
                    <option value="gm">Gm</option>
                    <option value="litre">Litre</option>
                    <option value="piece">Piece</option>
                    <option value="box">Box</option>
                    <option value="bottle">Bottle</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Cost Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={purchasePrice}
                    onChange={e => setPurchasePrice(e.target.value)}
                    placeholder="120"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={sellingPrice}
                    onChange={e => setSellingPrice(e.target.value)}
                    placeholder="140"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Opening Stock</label>
                  <input
                    type="number"
                    required
                    value={currentStock}
                    onChange={e => setCurrentStock(e.target.value)}
                    placeholder="25"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Low Stock Alert Level</label>
                  <input
                    type="number"
                    value={threshold}
                    onChange={e => setThreshold(e.target.value)}
                    placeholder="5"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow mt-2"
              >
                Save Product
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
