import { StructuredCommand } from './commandSchema';
import { repository } from '@/lib/data/repository';
import { syncEngine } from '@/lib/offline/sync';
import { DEMO_BUSINESS_ID } from '@/lib/data/mockData';
import { PaymentMethod, UnitType } from '@/types/database';
import { IntentAnalysisResult } from '@/types/assistant';

export interface ExecutionResult {
  success: boolean;
  message: string;
  data?: unknown;
  whatsappUrl?: string;
  deduplicated?: boolean;
}

export interface CommandDiffPreview {
  title: string;
  before?: string;
  after?: string;
  impactTone: 'positive' | 'warning' | 'danger' | 'neutral';
}

export const STORE_DATA_UPDATED_EVENT = 'vendora-store-data-updated';

export function notifyStoreDataUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORE_DATA_UPDATED_EVENT));
  }
}

function fmtInr(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

function getPeriodLabel(period?: string | null): string {
  switch (period) {
    case 'yesterday':
      return 'yesterday';
    case 'last_7d':
      return 'last 7 days';
    case 'last_30d':
      return 'last 30 days';
    case 'month':
      return 'this month';
    case 'year':
      return 'this year';
    case 'multi_year':
      return 'extended horizon';
    case 'all':
      return 'all time';
    default:
      return 'today';
  }
}

function getExceededHorizonMessage(
  entityType: 'sales' | 'udhaar' | 'expenses' | 'reports',
  durationNum: number,
  durationUnit: string = 'years',
  language?: string,
  clause?: string
): string {
  const isHindi = language === 'hi' || /\b(pichle|pichhle|saal|sal|dukan|ka|ki|ke|uplabdh|hisaab)\b/i.test(clause || '');
  const isGujarati = language === 'gu' || /[\u0A80-\u0AFF]/.test(clause || '');

  if (isHindi) {
    const hindiType = entityType === 'sales' ? 'sales' : entityType === 'udhaar' ? 'udhaar' : entityType === 'expenses' ? 'kharch' : 'report';
    return `Pichhle ${durationNum} ${durationUnit === 'years' ? 'saal' : durationUnit} ka koi ${hindiType} record uplabdh nahi hai. Dukan ka record pichhle 2 saal 2 mahine (26 mahine) tak ka hi uplabdh hai.`;
  }

  if (isGujarati) {
    const gujType = entityType === 'sales' ? 'વેચાણ' : entityType === 'udhaar' ? 'ઉધાર' : entityType === 'expenses' ? 'ખર્ચ' : 'રિપોર્ટ';
    return `છેલ્લા ${durationNum} ${durationUnit === 'years' ? 'વર્ષ' : durationUnit}નો કોઈ ${gujType} રેકોર્ડ ઉપલબ્ધ નથી. દુકાનનો રેકોર્ડ માત્ર છેલ્લા 2 વર્ષ 2 મહિના (26 મહિના) સુધીનો જ ઉપલબ્ધ છે.`;
  }

  return `No ${entityType} records exist for the last ${durationNum} ${durationUnit}. Store records are only available for the last 2 years and 2 months (26 months).`;
}

function toLocalYmd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isIsoInPeriod(
  isoOrDate: string,
  period: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all' = 'today',
  specificDate?: string | null
): boolean {
  if (!isoOrDate) return false;
  const now = new Date();
  const todayStr = toLocalYmd(now);
  const yest = new Date(now);
  yest.setDate(yest.getDate() - 1);
  const yesterdayStr = toLocalYmd(yest);
  const dayPart = isoOrDate.includes('T') ? toLocalYmd(new Date(isoOrDate)) : isoOrDate.slice(0, 10);

  if (specificDate) return dayPart === specificDate;
  if (period === 'all' || period === 'multi_year') return true;
  if (period === 'today') return dayPart === todayStr;
  if (period === 'yesterday') return dayPart === yesterdayStr;
  if (period === 'month') return dayPart.startsWith(todayStr.slice(0, 7));
  if (period === 'year') {
    const cutoff = new Date(now);
    cutoff.setFullYear(cutoff.getFullYear() - 1);
    cutoff.setHours(0, 0, 0, 0);
    return new Date(isoOrDate).getTime() >= cutoff.getTime();
  }

  const days = period === 'last_7d' ? 7 : 30;
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);
  cutoff.setHours(0, 0, 0, 0);
  return new Date(isoOrDate).getTime() >= cutoff.getTime();
}

/**
 * Generates live before -> after preview metadata for confirmation cards before executing mutations.
 */
export function getCommandDiffPreview(cmd: StructuredCommand): CommandDiffPreview {
  const e = cmd.entities;
  switch (cmd.action) {
    case 'CREATE_CREDIT': {
      const cust = e.customer_id
        ? repository.getCustomerById(e.customer_id)
        : e.customer_name
        ? repository.findCustomersByName(e.customer_name).exactMatch
        : null;
      const cur = Number(cust?.balance || 0);
      const amt = Number(e.amount || 0);
      return {
        title: `Add Udhaar Credit • ${cust?.name || e.customer_name || 'Customer'}`,
        before: cust ? `Balance: ${fmtInr(cur)}` : 'New / matched customer',
        after: `Balance: ${fmtInr(cur + amt)} (+${fmtInr(amt)})`,
        impactTone: 'warning',
      };
    }
    case 'CREATE_REPAYMENT': {
      const cust = e.customer_id
        ? repository.getCustomerById(e.customer_id)
        : e.customer_name
        ? repository.findCustomersByName(e.customer_name).exactMatch
        : null;
      const cur = Number(cust?.balance || 0);
      const amt = Number(e.amount || 0);
      return {
        title: `Receive Udhaar Repayment • ${cust?.name || e.customer_name || 'Customer'}`,
        before: `Balance: ${fmtInr(cur)}`,
        after: `Balance: ${fmtInr(Math.max(0, cur - amt))} (-${fmtInr(amt)})`,
        impactTone: 'positive',
      };
    }
    case 'ADD_STOCK':
    case 'REDUCE_STOCK':
    case 'UPDATE_STOCK': {
      const prod = e.product_id
        ? repository.getProductById(e.product_id)
        : e.product_name
        ? repository.findProductsByName(e.product_name).exactMatch
        : null;
      const cur = Number(prod?.current_stock || 0);
      const qty = Number(e.quantity || 0);
      const next =
        cmd.action === 'ADD_STOCK'
          ? cur + qty
          : cmd.action === 'REDUCE_STOCK'
          ? cur - qty
          : qty;
      return {
        title: `${cmd.action === 'ADD_STOCK' ? 'Add' : cmd.action === 'REDUCE_STOCK' ? 'Reduce' : 'Set'} Stock • ${prod?.name || e.product_name || 'Product'}`,
        before: `Stock: ${cur} ${prod?.unit || e.unit || 'units'}`,
        after: `Stock: ${next} ${prod?.unit || e.unit || 'units'}`,
        impactTone: cmd.action === 'REDUCE_STOCK' ? 'warning' : 'positive',
      };
    }
    case 'CREATE_SALE': {
      const amt = Number(e.amount || 0);
      const method = (e.payment_method || 'cash').toUpperCase();
      return {
        title: `Record New Sale (${method})`,
        before: 'New counter invoice',
        after:
          e.payment_method === 'mixed'
            ? `${fmtInr(amt)} (${fmtInr(e.cash_amount || 0)} Cash + ${fmtInr(e.credit_amount || 0)} Udhaar)`
            : `${fmtInr(amt)} • ${method}`,
        impactTone: 'positive',
      };
    }
    case 'UPDATE_SALE': {
      const sale = e.target_record_id ? repository.getSaleById(e.target_record_id) : repository.getSales()[0];
      return {
        title: `Update Sale ${sale?.invoice_number || ''}`,
        before: sale ? `${fmtInr(sale.total_amount)} (${sale.payment_method.toUpperCase()})` : 'Previous sale',
        after: `${fmtInr(Number(e.amount ?? sale?.total_amount ?? 0))} (${(e.payment_method || sale?.payment_method || 'cash').toUpperCase()})`,
        impactTone: 'warning',
      };
    }
    case 'DELETE_SALE': {
      const sale = e.target_record_id ? repository.getSaleById(e.target_record_id) : repository.getSales()[0];
      return {
        title: `Delete / Reverse Sale`,
        before: sale ? `${sale.invoice_number} • ${fmtInr(sale.total_amount)}` : e.target_label || 'Latest sale',
        after: 'Voided & reversed from active ledger',
        impactTone: 'danger',
      };
    }
    case 'CREATE_EXPENSE':
      return {
        title: `Record Expense • ${e.category || 'General'}`,
        before: 'New expense entry',
        after: `${fmtInr(Number(e.amount || 0))} (${(e.payment_method || 'cash').toUpperCase()})`,
        impactTone: 'warning',
      };
    case 'UPDATE_EXPENSE': {
      const exp = e.target_record_id ? repository.getExpenseById(e.target_record_id) : repository.getExpenses()[0];
      return {
        title: `Update Expense • ${exp?.category || e.category || ''}`,
        before: exp ? fmtInr(exp.amount) : 'Previous expense',
        after: fmtInr(Number(e.amount ?? exp?.amount ?? 0)),
        impactTone: 'warning',
      };
    }
    case 'DELETE_EXPENSE': {
      const exp = e.target_record_id ? repository.getExpenseById(e.target_record_id) : repository.getExpenses()[0];
      return {
        title: `Delete Expense`,
        before: exp ? `${exp.category} • ${fmtInr(exp.amount)}` : e.target_label || 'Expense record',
        after: 'Archived from active expenses',
        impactTone: 'danger',
      };
    }
    case 'UPDATE_PRODUCT': {
      const prod = e.product_id ? repository.getProductById(e.product_id) : null;
      return {
        title: `Update Product • ${prod?.name || e.product_name || ''}`,
        before: prod
          ? `Sell: ${fmtInr(prod.selling_price)} | Cost: ${fmtInr(prod.purchase_price)} | Min: ${prod.low_stock_threshold}`
          : 'Current settings',
        after:
          e.price != null
            ? `Selling price → ${fmtInr(e.price)}`
            : e.purchase_price != null
            ? `Purchase price → ${fmtInr(e.purchase_price)}`
            : `Low stock threshold → ${e.low_stock_threshold}`,
        impactTone: 'warning',
      };
    }
    case 'ARCHIVE_PRODUCT': {
      const prod = e.product_id ? repository.getProductById(e.product_id) : null;
      return {
        title: `Archive Product • ${prod?.name || e.product_name || ''}`,
        before: `Active catalog item`,
        after: 'Archived (historical invoices kept)',
        impactTone: 'danger',
      };
    }
    case 'CREATE_PRODUCT':
      return {
        title: `Create New Product • ${e.product_name || ''}`,
        before: 'New catalog SKU',
        after: `Selling ${fmtInr(Number(e.price || 0))} • Opening Stock: ${Number(e.quantity || 0)} ${e.unit || 'piece'}`,
        impactTone: 'positive',
      };
    case 'CREATE_CUSTOMER':
      return {
        title: `Add New Customer • ${e.customer_name || ''}`,
        before: 'New khata account',
        after: `${e.customer_name}${e.phone ? ` • ${e.phone}` : ''}`,
        impactTone: 'positive',
      };
    case 'UPDATE_CUSTOMER': {
      const cust = e.customer_id ? repository.getCustomerById(e.customer_id) : null;
      return {
        title: `Update Customer • ${cust?.name || e.customer_name || ''}`,
        before: `Phone: ${cust?.phone || 'None'}`,
        after: `Phone: ${e.phone || cust?.phone || 'Updated'}`,
        impactTone: 'warning',
      };
    }
    case 'DELETE_CUSTOMER':
      return {
        title: `Archive Customer • ${e.customer_name || ''}`,
        before: 'Active customer ledger',
        after: 'Archived safely',
        impactTone: 'danger',
      };
    case 'UPDATE_TRANSACTION':
      return {
        title: `Correct Customer Ledger Entry • ${e.customer_name || ''}`,
        before: e.target_label || 'Original transaction',
        after: `Corrected amount: ${fmtInr(Number(e.amount || 0))}`,
        impactTone: 'warning',
      };
    case 'DELETE_TRANSACTION':
      return {
        title: `Reverse Customer Ledger Entry`,
        before: e.target_label || 'Latest transaction',
        after: 'Reversed via audit entry',
        impactTone: 'danger',
      };
    default:
      return {
        title: cmd.action,
        after: cmd.preview_summary || cmd.spoken_response,
        impactTone: 'neutral',
      };
  }
}

export async function executeStructuredCommand(
  cmd: StructuredCommand,
  language: 'en' | 'hi' | 'gu' = 'en',
  idempotencyKey?: string
): Promise<ExecutionResult> {
  if (idempotencyKey && repository.hasExecutedIdempotencyKey(idempotencyKey)) {
    return {
      success: true,
      deduplicated: true,
      message: 'Duplicate submission safely skipped (already processed).',
    };
  }

  const businessId = await repository.getActiveBusinessId().catch(() => DEMO_BUSINESS_ID);
  const e = cmd.entities;
  const nowLocal = new Date();
  const todayStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;

  try {
    let result: ExecutionResult;

    switch (cmd.action) {
      // ================================================================
      // SALES CRUD
      // ================================================================
      case 'CREATE_SALE': {
        const amount = Number(e.amount || 0);
        if (amount <= 0) {
          return { success: false, message: 'Sale amount must be greater than zero.' };
        }
        let customerId = e.customer_id || null;
        let customerName = e.customer_name || undefined;

        if (!customerId && customerName) {
          const match = repository.findCustomersByName(customerName);
          if (match.exactMatch) {
            customerId = match.exactMatch.id;
            customerName = match.exactMatch.name;
          } else if (e.payment_method === 'credit' || e.payment_method === 'mixed') {
            return {
              success: false,
              message: `Customer "${customerName}" not found in directory. Please add them or pick an existing customer.`,
            };
          }
        }

        const method = (e.payment_method || 'cash') as PaymentMethod;
        const sale = repository.recordSale(
          {
            business_id: businessId,
            customer_id: customerId,
            customer_name: customerName || (method === 'cash' ? 'Counter Customer (Walk-in)' : 'Customer'),
            total_amount: amount,
            cash_amount: e.cash_amount ?? (method === 'cash' ? amount : 0),
            credit_amount: e.credit_amount ?? (method === 'credit' ? amount : 0),
            payment_method: method,
            payment_status: method === 'credit' ? 'pending' : method === 'mixed' ? 'partial' : 'paid',
            notes: e.notes || `Recorded via Voice Assistant: "${cmd.clause}"`,
          },
          []
        );

        await syncEngine.queueOperation(businessId, 'ADD_SALE', { sale_id: sale.id, amount }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Recorded ${method.toUpperCase()} sale ${sale.invoice_number} for ${fmtInr(amount)}.`,
          data: sale,
        };
        break;
      }

      case 'READ_SALES': {
        const isHorizonExceeded =
          e.period === 'multi_year' ||
          Boolean(e.notes?.includes('EXCEEDS_DATA_HORIZON')) ||
          (Boolean(e.duration_number) && e.duration_unit === 'years' && Number(e.duration_number) > 2);

        if (isHorizonExceeded) {
          const numYears = e.duration_number || 7;
          const unit = e.duration_unit || 'years';
          const msg = getExceededHorizonMessage('sales', numYears, unit, language, cmd.clause);
          result = {
            success: true,
            message: msg,
            data: { exceedsHorizon: true, requestedYears: numYears, maxSupportedMonths: 26 },
          };
          break;
        }

        const period = e.period === 'year' ? 'year' : (e.period || 'today');
        const report = repository.getPeriodReport(period, e.date || undefined);
        const label = e.date ? e.date : getPeriodLabel(period);
        const periodSales = repository.getSales().filter((s) => isIsoInPeriod(s.created_at, period, e.date));

        if (e.query_focus === 'average_bill') {
          const avg = report.salesCount > 0 ? Math.round(report.totalSales / report.salesCount) : 0;
          result = {
            success: true,
            message: `Average bill value for ${label} is ${fmtInr(avg)} across ${report.salesCount} bill(s) (Total: ${fmtInr(report.totalSales)}).`,
            data: { averageBill: avg, ...report },
          };
        } else if (e.query_focus === 'highest_sale') {
          if (periodSales.length === 0) {
            result = { success: true, message: `No sales bills were recorded for ${label}.` };
          } else {
            const topSale = [...periodSales].sort((a, b) => Number(b.total_amount) - Number(a.total_amount))[0];
            result = {
              success: true,
              message: `Highest bill for ${label} is ${topSale.invoice_number} for ${fmtInr(topSale.total_amount)} (${topSale.customer_name || 'Counter Customer'}, ${topSale.payment_method.toUpperCase()}).`,
              data: topSale,
            };
          }
        } else if (e.query_focus === 'comparison') {
          const todayRep = repository.getPeriodReport('today');
          const yestRep = repository.getPeriodReport('yesterday');
          const diff = todayRep.totalSales - yestRep.totalSales;
          const pct = yestRep.totalSales > 0 ? Math.round((diff / yestRep.totalSales) * 100) : null;
          result = {
            success: true,
            message: `Sales Comparison: Today ${fmtInr(todayRep.totalSales)} (${todayRep.salesCount} bills) vs Yesterday ${fmtInr(yestRep.totalSales)} (${yestRep.salesCount} bills) — ${diff >= 0 ? 'up' : 'down'} by ${fmtInr(Math.abs(diff))}${pct !== null ? ` (${pct >= 0 ? '+' : ''}${pct}%)` : ''}.`,
            data: { todayRep, yestRep, diff, pct },
          };
        } else if (e.query_focus === 'cash_drawer') {
          const cashRepayments = repository
            .getCustomerTransactions()
            .filter((t) => t.type === 'repayment' && (!t.payment_method || t.payment_method === 'cash') && isIsoInPeriod(t.created_at, period, e.date))
            .reduce((sum, t) => sum + Number(t.amount), 0);
          const totalCashIn = report.cashSales + cashRepayments;
          result = {
            success: true,
            message: `Cash drawer summary for ${label}: ${fmtInr(totalCashIn)} total cash collected (${fmtInr(report.cashSales)} from cash sales + ${fmtInr(cashRepayments)} from udhaar repayments). UPI sales: ${fmtInr(report.upiSales)}.`,
            data: { cashSales: report.cashSales, cashRepayments, totalCashIn, upiSales: report.upiSales },
          };
        } else if (e.query_focus === 'top_selling') {
          const itemTotals = new Map<string, { qty: number; revenue: number }>();
          for (const sale of periodSales) {
            for (const item of sale.items || []) {
              const name = item.product_name || 'Item';
              const cur = itemTotals.get(name) || { qty: 0, revenue: 0 };
              cur.qty += Number(item.quantity || 0);
              cur.revenue += Number(item.total_price || 0);
              itemTotals.set(name, cur);
            }
          }
          if (itemTotals.size === 0) {
            result = { success: true, message: `No itemized product quantities were recorded in ${label}. Total sales: ${fmtInr(report.totalSales)}.` };
          } else {
            const top = Array.from(itemTotals.entries())
              .sort((a, b) => b[1].qty - a[1].qty)
              .slice(0, 5)
              .map(([name, st]) => `${name} (${st.qty} sold, ${fmtInr(st.revenue)})`)
              .join(', ');
            result = {
              success: true,
              message: `Top-selling items for ${label}: ${top}.`,
              data: Array.from(itemTotals.entries()),
            };
          }
        } else if (e.query_focus === 'payment_split') {
          result = {
            success: true,
            message: `Sales breakdown for ${label}: Total ${fmtInr(report.totalSales)} (${report.salesCount} bills) — Cash ${fmtInr(report.cashSales)}, UPI ${fmtInr(report.upiSales)}, Udhaar Credit ${fmtInr(report.creditSales)}.`,
            data: report,
          };
        } else {
          result = {
            success: true,
            message: `Total sales for ${label}: ${fmtInr(report.totalSales)} across ${report.salesCount} bill(s) (Cash: ${fmtInr(report.cashSales)}, UPI: ${fmtInr(report.upiSales)}, Credit: ${fmtInr(report.creditSales)}).`,
            data: report,
          };
        }
        break;
      }

      case 'UPDATE_SALE': {
        const target = e.target_record_id ? repository.getSaleById(e.target_record_id) : repository.getSales()[0];
        if (!target) return { success: false, message: 'No matching sale found to update.' };
        const updated = repository.updateSale(target.id, {
          total_amount: e.amount !== undefined && e.amount !== null ? Number(e.amount) : undefined,
          payment_method: e.payment_method ? (e.payment_method as PaymentMethod) : undefined,
          notes: `Updated via Voice: "${cmd.clause}"`,
        });
        if (!updated) return { success: false, message: 'Unable to update sale.' };
        await syncEngine.queueOperation(businessId, 'UPDATE_SALE', { sale_id: updated.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Updated ${updated.invoice_number} to ${fmtInr(updated.total_amount)} (${updated.payment_method.toUpperCase()}).`,
          data: updated,
        };
        break;
      }

      case 'DELETE_SALE': {
        const target = e.target_record_id ? repository.getSaleById(e.target_record_id) : repository.getSales()[0];
        if (!target) return { success: false, message: 'No active sale found to delete.' };
        const deleted = repository.deleteSale(target.id, `Voice delete: "${cmd.clause}"`);
        if (!deleted) return { success: false, message: 'Unable to delete sale.' };
        await syncEngine.queueOperation(businessId, 'DELETE_SALE', { sale_id: target.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Deleted sale ${target.invoice_number} (${fmtInr(target.total_amount)}) and reversed any linked credit/stock safely.`,
          data: deleted,
        };
        break;
      }

      // ================================================================
      // CUSTOMERS & UDHAAR CRUD
      // ================================================================
      case 'CREATE_CUSTOMER': {
        const name = (e.customer_name || '').trim();
        if (!name) return { success: false, message: 'Customer name is required.' };
        const existing = repository.findCustomersByName(name).exactMatch;
        if (existing) {
          return {
            success: false,
            message: `Customer "${existing.name}" already exists (Pending udhaar: ${fmtInr(existing.balance || 0)}).`,
          };
        }
        const cust = repository.addCustomer({
          business_id: businessId,
          name,
          phone: e.phone || undefined,
          notes: 'Created via Voice Assistant',
        });
        await syncEngine.queueOperation(businessId, 'CREATE_CUSTOMER', { customer_id: cust.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Added new customer "${cust.name}"${cust.phone ? ` (${cust.phone})` : ''}.`,
          data: cust,
        };
        break;
      }

      case 'CREATE_CREDIT': {
        const amount = Number(e.amount || 0);
        if (amount <= 0) return { success: false, message: 'Credit amount must be positive.' };

        let customer = e.customer_id ? repository.getCustomerById(e.customer_id) : undefined;
        if (!customer && e.customer_name) {
          const lookup = repository.findCustomersByName(e.customer_name);
          if (lookup.exactMatch) {
            customer = lookup.exactMatch;
          } else if (e.notes === 'AUTO_CREATE_CUSTOMER') {
            customer = repository.addCustomer({
              business_id: businessId,
              name: e.customer_name,
              phone: e.phone || undefined,
              notes: 'Added via voice confirmation',
            });
          } else {
            return {
              success: false,
              message: `Customer "${e.customer_name}" not found. Confirm creating the customer first.`,
            };
          }
        }
        if (!customer) return { success: false, message: 'Customer could not be resolved.' };

        const prevBal = Number(customer.balance || 0);
        const tx = repository.recordCustomerCredit(
          customer.id,
          amount,
          `Voice udhaar credit: "${cmd.clause}"`
        );
        await syncEngine.queueOperation(businessId, 'ADD_CREDIT', { tx_id: tx.id, amount }, idempotencyKey);
        notifyStoreDataUpdated();
        const updatedCust = repository.getCustomerById(customer.id);
        result = {
          success: true,
          message: `Added ${fmtInr(amount)} udhaar for ${customer.name}. Balance: ${fmtInr(prevBal)} → ${fmtInr(updatedCust?.balance ?? prevBal + amount)}.`,
          data: tx,
        };
        break;
      }

      case 'CREATE_REPAYMENT': {
        const amount = Number(e.amount || 0);
        if (amount <= 0) return { success: false, message: 'Repayment amount must be positive.' };

        let customer = e.customer_id ? repository.getCustomerById(e.customer_id) : undefined;
        if (!customer && e.customer_name) {
          customer = repository.findCustomersByName(e.customer_name).exactMatch || undefined;
        }
        if (!customer) return { success: false, message: 'Customer not found for repayment.' };

        const prevBal = Number(customer.balance || 0);
        const payMethod = e.payment_method === 'upi' ? 'upi' : 'cash';
        const tx = repository.recordCustomerRepayment(
          customer.id,
          amount,
          payMethod,
          e.notes || `Voice repayment: "${cmd.clause}"`
        );
        await syncEngine.queueOperation(businessId, 'RECORD_REPAYMENT', { tx_id: tx.id, amount }, idempotencyKey);
        notifyStoreDataUpdated();
        const updatedCust = repository.getCustomerById(customer.id);
        result = {
          success: true,
          message: `Recorded ${fmtInr(amount)} ${payMethod.toUpperCase()} repayment from ${customer.name}. Remaining udhaar: ${fmtInr(prevBal)} → ${fmtInr(updatedCust?.balance ?? Math.max(0, prevBal - amount))}.`,
          data: tx,
        };
        break;
      }

      case 'READ_UDHAAR': {
        const isHorizonExceeded =
          e.period === 'multi_year' ||
          Boolean(e.notes?.includes('EXCEEDS_DATA_HORIZON')) ||
          (Boolean(e.duration_number) && e.duration_unit === 'years' && Number(e.duration_number) > 2);

        if (isHorizonExceeded) {
          const numYears = e.duration_number || 7;
          const unit = e.duration_unit || 'years';
          const msg = getExceededHorizonMessage('udhaar', numYears, unit, language, cmd.clause);
          result = {
            success: true,
            message: msg,
            data: { exceedsHorizon: true, requestedYears: numYears, maxSupportedMonths: 26 },
          };
          break;
        }

        if (e.customer_id || e.customer_name) {
          const cust = e.customer_id
            ? repository.getCustomerById(e.customer_id)
            : repository.findCustomersByName(e.customer_name || '').exactMatch;
          if (!cust) {
            result = { success: false, message: `Customer "${e.customer_name || ''}" was not found.` };
            break;
          }
          result = {
            success: true,
            message: `${cust.name} has ${fmtInr(cust.balance || 0)} pending udhaar (Total Credit: ${fmtInr(cust.total_credit || 0)}, Paid: ${fmtInr(cust.total_paid || 0)}).`,
            data: cust,
          };
          break;
        }

        if (e.query_focus === 'highest_debtor') {
          const report = repository.getPeriodReport('all');
          if (!report.highestDebtor) {
            result = { success: true, message: 'No customer currently has pending udhaar.' };
          } else {
            result = {
              success: true,
              message: `Highest pending udhaar is ${report.highestDebtor.name} owing ${fmtInr(report.highestDebtor.balance)} (Total store pending: ${fmtInr(report.totalOutstandingUdhaar)}).`,
              data: report.highestDebtor,
            };
          }
          break;
        }

        if (e.query_focus === 'top_debtors') {
          const topList = repository
            .getCustomers()
            .filter((c) => Number(c.balance || 0) > 0)
            .sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0))
            .slice(0, 5);
          if (topList.length === 0) {
            result = { success: true, message: 'No customer currently has pending udhaar.' };
          } else {
            const summary = topList.map((c, idx) => `${idx + 1}. ${c.name} (${fmtInr(Number(c.balance || 0))})`).join(', ');
            result = {
              success: true,
              message: `Top ${topList.length} pending udhaar customers: ${summary}.`,
              data: topList,
            };
          }
          break;
        }

        if (e.query_focus === 'credit_takers') {
          const period = e.period || 'last_7d';
          const periodCredits = repository
            .getCustomerTransactions()
            .filter((t) => t.type === 'credit' && isIsoInPeriod(t.created_at, period, e.date));
          const grouped = new Map<string, { name: string; taken: number; count: number; currentBalance: number }>();

          for (const tx of periodCredits) {
            const cust = repository.getCustomerById(tx.customer_id);
            const name = cust?.name || tx.customer_name || 'Customer';
            const existing = grouped.get(tx.customer_id) || {
              name,
              taken: 0,
              count: 0,
              currentBalance: Number(cust?.balance || 0),
            };
            existing.taken += Number(tx.amount || 0);
            existing.count += 1;
            grouped.set(tx.customer_id, existing);
          }

          if (grouped.size === 0) {
            result = {
              success: true,
              message: `No customers took new udhaar in ${getPeriodLabel(period)}.`,
              data: [],
            };
          } else {
            const sorted = Array.from(grouped.values()).sort((a, b) => b.taken - a.taken);
            const totalCreditTaken = sorted.reduce((s, x) => s + x.taken, 0);
            const totalPending = sorted.reduce((s, x) => s + x.currentBalance, 0);
            const namesSummary = sorted
              .slice(0, 8)
              .map((c) => `${c.name} (${fmtInr(c.taken)} taken, Bal: ${fmtInr(c.currentBalance)})`)
              .join(', ');
            const moreText = sorted.length > 8 ? ` (+${sorted.length - 8} more)` : '';
            result = {
              success: true,
              message: `In ${getPeriodLabel(period)}, ${sorted.length} customer(s) have udhaar records totaling ${fmtInr(totalCreditTaken)} (Pending balance: ${fmtInr(totalPending)}): ${namesSummary}${moreText}.`,
              data: sorted,
            };
          }
          break;
        }

        if (e.query_focus === 'recent_payers') {
          const period = e.period || 'last_7d';
          const periodTxs = repository
            .getCustomerTransactions()
            .filter((t) => isIsoInPeriod(t.created_at, period, e.date));

          if (e.notes === 'LIST_PERIOD_CUSTOMERS') {
            const grouped = new Map<string, { credit: number; repaid: number; balance: number }>();
            for (const tx of periodTxs) {
              const name = tx.customer_name || 'Customer';
              const entry = grouped.get(name) || { credit: 0, repaid: 0, balance: 0 };
              if (tx.type === 'credit') entry.credit += Number(tx.amount);
              else if (tx.type === 'repayment') entry.repaid += Number(tx.amount);
              grouped.set(name, entry);
            }
            if (grouped.size === 0) {
              result = {
                success: true,
                message: `No customer udhaar activity was recorded in ${getPeriodLabel(period)}.`,
              };
            } else {
              const summaryList = Array.from(grouped.entries())
                .slice(0, 8)
                .map(([name, info]) => {
                  const cust = repository.findCustomersByName(name).exactMatch;
                  const bal = cust ? Number(cust.balance || 0) : Math.max(0, info.credit - info.repaid);
                  return `${name} (Taken: ${fmtInr(info.credit)}, Paid: ${fmtInr(info.repaid)}, Current Bal: ${fmtInr(bal)})`;
                })
                .join('; ');
              result = {
                success: true,
                message: `Customers active in ${getPeriodLabel(period)} (${grouped.size}): ${summaryList}.`,
                data: periodTxs,
              };
            }
            break;
          }

          const repayments = periodTxs.filter((t) => t.type === 'repayment');
          if (repayments.length === 0) {
            result = { success: true, message: `No customer repayments were recorded in ${getPeriodLabel(period)}.` };
          } else {
            const grouped = new Map<string, number>();
            repayments.forEach((r) => grouped.set(r.customer_name || 'Customer', (grouped.get(r.customer_name || 'Customer') || 0) + Number(r.amount)));
            const topList = Array.from(grouped.entries())
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([name, amt]) => `${name} (${fmtInr(amt)})`)
              .join(', ');
            result = {
              success: true,
              message: `${grouped.size} customer(s) paid back in ${getPeriodLabel(period)}: ${topList}.`,
              data: repayments,
            };
          }
          break;
        }

        // Period vs lifetime total pending udhaar!
        const period = e.period || 'all';
        const report = repository.getPeriodReport(period, e.date || undefined);
        const pendingCustomers = repository.getCustomers().filter((c) => (c.balance || 0) > 0).length;
        if (period !== 'all') {
          result = {
            success: true,
            message: `In ${getPeriodLabel(period)}: ${fmtInr(report.creditGivenInPeriod)} new udhaar was given and ${fmtInr(report.creditCollectedInPeriod)} was repaid. Total lifetime outstanding udhaar across ${pendingCustomers} customer(s) is ${fmtInr(report.totalOutstandingUdhaar)}.`,
            data: report,
          };
        } else {
          result = {
            success: true,
            message: `Total pending udhaar across ${pendingCustomers} customer(s) is ${fmtInr(report.totalOutstandingUdhaar)}.`,
            data: report,
          };
        }
        break;
      }

      case 'UPDATE_CUSTOMER': {
        const cust = e.customer_id ? repository.getCustomerById(e.customer_id) : null;
        if (!cust) return { success: false, message: 'Customer not found.' };
        const updated = repository.updateCustomer(cust.id, { phone: e.phone || cust.phone });
        await syncEngine.queueOperation(businessId, 'UPDATE_CUSTOMER', { customer_id: cust.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Updated ${updated?.name || cust.name}${e.phone ? ` phone to ${e.phone}` : ''}.`,
          data: updated,
        };
        break;
      }

      case 'DELETE_CUSTOMER': {
        const cust = e.customer_id ? repository.getCustomerById(e.customer_id) : null;
        if (!cust) return { success: false, message: 'Customer not found.' };
        repository.archiveCustomer(cust.id, `Voice archive: "${cmd.clause}"`);
        await syncEngine.queueOperation(businessId, 'ARCHIVE_CUSTOMER', { customer_id: cust.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Archived customer ${cust.name} while preserving audit ledger history.`,
        };
        break;
      }

      case 'UPDATE_TRANSACTION': {
        const txs = repository.getCustomerTransactions(e.customer_id || undefined);
        const target = (e.target_record_id ? txs.find((t) => t.id === e.target_record_id) : txs[0]) || null;
        if (!target) return { success: false, message: 'Matching ledger transaction not found.' };
        const nextAmount =
          e.amount !== undefined && e.amount !== null
            ? Number(e.amount)
            : Math.max(0, Number(target.amount) + Number(e.adjustment_delta || 0));
        const adj = repository.correctCustomerTransaction(target.id, nextAmount, cmd.clause);
        await syncEngine.queueOperation(businessId, 'UPDATE_TRANSACTION', { tx_id: target.id, nextAmount }, idempotencyKey);
        notifyStoreDataUpdated();
        const updatedCust = repository.getCustomerById(target.customer_id);
        result = {
          success: true,
          message: `Adjusted ${target.customer_name}'s ${target.type} entry (${fmtInr(target.amount)} → ${fmtInr(nextAmount)}). Updated balance: ${fmtInr(updatedCust?.balance || 0)}.`,
          data: adj,
        };
        break;
      }

      case 'DELETE_TRANSACTION': {
        const txs = repository.getCustomerTransactions(e.customer_id || undefined);
        const target = (e.target_record_id ? txs.find((t) => t.id === e.target_record_id) : txs[0]) || null;
        if (!target) return { success: false, message: 'Matching ledger entry not found to reverse.' };
        const rev = repository.deleteCustomerTransaction(target.id, cmd.clause);
        await syncEngine.queueOperation(businessId, 'DELETE_TRANSACTION', { tx_id: target.id }, idempotencyKey);
        notifyStoreDataUpdated();
        const updatedCust = repository.getCustomerById(target.customer_id);
        result = {
          success: true,
          message: `Reversed ${target.customer_name}'s ${target.type} of ${fmtInr(target.amount)}. Updated balance: ${fmtInr(updatedCust?.balance || 0)}.`,
          data: rev,
        };
        break;
      }

      // ================================================================
      // EXPENSES CRUD
      // ================================================================
      case 'CREATE_EXPENSE': {
        const amount = Number(e.amount || 0);
        if (amount <= 0) return { success: false, message: 'Expense amount must be positive.' };
        const exp = repository.recordExpense({
          business_id: businessId,
          category: e.category || 'General Shop Expense',
          amount,
          payment_method: (e.payment_method === 'mixed' ? 'cash' : e.payment_method || 'cash') as PaymentMethod,
          expense_date: e.date || todayStr,
          notes: e.notes || `Voice expense: "${cmd.clause}"`,
        });
        await syncEngine.queueOperation(businessId, 'ADD_EXPENSE', { expense_id: exp.id, amount }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Logged ${exp.category} expense of ${fmtInr(amount)} for ${exp.expense_date}.`,
          data: exp,
        };
        break;
      }

      case 'READ_EXPENSES': {
        const isHorizonExceeded =
          e.period === 'multi_year' ||
          Boolean(e.notes?.includes('EXCEEDS_DATA_HORIZON')) ||
          (Boolean(e.duration_number) && e.duration_unit === 'years' && Number(e.duration_number) > 2);

        if (isHorizonExceeded) {
          const numYears = e.duration_number || 7;
          const unit = e.duration_unit || 'years';
          const msg = getExceededHorizonMessage('expenses', numYears, unit, language, cmd.clause);
          result = {
            success: true,
            message: msg,
            data: { exceedsHorizon: true, requestedYears: numYears, maxSupportedMonths: 26 },
          };
          break;
        }

        const period = e.period === 'year' ? 'year' : (e.period || 'today');
        const report = repository.getPeriodReport(period, e.date || undefined);
        const label = e.date ? e.date : getPeriodLabel(period);
        if (e.category) {
          const catTotal = repository
            .getExpenses()
            .filter((x) => x.category.toLowerCase().includes(e.category!.toLowerCase()))
            .reduce((s, x) => s + Number(x.amount), 0);
          result = {
            success: true,
            message: `${e.category} expenses total ${fmtInr(catTotal)} across active records.`,
            data: { category: e.category, total: catTotal },
          };
        } else if (e.query_focus === 'top_expense_category' && report.topExpenseCategory) {
          result = {
            success: true,
            message: `Highest expense category for ${label} is ${report.topExpenseCategory.category} (${fmtInr(report.topExpenseCategory.amount)}), out of ${fmtInr(report.totalExpenses)} total expenses.`,
            data: report,
          };
        } else {
          result = {
            success: true,
            message: `Total expenses for ${label}: ${fmtInr(report.totalExpenses)} across ${report.expensesCount} entry(s).`,
            data: report,
          };
        }
        break;
      }

      case 'UPDATE_EXPENSE': {
        const target = e.target_record_id ? repository.getExpenseById(e.target_record_id) : repository.getExpenses()[0];
        if (!target) return { success: false, message: 'No active expense found to update.' };
        const updated = repository.updateExpense(target.id, {
          amount: e.amount !== undefined && e.amount !== null ? Number(e.amount) : undefined,
          category: e.category || undefined,
        });
        await syncEngine.queueOperation(businessId, 'UPDATE_EXPENSE', { expense_id: target.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Updated ${updated?.category} expense to ${fmtInr(updated?.amount || 0)}.`,
          data: updated,
        };
        break;
      }

      case 'DELETE_EXPENSE': {
        const target = e.target_record_id ? repository.getExpenseById(e.target_record_id) : repository.getExpenses()[0];
        if (!target) return { success: false, message: 'No active expense found to delete.' };
        const deleted = repository.deleteExpense(target.id, cmd.clause);
        await syncEngine.queueOperation(businessId, 'DELETE_EXPENSE', { expense_id: target.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Deleted ${target.category} expense of ${fmtInr(target.amount)}.`,
          data: deleted,
        };
        break;
      }

      // ================================================================
      // INVENTORY & PRODUCTS CRUD
      // ================================================================
      case 'CREATE_PRODUCT': {
        const name = (e.product_name || '').trim();
        const selling = Number(e.price || 0);
        if (!name || selling <= 0) {
          return { success: false, message: 'Product name and valid selling price are required.' };
        }
        const prod = repository.addProduct({
          business_id: businessId,
          name,
          category: e.category || 'General Grocery',
          unit: (e.unit || 'piece') as UnitType,
          purchase_price: Number(e.purchase_price || Math.round(selling * 0.8)),
          selling_price: selling,
          current_stock: Number(e.quantity || 0),
          low_stock_threshold: Number(e.low_stock_threshold || 5),
        });
        await syncEngine.queueOperation(businessId, 'CREATE_PRODUCT', { product_id: prod.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Added new product "${prod.name}" at ${fmtInr(prod.selling_price)} (${prod.current_stock} ${prod.unit} in stock).`,
          data: prod,
        };
        break;
      }

      case 'ADD_STOCK':
      case 'REDUCE_STOCK':
      case 'UPDATE_STOCK': {
        const prod = e.product_id
          ? repository.getProductById(e.product_id)
          : e.product_name
          ? repository.findProductsByName(e.product_name).exactMatch
          : null;
        if (!prod) return { success: false, message: 'Product not found in inventory.' };

        const qty = Number(e.quantity || 0);
        const prevStock = Number(prod.current_stock);
        const updated =
          cmd.action === 'UPDATE_STOCK'
            ? repository.setStockLevel(prod.id, qty, cmd.clause)
            : repository.updateStock(
                prod.id,
                cmd.action === 'ADD_STOCK' ? qty : -qty,
                cmd.clause,
                cmd.action === 'ADD_STOCK' ? 'purchase' : 'sale'
              );
        await syncEngine.queueOperation(businessId, cmd.action, { product_id: prod.id, qty }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Updated ${prod.name} stock: ${prevStock} → ${updated?.current_stock} ${prod.unit}.`,
          data: updated,
        };
        break;
      }

      case 'UPDATE_PRODUCT': {
        const prod = e.product_id
          ? repository.getProductById(e.product_id)
          : e.product_name
          ? repository.findProductsByName(e.product_name).exactMatch
          : null;
        if (!prod) return { success: false, message: 'Product not found.' };
        const updated = repository.updateProduct(prod.id, {
          ...(e.price != null ? { selling_price: Number(e.price) } : {}),
          ...(e.purchase_price != null ? { purchase_price: Number(e.purchase_price) } : {}),
          ...(e.low_stock_threshold != null ? { low_stock_threshold: Number(e.low_stock_threshold) } : {}),
          ...(e.category ? { category: e.category } : {}),
        });
        await syncEngine.queueOperation(businessId, 'UPDATE_PRODUCT', { product_id: prod.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Updated ${prod.name}: Selling ${fmtInr(updated?.selling_price || prod.selling_price)}, Cost ${fmtInr(updated?.purchase_price || prod.purchase_price)}, Low-stock alert ≤ ${updated?.low_stock_threshold}.`,
          data: updated,
        };
        break;
      }

      case 'ARCHIVE_PRODUCT': {
        const prod = e.product_id ? repository.getProductById(e.product_id) : null;
        if (!prod) return { success: false, message: 'Product not found.' };
        const archived = repository.archiveProduct(prod.id, cmd.clause);
        await syncEngine.queueOperation(businessId, 'ARCHIVE_PRODUCT', { product_id: prod.id }, idempotencyKey);
        notifyStoreDataUpdated();
        result = {
          success: true,
          message: `Archived "${prod.name}" from active catalog while preserving historical sales records.`,
          data: archived,
        };
        break;
      }

      case 'READ_STOCK': {
        if (e.product_id || e.product_name) {
          const prod = e.product_id
            ? repository.getProductById(e.product_id)
            : repository.findProductsByName(e.product_name || '').exactMatch;
          if (!prod) {
            result = { success: false, message: `Product "${e.product_name || ''}" was not found.` };
            break;
          }
          result = {
            success: true,
            message: `${prod.name}: ${prod.current_stock} ${prod.unit} in stock • Selling Price: ${fmtInr(prod.selling_price)}, Purchase Price: ${fmtInr(prod.purchase_price)}.`,
            data: prod,
          };
          break;
        }
        const report = repository.getPeriodReport('all');
        if (e.query_focus === 'out_of_stock') {
          const outOfStock = repository.getProducts().filter((p) => Number(p.current_stock) <= 0);
          result = {
            success: true,
            message:
              outOfStock.length === 0
                ? 'Great news — zero products are currently out of stock.'
                : `${outOfStock.length} item(s) are completely out of stock (0 units): ${outOfStock.slice(0, 8).map((p) => p.name).join(', ')}.`,
            data: outOfStock,
          };
        } else if (e.query_focus === 'dead_stock') {
          const period = e.period || 'last_30d';
          const soldIds = new Set<string>();
          const soldNames = new Set<string>();
          repository
            .getSales()
            .filter((s) => isIsoInPeriod(s.created_at, period))
            .forEach((s) =>
              (s.items || []).forEach((it) => {
                if (it.product_id) soldIds.add(it.product_id);
                if (it.product_name) soldNames.add(it.product_name.toLowerCase());
              })
            );
          const unsold = repository
            .getProducts()
            .filter((p) => p.current_stock > 0 && !soldIds.has(p.id) && !soldNames.has(p.name.toLowerCase()));
          result = {
            success: true,
            message:
              unsold.length === 0
                ? `All stocked products recorded at least one sale in ${getPeriodLabel(period)}.`
                : `${unsold.length} stocked item(s) had no recorded sales in ${getPeriodLabel(period)}: ${unsold.slice(0, 6).map((p) => `${p.name} (${p.current_stock} ${p.unit})`).join(', ')}.`,
            data: unsold,
          };
        } else if (e.query_focus === 'low_stock') {
          const names = report.lowStockProducts
            .slice(0, 6)
            .map((p) => `${p.name} (${p.current_stock} ${p.unit})`)
            .join(', ');
          result = {
            success: true,
            message:
              report.lowStockProducts.length === 0
                ? 'All inventory items are adequately stocked above low-stock thresholds.'
                : `${report.lowStockProducts.length} item(s) need restocking: ${names}.`,
            data: report.lowStockProducts,
          };
        } else if (e.query_focus === 'valuation') {
          result = {
            success: true,
            message: `Total stock valuation across ${repository.getProducts().length} active SKUs is ${fmtInr(report.stockValuation)}.`,
            data: report,
          };
        } else {
          result = {
            success: true,
            message: `Inventory summary: ${repository.getProducts().length} active items, Stock value ${fmtInr(report.stockValuation)}, ${report.lowStockProducts.length} low-stock alert(s).`,
            data: report,
          };
        }
        break;
      }

      // ================================================================
      // REPORTS & REMINDERS
      // ================================================================
      case 'READ_REPORT': {
        const isHorizonExceeded =
          e.period === 'multi_year' ||
          Boolean(e.notes?.includes('EXCEEDS_DATA_HORIZON')) ||
          (Boolean(e.duration_number) && e.duration_unit === 'years' && Number(e.duration_number) > 2);

        if (isHorizonExceeded) {
          const numYears = e.duration_number || 7;
          const unit = e.duration_unit || 'years';
          const msg = getExceededHorizonMessage('reports', numYears, unit, language, cmd.clause);
          result = {
            success: true,
            message: msg,
            data: { exceedsHorizon: true, requestedYears: numYears, maxSupportedMonths: 26 },
          };
          break;
        }

        if (e.query_focus === 'pending_invoices') {
          const unpaid = repository
            .getInvoices()
            .filter((inv) => inv.invoice_type === 'vendor_bill' && inv.status !== 'saved');
          const totalPayable = unpaid.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
          result = {
            success: true,
            message:
              unpaid.length === 0
                ? 'All vendor/supplier purchase invoices are saved and settled.'
                : `${unpaid.length} pending vendor bill(s) totaling ${fmtInr(totalPayable)}: ${unpaid.slice(0, 5).map((i) => `${i.vendor_or_customer_name} (${fmtInr(i.total_amount)})`).join(', ')}.`,
            data: unpaid,
          };
          break;
        }
        if (e.query_focus === 'comparison') {
          const todayRep = repository.getPeriodReport('today');
          const yestRep = repository.getPeriodReport('yesterday');
          const diff = todayRep.estimatedProfit - yestRep.estimatedProfit;
          result = {
            success: true,
            message: `Profit Comparison: Today est. ${fmtInr(todayRep.estimatedProfit)} (Sales ${fmtInr(todayRep.totalSales)}) vs Yesterday est. ${fmtInr(yestRep.estimatedProfit)} (Sales ${fmtInr(yestRep.totalSales)}) — ${diff >= 0 ? 'up' : 'down'} by ${fmtInr(Math.abs(diff))}.`,
            data: { todayRep, yestRep },
          };
          break;
        }
        const period = e.period || 'today';
        const report = repository.getPeriodReport(period, e.date || undefined);
        const label = e.date ? e.date : getPeriodLabel(period);
        result = {
          success: true,
          message:
            e.query_focus === 'closing'
              ? `Daily Closing (${label}): Sales ${fmtInr(report.totalSales)} (Cash ${fmtInr(report.cashSales)}, UPI ${fmtInr(report.upiSales)}, Credit ${fmtInr(report.creditSales)}), Expenses ${fmtInr(report.totalExpenses)}, Credit Collected ${fmtInr(report.creditCollectedInPeriod)}, Est. Net Profit ${fmtInr(report.estimatedProfit)}.`
              : `Profit & Business Summary (${label}): Revenue ${fmtInr(report.totalSales)}, Expenses ${fmtInr(report.totalExpenses)}, Est. Net Profit ${fmtInr(report.estimatedProfit)} (Cash ${fmtInr(report.cashSales)} • UPI ${fmtInr(report.upiSales)}).`,
          data: report,
        };
        break;
      }

      case 'SEND_REMINDER': {
        const cust = e.customer_id
          ? repository.getCustomerById(e.customer_id)
          : e.customer_name
          ? repository.findCustomersByName(e.customer_name).exactMatch
          : null;
        if (!cust) return { success: false, message: 'Customer not found for payment reminder.' };
        const { reminder, whatsappUrl } = repository.createWhatsAppReminder(cust.id);
        result = {
          success: true,
          message: `WhatsApp payment reminder ready for ${cust.name} (${fmtInr(cust.balance || 0)} due).`,
          data: reminder,
          whatsappUrl,
        };
        break;
      }

      default:
        return {
          success: false,
          message: cmd.spoken_response || `Action ${cmd.action} requires clarification (${language}).`,
        };
    }

    if (idempotencyKey && result.success) {
      repository.markIdempotencyKey(idempotencyKey);
    }
    return result;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Execution error occurred.';
    return { success: false, message };
  }
}

/**
 * Legacy adapter kept for backwards compatibility with any direct callers of executeConfirmedIntent.
 */
export async function executeConfirmedIntent(
  analysis: IntentAnalysisResult,
  language: 'en' | 'hi' | 'gu' = 'en'
): Promise<ExecutionResult> {
  const map: Record<string, StructuredCommand['action']> = {
    ADD_SALE: 'CREATE_SALE',
    ADD_EXPENSE: 'CREATE_EXPENSE',
    ADD_CUSTOMER: 'CREATE_CUSTOMER',
    ADD_CREDIT: 'CREATE_CREDIT',
    RECORD_REPAYMENT: 'CREATE_REPAYMENT',
    ADD_PRODUCT: 'CREATE_PRODUCT',
    UPDATE_INVENTORY: 'ADD_STOCK',
    CHECK_STOCK: 'READ_STOCK',
    CHECK_SALES: 'READ_SALES',
    CHECK_EXPENSES: 'READ_EXPENSES',
    CHECK_UDHAAR: 'READ_UDHAAR',
    GENERATE_REPORT: 'READ_REPORT',
    GET_BUSINESS_INSIGHT: 'READ_REPORT',
    SEND_PAYMENT_REMINDER: 'SEND_REMINDER',
    UNKNOWN: 'UNKNOWN',
  };
  const cmd: StructuredCommand = {
    id: `legacy_${Date.now()}`,
    clause: '',
    module: 'general',
    action: map[analysis.intent] || 'UNKNOWN',
    confidence: analysis.confidence,
    detected_language: analysis.language,
    entities: {
      amount: analysis.entities.amount ?? null,
      customer_name: analysis.entities.customer_name ?? null,
      product_name: analysis.entities.product_name ?? null,
      quantity: analysis.entities.quantity ?? null,
      unit: analysis.entities.unit ?? null,
      category: analysis.entities.category ?? null,
      payment_method: analysis.entities.payment_method ?? null,
      date: analysis.entities.date ?? null,
      notes: analysis.entities.notes ?? null,
    },
    requires_confirmation: analysis.requires_confirmation,
    clarification_required: false,
    missing_information: analysis.missing_information || [],
    clarification_options: [],
    spoken_response: analysis.spoken_response[language] || analysis.spoken_response.en,
  };
  return executeStructuredCommand(cmd, language);
}
