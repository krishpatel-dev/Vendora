'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { repository } from '@/lib/data/repository';
import {
  UploadCloud,
  Camera,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2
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
  ocrMode?: string;
  notice?: string;
}

export default function InvoicesOCRPage() {
  const { t, formatCurrency, showToast } = useApp();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<OCRResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [hasEdited, setHasEdited] = useState(false);
  const [savedSummary, setSavedSummary] = useState<{
    invoiceNumber: string;
    total: number;
    stockUpdated: boolean;
  } | null>(null);

  const handleFileUpload = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('File exceeds 10 MB limit. Please choose a smaller image or PDF.');
      return;
    }

    setSelectedFile(file);
    setErrorMsg(null);
    setSavedSummary(null);
    setHasEdited(false);
    setIsProcessing(true);
    setExtractedData(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch('/api/ocr', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error('Could not extract invoice details. Please try a clearer image.');
      const data: OCRResult = await res.json();
      setExtractedData(data);
      showToast(data.notice || 'Invoice extracted. Please verify fields before saving.', 'info');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error processing invoice';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSample = async () => {
    setErrorMsg(null);
    setSavedSummary(null);
    setHasEdited(false);
    setIsProcessing(true);
    setExtractedData(null);
    setSelectedFile(null);

    try {
      const formData = new FormData();
      formData.append('sampleType', 'mahavir_wholesaler');
      const res = await fetch('/api/ocr', {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Failed to load sample invoice');
      const data: OCRResult = await res.json();
      setExtractedData(data);
      showToast('Loaded Mahavir Wholesalers sample bill for review.', 'info');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error loading sample';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateItem = (
    idx: number,
    field: 'description' | 'quantity' | 'unit_price',
    rawVal: string
  ) => {
    if (!extractedData) return;
    setHasEdited(true);
    const updatedItems = extractedData.items.map((item, i) => {
      if (i !== idx) return item;
      const next = { ...item };
      if (field === 'description') {
        next.description = rawVal;
      } else if (field === 'quantity') {
        next.quantity = Math.max(0, parseFloat(rawVal) || 0);
        next.total_amount = Math.round(next.quantity * next.unit_price);
      } else if (field === 'unit_price') {
        next.unit_price = Math.max(0, parseFloat(rawVal) || 0);
        next.total_amount = Math.round(next.quantity * next.unit_price);
      }
      return next;
    });

    const itemsSum = updatedItems.reduce((s, it) => s + it.total_amount, 0);
    setExtractedData({
      ...extractedData,
      items: updatedItems,
      total_amount: itemsSum + (extractedData.tax_amount || 0)
    });
  };

  const handleSaveRecords = (updateInventory: boolean) => {
    if (!extractedData) return;

    if (updateInventory) {
      const products = repository.getProducts();
      extractedData.items.forEach(item => {
        const match = products.find(p =>
          item.description.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
        );
        if (match) {
          repository.updateStock(
            match.id,
            item.quantity,
            `Stock received from ${extractedData.invoice_number}`
          );
        }
      });
    }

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

    setSavedSummary({
      invoiceNumber: extractedData.invoice_number,
      total: extractedData.total_amount,
      stockUpdated: updateInventory
    });
    showToast(
      updateInventory
        ? 'Updated inventory stock and recorded wholesale expense!'
        : 'Saved wholesale bill to expenses ledger!',
      'success'
    );
    setExtractedData(null);
    setSelectedFile(null);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <PageHeader
        title={t.invoices.title}
        subtitle="Scan distributor or wholesale invoices to verify items before updating expenses and stock"
        actions={
          <Button variant="secondary" size="sm" onClick={handleLoadSample} disabled={isProcessing}>
            <FileText className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            <span>Load Sample Kirana Bill</span>
          </Button>
        }
      />

      {/* Post-save Confirmation & Clear Next Actions */}
      {savedSummary && (
        <Surface className="p-4 border-[var(--ok-border)] bg-[var(--ok-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[var(--ok-text)] shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-[var(--text-primary)]">
                Invoice {savedSummary.invoiceNumber} ({formatCurrency(savedSummary.total)}) recorded
              </p>
              <p className="text-[var(--text-secondary)] mt-0.5">
                {savedSummary.stockUpdated
                  ? 'Recorded in Expense Ledger and matched stock quantities incremented.'
                  : 'Recorded in Expense Ledger as Stock & Wholesale Purchase.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/expenses">
              <Button variant="secondary" size="sm">View Expenses</Button>
            </Link>
            {savedSummary.stockUpdated && (
              <Link href="/inventory">
                <Button size="sm">View Stock</Button>
              </Link>
            )}
          </div>
        </Surface>
      )}

      {/* Error State */}
      {errorMsg && (
        <Surface className="p-4 border-[var(--error-border)] bg-[var(--error-bg)] flex items-center justify-between gap-3 text-xs text-[var(--error-text)]">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="underline font-medium"
          >
            Dismiss
          </button>
        </Surface>
      )}

      {/* Purposeful Compact Upload Bar / Dropzone */}
      <Surface className="p-6 border-dashed border-[var(--border-strong)]">
        <input
          type="file"
          id="invoiceUpload"
          accept="image/jpeg,image/png,image/webp,.pdf"
          className="hidden"
          onChange={e => {
            if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
          }}
        />
        <input
          type="file"
          id="invoiceCamera"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={e => {
            if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
          }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {selectedFile ? `Selected: ${selectedFile.name}` : t.invoices.dropzoneTitle}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Supports JPG, PNG, WebP, or PDF up to 10 MB. Nothing is saved until you verify below.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="invoiceUpload"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white text-xs font-medium cursor-pointer transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload Bill</span>
            </label>
            <label
              htmlFor="invoiceCamera"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Take Photo</span>
            </label>
          </div>
        </div>
      </Surface>

      {/* Processing Indicator */}
      {isProcessing && (
        <Surface className="p-8 text-center space-y-2.5">
          <div className="w-7 h-7 border-2 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[var(--text-primary)]">{t.invoices.extracting}</p>
          <p className="text-xs text-[var(--text-muted)]">
            Reading supplier details, line items, quantities, and tax values...
          </p>
        </Surface>
      )}

      {/* Structured Editable Verification Form */}
      {extractedData && (
        <Surface className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {t.invoices.reviewHeader}
                </h3>
                <Badge tone={hasEdited ? 'success' : 'warning'}>
                  {hasEdited ? 'Edited by user — ready' : 'Extracted — verify before saving'}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Check supplier metadata and edit any extracted line item values directly in the table.
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[11px] text-[var(--text-muted)] block">Calculated Bill Total</span>
              <span className="text-lg font-semibold text-[var(--brand-primary)] tabular-nums">
                {formatCurrency(extractedData.total_amount)}
              </span>
            </div>
          </div>

          {/* Metadata Editable Inputs */}
          <div className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-3.5 border-b border-[var(--border-subtle)]">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Supplier Name
              </label>
              <input
                type="text"
                value={extractedData.vendor_name}
                onChange={e => {
                  setHasEdited(true);
                  setExtractedData({ ...extractedData, vendor_name: e.target.value });
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                value={extractedData.invoice_number}
                onChange={e => {
                  setHasEdited(true);
                  setExtractedData({ ...extractedData, invoice_number: e.target.value });
                }}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Invoice Date
              </label>
              <input
                type="date"
                value={extractedData.invoice_date}
                onChange={e => {
                  setHasEdited(true);
                  setExtractedData({ ...extractedData, invoice_date: e.target.value });
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                GST / Tax (₹)
              </label>
              <input
                type="number"
                value={extractedData.tax_amount}
                onChange={e => {
                  setHasEdited(true);
                  const tax = Math.max(0, parseFloat(e.target.value) || 0);
                  const itemsSum = extractedData.items.reduce((s, it) => s + it.total_amount, 0);
                  setExtractedData({
                    ...extractedData,
                    tax_amount: tax,
                    total_amount: itemsSum + tax
                  });
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          {/* Editable Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5">Item Description</th>
                  <th className="px-4 py-2.5 w-24">Qty</th>
                  <th className="px-4 py-2.5 w-28">Unit Rate (₹)</th>
                  <th className="px-4 py-2.5 text-right w-28">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {extractedData.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={item.description}
                        onChange={e => handleUpdateItem(idx, 'description', e.target.value)}
                        className={`${inputClass} h-8 text-xs`}
                        aria-label={`Item ${idx + 1} description`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        min={0}
                        value={item.quantity}
                        onChange={e => handleUpdateItem(idx, 'quantity', e.target.value)}
                        className={`${inputClass} h-8 text-xs tabular-nums`}
                        aria-label={`Item ${idx + 1} quantity`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        min={0}
                        value={item.unit_price}
                        onChange={e => handleUpdateItem(idx, 'unit_price', e.target.value)}
                        className={`${inputClass} h-8 text-xs tabular-nums`}
                        aria-label={`Item ${idx + 1} rate`}
                      />
                    </td>
                    <td className="px-4 py-2 text-right font-semibold text-[var(--text-primary)] tabular-nums">
                      ₹{item.total_amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer Verification Actions */}
          <div className="px-5 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setExtractedData(null);
                setSelectedFile(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5 text-[var(--error-text)]" />
              <span>Discard Draft</span>
            </Button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Button variant="secondary" onClick={() => handleSaveRecords(false)}>
                Save as Expense Only
              </Button>
              <Button onClick={() => handleSaveRecords(true)}>
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify & Add to Stock + Expenses</span>
              </Button>
            </div>
          </div>
        </Surface>
      )}
    </div>
  );
}
