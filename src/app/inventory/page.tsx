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
  X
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

    repository.updateStock(adjustingProduct.id, change, 'Manual stock update');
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
          <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t.inventory.title}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.inventory.subtitle}</p>
        </div>

        <button
          onClick={() => setIsAddProductOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-semibold text-sm shadow-md shadow-[var(--emerald-primary)]/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.inventory.addProduct}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="matte-glass-card p-5 rounded-2xl">
          <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
            Total Inventory Valuation (Cost)
          </span>
          <span className="text-2xl font-bold font-mono text-[var(--text-primary)] tabular-nums">
            <AnimatedNumber value={totalValuation} prefix="₹" />
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">Total wholesale stock value in store</p>
        </div>

        <div className="matte-glass-card p-5 rounded-2xl">
          <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
            Total Unique SKUs
          </span>
          <span className="text-2xl font-bold font-mono text-[var(--text-primary)] tabular-nums">
            <AnimatedNumber value={products.length} suffix=" Products" />
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">Across 6 retail categories</p>
        </div>

        <div className="matte-glass-card p-5 rounded-2xl">
          <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
            Low Stock Alerts
          </span>
          <span className="text-2xl font-bold font-mono text-[var(--color-error)] tabular-nums">
            <AnimatedNumber value={lowStockCount} suffix=" Items" />
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">Running below safety reorder threshold</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="matte-glass-secondary p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between transition-colors">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search product, brand or SKU..."
            className="w-full matte-glass-card rounded-xl pl-10 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]/20 focus:border-[var(--emerald-primary)]"
          />
        </div>

        <div className="relative flex items-center matte-glass-secondary rounded-xl p-1 text-xs font-semibold">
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
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="inventoryFilterSlider"
                    className="absolute inset-0 bg-[var(--emerald-primary)] rounded-lg shadow-xs"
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
      <div className="matte-glass-primary rounded-3xl overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[var(--text-secondary)]">
            <thead className="bg-[var(--glass-secondary)] text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-divider)]">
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
            <tbody className="divide-y divide-[var(--border-divider)] font-medium">
              {filteredProducts.map(prod => {
                const isLow = prod.current_stock <= prod.low_stock_threshold;
                const margin = prod.selling_price - prod.purchase_price;
                const marginPercent = Math.round((margin / (prod.selling_price || 1)) * 100);

                return (
                  <tr key={prod.id} className="hover:bg-[var(--glass-secondary)] transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <span className="font-bold text-[var(--text-primary)] block">{prod.name}</span>
                        <span className="text-xs text-[var(--text-muted)] font-mono">{prod.sku}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)]">
                      {prod.category}
                    </td>
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)] font-mono">
                      {formatCurrency(prod.purchase_price)}
                    </td>
                    <td className="px-6 py-4 font-bold text-[var(--emerald-primary)] font-mono">
                      {formatCurrency(prod.selling_price)}
                    </td>
                    <td className="px-6 py-4 text-xs text-[var(--emerald-primary)] font-bold font-mono">
                      +{formatCurrency(margin)} ({marginPercent}%)
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold text-sm ${
                            isLow ? 'text-[var(--color-error)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {prod.current_stock} {prod.unit}s
                        </span>
                        {isLow && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-[var(--color-error)] border border-rose-500/20">
                            Low Stock!
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setAdjustingProduct(prod)}
                        className="px-3 py-1.5 rounded-xl matte-glass-card hover:bg-[var(--emerald-soft)] hover:text-[var(--emerald-primary)] text-[var(--text-primary)] text-xs font-bold transition-colors"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in">
          <div className="matte-glass-floating rounded-3xl p-6 max-w-sm w-full space-y-4 text-[var(--text-primary)]">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-divider)]">
              <div>
                <h3 className="font-bold text-base text-[var(--text-primary)]">Adjust Stock Quantity</h3>
                <p className="text-xs text-[var(--text-secondary)]">{adjustingProduct.name}</p>
              </div>
              <button
                onClick={() => setAdjustingProduct(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl matte-glass-secondary text-xs text-[var(--text-secondary)]">
              Current stock: <span className="font-bold text-[var(--text-primary)]">{adjustingProduct.current_stock} {adjustingProduct.unit}s</span>
            </div>

            <form onSubmit={handleStockAdjustment} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[var(--text-secondary)] block mb-1">
                  Quantity to Add or Deduct (Use +5 to add, -3 to deduct)
                </label>
                <input
                  type="number"
                  required
                  value={stockChangeQty}
                  onChange={e => setStockChangeQty(e.target.value)}
                  placeholder="e.g. +10 or -5"
                  className="w-full matte-glass-card rounded-xl px-4 py-2.5 text-base font-bold text-[var(--text-primary)] font-mono"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {[5, 10, 20, 50].map(qty => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setStockChangeQty(String(qty))}
                    className="py-1.5 rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald-primary)] font-bold text-xs hover:opacity-80 transition-opacity"
                  >
                    +{qty}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs mt-2 transition-all"
              >
                Confirm Stock Adjustment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in">
          <div className="matte-glass-floating rounded-3xl p-6 max-w-md w-full space-y-4 text-[var(--text-primary)]">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-divider)]">
              <h3 className="font-bold text-base text-[var(--text-primary)]">{t.inventory.addProduct}</h3>
              <button
                onClick={() => setIsAddProductOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Fortune Mustard Oil 1L"
                  className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                  >
                    <option value="Grains & Flours" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Grains & Flours</option>
                    <option value="Oils & Ghee" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Oils & Ghee</option>
                    <option value="Sugar & Salt" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Sugar & Salt</option>
                    <option value="Snacks & Packaged Food" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Snacks & Packaged Food</option>
                    <option value="Dairy" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Dairy</option>
                    <option value="Beverages" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Beverages</option>
                    <option value="Personal Care" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Personal Care</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Unit</label>
                  <select
                    value={unit}
                    onChange={e => setUnit(e.target.value as UnitType)}
                    className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)]"
                  >
                    <option value="packet" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Packet</option>
                    <option value="kg" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Kg</option>
                    <option value="gm" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Gm</option>
                    <option value="litre" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Litre</option>
                    <option value="piece" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Piece</option>
                    <option value="box" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Box</option>
                    <option value="bottle" className="bg-[var(--bg-main)] text-[var(--text-primary)]">Bottle</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Cost Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={purchasePrice}
                    onChange={e => setPurchasePrice(e.target.value)}
                    placeholder="120"
                    className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={sellingPrice}
                    onChange={e => setSellingPrice(e.target.value)}
                    placeholder="140"
                    className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Opening Stock</label>
                  <input
                    type="number"
                    required
                    value={currentStock}
                    onChange={e => setCurrentStock(e.target.value)}
                    placeholder="25"
                    className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Low Stock Alert Level</label>
                  <input
                    type="number"
                    value={threshold}
                    onChange={e => setThreshold(e.target.value)}
                    placeholder="5"
                    className="w-full matte-glass-card rounded-xl px-3 py-2 text-[var(--text-primary)] font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs mt-2 transition-all"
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
