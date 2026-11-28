'use client';

import React, { useState, useEffect } from 'react';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  SegmentedTabs,
  Modal,
  inputClass,
  selectClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import { Product, UnitType } from '@/types/database';
import {
  Package,
  Plus,
  Search,
  AlertTriangle
} from 'lucide-react';

export default function InventoryPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockView, setStockView] = useState<'all' | 'low'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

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
    const onUpdated = () => loadData();
    window.addEventListener('vendora:data-updated', onUpdated);
    return () => window.removeEventListener('vendora:data-updated', onUpdated);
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

  const categories = Array.from(new Set(products.map(p => p.category))).sort();
  const lowStockCount = products.filter(p => p.current_stock <= p.low_stock_threshold).length;
  const totalValuation = products.reduce((sum, p) => sum + p.purchase_price * p.current_stock, 0);

  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    const matchesStock = stockView === 'all' || p.current_stock <= p.low_stock_threshold;
    return matchesSearch && matchesCategory && matchesStock;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title={t.inventory.title}
        subtitle="Track product prices, retail margins, stock levels, and low-stock reorders"
        actions={
          <Button onClick={() => setIsAddProductOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>{t.inventory.addProduct}</span>
          </Button>
        }
      />

      {/* Compact Inventory Summary Strip */}
      <Surface className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Total Stock Valuation (Cost)</span>
          <span className="text-xl font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
            {formatCurrency(totalValuation)}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">Wholesale cost of current inventory</span>
        </div>

        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Active Catalog SKUs</span>
          <span className="text-xl font-semibold text-[var(--text-primary)] tabular-nums mt-0.5 block">
            {products.length} Products
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">{categories.length} retail categories</span>
        </div>

        <div className="p-4">
          <span className="text-xs text-[var(--text-muted)] block">Low Stock Reorder Alerts</span>
          <span
            className={`text-xl font-semibold tabular-nums mt-0.5 block ${
              lowStockCount > 0 ? 'text-[var(--error-text)]' : 'text-[var(--ok-text)]'
            }`}
          >
            {lowStockCount} Items
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">At or below safety threshold</span>
        </div>
      </Surface>

      {/* Main Product Table */}
      <Surface className="overflow-hidden">
        <div className="p-4 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search product, brand, or SKU..."
                className={`${inputClass} pl-9`}
                aria-label="Search inventory"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className={`${selectClass} sm:w-48 text-xs`}
              aria-label="Filter by product category"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <SegmentedTabs
            value={stockView}
            onChange={setStockView}
            options={[
              { id: 'all', label: 'All Products', count: products.length },
              { id: 'low', label: 'Low Stock', count: lowStockCount }
            ]}
          />
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">No matching products found</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Try clearing your search or category filter.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setStockView('all');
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
                  <th className="px-5 py-3">Product Name & SKU</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Cost Price</th>
                  <th className="px-5 py-3 text-right">Selling Price</th>
                  <th className="px-5 py-3 text-right">Margin</th>
                  <th className="px-5 py-3">Stock Remaining</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredProducts.map(prod => {
                  const isLow = prod.current_stock <= prod.low_stock_threshold;
                  const margin = prod.selling_price - prod.purchase_price;
                  const marginPercent = Math.round((margin / (prod.selling_price || 1)) * 100);

                  return (
                    <tr key={prod.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                      <td className="px-5 py-3">
                        <span className="font-medium text-[var(--text-primary)] block">
                          {prod.name}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] font-mono">
                          {prod.sku}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <Badge tone="neutral">{prod.category}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatCurrency(prod.purchase_price)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        {formatCurrency(prod.selling_price)}
                      </td>
                      <td className="px-5 py-3 text-right text-xs font-medium text-[var(--ok-text)] tabular-nums whitespace-nowrap">
                        +{formatCurrency(margin)} ({marginPercent}%)
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold tabular-nums text-xs ${
                              isLow ? 'text-[var(--error-text)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {prod.current_stock} {prod.unit}s
                          </span>
                          {isLow && (
                            <Badge tone="warning">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Reorder (Min {prod.low_stock_threshold})</span>
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setAdjustingProduct(prod)}
                        >
                          Adjust Stock
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={Boolean(adjustingProduct)}
        onClose={() => setAdjustingProduct(null)}
        title="Adjust Stock Quantity"
        subtitle={adjustingProduct?.name}
        maxWidthClass="max-w-sm"
      >
        {adjustingProduct && (
          <form onSubmit={handleStockAdjustment} className="space-y-4">
            <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs flex justify-between">
              <span className="text-[var(--text-secondary)]">Current On-Hand Stock:</span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {adjustingProduct.current_stock} {adjustingProduct.unit}s
              </span>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Quantity Change (Use +10 to add, -5 to deduct)
              </label>
              <input
                type="number"
                required
                value={stockChangeQty}
                onChange={e => setStockChangeQty(e.target.value)}
                placeholder="e.g. +10 or -5"
                className={`${inputClass} font-semibold tabular-nums`}
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 20, 50].map(qty => (
                <Button
                  key={qty}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setStockChangeQty(String(qty))}
                >
                  +{qty}
                </Button>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setAdjustingProduct(null)}>
                Cancel
              </Button>
              <Button type="submit">Update Stock</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add New Product Modal */}
      <Modal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        title={t.inventory.addProduct}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddProduct} className="space-y-3.5 text-sm">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Product Title *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Fortune Mustard Oil 1L"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className={`${selectClass} w-full`}
              >
                <option value="Grains & Flours">Grains & Flours</option>
                <option value="Oils & Ghee">Oils & Ghee</option>
                <option value="Sugar & Salt">Sugar & Salt</option>
                <option value="Spices">Spices</option>
                <option value="Snacks & Packaged Food">Snacks & Packaged Food</option>
                <option value="Dairy">Dairy</option>
                <option value="Beverages">Beverages</option>
                <option value="Personal Care">Personal Care</option>
                <option value="Cleaning & Household">Cleaning & Household</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Unit
              </label>
              <select
                value={unit}
                onChange={e => setUnit(e.target.value as UnitType)}
                className={`${selectClass} w-full`}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Cost Price (₹) *
              </label>
              <input
                type="number"
                required
                value={purchasePrice}
                onChange={e => setPurchasePrice(e.target.value)}
                placeholder="120"
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                required
                value={sellingPrice}
                onChange={e => setSellingPrice(e.target.value)}
                placeholder="145"
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Opening Stock *
              </label>
              <input
                type="number"
                required
                value={currentStock}
                onChange={e => setCurrentStock(e.target.value)}
                placeholder="25"
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Low Stock Alert Level
              </label>
              <input
                type="number"
                value={threshold}
                onChange={e => setThreshold(e.target.value)}
                placeholder="5"
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsAddProductOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Product</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
