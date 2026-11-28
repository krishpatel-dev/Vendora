import {
  Customer,
  Product,
  Sale,
  Expense,
  CustomerTransaction,
  Invoice,
  DailyReport
} from '@/types/database';
import { DEMO_BUSINESS_ID } from './mockData';
// 30 Realistic Indian Kirana Customers
export const DEMO_CUSTOMERS_LIST: Array<Omit<Customer, 'id' | 'created_at' | 'updated_at' | 'total_credit' | 'total_paid' | 'balance'>> = [
  { business_id: DEMO_BUSINESS_ID, name: 'Ramesh Patel', phone: '+91 98250 12345', address: 'B-14, Shanti Nagar Society', notes: 'Regular customer, pays on 1st of month' },
  { business_id: DEMO_BUSINESS_ID, name: 'Suresh Sharma', phone: '+91 94260 98765', address: 'Plot 42, Gayatri Colony', notes: 'Buys monthly groceries on udhaar' },
  { business_id: DEMO_BUSINESS_ID, name: 'Priya Mehta', phone: '+91 98980 54321', address: 'Flat 302, Gokul Apts', notes: 'Usually pays via GPay UPI' },
  { business_id: DEMO_BUSINESS_ID, name: 'Dinesh Bhai (Sharmaji)', phone: '+91 97240 11223', address: 'C-7, Old Market Road', notes: 'Tea stall vendor, weekly settlement' },
  { business_id: DEMO_BUSINESS_ID, name: 'Anita Verma', phone: '+91 99090 88776', address: 'A-101, Nilkanth Residency', notes: 'Cleared all previous dues' },
  { business_id: DEMO_BUSINESS_ID, name: 'Rajesh Gupta', phone: '+91 98111 22334', address: 'Shop 4, Gandhi Chowk', notes: 'Electrician, pays fortnightly' },
  { business_id: DEMO_BUSINESS_ID, name: 'Vikram Singh', phone: '+91 97233 44556', address: 'B-8, Rajputana Enclave', notes: 'Prefers Cash transactions' },
  { business_id: DEMO_BUSINESS_ID, name: 'Meena Ben Trivedi', phone: '+91 98799 66778', address: 'House 12, Brahmin Vada', notes: 'Teacher, monthly credit khata' },
  { business_id: DEMO_BUSINESS_ID, name: 'Sanjay Kaka', phone: '+91 94288 55443', address: 'E-55, Sardar Patel Colony', notes: 'Senior citizen, home delivery' },
  { business_id: DEMO_BUSINESS_ID, name: 'Neha Joshi', phone: '+91 99744 33221', address: 'Flat 404, Shivalik Heights', notes: 'Software engineer, always pays PhonePe' },
  { business_id: DEMO_BUSINESS_ID, name: 'Amit Shah (Jeweller)', phone: '+91 98244 88990', address: 'Shop 1, Sona Bazaar', notes: 'High value dry fruits customer' },
  { business_id: DEMO_BUSINESS_ID, name: 'Bhavik Dave', phone: '+91 96011 22334', address: 'Plot 19, Navrang Society', notes: 'Buys milk and bread daily' },
  { business_id: DEMO_BUSINESS_ID, name: 'Pooja Agarwal', phone: '+91 97255 66778', address: 'C-201, Green Acres', notes: 'Monthly grocery buyer' },
  { business_id: DEMO_BUSINESS_ID, name: 'Sunita Yadav', phone: '+91 98988 77665', address: 'D-33, Vasant Kunj', notes: 'Pays in cash on weekends' },
  { business_id: DEMO_BUSINESS_ID, name: 'Mahesh Bhai Dairy', phone: '+91 94270 33445', address: 'Near Bus Depot, Sector 7', notes: 'Sweet shop owner, buys bulk sugar' },
  { business_id: DEMO_BUSINESS_ID, name: 'Ashok Gehlot', phone: '+91 98255 44332', address: 'Plot 88, Rajasthan Society', notes: 'Regular kirana items' },
  { business_id: DEMO_BUSINESS_ID, name: 'Kiran Desai', phone: '+91 99044 11223', address: 'House 5, Desai Vado', notes: 'Local contractor' },
  { business_id: DEMO_BUSINESS_ID, name: 'Manoj Tiwari', phone: '+91 98199 55667', address: 'Room 12, Shramik Chawl', notes: 'Construction supervisor' },
  { business_id: DEMO_BUSINESS_ID, name: 'Rekha Jain', phone: '+91 94266 77889', address: 'A-302, Mahavir Towers', notes: 'Buys oil and grains monthly' },
  { business_id: DEMO_BUSINESS_ID, name: 'Harshil Patel', phone: '+91 97266 88990', address: 'Plot 104, Swagat City', notes: 'College student, snacks and drinks' },
  { business_id: DEMO_BUSINESS_ID, name: 'Geeta Ben Rabari', phone: '+91 98790 12389', address: 'Sector 24, Rabari Vas', notes: 'Dairy supplies and cattle feed' },
  { business_id: DEMO_BUSINESS_ID, name: 'Deepa Nair', phone: '+91 99799 44556', address: 'Flat 102, Kerala Samiti Apts', notes: 'Coconut oil and spices' },
  { business_id: DEMO_BUSINESS_ID, name: 'Alok Nath', phone: '+91 98240 55667', address: 'House 8, Shanti Kunj', notes: 'Retired bank manager' },
  { business_id: DEMO_BUSINESS_ID, name: 'Jignesh Mevani', phone: '+91 96388 99001', address: 'Plot 77, Ambedkar Nagar', notes: 'Social worker, prompt payer' },
  { business_id: DEMO_BUSINESS_ID, name: 'Ketan Parekh', phone: '+91 98251 77889', address: 'C-12, Stock Society', notes: 'Wholesale grains order' },
  { business_id: DEMO_BUSINESS_ID, name: 'Hansa Ben Vaghela', phone: '+91 99092 33445', address: 'B-4, Royal Plaza', notes: 'Tailoring shop owner' },
  { business_id: DEMO_BUSINESS_ID, name: 'Praful Patel', phone: '+91 97277 44332', address: 'Plot 31, Sardar Complex', notes: 'Auto driver union leader' },
  { business_id: DEMO_BUSINESS_ID, name: 'Chetan Bhagat', phone: '+91 98981 66554', address: 'Flat 501, Novel Residency', notes: 'Buys packaged snacks' },
  { business_id: DEMO_BUSINESS_ID, name: 'Sunil Gavaskar', phone: '+91 94280 11223', address: 'Bungalow 7, Sports Enclave', notes: 'Beverages and premium tea' },
  { business_id: DEMO_BUSINESS_ID, name: 'Vandana Rao', phone: '+91 99740 88990', address: 'House 22, Doctors Colony', notes: 'Hospital staff, pays via UPI' }
];
// 35 Diverse Indian FMCG Kirana Products
export const DEMO_PRODUCTS_LIST: Array<Omit<Product, 'id' | 'created_at' | 'updated_at'>> = [
  // Grains & Flours
  { business_id: DEMO_BUSINESS_ID, name: 'Aashirvaad Sharbati Atta 5kg', sku: 'ATT-AAS-5K', category: 'Grains & Flours', unit: 'packet', purchase_price: 260, selling_price: 310, current_stock: 24, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Fortune Chakki Fresh Atta 10kg', sku: 'ATT-FOR-10K', category: 'Grains & Flours', unit: 'packet', purchase_price: 430, selling_price: 490, current_stock: 15, low_stock_threshold: 4 },
  { business_id: DEMO_BUSINESS_ID, name: 'India Gate Dubar Basmati Rice 5kg', sku: 'RCE-IND-5K', category: 'Grains & Flours', unit: 'packet', purchase_price: 480, selling_price: 560, current_stock: 12, low_stock_threshold: 4 },
  { business_id: DEMO_BUSINESS_ID, name: 'Daawat Rozana Super Rice 5kg', sku: 'RCE-DAW-5K', category: 'Grains & Flours', unit: 'packet', purchase_price: 360, selling_price: 420, current_stock: 18, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Loose Premium Toor Dal 1kg', sku: 'DAL-TUR-1K', category: 'Grains & Flours', unit: 'kg', purchase_price: 135, selling_price: 160, current_stock: 35, low_stock_threshold: 10 },
  { business_id: DEMO_BUSINESS_ID, name: 'Loose Chana Dal 1kg', sku: 'DAL-CHN-1K', category: 'Grains & Flours', unit: 'kg', purchase_price: 72, selling_price: 88, current_stock: 40, low_stock_threshold: 10 },
  { business_id: DEMO_BUSINESS_ID, name: 'Moong Dal Mogar 1kg', sku: 'DAL-MNG-1K', category: 'Grains & Flours', unit: 'kg', purchase_price: 105, selling_price: 125, current_stock: 28, low_stock_threshold: 8 },
  // Oils & Ghee
  { business_id: DEMO_BUSINESS_ID, name: 'Fortune Sunlite Refined Oil 1L', sku: 'OIL-FOR-1L', category: 'Oils & Ghee', unit: 'packet', purchase_price: 125, selling_price: 145, current_stock: 30, low_stock_threshold: 8 },
  { business_id: DEMO_BUSINESS_ID, name: 'Dhara Kachi Ghani Mustard Oil 1L', sku: 'OIL-DHR-1L', category: 'Oils & Ghee', unit: 'bottle', purchase_price: 140, selling_price: 165, current_stock: 22, low_stock_threshold: 6 },
  { business_id: DEMO_BUSINESS_ID, name: 'Gemini Filtered Groundnut Oil 1L', sku: 'OIL-GEM-1L', category: 'Oils & Ghee', unit: 'packet', purchase_price: 160, selling_price: 185, current_stock: 19, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Amul Pure Ghee Tin 1L', sku: 'GHE-AMU-1L', category: 'Oils & Ghee', unit: 'tin', purchase_price: 580, selling_price: 650, current_stock: 8, low_stock_threshold: 3 },
  { business_id: DEMO_BUSINESS_ID, name: 'Saffola Gold Pro Healthy Oil 1L', sku: 'OIL-SAF-1L', category: 'Oils & Ghee', unit: 'packet', purchase_price: 175, selling_price: 205, current_stock: 14, low_stock_threshold: 4 },
  // Sugar, Salt & Spices
  { business_id: DEMO_BUSINESS_ID, name: 'Madhur Pure & Hygienic Sugar 1kg', sku: 'SUG-MAD-1K', category: 'Sugar & Salt', unit: 'kg', purchase_price: 40, selling_price: 48, current_stock: 50, low_stock_threshold: 15 },
  { business_id: DEMO_BUSINESS_ID, name: 'Tata Salt Vacuum Evaporated 1kg', sku: 'SLT-TAT-1K', category: 'Sugar & Salt', unit: 'packet', purchase_price: 22, selling_price: 28, current_stock: 45, low_stock_threshold: 10 },
  { business_id: DEMO_BUSINESS_ID, name: 'Catch Turmeric Powder 200g', sku: 'SPC-TUR-200', category: 'Spices', unit: 'packet', purchase_price: 48, selling_price: 60, current_stock: 25, low_stock_threshold: 8 },
  { business_id: DEMO_BUSINESS_ID, name: 'Catch Red Chilli Powder 200g', sku: 'SPC-CHL-200', category: 'Spices', unit: 'packet', purchase_price: 65, selling_price: 82, current_stock: 22, low_stock_threshold: 6 },
  { business_id: DEMO_BUSINESS_ID, name: 'MDH Garam Masala 100g Box', sku: 'SPC-MDH-100', category: 'Spices', unit: 'box', purchase_price: 78, selling_price: 94, current_stock: 16, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Everest Pav Bhaji Masala 100g', sku: 'SPC-EVR-100', category: 'Spices', unit: 'box', purchase_price: 64, selling_price: 78, current_stock: 14, low_stock_threshold: 5 },
  // Dairy & Beverages
  { business_id: DEMO_BUSINESS_ID, name: 'Amul Taaza Milk 500ml', sku: 'MLK-AMU-500', category: 'Dairy', unit: 'packet', purchase_price: 26, selling_price: 29, current_stock: 3, low_stock_threshold: 12 }, // Low stock
  { business_id: DEMO_BUSINESS_ID, name: 'Amul Butter Pasteurised 500g', sku: 'BUT-AMU-500', category: 'Dairy', unit: 'box', purchase_price: 245, selling_price: 285, current_stock: 2, low_stock_threshold: 6 }, // Low stock
  { business_id: DEMO_BUSINESS_ID, name: 'Amul Processed Cheese Cubes 200g', sku: 'CHS-AMU-200', category: 'Dairy', unit: 'box', purchase_price: 115, selling_price: 135, current_stock: 7, low_stock_threshold: 4 },
  { business_id: DEMO_BUSINESS_ID, name: 'Wagh Bakri Premium CTC Tea 500g', sku: 'TEA-WAG-500', category: 'Beverages', unit: 'packet', purchase_price: 230, selling_price: 275, current_stock: 16, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Brooke Bond Red Label Tea 250g', sku: 'TEA-RED-250', category: 'Beverages', unit: 'packet', purchase_price: 118, selling_price: 140, current_stock: 20, low_stock_threshold: 6 },
  { business_id: DEMO_BUSINESS_ID, name: 'Nescafe Classic Coffee Jar 50g', sku: 'BEV-NES-50', category: 'Beverages', unit: 'jar', purchase_price: 155, selling_price: 180, current_stock: 11, low_stock_threshold: 4 },
  // Snacks & Packaged Food
  { business_id: DEMO_BUSINESS_ID, name: 'Maggi 2-Minute Masala Noodles 4-Pack', sku: 'MAG-2M-4P', category: 'Snacks & Packaged Food', unit: 'packet', purchase_price: 52, selling_price: 60, current_stock: 4, low_stock_threshold: 10 }, // Low stock
  { business_id: DEMO_BUSINESS_ID, name: 'Parle-G Gold Biscuits 1kg Pack', sku: 'BIS-PRL-1K', category: 'Snacks & Packaged Food', unit: 'packet', purchase_price: 75, selling_price: 90, current_stock: 3, low_stock_threshold: 8 }, // Low stock
  { business_id: DEMO_BUSINESS_ID, name: 'Britannia Good Day Cashew 600g', sku: 'BIS-GDY-600', category: 'Snacks & Packaged Food', unit: 'packet', purchase_price: 105, selling_price: 130, current_stock: 15, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Haldiram Nagpur Aloo Bhujia 400g', sku: 'SNK-HAL-400', category: 'Snacks & Packaged Food', unit: 'packet', purchase_price: 88, selling_price: 110, current_stock: 18, low_stock_threshold: 6 },
  { business_id: DEMO_BUSINESS_ID, name: 'Kurkure Masala Munch 85g', sku: 'SNK-KUR-85', category: 'Snacks & Packaged Food', unit: 'packet', purchase_price: 16, selling_price: 20, current_stock: 30, low_stock_threshold: 10 },
  { business_id: DEMO_BUSINESS_ID, name: 'Lays Magic Masala Chips 50g', sku: 'SNK-LAY-50', category: 'Snacks & Packaged Food', unit: 'packet', purchase_price: 16, selling_price: 20, current_stock: 25, low_stock_threshold: 10 },
  // Personal Care & Cleaning
  { business_id: DEMO_BUSINESS_ID, name: 'Dettol Original Bath Soap (Buy 3 Get 1)', sku: 'SOAP-DET-4P', category: 'Personal Care', unit: 'pack', purchase_price: 140, selling_price: 175, current_stock: 14, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Vim Dishwash Gel Bottle 500ml', sku: 'CLN-VIM-500', category: 'Cleaning & Household', unit: 'bottle', purchase_price: 95, selling_price: 120, current_stock: 19, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Surf Excel Quick Wash Detergent 1kg', sku: 'CLN-SRF-1K', category: 'Cleaning & Household', unit: 'packet', purchase_price: 165, selling_price: 200, current_stock: 20, low_stock_threshold: 6 },
  { business_id: DEMO_BUSINESS_ID, name: 'Colgate MaxFresh Blue Gel Paste 150g', sku: 'ORL-COL-150', category: 'Personal Care', unit: 'tube', purchase_price: 85, selling_price: 110, current_stock: 16, low_stock_threshold: 5 },
  { business_id: DEMO_BUSINESS_ID, name: 'Lizol Floral Disinfectant Cleaner 500ml', sku: 'CLN-LIZ-500', category: 'Cleaning & Household', unit: 'bottle', purchase_price: 90, selling_price: 115, current_stock: 15, low_stock_threshold: 5 }
];
export interface GeneratedDataset {
  customers: Customer[];
  products: Product[];
  sales: Sale[];
  expenses: Expense[];
  transactions: CustomerTransaction[];
  invoices: Invoice[];
  dailyReports: DailyReport[];
  totalRecordsCount: number;
}
// Pseudo-random deterministic generator so numbers remain consistent and reproducible
function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
export function generate10kRealisticDataset(): GeneratedDataset {
  const rand = seededRandom(42);
  // 1. Generate Customers
  const customers: Customer[] = DEMO_CUSTOMERS_LIST.map((c, i) => ({
    ...c,
    id: `cust-${i + 1}`,
    total_credit: 0,
    total_paid: 0,
    balance: 0,
    created_at: new Date(Date.now() - (60 + Math.floor(rand() * 30)) * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  }));
  // 2. Generate Products
  const products: Product[] = DEMO_PRODUCTS_LIST.map((p, i) => ({
    ...p,
    id: `prod-${i + 1}`,
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  }));
  // 3. Generate 7,200 Sales across the last 90 days
  // Distribution:
  // Today: ~40 sales
  // Yesterday: ~45 sales
  // Last 7 days: ~350 sales
  // Last 30 days: ~2,200 sales
  // 30-90 days: ~4,600 sales
  const sales: Sale[] = [];
  const TOTAL_SALES = 7200;
  const nowMs = Date.now();
  const paymentModes: Array<'cash' | 'upi' | 'credit'> = ['cash', 'cash', 'cash', 'upi', 'upi', 'credit'];
  for (let i = 0; i < TOTAL_SALES; i++) {
    // Determine age of sale in milliseconds
    let ageMs = 0;
    const progress = i / TOTAL_SALES;
    if (i < 42) {
      // Today (0 to 14 hours ago)
      ageMs = Math.floor(rand() * 14 * 3600000);
    } else if (i < 90) {
      // Yesterday (24h to 36h ago)
      ageMs = 86400000 + Math.floor(rand() * 14 * 3600000);
    } else if (i < 420) {
      // Last 7 days
      ageMs = Math.floor((2 + rand() * 5) * 86400000);
    } else if (i < 2400) {
      // Last 30 days
      ageMs = Math.floor((7 + rand() * 23) * 86400000);
    } else {
      // Last 31 to 90 days
      ageMs = Math.floor((30 + rand() * 60) * 86400000);
    }
    const saleDate = new Date(nowMs - ageMs);
    const saleId = `sale-${String(i + 1).padStart(5, '0')}`;
    const invoiceNumber = `INV-${saleDate.getFullYear()}-${String(i + 1).padStart(5, '0')}`;
    // Pick 1 to 3 items
    const itemCount = 1 + Math.floor(rand() * 3);
    const items = [];
    let saleTotal = 0;
    for (let k = 0; k < itemCount; k++) {
      const p = products[Math.floor(rand() * products.length)];
      const qty = 1 + Math.floor(rand() * 3);
      const total = qty * p.selling_price;
      saleTotal += total;
      items.push({
        id: `si-${saleId}-${k}`,
        sale_id: saleId,
        product_id: p.id,
        product_name: p.name,
        quantity: qty,
        unit_price: p.selling_price,
        total_price: total
      });
    }
    const paymentMethod = paymentModes[Math.floor(rand() * paymentModes.length)];
    let custId: string | null = null;
    let custName = 'Counter Customer (Walk-in)';
    if (paymentMethod === 'credit' || rand() < 0.4) {
      const selectedCust = customers[Math.floor(rand() * customers.length)];
      custId = selectedCust.id;
      custName = selectedCust.name;
    }
    sales.push({
      id: saleId,
      business_id: DEMO_BUSINESS_ID,
      customer_id: custId,
      customer_name: custName,
      invoice_number: invoiceNumber,
      total_amount: saleTotal,
      payment_method: paymentMethod,
      payment_status: paymentMethod === 'credit' ? 'pending' : 'paid',
      notes: paymentMethod === 'credit' ? 'Recorded on customer udhaar khata' : 'Store billing',
      created_at: saleDate.toISOString(),
      items
    });
  }
  // Sort sales newest first
  sales.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  // 4. Generate 1,300 Expenses across the last 90 days
  const expenses: Expense[] = [];
  const TOTAL_EXPENSES = 1300;
  const expenseCategories = [
    { cat: 'Transport & Logistics', desc: 'Tempo auto delivery and cartage', min: 150, max: 650 },
    { cat: 'Electricity & Utilities', desc: 'Shop light and meter power', min: 1200, max: 3200 },
    { cat: 'Staff & Salary', desc: 'Helper Pappu daily allowance & staff tea', min: 200, max: 500 },
    { cat: 'Shop Maintenance', desc: 'Pest spray and cleaning materials', min: 100, max: 450 },
    { cat: 'Packaging & Bags', desc: 'Carry bags and brown packing boxes', min: 300, max: 800 },
    { cat: 'Tea & Refreshments', desc: 'Chai and water jar for shop', min: 40, max: 120 }
  ];
  for (let i = 0; i < TOTAL_EXPENSES; i++) {
    let ageMs = 0;
    if (i < 8) {
      ageMs = Math.floor(rand() * 12 * 3600000); // Today
    } else if (i < 18) {
      ageMs = 86400000 + Math.floor(rand() * 12 * 3600000); // Yesterday
    } else if (i < 90) {
      ageMs = Math.floor((2 + rand() * 5) * 86400000); // Last 7D
    } else if (i < 450) {
      ageMs = Math.floor((7 + rand() * 23) * 86400000); // Last 30D
    } else {
      ageMs = Math.floor((30 + rand() * 60) * 86400000); // 30-90D
    }
    const expDate = new Date(nowMs - ageMs);
    const expObj = expenseCategories[Math.floor(rand() * expenseCategories.length)];
    const amount = expObj.min + Math.floor(rand() * (expObj.max - expObj.min));
    expenses.push({
      id: `exp-${String(i + 1).padStart(4, '0')}`,
      business_id: DEMO_BUSINESS_ID,
      category: expObj.cat,
      amount,
      expense_date: expDate.toISOString().split('T')[0],
      payment_method: rand() < 0.65 ? 'cash' : 'upi',
      notes: expObj.desc,
      created_at: expDate.toISOString()
    });
  }
  // Sort expenses newest first
  expenses.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  // 5. Generate 1,300 Customer Transactions (Udhaar Ledger)
  // Ensures customers have realistic balances between ₹0 and ₹2,500
  const transactions: CustomerTransaction[] = [];
  const TOTAL_TX = 1300;
  for (let i = 0; i < TOTAL_TX; i++) {
    const cust = customers[Math.floor(rand() * customers.length)];
    const isCredit = rand() < 0.58; // 58% credit, 42% repayment
    const amount = 100 + Math.floor(rand() * 15) * 50; // ₹100 to ₹850 in neat 50 rupee steps
    const ageMs = Math.floor(rand() * 75 * 86400000);
    const txDate = new Date(nowMs - ageMs);
    transactions.push({
      id: `ctx-${String(i + 1).padStart(4, '0')}`,
      business_id: DEMO_BUSINESS_ID,
      customer_id: cust.id,
      customer_name: cust.name,
      type: isCredit ? 'credit' : 'repayment',
      amount,
      payment_method: isCredit ? undefined : (rand() < 0.5 ? 'cash' : 'upi'),
      notes: isCredit ? 'Kirana groceries on credit' : 'Payment received on account',
      created_at: txDate.toISOString()
    });
  }
  // Sort transactions newest first
  transactions.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  // Recompute Customer Totals from the transactions
  customers.forEach(cust => {
    const custTx = transactions.filter(t => t.customer_id === cust.id);
    const totalCredit = custTx.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
    const totalPaid = custTx.filter(t => t.type === 'repayment').reduce((sum, t) => sum + t.amount, 0);
    cust.total_credit = totalCredit;
    cust.total_paid = totalPaid;
    cust.balance = Math.max(0, totalCredit - totalPaid);
  });
  // 6. Generate 60 B2B Vendor Invoices
  const invoices: Invoice[] = [];
  const vendors = ['Metro Cash & Carry Gujarat', 'D-Mart Wholesale Pvt Ltd', 'Amul Dairy Distributors', 'Adani Wilmar Food Depot', 'Hindustan Unilever B2B'];
  for (let i = 0; i < 60; i++) {
    const ageMs = Math.floor(rand() * 60 * 86400000);
    const invDate = new Date(nowMs - ageMs);
    const vendor = vendors[Math.floor(rand() * vendors.length)];
    const invAmount = 3500 + Math.floor(rand() * 25000);
    const status: 'draft' | 'verified' | 'saved' = i < 5 ? 'draft' : i < 40 ? 'verified' : 'saved';
    invoices.push({
      id: `inv-${String(i + 1).padStart(3, '0')}`,
      business_id: DEMO_BUSINESS_ID,
      invoice_type: 'vendor_bill',
      vendor_or_customer_name: vendor,
      invoice_number: `B2B-${invDate.getFullYear()}-${String(i + 101).padStart(4, '0')}`,
      invoice_date: invDate.toISOString().split('T')[0],
      total_amount: invAmount,
      tax_amount: Math.round(invAmount * 0.05),
      status,
      created_at: invDate.toISOString()
    });
  }
  // 7. Generate 30 Daily Reports
  const dailyReports: DailyReport[] = [];
  for (let i = 0; i < 30; i++) {
    const repDate = new Date(nowMs - i * 86400000).toISOString().split('T')[0];
    const daySales = sales.filter(s => s.created_at.startsWith(repDate));
    const dayExp = expenses.filter(e => e.expense_date === repDate);
    const totalSale = daySales.reduce((sum, s) => sum + s.total_amount, 0) || (3200 + Math.floor(rand() * 4500));
    const totalExp = dayExp.reduce((sum, e) => sum + e.amount, 0) || (250 + Math.floor(rand() * 800));
    dailyReports.push({
      id: `rep-${i + 1}`,
      business_id: DEMO_BUSINESS_ID,
      report_date: repDate,
      total_sales: totalSale,
      total_expenses: totalExp,
      cash_sales: Math.round(totalSale * 0.6),
      upi_sales: Math.round(totalSale * 0.3),
      credit_sales: Math.round(totalSale * 0.1),
      total_credit_given: Math.round(totalSale * 0.1),
      total_credit_collected: Math.round(totalSale * 0.08),
      gross_profit_estimate: Math.round(totalSale * 0.22 - totalExp * 0.3),
      stock_valuation: 185000,
      notes: 'Evening tally closed and audited',
      created_at: new Date(nowMs - i * 86400000).toISOString()
    });
  }
  const totalRecordsCount =
    customers.length +
    products.length +
    sales.length +
    expenses.length +
    transactions.length +
    invoices.length +
    dailyReports.length;
  return {
    customers,
    products,
    sales,
    expenses,
    transactions,
    invoices,
    dailyReports,
    totalRecordsCount
  };
}