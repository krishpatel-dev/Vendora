import {
  Customer,
  Product,
  Sale,
  SaleItem,
  Expense,
  CustomerTransaction,
  DailyReport,
  Invoice,
  PaymentReminder,
  PaymentMethod,
} from '@/types/database';
import { DEMO_BUSINESS_ID } from './mockData';
import { generate10kRealisticDataset } from './generateMockData';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

let cached10k: ReturnType<typeof generate10kRealisticDataset> | null = null;
function get10kDataset() {
  if (!cached10k) {
    cached10k = generate10kRealisticDataset();
  }
  return cached10k;
}

const STORAGE_KEYS = {
  CUSTOMERS: 'vendora_customers',
  PRODUCTS: 'vendora_products',
  SALES: 'vendora_sales',
  EXPENSES: 'vendora_expenses',
  TRANSACTIONS: 'vendora_transactions',
  INVOICES: 'vendora_invoices',
  DAILY_REPORTS: 'vendora_daily_reports',
  REMINDERS: 'vendora_reminders',
  SETTINGS: 'vendora_settings',
  IDEMPOTENCY: 'vendora_idempotency_keys',
};

export interface FuzzyMatchResult<T> {
  exactMatch: T | null;
  candidates: T[];
}

export interface PeriodReportSummary {
  period: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all';
  totalSales: number;
  salesCount: number;
  cashSales: number;
  upiSales: number;
  creditSales: number;
  mixedSales: number;
  totalExpenses: number;
  expensesCount: number;
  topExpenseCategory: { category: string; amount: number } | null;
  creditGivenInPeriod: number;
  creditCollectedInPeriod: number;
  totalOutstandingUdhaar: number;
  highestDebtor: { id: string; name: string; balance: number } | null;
  estimatedProfit: number;
  lowStockProducts: Product[];
  stockValuation: number;
}

function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

class DataRepository {
  private memoryStore = new Map<string, string>();
  private testSeedOverrides: Partial<{
    customers: Customer[];
    products: Product[];
    sales: Sale[];
    expenses: Expense[];
    transactions: CustomerTransaction[];
  }> | null = null;
  private cachedBusinessId: string | null = null;

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  private load<T>(key: string, defaultVal: T): T {
    if (this.isBrowser()) {
      try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultVal;
      } catch (e) {
        console.warn(`Error loading key ${key}`, e);
        return defaultVal;
      }
    }
    const raw = this.memoryStore.get(key);
    if (!raw) return defaultVal;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return defaultVal;
    }
  }

  private save<T>(key: string, data: T): void {
    const serialized = JSON.stringify(data);
    this.memoryStore.set(key, serialized);
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(key, serialized);
    } catch (e) {
      console.error(`Error saving key ${key}`, e);
    }
  }

  public resetTestStore(seed?: {
    customers?: Customer[];
    products?: Product[];
    sales?: Sale[];
    expenses?: Expense[];
    transactions?: CustomerTransaction[];
  }): void {
    this.memoryStore.clear();
    if (seed) {
      this.testSeedOverrides = {
        customers: seed.customers ? [...seed.customers] : [],
        products: seed.products ? [...seed.products] : [],
        sales: seed.sales ? [...seed.sales] : [],
        expenses: seed.expenses ? [...seed.expenses] : [],
        transactions: seed.transactions ? [...seed.transactions] : [],
      };
      this.save(STORAGE_KEYS.CUSTOMERS, this.testSeedOverrides.customers || []);
      this.save(STORAGE_KEYS.PRODUCTS, this.testSeedOverrides.products || []);
      this.save(STORAGE_KEYS.SALES, this.testSeedOverrides.sales || []);
      this.save(STORAGE_KEYS.EXPENSES, this.testSeedOverrides.expenses || []);
      this.save(STORAGE_KEYS.TRANSACTIONS, this.testSeedOverrides.transactions || []);
    } else {
      this.testSeedOverrides = null;
    }
  }

  // --- Idempotency Deduplication ---
  public hasExecutedIdempotencyKey(key?: string): boolean {
    if (!key) return false;
    const keys = this.load<Array<{ key: string; ts: number }>>(STORAGE_KEYS.IDEMPOTENCY, []);
    return keys.some((entry) => entry.key === key);
  }

  public markIdempotencyKey(key?: string): void {
    if (!key) return;
    const keys = this.load<Array<{ key: string; ts: number }>>(STORAGE_KEYS.IDEMPOTENCY, []);
    if (keys.some((entry) => entry.key === key)) return;
    keys.unshift({ key, ts: Date.now() });
    this.save(STORAGE_KEYS.IDEMPOTENCY, keys.slice(0, 500));
  }

  private getSeedCustomers(): Customer[] {
    if (this.testSeedOverrides) return this.testSeedOverrides.customers || [];
    return get10kDataset().customers;
  }

  private getSeedProducts(): Product[] {
    if (this.testSeedOverrides) return this.testSeedOverrides.products || [];
    return get10kDataset().products;
  }

  private getSeedSales(): Sale[] {
    if (this.testSeedOverrides) return this.testSeedOverrides.sales || [];
    return get10kDataset().sales;
  }

  private getSeedExpenses(): Expense[] {
    if (this.testSeedOverrides) return this.testSeedOverrides.expenses || [];
    return get10kDataset().expenses;
  }

  private getSeedTransactions(): CustomerTransaction[] {
    if (this.testSeedOverrides) return this.testSeedOverrides.transactions || [];
    return get10kDataset().transactions;
  }

  private mergeById<T extends { id: string; archived?: boolean }>(
    userList: T[],
    seedList: T[],
    includeArchived: boolean = false
  ): T[] {
    const map = new Map<string, T>();
    // User edits/new items go first in precedence
    const orderedIds: string[] = [];
    for (const item of userList) {
      if (!map.has(item.id)) orderedIds.push(item.id);
      map.set(item.id, item);
    }
    for (const item of seedList) {
      if (!map.has(item.id)) {
        orderedIds.push(item.id);
        map.set(item.id, item);
      }
    }
    const result = orderedIds.map((id) => map.get(id)!);
    return includeArchived ? result : result.filter((item) => !item.archived);
  }

  public async getActiveBusinessId(): Promise<string> {
    if (this.cachedBusinessId) return this.cachedBusinessId;
    if (!isSupabaseConfigured() || !this.isBrowser()) return DEMO_BUSINESS_ID;
    try {
      const { data: userRes } = await supabase.auth.getUser();
      const userId = userRes?.user?.id;
      if (!userId) return DEMO_BUSINESS_ID;
      const { data: biz } = await supabase
        .from('businesses')
        .select('id')
        .eq('owner_id', userId)
        .limit(1)
        .maybeSingle();
      if (biz?.id) {
        this.cachedBusinessId = biz.id;
        return biz.id;
      }
    } catch {
      // Fallback to demo business ID
    }
    return DEMO_BUSINESS_ID;
  }

  public async hydrateFromSupabase(): Promise<boolean> {
    if (!isSupabaseConfigured() || !this.isBrowser()) return false;
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes?.user?.id) return false;
      const businessId = await this.getActiveBusinessId();
      if (businessId === DEMO_BUSINESS_ID) return false;

      const [custRes, prodRes, saleRes, expRes, txRes] = await Promise.all([
        supabase.from('customers').select('*').eq('business_id', businessId).order('created_at', { ascending: false }),
        supabase.from('products').select('*').eq('business_id', businessId).order('created_at', { ascending: false }),
        supabase.from('sales').select('*').eq('business_id', businessId).order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').eq('business_id', businessId).order('created_at', { ascending: false }),
        supabase
          .from('customer_transactions')
          .select('*')
          .eq('business_id', businessId)
          .order('created_at', { ascending: false }),
      ]);

      if (custRes.data && custRes.data.length > 0) this.save(STORAGE_KEYS.CUSTOMERS, custRes.data);
      if (prodRes.data && prodRes.data.length > 0) this.save(STORAGE_KEYS.PRODUCTS, prodRes.data);
      if (saleRes.data && saleRes.data.length > 0) this.save(STORAGE_KEYS.SALES, saleRes.data);
      if (expRes.data && expRes.data.length > 0) this.save(STORAGE_KEYS.EXPENSES, expRes.data);
      if (txRes.data && txRes.data.length > 0) this.save(STORAGE_KEYS.TRANSACTIONS, txRes.data);
      return true;
    } catch (e) {
      console.warn('Supabase hydration fallback to local store:', e);
      return false;
    }
  }

  private async syncToSupabase(
    table: string,
    payload: Record<string, unknown>,
    operation: 'insert' | 'update' | 'upsert' = 'insert',
    matchId?: string
  ): Promise<void> {
    if (!isSupabaseConfigured() || !this.isBrowser()) return;
    try {
      if (operation === 'update' && matchId) {
        await supabase.from(table).update(payload).eq('id', matchId);
      } else if (operation === 'upsert') {
        await supabase.from(table).upsert(payload);
      } else {
        await supabase.from(table).insert(payload);
      }
    } catch (e) {
      console.warn(`Supabase sync warning on table ${table}:`, e);
    }
  }

  public resetAllData(): void {
    this.memoryStore.clear();
    if (!this.isBrowser()) return;
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    cached10k = null;
  }

  public getDatasetStats() {
    const ds = get10kDataset();
    return {
      totalRecords: ds.totalRecordsCount,
      salesCount: ds.sales.length,
      expensesCount: ds.expenses.length,
      customersCount: ds.customers.length,
      transactionsCount: ds.transactions.length,
      productsCount: ds.products.length,
      invoicesCount: ds.invoices.length,
      reportsCount: ds.dailyReports.length,
    };
  }

  // --- Customers & Udhaar Ledger ---
  public getCustomers(businessId: string = DEMO_BUSINESS_ID, includeArchived: boolean = false): Customer[] {
    const userCustomers = this.load<Customer[]>(STORAGE_KEYS.CUSTOMERS, []);
    const baseCustomers = this.testSeedOverrides
      ? this.mergeById(userCustomers, this.getSeedCustomers(), includeArchived)
      : userCustomers.length > 0
      ? (includeArchived ? userCustomers : userCustomers.filter((c) => !c.archived))
      : (includeArchived ? this.getSeedCustomers() : this.getSeedCustomers().filter((c) => !c.archived));

    const transactions = this.getCustomerTransactions(undefined, businessId, false);

    return baseCustomers.map((cust) => {
      const custTx = transactions.filter((t) => t.customer_id === cust.id);
      let netCredit = 0;
      let netPaid = 0;

      for (const tx of custTx) {
        const amt = Number(tx.amount || 0);
        if (tx.type === 'credit') {
          netCredit += amt;
        } else if (tx.type === 'repayment') {
          netPaid += amt;
        } else if (tx.type === 'adjustment') {
          const note = (tx.notes || '').toUpperCase();
          if (note.includes('[REVERSAL_CREDIT]') || note.includes('[CREDIT_DECREASE]')) {
            netCredit -= amt;
          } else if (note.includes('[REVERSAL_REPAYMENT]')) {
            netPaid -= amt;
          } else if (note.includes('[CREDIT_INCREASE]')) {
            netCredit += amt;
          } else {
            netCredit -= amt;
          }
        }
      }

      const totalCredit = Math.max(0, netCredit);
      const totalPaid = Math.max(0, netPaid);
      const balance = Math.max(0, totalCredit - totalPaid);

      return {
        ...cust,
        total_credit: totalCredit,
        total_paid: totalPaid,
        balance,
      };
    });
  }

  public getCustomerById(id: string): Customer | undefined {
    return this.getCustomers().find((c) => c.id === id);
  }

  public findCustomersByName(query: string): FuzzyMatchResult<Customer> {
    const cleanQuery = normalizeName(query);
    if (!cleanQuery) return { exactMatch: null, candidates: [] };
    const customers = this.getCustomers();

    const exact = customers.find((c) => normalizeName(c.name) === cleanQuery);
    if (exact) return { exactMatch: exact, candidates: [exact] };

    const firstTokenMatches = customers.filter((c) => {
      const norm = normalizeName(c.name);
      const tokens = norm.split(' ');
      return tokens[0] === cleanQuery || tokens.includes(cleanQuery);
    });
    if (firstTokenMatches.length === 1) {
      return { exactMatch: firstTokenMatches[0], candidates: firstTokenMatches };
    }
    if (firstTokenMatches.length > 1) {
      return { exactMatch: null, candidates: firstTokenMatches };
    }

    const substringMatches = customers.filter((c) => {
      const norm = normalizeName(c.name);
      return norm.includes(cleanQuery) || cleanQuery.includes(norm);
    });
    if (substringMatches.length === 1) {
      return { exactMatch: substringMatches[0], candidates: substringMatches };
    }
    return { exactMatch: null, candidates: substringMatches.slice(0, 6) };
  }

  public addCustomer(data: Omit<Customer, 'id' | 'created_at' | 'updated_at'>): Customer {
    const now = new Date().toISOString();
    const currentCustomers = this.load<Customer[]>(STORAGE_KEYS.CUSTOMERS, []);
    const baseSeed = currentCustomers.length > 0 ? currentCustomers : this.getCustomers(data.business_id, true);

    const newCustomer: Customer = {
      ...data,
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: now,
      updated_at: now,
      archived: false,
      total_credit: 0,
      total_paid: 0,
      balance: 0,
    };
    const nextList = [newCustomer, ...baseSeed];
    this.save(STORAGE_KEYS.CUSTOMERS, nextList);
    this.syncToSupabase('customers', {
      id: newCustomer.id,
      name: newCustomer.name,
      phone: newCustomer.phone,
      address: newCustomer.address,
      notes: newCustomer.notes,
      business_id: newCustomer.business_id,
    });
    return newCustomer;
  }

  public updateCustomer(id: string, updates: Partial<Customer>): Customer | undefined {
    const existing = this.getCustomers(DEMO_BUSINESS_ID, true).find((c) => c.id === id);
    if (!existing) return undefined;

    const currentSaved = this.load<Customer[]>(STORAGE_KEYS.CUSTOMERS, []);
    const baseList = currentSaved.length > 0 ? currentSaved : this.getSeedCustomers();
    const updated: Customer = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const idx = baseList.findIndex((c) => c.id === id);
    const nextList = [...baseList];
    if (idx >= 0) nextList[idx] = updated;
    else nextList.unshift(updated);

    this.save(STORAGE_KEYS.CUSTOMERS, nextList);
    this.syncToSupabase(
      'customers',
      {
        name: updated.name,
        phone: updated.phone,
        address: updated.address,
        notes: updated.notes,
        updated_at: updated.updated_at,
      },
      'update',
      id
    );
    return this.getCustomerById(id) || updated;
  }

  public archiveCustomer(id: string, reason?: string): Customer | undefined {
    const existing = this.getCustomerById(id);
    if (!existing) return undefined;
    const note = reason ? `[ARCHIVED] ${reason}` : `[ARCHIVED] Archived customer record`;
    return this.updateCustomer(id, {
      archived: true,
      notes: existing.notes ? `${existing.notes} | ${note}` : note,
    });
  }

  public getCustomerTransactions(
    customerId?: string,
    businessId: string = DEMO_BUSINESS_ID,
    includeArchived: boolean = false
  ): CustomerTransaction[] {
    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const merged = this.mergeById(userTx, this.getSeedTransactions(), includeArchived);
    const scoped = businessId ? merged.filter((t) => !t.business_id || t.business_id === businessId) : merged;
    return customerId ? scoped.filter((t) => t.customer_id === customerId) : scoped;
  }

  public recordCustomerCredit(
    customerId: string,
    amount: number,
    notes?: string,
    saleId?: string
  ): CustomerTransaction {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Credit amount must be greater than zero.');
    }
    const customer = this.getCustomerById(customerId);
    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const newTx: CustomerTransaction = {
      id: `ctx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      business_id: customer?.business_id || DEMO_BUSINESS_ID,
      customer_id: customerId,
      customer_name: customer?.name || 'Customer',
      type: 'credit',
      amount,
      notes: notes || 'Credit given',
      sale_id: saleId || null,
      created_at: new Date().toISOString(),
    };
    userTx.unshift(newTx);
    this.save(STORAGE_KEYS.TRANSACTIONS, userTx);
    this.syncToSupabase('customer_transactions', {
      customer_id: newTx.customer_id,
      business_id: newTx.business_id,
      type: newTx.type,
      amount: newTx.amount,
      notes: newTx.notes,
      sale_id: newTx.sale_id,
    });
    return newTx;
  }

  public recordCustomerRepayment(
    customerId: string,
    amount: number,
    paymentMethod: 'cash' | 'upi' = 'cash',
    notes?: string
  ): CustomerTransaction {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Repayment amount must be greater than zero.');
    }
    const customer = this.getCustomerById(customerId);
    if (!customer) {
      throw new Error('Customer not found.');
    }
    const currentBalance = Number(customer.balance || 0);
    if (amount > currentBalance) {
      throw new Error(
        `Repayment ₹${amount} exceeds ${customer.name}'s current pending udhaar of ₹${currentBalance}.`
      );
    }

    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const newTx: CustomerTransaction = {
      id: `ctx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      business_id: customer.business_id || DEMO_BUSINESS_ID,
      customer_id: customerId,
      customer_name: customer.name,
      type: 'repayment',
      amount,
      payment_method: paymentMethod,
      notes: notes || 'Repayment received',
      sale_id: null,
      created_at: new Date().toISOString(),
    };
    userTx.unshift(newTx);
    this.save(STORAGE_KEYS.TRANSACTIONS, userTx);
    this.syncToSupabase('customer_transactions', {
      customer_id: newTx.customer_id,
      business_id: newTx.business_id,
      type: newTx.type,
      amount: newTx.amount,
      payment_method: newTx.payment_method,
      notes: newTx.notes,
    });
    return newTx;
  }

  public correctCustomerTransaction(
    transactionId: string,
    newAmount: number,
    reason?: string
  ): CustomerTransaction | undefined {
    if (!Number.isFinite(newAmount) || newAmount < 0) {
      throw new Error('Corrected amount must be zero or positive.');
    }
    const allTx = this.getCustomerTransactions(undefined, DEMO_BUSINESS_ID, true);
    const target = allTx.find((t) => t.id === transactionId && !t.archived);
    if (!target) return undefined;

    const delta = newAmount - Number(target.amount || 0);
    if (delta === 0) return target;

    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const noteTag =
      target.type === 'credit'
        ? delta > 0
          ? '[CREDIT_INCREASE]'
          : '[CREDIT_DECREASE]'
        : delta > 0
        ? '[REPAYMENT_INCREASE_UNSUPPORTED]'
        : '[REVERSAL_REPAYMENT]';

    const adjustmentType: CustomerTransaction['type'] =
      target.type === 'repayment' && delta > 0 ? 'repayment' : 'adjustment';

    const adjTx: CustomerTransaction = {
      id: `ctx-adj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      business_id: target.business_id,
      customer_id: target.customer_id,
      customer_name: target.customer_name,
      type: adjustmentType,
      amount: Math.abs(delta),
      notes: `${noteTag} Correction for ${target.id} (${target.amount} -> ${newAmount})${reason ? `: ${reason}` : ''}`,
      reversed_transaction_id: target.id,
      created_at: new Date().toISOString(),
    };
    userTx.unshift(adjTx);
    this.save(STORAGE_KEYS.TRANSACTIONS, userTx);
    this.syncToSupabase('customer_transactions', {
      customer_id: adjTx.customer_id,
      business_id: adjTx.business_id,
      type: adjTx.type,
      amount: adjTx.amount,
      notes: adjTx.notes,
    });
    return adjTx;
  }

  public deleteCustomerTransaction(transactionId: string, reason?: string): CustomerTransaction | undefined {
    const allTx = this.getCustomerTransactions(undefined, DEMO_BUSINESS_ID, true);
    const target = allTx.find((t) => t.id === transactionId && !t.archived);
    if (!target) return undefined;

    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const archivedTarget: CustomerTransaction = {
      ...target,
      archived: true,
      notes: `${target.notes || ''} [DELETED: ${reason || 'Voice command reversal'}]`.trim(),
    };
    const filtered = userTx.filter((t) => t.id !== target.id);
    filtered.unshift(archivedTarget);

    // Also store an explicit non-archived audit reversal entry for Supabase compliance if needed
    const tag = target.type === 'credit' ? '[REVERSAL_CREDIT]' : '[REVERSAL_REPAYMENT]';
    const auditReversal: CustomerTransaction = {
      id: `ctx-rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      business_id: target.business_id,
      customer_id: target.customer_id,
      customer_name: target.customer_name,
      type: 'adjustment',
      amount: Number(target.amount),
      archived: true, // already hidden via archivedTarget above for local calc, synced to Supabase as audit row
      notes: `${tag} Reversal of ${target.id} (${reason || 'Cancelled'})`,
      reversed_transaction_id: target.id,
      created_at: new Date().toISOString(),
    };
    filtered.unshift(auditReversal);

    this.save(STORAGE_KEYS.TRANSACTIONS, filtered);
    this.syncToSupabase('customer_transactions', {
      customer_id: auditReversal.customer_id,
      business_id: auditReversal.business_id,
      type: 'adjustment',
      amount: auditReversal.amount,
      notes: auditReversal.notes,
    });
    return archivedTarget;
  }

  // --- Products & Inventory ---
  public getProducts(businessId: string = DEMO_BUSINESS_ID, includeArchived: boolean = false): Product[] {
    const userProducts = this.load<Product[]>(STORAGE_KEYS.PRODUCTS, []);
    const base = this.testSeedOverrides
      ? this.mergeById(userProducts, this.getSeedProducts(), includeArchived)
      : userProducts.length > 0
      ? (includeArchived ? userProducts : userProducts.filter((p) => !p.archived))
      : (includeArchived ? this.getSeedProducts() : this.getSeedProducts().filter((p) => !p.archived));
    return businessId ? base.filter((p) => !p.business_id || p.business_id === businessId) : base;
  }

  public getProductById(id: string): Product | undefined {
    return this.getProducts(DEMO_BUSINESS_ID, true).find((p) => p.id === id && !p.archived);
  }

  public findProductsByName(query: string): FuzzyMatchResult<Product> {
    const cleanQuery = normalizeName(query);
    if (!cleanQuery) return { exactMatch: null, candidates: [] };
    const products = this.getProducts();

    const exact = products.find((p) => normalizeName(p.name) === cleanQuery);
    if (exact) return { exactMatch: exact, candidates: [exact] };

    const tokenMatches = products.filter((p) => {
      const norm = normalizeName(p.name);
      return norm.startsWith(cleanQuery) || norm.split(' ').some((tok) => tok === cleanQuery);
    });
    if (tokenMatches.length === 1) {
      return { exactMatch: tokenMatches[0], candidates: tokenMatches };
    }
    if (tokenMatches.length > 1) {
      return { exactMatch: null, candidates: tokenMatches.slice(0, 6) };
    }

    const partial = products.filter((p) => {
      const norm = normalizeName(p.name);
      return norm.includes(cleanQuery) || cleanQuery.includes(norm);
    });
    if (partial.length === 1) {
      return { exactMatch: partial[0], candidates: partial };
    }
    return { exactMatch: null, candidates: partial.slice(0, 6) };
  }

  public addProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Product {
    const currentSaved = this.load<Product[]>(STORAGE_KEYS.PRODUCTS, []);
    const existingList = currentSaved.length > 0 ? currentSaved : this.getProducts(product.business_id, true);
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...product,
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: now,
      updated_at: now,
      archived: false,
    };
    const nextList = [newProduct, ...existingList];
    this.save(STORAGE_KEYS.PRODUCTS, nextList);
    this.syncToSupabase('products', {
      business_id: newProduct.business_id,
      name: newProduct.name,
      category: newProduct.category,
      unit: newProduct.unit,
      purchase_price: newProduct.purchase_price,
      selling_price: newProduct.selling_price,
      current_stock: newProduct.current_stock,
      low_stock_threshold: newProduct.low_stock_threshold,
    });
    return newProduct;
  }

  public updateProduct(id: string, updates: Partial<Product>): Product | undefined {
    const existing = this.getProducts(DEMO_BUSINESS_ID, true).find((p) => p.id === id);
    if (!existing) return undefined;

    const currentSaved = this.load<Product[]>(STORAGE_KEYS.PRODUCTS, []);
    const baseList = currentSaved.length > 0 ? currentSaved : this.getSeedProducts();
    const updated: Product = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    const idx = baseList.findIndex((p) => p.id === id);
    const nextList = [...baseList];
    if (idx >= 0) nextList[idx] = updated;
    else nextList.unshift(updated);

    this.save(STORAGE_KEYS.PRODUCTS, nextList);
    this.syncToSupabase(
      'products',
      {
        name: updated.name,
        category: updated.category,
        unit: updated.unit,
        purchase_price: updated.purchase_price,
        selling_price: updated.selling_price,
        current_stock: updated.current_stock,
        low_stock_threshold: updated.low_stock_threshold,
        updated_at: updated.updated_at,
      },
      'update',
      id
    );
    return updated;
  }

  public updateStock(
    productId: string,
    quantityChange: number,
    notes?: string,
    movementType?: 'purchase' | 'sale' | 'adjustment' | 'return'
  ): Product | undefined {
    const product = this.getProductById(productId);
    if (!product) return undefined;

    const nextStock = Number(product.current_stock) + Number(quantityChange);
    if (nextStock < 0) {
      throw new Error(
        `Insufficient stock for ${product.name}: available ${product.current_stock} ${product.unit}, cannot reduce by ${Math.abs(quantityChange)}.`
      );
    }

    const updated = this.updateProduct(productId, { current_stock: nextStock });
    const resolvedType =
      movementType || (quantityChange >= 0 ? 'purchase' : 'sale');
    this.syncToSupabase('inventory_movements', {
      business_id: product.business_id,
      product_id: product.id,
      movement_type: resolvedType,
      quantity_change: quantityChange,
      notes: notes || `${resolvedType} (${quantityChange >= 0 ? '+' : ''}${quantityChange})`,
    });
    return updated;
  }

  public setStockLevel(productId: string, targetQuantity: number, notes?: string): Product | undefined {
    if (!Number.isFinite(targetQuantity) || targetQuantity < 0) {
      throw new Error('Target stock quantity cannot be negative.');
    }
    const product = this.getProductById(productId);
    if (!product) return undefined;
    const delta = targetQuantity - Number(product.current_stock);
    return this.updateStock(productId, delta, notes || `Stock set to ${targetQuantity}`, 'adjustment');
  }

  public archiveProduct(id: string, reason?: string): Product | undefined {
    const product = this.getProductById(id);
    if (!product) return undefined;
    const updated = this.updateProduct(id, {
      archived: true,
      name: product.name,
      category: product.category,
    });
    if (reason) {
      this.syncToSupabase('inventory_movements', {
        business_id: product.business_id,
        product_id: product.id,
        movement_type: 'adjustment',
        quantity_change: 0,
        notes: `[ARCHIVED] ${reason}`,
      });
    }
    return updated;
  }

  // --- Sales CRUD ---
  public getSales(businessId: string = DEMO_BUSINESS_ID, includeArchived: boolean = false): Sale[] {
    const userSales = this.load<Sale[]>(STORAGE_KEYS.SALES, []);
    const merged = this.mergeById(userSales, this.getSeedSales(), includeArchived);
    return businessId ? merged.filter((s) => !s.business_id || s.business_id === businessId) : merged;
  }

  public getSaleById(id: string): Sale | undefined {
    return this.getSales().find((s) => s.id === id);
  }

  public recordSale(
    saleData: Omit<Sale, 'id' | 'invoice_number' | 'created_at'>,
    items: Array<Omit<SaleItem, 'id' | 'sale_id'>>
  ): Sale {
    const userSales = this.load<Sale[]>(STORAGE_KEYS.SALES, []);
    const count = userSales.length + this.getSeedSales().length + 1;
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count).padStart(5, '0')}`;
    const saleId = `sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newSale: Sale = {
      ...saleData,
      id: saleId,
      invoice_number: invoiceNumber,
      created_at: new Date().toISOString(),
      archived: false,
      items: items.map((item, idx) => ({
        ...item,
        id: `si-${saleId}-${idx}`,
        sale_id: saleId,
      })),
    };

    const products = this.getProducts();
    items.forEach((item) => {
      const match = products.find(
        (p) => p.id === item.product_id || normalizeName(p.name) === normalizeName(item.product_name)
      );
      if (match) {
        this.updateStock(match.id, -item.quantity, `Sold in ${invoiceNumber}`, 'sale');
      }
    });

    // Record credit portion if credit or mixed split sale
    if (saleData.customer_id) {
      const creditPortion =
        saleData.payment_method === 'credit'
          ? saleData.total_amount
          : saleData.payment_method === 'mixed'
          ? Number(saleData.credit_amount || 0)
          : 0;
      if (creditPortion > 0) {
        this.recordCustomerCredit(
          saleData.customer_id,
          creditPortion,
          saleData.payment_method === 'mixed'
            ? `Split credit part of sale ${invoiceNumber}`
            : `Credit sale ${invoiceNumber}`,
          saleId
        );
      }
    }

    userSales.unshift(newSale);
    this.save(STORAGE_KEYS.SALES, userSales);

    const dbPaymentMethod =
      saleData.payment_method === 'bank_transfer' ? 'upi' : saleData.payment_method;
    this.syncToSupabase('sales', {
      business_id: newSale.business_id,
      customer_id: newSale.customer_id,
      invoice_number: newSale.invoice_number,
      total_amount: newSale.total_amount,
      payment_method: dbPaymentMethod,
      payment_status: newSale.payment_status,
      notes: newSale.notes,
    });

    return newSale;
  }

  public updateSale(
    saleId: string,
    updates: {
      total_amount?: number;
      payment_method?: PaymentMethod;
      customer_id?: string | null;
      customer_name?: string;
      notes?: string;
    }
  ): Sale | undefined {
    const existing = this.getSales(DEMO_BUSINESS_ID, true).find((s) => s.id === saleId && !s.archived);
    if (!existing) return undefined;

    const nextAmount = updates.total_amount !== undefined ? updates.total_amount : existing.total_amount;
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      throw new Error('Sale amount must be greater than zero.');
    }
    const nextMethod = updates.payment_method || existing.payment_method;
    const nextCustomerId = updates.customer_id !== undefined ? updates.customer_id : existing.customer_id;

    // Reconcile credit ledger if linked to credit
    const existingTx = this.getCustomerTransactions(undefined, DEMO_BUSINESS_ID, false).find(
      (t) => t.sale_id === saleId && t.type === 'credit'
    );

    if (existingTx) {
      if (nextMethod === 'cash' || nextMethod === 'upi') {
        this.deleteCustomerTransaction(existingTx.id, `Sale ${existing.invoice_number} changed to ${nextMethod}`);
      } else if (nextAmount !== existingTx.amount) {
        this.correctCustomerTransaction(existingTx.id, nextAmount, `Sale ${existing.invoice_number} updated`);
      }
    } else if (nextMethod === 'credit' && nextCustomerId) {
      this.recordCustomerCredit(nextCustomerId, nextAmount, `Updated sale ${existing.invoice_number} to credit`, saleId);
    }

    const updated: Sale = {
      ...existing,
      ...updates,
      total_amount: nextAmount,
      payment_method: nextMethod,
      payment_status: nextMethod === 'credit' ? 'pending' : nextMethod === 'mixed' ? 'partial' : 'paid',
    };

    const userSales = this.load<Sale[]>(STORAGE_KEYS.SALES, []);
    const nextSales = [updated, ...userSales.filter((s) => s.id !== saleId)];
    this.save(STORAGE_KEYS.SALES, nextSales);

    this.syncToSupabase(
      'sales',
      {
        total_amount: updated.total_amount,
        payment_method: updated.payment_method === 'bank_transfer' ? 'upi' : updated.payment_method,
        payment_status: updated.payment_status,
        notes: updated.notes,
      },
      'update',
      saleId
    );
    return updated;
  }

  public deleteSale(saleId: string, reason?: string): Sale | undefined {
    const existing = this.getSales(DEMO_BUSINESS_ID, true).find((s) => s.id === saleId && !s.archived);
    if (!existing) return undefined;

    // Restore item stock if items were recorded
    if (existing.items && existing.items.length > 0) {
      for (const item of existing.items) {
        if (item.product_id) {
          this.updateStock(item.product_id, Number(item.quantity), `Restored from deleted ${existing.invoice_number}`, 'return');
        }
      }
    }

    // Reverse credit ledger transaction linked to this sale if present
    const linkedCredit = this.getCustomerTransactions(undefined, DEMO_BUSINESS_ID, false).find(
      (t) => t.sale_id === saleId && t.type === 'credit'
    );
    if (linkedCredit) {
      this.deleteCustomerTransaction(linkedCredit.id, reason || `Sale ${existing.invoice_number} deleted`);
    }

    const archivedSale: Sale = {
      ...existing,
      archived: true,
      notes: `${existing.notes || ''} [DELETED: ${reason || 'Voice delete'}]`.trim(),
    };

    const userSales = this.load<Sale[]>(STORAGE_KEYS.SALES, []);
    const nextSales = [archivedSale, ...userSales.filter((s) => s.id !== saleId)];
    this.save(STORAGE_KEYS.SALES, nextSales);

    this.syncToSupabase(
      'sales',
      {
        notes: archivedSale.notes,
      },
      'update',
      saleId
    );
    return archivedSale;
  }

  // --- Expenses CRUD ---
  public getExpenses(businessId: string = DEMO_BUSINESS_ID, includeArchived: boolean = false): Expense[] {
    const userExpenses = this.load<Expense[]>(STORAGE_KEYS.EXPENSES, []);
    const merged = this.mergeById(userExpenses, this.getSeedExpenses(), includeArchived);
    return businessId ? merged.filter((e) => !e.business_id || e.business_id === businessId) : merged;
  }

  public getExpenseById(id: string): Expense | undefined {
    return this.getExpenses().find((e) => e.id === id);
  }

  public recordExpense(expenseData: Omit<Expense, 'id' | 'created_at'>): Expense {
    if (!Number.isFinite(expenseData.amount) || expenseData.amount <= 0) {
      throw new Error('Expense amount must be greater than zero.');
    }
    const userExpenses = this.load<Expense[]>(STORAGE_KEYS.EXPENSES, []);
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: new Date().toISOString(),
      archived: false,
    };
    userExpenses.unshift(newExpense);
    this.save(STORAGE_KEYS.EXPENSES, userExpenses);
    this.syncToSupabase('expenses', {
      business_id: newExpense.business_id,
      category: newExpense.category,
      amount: newExpense.amount,
      payment_method: newExpense.payment_method === 'mixed' ? 'cash' : newExpense.payment_method,
      expense_date: newExpense.expense_date,
      notes: newExpense.notes,
    });
    return newExpense;
  }

  public updateExpense(
    expenseId: string,
    updates: Partial<Pick<Expense, 'amount' | 'category' | 'payment_method' | 'notes' | 'expense_date'>>
  ): Expense | undefined {
    const existing = this.getExpenses(DEMO_BUSINESS_ID, true).find((e) => e.id === expenseId && !e.archived);
    if (!existing) return undefined;

    if (updates.amount !== undefined && (!Number.isFinite(updates.amount) || updates.amount <= 0)) {
      throw new Error('Expense amount must be greater than zero.');
    }

    const updated: Expense = {
      ...existing,
      ...updates,
    };
    const userExpenses = this.load<Expense[]>(STORAGE_KEYS.EXPENSES, []);
    const nextList = [updated, ...userExpenses.filter((e) => e.id !== expenseId)];
    this.save(STORAGE_KEYS.EXPENSES, nextList);

    this.syncToSupabase(
      'expenses',
      {
        category: updated.category,
        amount: updated.amount,
        payment_method: updated.payment_method === 'mixed' ? 'cash' : updated.payment_method,
        expense_date: updated.expense_date,
        notes: updated.notes,
      },
      'update',
      expenseId
    );
    return updated;
  }

  public deleteExpense(expenseId: string, reason?: string): Expense | undefined {
    const existing = this.getExpenses(DEMO_BUSINESS_ID, true).find((e) => e.id === expenseId && !e.archived);
    if (!existing) return undefined;

    const archivedExpense: Expense = {
      ...existing,
      archived: true,
      notes: `${existing.notes || ''} [DELETED: ${reason || 'Voice delete'}]`.trim(),
    };
    const userExpenses = this.load<Expense[]>(STORAGE_KEYS.EXPENSES, []);
    const nextList = [archivedExpense, ...userExpenses.filter((e) => e.id !== expenseId)];
    this.save(STORAGE_KEYS.EXPENSES, nextList);
    this.syncToSupabase('expenses', { notes: archivedExpense.notes }, 'update', expenseId);
    return archivedExpense;
  }

  // --- Invoices & Reminders ---
  public getInvoices(): Invoice[] {
    const ds = get10kDataset();
    const userInvoices = this.load<Invoice[]>(STORAGE_KEYS.INVOICES, []);
    return [...userInvoices, ...ds.invoices];
  }

  public addInvoice(invoice: Omit<Invoice, 'id' | 'created_at'>): Invoice {
    const userInvoices = this.load<Invoice[]>(STORAGE_KEYS.INVOICES, []);
    const newInvoice: Invoice = {
      ...invoice,
      id: `inv-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    userInvoices.unshift(newInvoice);
    this.save(STORAGE_KEYS.INVOICES, userInvoices);
    return newInvoice;
  }

  public saveInvoice(invoice: Omit<Invoice, 'id' | 'created_at'>): Invoice {
    return this.addInvoice(invoice);
  }

  public getDailyReports(): DailyReport[] {
    const ds = get10kDataset();
    const userReports = this.load<DailyReport[]>(STORAGE_KEYS.DAILY_REPORTS, []);
    return [...userReports, ...ds.dailyReports];
  }

  public saveDailyReport(report: Omit<DailyReport, 'id' | 'created_at'>): DailyReport {
    const userReports = this.load<DailyReport[]>(STORAGE_KEYS.DAILY_REPORTS, []);
    const newReport: DailyReport = {
      ...report,
      id: `rep-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    userReports.unshift(newReport);
    this.save(STORAGE_KEYS.DAILY_REPORTS, userReports);
    return newReport;
  }

  public createWhatsAppReminder(customerId: string): { reminder: PaymentReminder; whatsappUrl: string } {
    const customer = this.getCustomerById(customerId);
    const balance = customer?.balance || 0;
    const phone = customer?.phone ? customer.phone.replace(/[^0-9]/g, '') : '';
    const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;

    const message = `Namaste ${customer?.name || 'Customer'} ji, this is a friendly reminder from Shree Ganesh General Store that your pending udhaar balance is ₹${balance.toLocaleString('en-IN')}. Please pay at your earliest convenience via UPI or cash. Dhanyawad!`;

    const encoded = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;

    const reminder: PaymentReminder = {
      id: `rem-${Date.now()}`,
      business_id: DEMO_BUSINESS_ID,
      customer_id: customerId,
      customer_name: customer?.name,
      customer_phone: customer?.phone,
      amount_due: balance,
      message_text: message,
      channel: 'whatsapp',
      sent_status: 'opened_link',
      created_at: new Date().toISOString(),
    };

    const userReminders = this.load<PaymentReminder[]>(STORAGE_KEYS.REMINDERS, []);
    userReminders.unshift(reminder);
    this.save(STORAGE_KEYS.REMINDERS, userReminders);

    return { reminder, whatsappUrl };
  }

  // --- Database-Calculated Reporting ---
  public generateDailyReport(dateStr: string): DailyReport {
    const sales = this.getSales().filter((s) => s.created_at.startsWith(dateStr));
    const expenses = this.getExpenses().filter((e) => e.expense_date === dateStr);
    const transactions = this.getCustomerTransactions().filter((t) => t.created_at.startsWith(dateStr));
    const products = this.getProducts();

    const totalSales = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const cashSales = sales
      .filter((s) => s.payment_method === 'cash')
      .reduce((sum, s) => sum + Number(s.total_amount), 0) +
      sales
        .filter((s) => s.payment_method === 'mixed')
        .reduce((sum, s) => sum + Number(s.cash_amount || 0), 0);
    const upiSales = sales
      .filter((s) => s.payment_method === 'upi')
      .reduce((sum, s) => sum + Number(s.total_amount), 0);
    const creditSales = sales
      .filter((s) => s.payment_method === 'credit')
      .reduce((sum, s) => sum + Number(s.total_amount), 0) +
      sales
        .filter((s) => s.payment_method === 'mixed')
        .reduce((sum, s) => sum + Number(s.credit_amount || 0), 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const totalCreditCollected = transactions
      .filter((t) => t.type === 'repayment')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const totalCreditGiven = transactions
      .filter((t) => t.type === 'credit')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const stockValuation = products.reduce(
      (sum, p) => sum + Number(p.current_stock) * Number(p.purchase_price),
      0
    );
    const grossProfitEstimate = Math.round(totalSales * 0.22 - totalExpenses);

    return {
      id: `rep-${dateStr}`,
      business_id: DEMO_BUSINESS_ID,
      report_date: dateStr,
      total_sales: totalSales,
      total_expenses: totalExpenses,
      total_credit_given: totalCreditGiven,
      total_credit_collected: totalCreditCollected,
      gross_profit_estimate: grossProfitEstimate,
      cash_sales: cashSales,
      upi_sales: upiSales,
      credit_sales: creditSales,
      stock_valuation: stockValuation,
      notes: `Automated closing report generated for ${dateStr}`,
      created_at: new Date().toISOString(),
    };
  }

  public getPeriodReport(
    period: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all' = 'today',
    specificDate?: string
  ): PeriodReportSummary {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    const yesterdayStr = getLocalDateString(yest);

    const inPeriod = (isoOrDate: string): boolean => {
      if (!isoOrDate) return false;
      const dayPart = isoOrDate.includes('T')
        ? getLocalDateString(new Date(isoOrDate))
        : isoOrDate.slice(0, 10);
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
    };

    const sales = this.getSales().filter((s) => inPeriod(s.created_at));
    const expenses = this.getExpenses().filter((e) => inPeriod(e.expense_date || e.created_at));
    const transactions = this.getCustomerTransactions().filter((t) => inPeriod(t.created_at));
    const customers = this.getCustomers();
    const products = this.getProducts();

    const totalSales = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const cashSales =
      sales.filter((s) => s.payment_method === 'cash').reduce((sum, s) => sum + Number(s.total_amount), 0) +
      sales.filter((s) => s.payment_method === 'mixed').reduce((sum, s) => sum + Number(s.cash_amount || 0), 0);
    const upiSales = sales
      .filter((s) => s.payment_method === 'upi' || s.payment_method === 'bank_transfer')
      .reduce((sum, s) => sum + Number(s.total_amount), 0);
    const creditSales =
      sales.filter((s) => s.payment_method === 'credit').reduce((sum, s) => sum + Number(s.total_amount), 0) +
      sales.filter((s) => s.payment_method === 'mixed').reduce((sum, s) => sum + Number(s.credit_amount || 0), 0);
    const mixedSales = sales.filter((s) => s.payment_method === 'mixed').length;

    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const catTotals = new Map<string, number>();
    for (const exp of expenses) {
      catTotals.set(exp.category, (catTotals.get(exp.category) || 0) + Number(exp.amount));
    }
    let topExpenseCategory: { category: string; amount: number } | null = null;
    catTotals.forEach((amount, category) => {
      if (!topExpenseCategory || amount > topExpenseCategory.amount) {
        topExpenseCategory = { category, amount };
      }
    });

    const creditGivenInPeriod = transactions
      .filter((t) => t.type === 'credit')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const creditCollectedInPeriod = transactions
      .filter((t) => t.type === 'repayment')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalOutstandingUdhaar = customers.reduce((sum, c) => sum + Number(c.balance || 0), 0);
    const sortedDebtors = [...customers]
      .filter((c) => Number(c.balance || 0) > 0)
      .sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0));
    const highestDebtor =
      sortedDebtors.length > 0
        ? { id: sortedDebtors[0].id, name: sortedDebtors[0].name, balance: Number(sortedDebtors[0].balance || 0) }
        : null;

    const estimatedProfit = Math.round(totalSales * 0.22 - totalExpenses);
    const lowStockProducts = products.filter((p) => Number(p.current_stock) <= Number(p.low_stock_threshold));
    const stockValuation = products.reduce(
      (sum, p) => sum + Number(p.current_stock) * Number(p.purchase_price),
      0
    );

    return {
      period,
      totalSales,
      salesCount: sales.length,
      cashSales,
      upiSales,
      creditSales,
      mixedSales,
      totalExpenses,
      expensesCount: expenses.length,
      topExpenseCategory,
      creditGivenInPeriod,
      creditCollectedInPeriod,
      totalOutstandingUdhaar,
      highestDebtor,
      estimatedProfit,
      lowStockProducts,
      stockValuation,
    };
  }
}

export const repository = new DataRepository();
