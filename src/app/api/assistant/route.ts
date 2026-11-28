import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { IntentAnalysisResult } from '@/types/assistant';

// Zod schema for validating AI structured output
const IntentSchema = z.object({
  intent: z.enum([
    'ADD_SALE',
    'ADD_EXPENSE',
    'ADD_CUSTOMER',
    'ADD_CREDIT',
    'RECORD_REPAYMENT',
    'ADD_PRODUCT',
    'UPDATE_INVENTORY',
    'CHECK_STOCK',
    'CHECK_SALES',
    'CHECK_EXPENSES',
    'CHECK_UDHAAR',
    'GENERATE_REPORT',
    'GET_BUSINESS_INSIGHT',
    'SEND_PAYMENT_REMINDER',
    'UNKNOWN'
  ]),
  confidence: z.number().min(0).max(1),
  language: z.enum(['en', 'hi', 'gu', 'hinglish']),
  entities: z.object({
    customer_name: z.string().optional(),
    customer_phone: z.string().optional(),
    product_name: z.string().optional(),
    category: z.string().optional(),
    amount: z.number().optional(),
    quantity: z.number().optional(),
    unit: z.string().optional(),
    payment_method: z.enum(['cash', 'upi', 'credit']).optional(),
    transaction_type: z.enum(['sale', 'expense', 'credit', 'repayment']).optional(),
    date: z.string().optional(),
    notes: z.string().optional(),
    items: z.array(
      z.object({
        product_name: z.string(),
        quantity: z.number(),
        unit_price: z.number().optional(),
        total_price: z.number().optional(),
        unit: z.string().optional()
      })
    ).optional()
  }),
  requires_confirmation: z.boolean(),
  confirmation_prompt: z.object({
    en: z.string(),
    hi: z.string(),
    gu: z.string()
  }),
  missing_information: z.array(z.string()).optional(),
  spoken_response: z.object({
    en: z.string(),
    hi: z.string(),
    gu: z.string()
  })
});

interface PeriodQueryContext {
  kind: 'today' | 'yesterday' | 'days' | 'all';
  days?: number;
  labelEn: string;
  labelHi: string;
  labelGu: string;
  sales: number;
  expenses: number;
  profit: number;
  creditGiven: number;
  creditRepaid: number;
  udhaarPending: number;
  customerPeriodBalances?: Record<string, { creditGiven: number; creditRepaid: number; netPending: number }>;
}

interface StoreContext {
  todaySales?: number;
  todayExpenses?: number;
  totalUdhaar?: number;
  estimatedProfit?: number;
  customerBalances?: Record<string, number>;
  lowStockCount?: number;
  lowStockNames?: string[];
  productNames?: string[];
  currentPage?: string;
  periodQuery?: PeriodQueryContext;
}

// Fallback high-accuracy Indian Retail NLP parser
function fallbackIndianRetailParser(
  text: string,
  lang: string,
  ctx?: StoreContext
): IntentAnalysisResult {
  const effectiveLang = (['en', 'hi', 'gu'].includes(lang) ? lang : 'hi') as 'en' | 'hi' | 'gu';

  // Normalize phonetic and Indian English/Hinglish speech recognition (ASR) variations
  const normalized = text
    .toLowerCase()
    .replace(/[?,.!:;'"()]/g, ' ')
    .replace(/\b(udhar|udhaar|udhari|udhaari|udhariya|udhare|udharr|udharo|udar|udaar|uthar)\b/g, 'udhaar')
    .replace(/\b(baki|baaki|bakee|bakaya|baaqi|lena|lene|dues|pending)\b/g, 'baaki')
    .replace(/\b(kharch|kharcha|kharche|kharcho|kharchi|kharcha-pani|expence|expanse|expenses)\b/g, 'kharcha')
    .replace(/\b(kamai|munafa|munafaa|faida|fayda|bachat|kamaya|prophet|proffit|margins)\b/g, 'profit')
    .replace(/\b(maal|saman|saaman|goods|inventry)\b/g, 'stock')
    .replace(/\b(hisab|hisaab)\b/g, 'report')
    .replace(/\b(bikri|becha|bechi|becho|vikri|sales|sail|sails|cell|cells|sel|seles|sell|sells|series|turnover|revenue|collection|dhandha|dhandho|vyapar|vyapaar|aamdani|सेल|सेल्स)\b/g, 'sale')
    .replace(/\b(maggie|magi|meggi)\b/g, 'maggi')
    .replace(/\b(aata|ata)\b/g, 'atta')
    .replace(/\s+/g, ' ')
    .trim();

  const todaySales = ctx?.todaySales ?? 0;
  const todayExpenses = ctx?.todayExpenses ?? 0;
  const totalUdhaar = ctx?.totalUdhaar ?? 0;
  const estimatedProfit = ctx?.estimatedProfit ?? Math.max(0, Math.round(todaySales * 0.22 - todayExpenses * 0.3));

  // Extract numeric transaction amount (ignoring duration numbers like "7 din" / "30 days")
  const textWithoutDurations = normalized.replace(/\b\d+\s*(?:din|dino|dinon|day|days|hafta|hafte|week|weeks|mahina|mahine|month|months)\b/g, ' ');
  const amountMatch = textWithoutDurations.match(/(\d+)/);
  const detectedAmount = amountMatch ? parseInt(amountMatch[1], 10) : undefined;

  // Extract customer name dynamically from store context first, then common defaults
  let customerName: string | undefined = undefined;
  const knownCustomers = Object.keys(ctx?.customerBalances || {});
  for (const fullName of knownCustomers) {
    const lowerFull = fullName.toLowerCase();
    const firstPart = lowerFull.split(' ')[0];
    if (normalized.includes(lowerFull) || (firstPart.length >= 3 && normalized.includes(firstPart))) {
      customerName = fullName;
      break;
    }
  }
  if (!customerName) {
    if (normalized.includes('ramesh') || normalized.includes('रमेश') || normalized.includes('રમેશ')) customerName = 'Ramesh Patel';
    else if (normalized.includes('suresh') || normalized.includes('सुरेश') || normalized.includes('સુરેશ')) customerName = 'Suresh Sharma';
    else if (normalized.includes('priya') || normalized.includes('प्रिया') || normalized.includes('પ્રિયા')) customerName = 'Priya Mehta';
    else if (normalized.includes('sharma') || normalized.includes('sharmaji') || normalized.includes('शर्मा') || normalized.includes('શર્મા') || normalized.includes('dinesh')) customerName = 'Dinesh Bhai (Sharmaji)';
  }

  // -------------------------------------------------------------
  // ACTION 1: CREDIT / UDHAAR GIVEN TO CUSTOMER
  // e.g. "Ramesh ko 500 udhar diye", "500 udhar likho ramesh ka", "add 300 credit suresh"
  // -------------------------------------------------------------
  const isGiveCredit =
    (normalized.includes('udhaar') || normalized.includes('credit') || normalized.includes('उधार') || normalized.includes('ઉધાર')) &&
    (normalized.includes('diye') ||
      normalized.includes('diya') ||
      normalized.includes('likho') ||
      normalized.includes('chadao') ||
      normalized.includes('add') ||
      normalized.includes('record') ||
      normalized.includes('dal') ||
      normalized.includes('aapo') ||
      (detectedAmount !== undefined && customerName !== undefined));

  if (isGiveCredit && !normalized.includes('wapas') && !normalized.includes('jama') && !normalized.includes('received')) {
    const targetCustomer = customerName || 'Customer';
    const amount = detectedAmount || 500;

    return {
      intent: 'ADD_CREDIT',
      confidence: 0.95,
      language: effectiveLang,
      entities: {
        customer_name: targetCustomer,
        amount,
        transaction_type: 'credit',
        notes: text
      },
      requires_confirmation: true,
      confirmation_prompt: {
        en: `You're recording ₹${amount} credit (udhaar) for ${targetCustomer}. Should I confirm and save this transaction?`,
        hi: `क्या आप ${targetCustomer} के खाते में ₹${amount} का उधार दर्ज करना चाहते हैं? पुष्टि करें।`,
        gu: `શું તમે ${targetCustomer}ના ખાતામાં ₹${amount}નું ઉધાર નોંધવા માંગો છો? પુષ્ટિ કરો.`
      },
      spoken_response: {
        en: `Adding ₹${amount} udhaar for ${targetCustomer}. Please confirm to save.`,
        hi: `${targetCustomer} के खाते में ₹${amount} का उधार। कृपया सेव करने की पुष्टि करें।`,
        gu: `${targetCustomer} માટે ₹${amount}નું ઉધાર. કૃપા કરીને પુષ્ટિ કરો.`
      }
    };
  }

  // -------------------------------------------------------------
  // ACTION 2: REPAYMENT RECEIVED FROM CUSTOMER
  // e.g. "Suresh ne 400 wapas diye", "Ramesh se 500 jama hue", "received 500 from suresh"
  // -------------------------------------------------------------
  const isRepayment =
    normalized.includes('wapas') ||
    normalized.includes('jama') ||
    normalized.includes('received') ||
    normalized.includes('repayment') ||
    normalized.includes('chukaya') ||
    normalized.includes('chuka') ||
    normalized.includes('paid') ||
    normalized.includes('વાપસ') ||
    normalized.includes('પાછા');

  if (isRepayment && (detectedAmount !== undefined || customerName !== undefined)) {
    const targetCustomer = customerName || 'Customer';
    const amount = detectedAmount || 400;

    return {
      intent: 'RECORD_REPAYMENT',
      confidence: 0.95,
      language: effectiveLang,
      entities: {
        customer_name: targetCustomer,
        amount,
        transaction_type: 'repayment',
        payment_method: normalized.includes('upi') || normalized.includes('gpay') ? 'upi' : 'cash'
      },
      requires_confirmation: true,
      confirmation_prompt: {
        en: `Record repayment of ₹${amount} received from ${targetCustomer}?`,
        hi: `क्या ${targetCustomer} से प्राप्त ₹${amount} का भुगतान खाते में दर्ज करें?`,
        gu: `શું ${targetCustomer} તરફથી મળેલ ₹${amount} જમા તરીકે નોંધીએ?`
      },
      spoken_response: {
        en: `Received ₹${amount} repayment from ${targetCustomer}. Please confirm.`,
        hi: `${targetCustomer} से ₹${amount} का भुगतान प्राप्त हुआ। कृपया पुष्टि करें।`,
        gu: `${targetCustomer} તરફથી ₹${amount} મળ્યા. પુષ્ટિ કરો.`
      }
    };
  }

  // -------------------------------------------------------------
  // QUERY 1: UDHAAR QUESTION (ANY phrasing about Udhaar / Khata / Baaki)
  // e.g. "kitna udhar baki hai", "udhar kitna hai", "ramesh ka kitna baki hai", "who owes money", "udhar dikhao"
  // -------------------------------------------------------------
  const isUdhaarQuery =
    normalized.includes('udhaar') ||
    normalized.includes('baaki') ||
    normalized.includes('khata') ||
    normalized.includes('who owes') ||
    normalized.includes('lena') ||
    normalized.includes('lene') ||
    normalized.includes('उधार') ||
    normalized.includes('બાકી') ||
    normalized.includes('ખાતું');

  if (isUdhaarQuery) {
    const pq = ctx?.periodQuery;
    const isSpecificWindow = pq && pq.kind !== 'all';

    if (customerName) {
      const custLifetime = ctx?.customerBalances?.[customerName] ?? (customerName.includes('Ramesh') ? 500 : customerName.includes('Suresh') ? 800 : 1500);
      if (isSpecificWindow) {
        const custPeriod = pq.customerPeriodBalances?.[customerName];
        const pNet = custPeriod?.netPending ?? 0;
        const pGiven = custPeriod?.creditGiven ?? 0;
        const pRepaid = custPeriod?.creditRepaid ?? 0;
        return {
          intent: 'CHECK_UDHAAR',
          confidence: 0.98,
          language: effectiveLang,
          entities: { customer_name: customerName, amount: pNet },
          requires_confirmation: false,
          confirmation_prompt: {
            en: `${customerName} had ₹${pGiven.toLocaleString('en-IN')} udhaar given and ₹${pRepaid.toLocaleString('en-IN')} repaid ${pq.labelEn}, leaving ₹${pNet.toLocaleString('en-IN')} pending for that period (total khata balance: ₹${custLifetime.toLocaleString('en-IN')}).`,
            hi: `${pq.labelHi} ${customerName} को ₹${pGiven.toLocaleString('en-IN')} उधार दिया गया और ₹${pRepaid.toLocaleString('en-IN')} जमा हुआ, यानी इस अवधि का ₹${pNet.toLocaleString('en-IN')} बाकी है (कुल खाता बाकी: ₹${custLifetime.toLocaleString('en-IN')})।`,
            gu: `${pq.labelGu} ${customerName} ને ₹${pGiven.toLocaleString('en-IN')} ઉધાર અપાયું અને ₹${pRepaid.toLocaleString('en-IN')} જમા થયું, એટલે આ સમયગાળાનું ₹${pNet.toLocaleString('en-IN')} બાકી છે (કુલ બાકી: ₹${custLifetime.toLocaleString('en-IN')}).`
          },
          spoken_response: {
            en: `${pq.labelEn}, ${customerName}'s net pending udhaar is ₹${pNet.toLocaleString('en-IN')}, out of ₹${custLifetime.toLocaleString('en-IN')} total balance.`,
            hi: `${pq.labelHi} ${customerName} का नेट उधार ₹${pNet.toLocaleString('en-IN')} बाकी है। कुल खाता बाकी ₹${custLifetime.toLocaleString('en-IN')} है।`,
            gu: `${pq.labelGu} ${customerName} નું બાકી ઉધાર ₹${pNet.toLocaleString('en-IN')} છે.`
          }
        };
      }

      return {
        intent: 'CHECK_UDHAAR',
        confidence: 0.98,
        language: effectiveLang,
        entities: { customer_name: customerName, amount: custLifetime },
        requires_confirmation: false,
        confirmation_prompt: {
          en: `${customerName}'s outstanding balance is ₹${custLifetime.toLocaleString('en-IN')}.`,
          hi: `${customerName} का कुल बाकी उधार ₹${custLifetime.toLocaleString('en-IN')} है।`,
          gu: `${customerName}નું બાકી ઉધાર ₹${custLifetime.toLocaleString('en-IN')} છે.`
        },
        spoken_response: {
          en: `${customerName}'s pending balance is ₹${custLifetime.toLocaleString('en-IN')}.`,
          hi: `${customerName} का कुल बाकी उधार ₹${custLifetime.toLocaleString('en-IN')} है।`,
          gu: `${customerName}નું બાકી ઉધાર ₹${custLifetime.toLocaleString('en-IN')} છે.`
        }
      };
    }

    if (isSpecificWindow) {
      return {
        intent: 'CHECK_UDHAAR',
        confidence: 0.98,
        language: effectiveLang,
        entities: { amount: pq.udhaarPending },
        requires_confirmation: false,
        confirmation_prompt: {
          en: `Customer udhaar ${pq.labelEn}: ₹${pq.udhaarPending.toLocaleString('en-IN')} net pending (₹${pq.creditGiven.toLocaleString('en-IN')} extended minus ₹${pq.creditRepaid.toLocaleString('en-IN')} repaid). Lifetime total pending: ₹${totalUdhaar.toLocaleString('en-IN')}.`,
          hi: `${pq.labelHi} कुल ₹${pq.udhaarPending.toLocaleString('en-IN')} उधार बाकी है (₹${pq.creditGiven.toLocaleString('en-IN')} नया उधार दिया गया, ₹${pq.creditRepaid.toLocaleString('en-IN')} वापस मिला)। कुल लाइफटाइम बकाया: ₹${totalUdhaar.toLocaleString('en-IN')}।`,
          gu: `${pq.labelGu} કુલ ₹${pq.udhaarPending.toLocaleString('en-IN')} ઉધાર બાકી છે (₹${pq.creditGiven.toLocaleString('en-IN')} અપાયું, ₹${pq.creditRepaid.toLocaleString('en-IN')} પરત મળ્યું). કુલ બાકી: ₹${totalUdhaar.toLocaleString('en-IN')}.`
        },
        spoken_response: {
          en: `${pq.labelEn}, net pending udhaar is ₹${pq.udhaarPending.toLocaleString('en-IN')} from ₹${pq.creditGiven.toLocaleString('en-IN')} credit given. Overall lifetime udhaar is ₹${totalUdhaar.toLocaleString('en-IN')}.`,
          hi: `${pq.labelHi} ₹${pq.udhaarPending.toLocaleString('en-IN')} उधार बाकी है। कुल बकाया ₹${totalUdhaar.toLocaleString('en-IN')} है।`,
          gu: `${pq.labelGu} ₹${pq.udhaarPending.toLocaleString('en-IN')} ઉધાર બાકી છે.`
        }
      };
    }

    return {
      intent: 'CHECK_UDHAAR',
      confidence: 0.98,
      language: effectiveLang,
      entities: { amount: totalUdhaar },
      requires_confirmation: false,
      confirmation_prompt: {
        en: `Total outstanding customer udhaar across all accounts is ₹${totalUdhaar.toLocaleString('en-IN')}.`,
        hi: `दुकान का कुल बाकी उधार ₹${totalUdhaar.toLocaleString('en-IN')} है।`,
        gu: `દુકાનનું કુલ બાકી ઉધાર ₹${totalUdhaar.toLocaleString('en-IN')} છે.`
      },
      spoken_response: {
        en: `Total customer udhaar pending is ₹${totalUdhaar.toLocaleString('en-IN')}.`,
        hi: `दुकान का कुल बाकी उधार ₹${totalUdhaar.toLocaleString('en-IN')} है।`,
        gu: `દુકાનનું કુલ બાકી ઉધાર ₹${totalUdhaar.toLocaleString('en-IN')} છે.`
      }
    };
  }

  // -------------------------------------------------------------
  // ACTION 3: RECORD SALE BILL
  // e.g. "Aaj 2500 ki sale hui", "3000 ki sale likho", "sold 2 maggi"
  // -------------------------------------------------------------
  const isAddSale =
    normalized.includes('sale') &&
    detectedAmount !== undefined &&
    (normalized.includes('hui') ||
      normalized.includes('hua') ||
      normalized.includes('likho') ||
      normalized.includes('chadao') ||
      normalized.includes('add') ||
      normalized.includes('sold') ||
      normalized.includes('ki') ||
      normalized.includes('ka'));

  if (isAddSale) {
    const amount = detectedAmount || 2500;
    return {
      intent: 'ADD_SALE',
      confidence: 0.95,
      language: effectiveLang,
      entities: {
        amount,
        payment_method: normalized.includes('upi') || normalized.includes('online') ? 'upi' : 'cash'
      },
      requires_confirmation: true,
      confirmation_prompt: {
        en: `Record a new sale bill of ₹${amount.toLocaleString('en-IN')}? Should I save this?`,
        hi: `क्या ₹${amount.toLocaleString('en-IN')} की नई बिक्री (सेल) दर्ज करें? पुष्टि करें।`,
        gu: `શું ₹${amount.toLocaleString('en-IN')} નું નવું વેચાણ નોંધવું છે? પુષ્ટિ કરો.`
      },
      spoken_response: {
        en: `Recording sale of ₹${amount}. Please confirm to save.`,
        hi: `₹${amount} की बिक्री। कृपया सुरक्षित करने की पुष्टि करें।`,
        gu: `₹${amount} નું વેચાણ. સાચવવા માટે પુષ્ટિ કરો.`
      }
    };
  }

  // -------------------------------------------------------------
  // QUERY 2: SALES QUESTION (e.g. "aaj kitni sale hui", "today's sale", "sale dikhao", "total sale")
  // -------------------------------------------------------------
  const isSalesQuery =
    normalized.includes('sale') ||
    normalized.includes('bikri') ||
    normalized.includes('becha') ||
    normalized.includes('galla') ||
    normalized.includes('बिक्री') ||
    normalized.includes('વેચાણ') ||
    (normalized.includes('aaj') && normalized.includes('total') && normalized.includes('kitn'));

  if (isSalesQuery) {
    const pq = ctx?.periodQuery;
    const salesAmt = pq ? pq.sales : todaySales;
    const lblEn = pq ? pq.labelEn : 'today';
    const lblHi = pq ? pq.labelHi : 'आज';
    const lblGu = pq ? pq.labelGu : 'આજે';

    return {
      intent: 'CHECK_SALES',
      confidence: 0.98,
      language: effectiveLang,
      entities: {
        amount: salesAmt,
        date: new Date().toISOString().split('T')[0]
      },
      requires_confirmation: false,
      confirmation_prompt: {
        en: `Total sales ${lblEn} is ₹${salesAmt.toLocaleString('en-IN')}.`,
        hi: `${lblHi} की कुल बिक्री ₹${salesAmt.toLocaleString('en-IN')} हुई है।`,
        gu: `${lblGu} કુલ વેચાણ ₹${salesAmt.toLocaleString('en-IN')} થયું છે.`
      },
      spoken_response: {
        en: `Total sales ${lblEn} is ₹${salesAmt.toLocaleString('en-IN')}.`,
        hi: `${lblHi} की कुल बिक्री ₹${salesAmt.toLocaleString('en-IN')} हुई है।`,
        gu: `${lblGu} કુલ વેચાણ ₹${salesAmt.toLocaleString('en-IN')} થયું છે.`
      }
    };
  }

  // -------------------------------------------------------------
  // ACTION 4: RECORD EXPENSE
  // e.g. "500 transport mein kharch hue", "200 light bill bhara"
  // -------------------------------------------------------------
  const hasExpenseCategoryWord =
    normalized.includes('transport') ||
    normalized.includes('tempo') ||
    normalized.includes('bhada') ||
    normalized.includes('light') ||
    normalized.includes('bijli') ||
    normalized.includes('electricity') ||
    normalized.includes('salary') ||
    normalized.includes('rent') ||
    normalized.includes('maintenance');

  const isAddExpense =
    (normalized.includes('kharcha') || normalized.includes('expense') || normalized.includes('bill') || hasExpenseCategoryWord) &&
    detectedAmount !== undefined &&
    (normalized.includes('hue') ||
      normalized.includes('hua') ||
      normalized.includes('bhara') ||
      normalized.includes('gaya') ||
      normalized.includes('add') ||
      normalized.includes('record') ||
      normalized.includes('mein') ||
      hasExpenseCategoryWord);

  if (isAddExpense) {
    const amount = detectedAmount || 200;
    let category = 'Shop Maintenance';
    if (normalized.includes('transport') || normalized.includes('tempo') || normalized.includes('bhada') || normalized.includes('भाड़ा')) category = 'Transport & Logistics';
    else if (normalized.includes('light') || normalized.includes('bijli') || normalized.includes('electricity') || normalized.includes('बिजली')) category = 'Electricity & Utilities';
    else if (normalized.includes('salary') || normalized.includes('pappu') || normalized.includes('helper')) category = 'Staff & Salary';

    return {
      intent: 'ADD_EXPENSE',
      confidence: 0.95,
      language: effectiveLang,
      entities: {
        amount,
        category,
        transaction_type: 'expense',
        notes: text
      },
      requires_confirmation: true,
      confirmation_prompt: {
        en: `Record an expense of ₹${amount} under ${category}? Confirm to save.`,
        hi: `क्या ₹${amount} का खर्च (${category}) में दर्ज करें? पुष्टि करें।`,
        gu: `શું ₹${amount} નો ખર્ચ (${category}) માં નોંધીએ? પુષ્ટિ કરો.`
      },
      spoken_response: {
        en: `Recording ₹${amount} expense for ${category}. Please confirm.`,
        hi: `${category} के लिए ₹${amount} का खर्च। कृपया पुष्टि करें।`,
        gu: `${category} માટે ₹${amount} નો ખર્ચ. પુષ્ટિ કરો.`
      }
    };
  }

  // -------------------------------------------------------------
  // QUERY 3: EXPENSES QUESTION (e.g. "aaj kitna kharcha hua", "expenses dikhao", "total expenses")
  // -------------------------------------------------------------
  const isExpenseQuery =
    normalized.includes('kharcha') ||
    normalized.includes('expense') ||
    normalized.includes('खर्च') ||
    normalized.includes('ખર્ચ');

  if (isExpenseQuery) {
    const pq = ctx?.periodQuery;
    const expAmt = pq ? pq.expenses : todayExpenses;
    const lblEn = pq ? pq.labelEn : 'today';
    const lblHi = pq ? pq.labelHi : 'आज';
    const lblGu = pq ? pq.labelGu : 'આજે';

    return {
      intent: 'CHECK_EXPENSES',
      confidence: 0.98,
      language: effectiveLang,
      entities: {
        amount: expAmt
      },
      requires_confirmation: false,
      confirmation_prompt: {
        en: `Recorded business expenses ${lblEn} total ₹${expAmt.toLocaleString('en-IN')}.`,
        hi: `${lblHi} का कुल खर्च ₹${expAmt.toLocaleString('en-IN')} हुआ है।`,
        gu: `${lblGu} કુલ ખર્ચ ₹${expAmt.toLocaleString('en-IN')} થયો છે.`
      },
      spoken_response: {
        en: `Recorded business expenses ${lblEn} total ₹${expAmt.toLocaleString('en-IN')}.`,
        hi: `${lblHi} का कुल खर्च ₹${expAmt.toLocaleString('en-IN')} हुआ है।`,
        gu: `${lblGu} કુલ ખર્ચ ₹${expAmt.toLocaleString('en-IN')} થયો છે.`
      }
    };
  }

  // -------------------------------------------------------------
  // QUERY 4: PROFIT / EARNINGS QUESTION
  // e.g. "aaj kitna profit hua", "aaj ki kamai kitni hai", "profit batao"
  // -------------------------------------------------------------
  const isProfitQuery =
    normalized.includes('profit') ||
    normalized.includes('margin') ||
    normalized.includes('munafa') ||
    normalized.includes('fayda') ||
    normalized.includes('कमाई') ||
    normalized.includes('मुनाफा') ||
    normalized.includes('નફો');

  if (isProfitQuery) {
    const pq = ctx?.periodQuery;
    const profAmt = pq ? pq.profit : estimatedProfit;
    const lblEn = pq ? pq.labelEn : 'today';
    const lblHi = pq ? pq.labelHi : 'आज';
    const lblGu = pq ? pq.labelGu : 'આજે';

    return {
      intent: 'GET_BUSINESS_INSIGHT',
      confidence: 0.98,
      language: effectiveLang,
      entities: { amount: profAmt },
      requires_confirmation: false,
      confirmation_prompt: {
        en: `Estimated gross profit ${lblEn} is ₹${profAmt.toLocaleString('en-IN')}.`,
        hi: `${lblHi} का अनुमानित ग्रॉस मुनाफा ₹${profAmt.toLocaleString('en-IN')} है।`,
        gu: `${lblGu} અંદાજિત નફો ₹${profAmt.toLocaleString('en-IN')} છે.`
      },
      spoken_response: {
        en: `Estimated gross profit ${lblEn} is approximately ₹${profAmt.toLocaleString('en-IN')} based on sales and purchase costs.`,
        hi: `बिक्री और खरीद लागत के आधार पर ${lblHi} का अनुमानित मुनाफा ₹${profAmt.toLocaleString('en-IN')} है।`,
        gu: `વેચાણ અને ખરીદી મુજબ ${lblGu} અંદાજિત નફો આશરે ₹${profAmt.toLocaleString('en-IN')} છે.`
      }
    };
  }

  // -------------------------------------------------------------
  // STOCK CHECK & STOCK UPDATE
  // e.g. "mera kitna stock bacha hai", "kitna maal bacha hai", "5 packets maggi stock add karo"
  // -------------------------------------------------------------
  const isStockQuery =
    normalized.includes('stock') ||
    normalized.includes('inventory') ||
    normalized.includes('bacha') ||
    normalized.includes('bachi') ||
    normalized.includes('bache') ||
    normalized.includes('कम है') ||
    normalized.includes('સ્ટોક') ||
    normalized.includes('स्टॉक');

  if (isStockQuery) {
    const isAdd = normalized.includes('add') || normalized.includes('जोड़ो') || normalized.includes('ઉમેરો') || normalized.includes('lao');
    let productName = 'Product';
    if (normalized.includes('maggi') || normalized.includes('मैगी') || normalized.includes('મેગી')) productName = 'Maggi 2-Minute Masala Noodles 4-Pack';
    else if (normalized.includes('sugar') || normalized.includes('chini') || normalized.includes('चीनी') || normalized.includes('ખાંડ')) productName = 'Madhur Pure & Hygienic Sugar 1kg';
    else if (normalized.includes('atta') || normalized.includes('आटा') || normalized.includes('લોટ')) productName = 'Aashirvaad Sharbati Atta 5kg';
    else if (normalized.includes('milk') || normalized.includes('doodh') || normalized.includes('दूध') || normalized.includes('દૂધ')) productName = 'Amul Taaza Homogenised Milk 500ml';
    else if (normalized.includes('oil') || normalized.includes('tel') || normalized.includes('तेल') || normalized.includes('તેલ')) productName = 'Fortune Sunlite Refined Oil 1L';

    if (isAdd && detectedAmount) {
      return {
        intent: 'UPDATE_INVENTORY',
        confidence: 0.95,
        language: effectiveLang,
        entities: {
          product_name: productName,
          quantity: detectedAmount
        },
        requires_confirmation: true,
        confirmation_prompt: {
          en: `Add ${detectedAmount} units to stock for ${productName}?`,
          hi: `क्या ${productName} के स्टॉक में ${detectedAmount} पैकेट जोड़ें?`,
          gu: `શું ${productName} ના સ્ટોકમાં ${detectedAmount} પેકેટ ઉમેરીએ?`
        },
        spoken_response: {
          en: `Adding ${detectedAmount} units to ${productName}. Please confirm.`,
          hi: `${productName} में ${detectedAmount} पैकेट जोड़ रहे हैं। पुष्टि करें।`,
          gu: `${productName} માં ${detectedAmount} ઉમેરી રહ્યા છીએ. પુષ્ટિ કરો.`
        }
      };
    }

    const lowCount = ctx?.lowStockCount ?? 0;
    const lowNames = ctx?.lowStockNames?.length ? ctx.lowStockNames.slice(0, 3).join(', ') : 'key catalog items';

    return {
      intent: 'CHECK_STOCK',
      confidence: 0.95,
      language: effectiveLang,
      entities: {
        product_name: productName !== 'Product' ? productName : undefined
      },
      requires_confirmation: false,
      confirmation_prompt: {
        en:
          lowCount > 0
            ? `Inventory check: ${lowCount} products (${lowNames}) are at or below reorder levels.`
            : 'Inventory check: All store items are currently well stocked above reorder thresholds.',
        hi:
          lowCount > 0
            ? `स्टॉक स्थिति: ${lowCount} सामान (${lowNames}) कम स्टॉक पर हैं।`
            : 'स्टॉक स्थिति: दुकान का सारा स्टॉक पर्याप्त मात्रा में है।',
        gu:
          lowCount > 0
            ? `સ્ટોક સ્થિતિ: ${lowCount} વસ્તુઓ (${lowNames}) ઓછા સ્ટોકમાં છે.`
            : 'સ્ટોક સ્થિતિ: બધી વસ્તુઓ પૂરતા પ્રમાણમાં છે.'
      },
      spoken_response: {
        en:
          lowCount > 0
            ? `You have ${lowCount} low stock alerts including ${lowNames}.`
            : 'All store inventory items are above minimum reorder levels.',
        hi:
          lowCount > 0
            ? `दुकान में ${lowCount} सामान कम स्टॉक पर हैं, जैसे ${lowNames}।`
            : 'दुकान का सारा स्टॉक पर्याप्त है।',
        gu:
          lowCount > 0
            ? `દુકાનમાં ${lowCount} વસ્તુઓ ઓછા સ્ટોકમાં છે, જેમ કે ${lowNames}.`
            : 'દુકાનનો બધો સ્ટોક પૂરતો છે.'
      }
    };
  }

  // -------------------------------------------------------------
  // WHATSAPP PAYMENT REMINDER
  // e.g. "Ramesh ko payment reminder bhejo", "suresh ko takada karo"
  // -------------------------------------------------------------
  if (
    normalized.includes('reminder') ||
    normalized.includes('whatsapp') ||
    normalized.includes('takeda') ||
    normalized.includes('takada') ||
    normalized.includes('तकादा') ||
    normalized.includes('તકાદો') ||
    normalized.includes('remind')
  ) {
    const targetCustomer = customerName || 'Ramesh Patel';
    return {
      intent: 'SEND_PAYMENT_REMINDER',
      confidence: 0.95,
      language: effectiveLang,
      entities: { customer_name: targetCustomer },
      requires_confirmation: true,
      confirmation_prompt: {
        en: `Prepare WhatsApp payment reminder for ${targetCustomer}?`,
        hi: `क्या ${targetCustomer} को व्हाट्सएप पेमेंट रिमाइंडर तैयार करें?`,
        gu: `શું ${targetCustomer} માટે વોટ્સએપ પેમેન્ટ રીમાઇન્ડર તૈયાર કરીએ?`
      },
      spoken_response: {
        en: `Preparing WhatsApp reminder for ${targetCustomer}.`,
        hi: `${targetCustomer} के लिए व्हाट्सएप रिमाइंडर तैयार किया जा रहा है।`,
        gu: `${targetCustomer} માટે વોટ્સએપ રીમાઇન્ડર તૈયાર થઈ રહ્યું છે.`
      }
    };
  }

  // -------------------------------------------------------------
  // DAILY REPORT / CLOSING TALLY
  // e.g. "aaj ka hisaab batao", "closing report dikhao"
  // -------------------------------------------------------------
  if (
    normalized.includes('report') ||
    normalized.includes('closing') ||
    normalized.includes('tally') ||
    normalized.includes('summary') ||
    normalized.includes('din ka') ||
    normalized.includes('रिपोर्ट') ||
    normalized.includes('હિસાબ')
  ) {
    return {
      intent: 'GENERATE_REPORT',
      confidence: 0.95,
      language: effectiveLang,
      entities: {},
      requires_confirmation: false,
      confirmation_prompt: {
        en: `Daily Closing Tally: Sales ₹${todaySales.toLocaleString('en-IN')}, Expenses ₹${todayExpenses.toLocaleString('en-IN')}, Estimated Gross Profit ₹${estimatedProfit.toLocaleString('en-IN')}.`,
        hi: `आज का क्लोजिंग हिसाब: कुल बिक्री ₹${todaySales.toLocaleString('en-IN')}, खर्च ₹${todayExpenses.toLocaleString('en-IN')}, मुनाफा ₹${estimatedProfit.toLocaleString('en-IN')}।`,
        gu: `આજનો દૈનિક હિસાબ: વેચાણ ₹${todaySales.toLocaleString('en-IN')}, ખર્ચ ₹${todayExpenses.toLocaleString('en-IN')}, નફો ₹${estimatedProfit.toLocaleString('en-IN')}.`
      },
      spoken_response: {
        en: `Here is today's closing business summary. Total sales is ₹${todaySales.toLocaleString('en-IN')}.`,
        hi: `यह रहा आपकी दुकान का आज का हिसाब। कुल बिक्री ₹${todaySales.toLocaleString('en-IN')} हुई है।`,
        gu: `આ રહ્યો તમારી દુકાનનો આજનો હિસાબ. કુલ વેચાણ ₹${todaySales.toLocaleString('en-IN')} છે.`
      }
    };
  }

  // -------------------------------------------------------------
  // OUT OF CONTEXT / NON-BUSINESS INQUIRY
  // Polite guidance as a smart shopkeeper partner
  // -------------------------------------------------------------
  return {
    intent: 'UNKNOWN',
    confidence: 0.2,
    language: effectiveLang,
    entities: {},
    requires_confirmation: false,
    confirmation_prompt: {
      en: "I am Vendora, your digital business assistant. I can help manage your store's sales, customer udhaar, stock inventory, expenses, and daily profit. What would you like to check or record for your shop?",
      hi: "नमस्ते! मैं वेंडोरा हूँ, आपकी दुकान का डिजिटल साथी। मैं आपकी बिक्री, ग्राहकों का उधार, स्टॉक, खर्चे और मुनाफे का हिसाब रखने में मदद कर सकता हूँ। अपनी दुकान के बारे में क्या जानना चाहते हैं?",
      gu: "નમસ્તે! હું વેન્ડોરા છું, તમારી દુકાનનો ડિજિટલ સાથી. હું તમારી દુકાનનું વેચાણ, ગ્રાહકોનું ઉધાર, સ્ટોક, ખર્ચ અને દૈનિક નફો સંભાળવામાં મદદ કરી શકું છું. તમારી દુકાન વિશે શું જાણવું છે?"
    },
    spoken_response: {
      en: "I am Vendora, your business partner. Please ask about your store's sales, customer udhaar, expenses, or stock.",
      hi: "मैं वेंडोरा हूँ। कृपया अपनी दुकान की बिक्री, ग्राहकों का उधार, खर्चे या स्टॉक के बारे में पूछें।",
      gu: "હું વેન્ડોરા છું. કૃપા કરીને તમારી દુકાનના વેચાણ, ગ્રાહકોના ઉધાર, ખર્ચ કે સ્ટોક વિશે પૂછો."
    }
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawText = typeof body.text === 'string' ? body.text : body.transcript;
    const { language = 'en', context } = body;

    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      return NextResponse.json({ error: 'Text prompt is required' }, { status: 400 });
    }

    const text = rawText.trim();
    const apiKey = process.env.GEMINI_API_KEY;

    // If Gemini API key is configured and valid, use Gemini SDK with rich store context
    if (apiKey && apiKey !== 'your_gemini_api_key_here') {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        const ctxSales = context?.todaySales ?? 0;
        const ctxExpenses = context?.todayExpenses ?? 0;
        const ctxUdhaar = context?.totalUdhaar ?? 0;
        const ctxProfit = context?.estimatedProfit ?? 0;
        const ctxLowCount = context?.lowStockCount ?? 0;
        const ctxLowNames = Array.isArray(context?.lowStockNames) ? context.lowStockNames.join(', ') : '';
        const ctxPage = context?.currentPage || '/dashboard';
        const customerSummary = context?.customerBalances
          ? Object.entries(context.customerBalances)
              .slice(0, 8)
              .map(([name, bal]) => `${name} (₹${bal})`)
              .join(', ')
          : 'None';

        const periodSection = context?.periodQuery
          ? `\nRequested Timeframe Metrics (${context.periodQuery.labelEn}):
- Sales (${context.periodQuery.labelEn}): ₹${context.periodQuery.sales}
- Expenses (${context.periodQuery.labelEn}): ₹${context.periodQuery.expenses}
- Estimated Profit (${context.periodQuery.labelEn}): ₹${context.periodQuery.profit}
- New Udhaar Given (${context.periodQuery.labelEn}): ₹${context.periodQuery.creditGiven}
- Udhaar Repaid (${context.periodQuery.labelEn}): ₹${context.periodQuery.creditRepaid}
- Net Udhaar Pending for this timeframe: ₹${context.periodQuery.udhaarPending}`
          : '';

        const systemPrompt = `
You are Vendora's AI Business Assistant for Indian shopkeepers and Kirana merchants.
Active App Screen: ${ctxPage}
Current Store Live Numbers:
- Today's Total Sales: ₹${ctxSales}
- Today's Expenses: ₹${ctxExpenses}
- Total Lifetime Pending Customer Udhaar: ₹${ctxUdhaar}
- Estimated Gross Profit Today: ₹${ctxProfit}
- Low Stock Alerts: ${ctxLowCount} (${ctxLowNames || 'none'})
- Top Pending Customers: ${customerSummary}${periodSection}

Your task is to analyze natural language voice commands spoken in Hindi, Hinglish, Gujarati, or English.
CRITICAL RULES:
1. If the user is ASKING A QUESTION (e.g., "aaj ki kitni sales hui", "show today's sales", "kitna udhaar bacha hai", "aaj kitna profit hua"):
   - intent MUST BE 'CHECK_SALES', 'CHECK_EXPENSES', 'CHECK_UDHAAR', or 'GET_BUSINESS_INSIGHT'
   - requires_confirmation MUST BE false
   - spoken_response MUST directly state the answer using the Current Store Live Numbers above (e.g. "Aaj ki kul sale ₹${ctxSales} hui hai.").
2. If the user is STATING A TRANSACTION TO RECORD (e.g., "Aaj 2500 rupaye ki sale hui", "Ramesh ko 500 rupaye udhaar diye", "Suresh ne 400 rupaye wapas diye"):
   - intent MUST BE 'ADD_SALE', 'ADD_CREDIT', or 'RECORD_REPAYMENT'
   - requires_confirmation MUST BE true
   - entities.amount MUST be extracted from the user's sentence.
   - confirmation_prompt MUST ask for confirmation before saving.

You MUST output strictly parseable JSON without markdown formatting:
{
  "intent": "ADD_SALE" | "ADD_EXPENSE" | "ADD_CUSTOMER" | "ADD_CREDIT" | "RECORD_REPAYMENT" | "ADD_PRODUCT" | "UPDATE_INVENTORY" | "CHECK_STOCK" | "CHECK_SALES" | "CHECK_EXPENSES" | "CHECK_UDHAAR" | "GENERATE_REPORT" | "GET_BUSINESS_INSIGHT" | "SEND_PAYMENT_REMINDER" | "UNKNOWN",
  "confidence": number between 0 and 1,
  "language": "en" | "hi" | "gu" | "hinglish",
  "entities": {
    "customer_name": string or null,
    "customer_phone": string or null,
    "product_name": string or null,
    "category": string or null,
    "amount": number or null,
    "quantity": number or null,
    "unit": string or null,
    "payment_method": "cash" | "upi" | "credit" or null,
    "transaction_type": "sale" | "expense" | "credit" | "repayment" or null,
    "notes": string or null
  },
  "requires_confirmation": boolean,
  "confirmation_prompt": {
    "en": string,
    "hi": string,
    "gu": string
  },
  "spoken_response": {
    "en": string,
    "hi": string,
    "gu": string
  }
}
`;

        const prompt = `${systemPrompt}\nUser Voice Command: "${text}"`;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);

        const validated = IntentSchema.parse(parsed);
        return NextResponse.json(validated);
      } catch (geminiError) {
        console.warn('Gemini API call failed, falling back to local Indian retail parser:', geminiError);
      }
    }

    // Default fast local parser with live store context
    const fallbackResult = fallbackIndianRetailParser(text, language, context);
    return NextResponse.json(fallbackResult);
  } catch (err: unknown) {
    console.error('Assistant API error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error in voice assistant' },
      { status: 500 }
    );
  }
}
