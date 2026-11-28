'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Sparkles
} from 'lucide-react';

interface OCRItem {
  description: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
}

interface OCRResult {
  vendor_name: string;
  invoice_number: string;
  invoice_date: string;
  total_amount: number;
  tax_amount: number;
  items: OCRItem[];
}

export default function InvoicesOCRPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<OCRResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileUpload = async (file: File) => {
    setSelectedFile(file);
    setIsProcessing(true);
    setExtractedData(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch('/api/ocr', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error('OCR extraction failed');
      const data: OCRResult = await res.json();
      setExtractedData(data);
      showToast('Invoice extracted successfully! Please review before saving.', 'success');
    } catch (e: any) {
      showToast(e.message || 'Error processing invoice', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSample = async () => {
    setIsProcessing(true);
    setExtractedData(null);
    try {
      const formData = new FormData();
      formData.append('sampleType', 'mahavir_wholesaler');
      const res = await fetch('/api/ocr', {
        method: 'POST',
        body: formData
      });
      const data: OCRResult = await res.json();
      setExtractedData(data);
      showToast('Loaded Mahavir Wholesalers sample bill!', 'info');
    } catch (e: any) {
      showToast(e.message || 'Error loading sample', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveToExpenses = () => {
    if (!extractedData) return;

    repository.recordExpense({
      business_id: 'demo-business-001',
      category: 'Stock & Wholesale Purchase',
      amount: extractedData.total_amount,
      payment_method: 'bank_transfer',
      description: `Wholesale Bill ${extractedData.invoice_number} from ${extractedData.vendor_name}`,
      expense_date: extractedData.invoice_date
    });

    repository.saveInvoice({
      business_id: 'demo-business-001',
      invoice_type: 'vendor_bill',
      vendor_or_customer_name: extractedData.vendor_name,
      invoice_number: extractedData.invoice_number,
      total_amount: extractedData.total_amount,
      tax_amount: extractedData.tax_amount,
      invoice_date: extractedData.invoice_date,
      status: 'verified',
      items: extractedData.items.map((it, idx) => ({
        id: `ii-${Date.now()}-${idx}`,
        invoice_id: '',
        ...it
      }))
    });

    showToast('Invoice saved to expenses & documents ledger!', 'success');
    setExtractedData(null);
    setSelectedFile(null);
  };

  const handleSaveToInventoryStock = () => {
    if (!extractedData) return;

    extractedData.items.forEach(item => {
      // Find matching product
      const products = repository.getProducts();
      const match = products.find(p =>
        item.description.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
      );
      if (match) {
        repository.updateStock(match.id, item.quantity, `Stock received from ${extractedData.invoice_number}`);
      }
    });

    handleSaveToExpenses();
    showToast('Updated inventory stock quantities and saved wholesale expense!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t.invoices.title}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.invoices.subtitle}</p>
        </div>

        <button
          onClick={handleLoadSample}
          className="flex items-center gap-2 px-4 py-2 rounded-xl matte-glass-card hover:bg-[var(--emerald-soft)] hover:text-[var(--emerald-primary)] text-[var(--text-primary)] font-semibold text-xs transition-colors shadow-xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--emerald-primary)]" />
          <span>Try Sample Kirana Bill (Mahavir Wholesalers)</span>
        </button>
      </div>

      {/* Upload Zone - Matte Glass Dropzone with Delicate Border */}
      <div className="matte-glass-primary rounded-3xl p-8 border-2 border-dashed border-[var(--border-glass)] text-center hover:border-[var(--emerald-primary)]/50 transition-colors">
        <input
          type="file"
          id="invoiceUpload"
          accept="image/*,.pdf"
          className="hidden"
          onChange={e => {
            if (e.target.files && e.target.files[0]) {
              handleFileUpload(e.target.files[0]);
            }
          }}
        />
        <label htmlFor="invoiceUpload" className="cursor-pointer flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald-primary)] flex items-center justify-center mb-4">
            <UploadCloud className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-base text-[var(--text-primary)] mb-1">
            {t.invoices.dropzoneTitle}
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">{t.invoices.supportedFormats}</p>
          <span className="px-4 py-2 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-semibold text-xs shadow-xs transition-colors">
            Select Photo / Invoice
          </span>
        </label>
      </div>

      {/* Processing State */}
      {isProcessing && (
        <div className="p-8 rounded-3xl matte-glass-primary text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[var(--emerald-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-bold text-sm text-[var(--text-primary)]">{t.invoices.extracting}</p>
          <p className="text-xs text-[var(--text-muted)]">
            Gemini Vision OCR is detecting vendor, line items, rates and tax details...
          </p>
        </div>
      )}

      {/* Extracted Review Screen */}
      {extractedData && (
        <div className="matte-glass-primary rounded-3xl p-6 border border-[var(--emerald-border)] space-y-6 animate-in fade-in text-[var(--text-primary)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-divider)]">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--emerald-primary)] animate-pulse" />
                <h3 className="font-bold text-lg text-[var(--text-primary)]">
                  {t.invoices.reviewHeader}
                </h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Review the items extracted by OCR. You can edit any value before saving.
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-[var(--text-muted)] block font-medium">Invoice Total</span>
              <span className="text-xl font-bold font-mono text-[var(--emerald-primary)]">
                {formatCurrency(extractedData.total_amount)}
              </span>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 matte-glass-secondary p-4 rounded-2xl text-xs">
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Vendor / Supplier</label>
              <input
                type="text"
                value={extractedData.vendor_name}
                onChange={e =>
                  setExtractedData({ ...extractedData, vendor_name: e.target.value })
                }
                className="w-full matte-glass-card rounded-xl px-3 py-1.5 font-bold text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Invoice Number</label>
              <input
                type="text"
                value={extractedData.invoice_number}
                onChange={e =>
                  setExtractedData({ ...extractedData, invoice_number: e.target.value })
                }
                className="w-full matte-glass-card rounded-xl px-3 py-1.5 font-bold text-[var(--text-primary)] font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Invoice Date</label>
              <input
                type="date"
                value={extractedData.invoice_date}
                onChange={e =>
                  setExtractedData({ ...extractedData, invoice_date: e.target.value })
                }
                className="w-full matte-glass-card rounded-xl px-3 py-1.5 font-bold text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Tax Amount (₹)</label>
              <input
                type="number"
                value={extractedData.tax_amount}
                onChange={e =>
                  setExtractedData({
                    ...extractedData,
                    tax_amount: parseFloat(e.target.value) || 0
                  })
                }
                className="w-full matte-glass-card rounded-xl px-3 py-1.5 font-bold text-[var(--text-primary)] font-mono"
              />
            </div>
          </div>

          {/* Line items table */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--text-muted)] mb-3">
              Extracted Line Items
            </h4>
            <div className="border border-[var(--border-divider)] rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs text-[var(--text-secondary)]">
                <thead className="bg-[var(--glass-secondary)] text-[var(--text-secondary)] font-bold uppercase border-b border-[var(--border-divider)]">
                  <tr>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Rate (₹)</th>
                    <th className="px-4 py-3 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-divider)] font-medium">
                  {extractedData.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[var(--glass-secondary)] transition-colors">
                      <td className="px-4 py-2.5 font-bold text-[var(--text-primary)]">
                        {item.description}
                      </td>
                      <td className="px-4 py-2.5">{item.quantity}</td>
                      <td className="px-4 py-2.5 font-mono">₹{item.unit_price}</td>
                      <td className="px-4 py-2.5 text-right font-bold font-mono text-[var(--text-primary)]">
                        ₹{item.total_amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Verification & Save CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[var(--border-divider)]">
            <div className="flex items-center gap-2 text-xs text-[var(--color-warning)] bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Financial records are only created upon your explicit confirmation below.</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleSaveToExpenses}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl matte-glass-card hover:bg-[var(--glass-card-hover)] text-[var(--text-primary)] font-bold text-xs transition-colors"
              >
                Save as Expense Voucher
              </button>
              <button
                onClick={handleSaveToInventoryStock}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify & Add to Stock & Expenses</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
