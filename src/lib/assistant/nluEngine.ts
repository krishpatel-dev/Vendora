import { Customer, Expense, Product, Sale, CustomerTransaction } from '@/types/database';
import {
  ActionType,
  CommandMatchOption,
  DetectedLanguage,
  ExtractedCommandEntities,
  ModuleName,
  ParsedCommandBatch,
  PaymentMethodEntity,
  StructuredCommand,
  isMutationAction,
} from './commandSchema';

export interface ConversationContext {
  pendingCommand?: StructuredCommand | null;
  lastCustomerId?: string | null;
  lastCustomerName?: string | null;
  lastProductId?: string | null;
  lastProductName?: string | null;
  lastPeriod?: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all' | null;
  recentTurns?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface StoreNluContext {
  customers: Customer[];
  products: Product[];
  sales: Sale[];
  expenses: Expense[];
  transactions?: CustomerTransaction[];
  preferredLanguage?: 'en' | 'hi' | 'gu';
  conversation?: ConversationContext | null;
}

function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function detectLanguage(text: string, fallback: 'en' | 'hi' | 'gu' = 'en'): DetectedLanguage {
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';

  const lower = text.toLowerCase();
  if (
    /\b(rupaye|rupaya|udhaar|udhar|karo|hui|hua|huya|diya|diye|liya|liye|gaya|gaye|wapas|baki|baaki|kitna|kitni|pichle|din|aaj|kal|mein|me|ka|ki|ke|kharch|kharcha|bik|bech|saman|maal|khatam|poora|hisaab|hishab|batao|dikhao|chahiye)\b/.test(
      lower
    )
  ) {
    return 'hinglish';
  }
  if (/\b(ketla|aaje|kaale|bakki|aapo|aapya|aavya|karvo|nakhvo|hisaab)\b/.test(lower)) {
    return 'gu';
  }
  return fallback;
}

function convertNativeDigits(text: string): string {
  return text
    .replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966))
    .replace(/[\u0AE6-\u0AEF]/g, (c) => String(c.charCodeAt(0) - 0x0ae6));
}

const SINGLE_NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  shunya: 0,
  one: 1,
  ek: 1,
  two: 2,
  be: 2,
  three: 3,
  teen: 3,
  tran: 3,
  four: 4,
  char: 4,
  chaar: 4,
  five: 5,
  panch: 5,
  paanch: 5,
  six: 6,
  chha: 6,
  chhah: 6,
  chhe: 6,
  che: 6,
  seven: 7,
  sat: 7,
  saat: 7,
  eight: 8,
  ath: 8,
  aath: 8,
  nine: 9,
  nau: 9,
  nav: 9,
  ten: 10,
  das: 10,
  eleven: 11,
  gyarah: 11,
  twelve: 12,
  barah: 12,
  thirteen: 13,
  terah: 13,
  fourteen: 14,
  chaudah: 14,
  fifteen: 15,
  pandrah: 15,
  sixteen: 16,
  solah: 16,
  seventeen: 17,
  satrah: 17,
  eighteen: 18,
  atharah: 18,
  nineteen: 19,
  unnis: 19,
  twenty: 20,
  bees: 20,
  vis: 20,
  pachees: 25,
  thirty: 30,
  tees: 30,
  forty: 40,
  chalis: 40,
  fifty: 50,
  pachas: 50,
  sixty: 60,
  saath: 60,
  seventy: 70,
  sattar: 70,
  eighty: 80,
  assi: 80,
  ninety: 90,
  nabbe: 90,
};

const SCALE_WORDS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  so: 100,
  thousand: 1000,
  hazaar: 1000,
  hajar: 1000,
  hazar: 1000,
  lakh: 100000,
  lac: 100000,
  lakhs: 100000,
};

/**
 * Layer 2: Convert spoken English, Hindi, Hinglish, and Gujarati number words into digits.
 * Carefully ignores Hindi auxiliary verb "do" (e.g. "kar do", "bhej do") and "so" ("so much").
 */
export function normalizeSpokenNumbers(input: string): string {
  const withAsciiDigits = convertNativeDigits(input);

  // Special fractional phrases common in kirana speech
  const normalized = withAsciiDigits
    .replace(/\bdedh\s+haza?ar\b/gi, '1500')
    .replace(/\bdhai\s+haza?ar\b/gi, '2500')
    .replace(/\bsawa\s+haza?ar\b/gi, '1250')
    .replace(/\bdedh\s+sau\b/gi, '150')
    .replace(/\bdhai\s+sau\b/gi, '250')
    .replace(/\bsawa\s+sau\b/gi, '125');

  const tokens = normalized.split(/(\s+)/);
  const out: string[] = [];

  const nonNumberPrecedingDo = new Set([
    'kar',
    'add',
    'bech',
    'bhej',
    'de',
    'le',
    'bata',
    'dikha',
    'update',
    'delete',
    'minus',
    'plus',
    'set',
    'change',
    'cancel',
    'remove',
    'reduce',
    'clear',
    'how',
    'please',
    'to',
    'you',
    'we',
    'they',
    'can',
  ]);

  let i = 0;
  while (i < tokens.length) {
    const rawTok = tokens[i];
    if (/^\s+$/.test(rawTok)) {
      out.push(rawTok);
      i++;
      continue;
    }

    const clean = rawTok.toLowerCase().replace(/[.,!?]+$/, '');
    const trailingPunct = rawTok.slice(clean.length);

    // Prevent false replacement of auxiliary Hindi "do" ("kar do", "add kar do") or English "so" ("so please")
    const prevWord = out
      .slice()
      .reverse()
      .find((t) => !/^\s*$/.test(t))
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const isAuxiliaryDo =
      clean === 'do' && Boolean(prevWord && nonNumberPrecedingDo.has(prevWord));
    const isDoAsTwo =
      clean === 'do' &&
      !nonNumberPrecedingDo.has(prevWord || '') &&
      // Require following unit, scale, or currency/quantity cue for ambiguous "do"
      (() => {
        const nextWord = tokens[i + 2]?.toLowerCase().replace(/[^a-z]/g, '') || '';
        return Boolean(
          SCALE_WORDS[nextWord] ||
            /^(rupaye|rupaya|rs|inr|packet|packets|kg|kilogram|bottle|bottles|piece|pieces|box|boxes|tin|jar|pack|litre|liters|din|days)$/.test(
              nextWord
            )
        );
      })();

    const isAmbiguousSo =
      clean === 'so' &&
      !(() => {
        const nextWord = tokens[i + 2]?.toLowerCase().replace(/[^a-z]/g, '') || '';
        return /^(rupaye|rupaya|rs|inr|ni|na)$/.test(nextWord) || Boolean(SINGLE_NUMBER_WORDS[prevWord || '']);
      })();

    const directNumMatch = clean.match(/^\d+(?:\.\d+)?$/);
    const val =
      clean === 'do'
        ? isDoAsTwo && !isAuxiliaryDo
          ? 2
          : undefined
        : clean === 'so'
        ? isAmbiguousSo
          ? undefined
          : 100
        : directNumMatch
        ? Number(clean)
        : SINGLE_NUMBER_WORDS[clean] ?? SCALE_WORDS[clean];

    if (val === undefined) {
      out.push(rawTok);
      i++;
      continue;
    }

    // Parse a sequence of number/scale words into one combined number
    let total = 0;
    let current = 0;
    let consumed = i;
    let lastTrailing = trailingPunct;

    while (consumed < tokens.length) {
      const tok = tokens[consumed];
      if (/^\s+$/.test(tok)) {
        consumed++;
        continue;
      }
      const w = tok.toLowerCase().replace(/[.,!?]+$/, '');
      const punct = tok.slice(w.length);

      if (w === 'do' && (consumed === i ? !isDoAsTwo || isAuxiliaryDo : nonNumberPrecedingDo.has(prevWord || ''))) break;
      if (w === 'so' && consumed === i && isAmbiguousSo) break;

      const numericLiteral = /^\d+(?:\.\d+)?$/.test(w) ? Number(w) : undefined;
      const small =
        numericLiteral !== undefined
          ? numericLiteral
          : w === 'do'
          ? 2
          : SINGLE_NUMBER_WORDS[w];
      const scale = SCALE_WORDS[w];

      if (small !== undefined) {
        current += small;
        lastTrailing = punct;
        consumed++;
      } else if (scale !== undefined) {
        if (current === 0) current = 1;
        if (scale >= 1000) {
          total += current * scale;
          current = 0;
        } else {
          current = current * scale;
        }
        lastTrailing = punct;
        consumed++;
      } else {
        break;
      }
      if (punct) break;
    }

    const resultNum = total + current;
    out.push(`${resultNum}${lastTrailing}`);
    // Preserve trailing whitespace before next non-consumed token
    i = consumed;
    if (i > 0 && /^\s+$/.test(tokens[i - 1])) {
      out.push(tokens[i - 1]);
    }
  }

  return out.join('').replace(/\s{2,}/g, ' ').trim();
}

const WEEKDAY_MAP: Record<string, number> = {
  sunday: 0,
  ravivar: 0,
  monday: 1,
  somvar: 1,
  tuesday: 2,
  mangalvar: 2,
  wednesday: 3,
  budhvar: 3,
  thursday: 4,
  guruvar: 4,
  friday: 5,
  shukravar: 5,
  saturday: 6,
  shanivar: 6,
};

export function extractDateAndPeriod(
  normalizedText: string,
  now: Date = new Date()
): {
  date: string | null;
  period: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all' | null;
  durationNumber: number | null;
  durationUnit: 'days' | 'weeks' | 'months' | 'years' | null;
  exceedsHorizon: boolean;
  scrubbedForNumbers: string;
} {
  const lower = normalizedText.toLowerCase();
  let date: string | null = null;
  let period: 'today' | 'yesterday' | 'last_7d' | 'last_30d' | 'month' | 'year' | 'multi_year' | 'all' | null = null;
  let durationNumber: number | null = null;
  let durationUnit: 'days' | 'weeks' | 'months' | 'years' | null = null;
  let exceedsHorizon = false;
  let scrubbed = normalizedText;

  // 1. Years: e.g. "last 7 years", "pichle 7 saal", "7 saal", "7 years", "past 3 yrs"
  const nYearsMatch = lower.match(/\b(?:last|past|pichle|pichhle|chhella|previous)?\s*(\d+)\s*(?:saal|sal|years?|yr|yrs|varsh)\b/i);
  if (nYearsMatch) {
    const years = Number(nYearsMatch[1]);
    durationNumber = years;
    durationUnit = 'years';
    if (years > 2) {
      // Store ledger records only cover ~2 years and 2 months (26 months)
      period = 'multi_year';
      exceedsHorizon = true;
    } else {
      period = 'year';
    }
    scrubbed = scrubbed.replace(new RegExp(nYearsMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }

  // 2. Months: e.g. "last 6 months", "pichle 28 mahine"
  const nMonthsMatch = !nYearsMatch && lower.match(/\b(?:last|past|pichle|pichhle|chhella|previous)?\s*(\d+)\s*(?:mahine|mahina|months?|mo|mos|mas)\b/i);
  if (nMonthsMatch) {
    const months = Number(nMonthsMatch[1]);
    durationNumber = months;
    durationUnit = 'months';
    if (months > 26) {
      period = 'multi_year';
      exceedsHorizon = true;
    } else if (months <= 1) {
      period = 'month';
    } else {
      period = 'last_30d';
    }
    scrubbed = scrubbed.replace(new RegExp(nMonthsMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }

  // 3. Days: e.g. "last 7 days", "pichle 7 din", "past 30 days"
  const nDaysMatch = !nYearsMatch && !nMonthsMatch && lower.match(/\b(?:last|past|pichle|pichhle|chhella|previous)?\s*(\d+)\s*(?:din|days?|d|divas)\b/i);
  if (nDaysMatch) {
    const n = Number(nDaysMatch[1]);
    durationNumber = n;
    durationUnit = 'days';
    if (n > 800) {
      period = 'multi_year';
      exceedsHorizon = true;
    } else {
      period = n <= 7 ? 'last_7d' : 'last_30d';
    }
    scrubbed = scrubbed.replace(new RegExp(nDaysMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }

  // 4. Weeks: e.g. "last 2 weeks", "pichle 3 hafte"
  const nWeeksMatch = !nYearsMatch && !nMonthsMatch && !nDaysMatch && lower.match(/\b(?:last|past|pichle|pichhle|chhella|previous)?\s*(\d+)\s*(?:hafte|hafta|weeks?|wk|wks|athwadia)\b/i);
  if (nWeeksMatch) {
    const w = Number(nWeeksMatch[1]);
    durationNumber = w;
    durationUnit = 'weeks';
    if (w > 115) {
      period = 'multi_year';
      exceedsHorizon = true;
    } else {
      period = w <= 1 ? 'last_7d' : 'last_30d';
    }
    scrubbed = scrubbed.replace(new RegExp(nWeeksMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }

  if (!period) {
    if (/\b(this week|last week|pichle hafte|is hafte|weekly)\b/.test(lower)) {
      period = 'last_7d';
    } else if (/\b(this year|last year|is saal|pichle saal|yearly|annual)\b/.test(lower)) {
      period = 'year';
    } else if (/\b(this month|last month|is mahine|mahine|monthly|poore mahine)\b/.test(lower)) {
      period = 'month';
    } else if (/\b(yesterday|kal|kaale)\b/.test(lower)) {
      period = 'yesterday';
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      date = getLocalDateStr(y);
    } else if (/\b(aaj|today|aaje)\b/.test(lower)) {
      period = 'today';
      date = getLocalDateStr(now);
    } else if (/\b(lifetime|all time|ever|overall|poore time|shuru se)\b/.test(lower)) {
      period = 'all';
    }
  }

  // Last <weekday> resolution
  const weekdayMatch = lower.match(
    /\b(?:last|pichle|previous)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday|ravivar|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar)\b/
  );
  if (weekdayMatch) {
    const targetDay = WEEKDAY_MAP[weekdayMatch[1]];
    if (targetDay !== undefined) {
      const ref = new Date(now);
      const diff = (ref.getDay() - targetDay + 7) % 7 || 7;
      ref.setDate(ref.getDate() - diff);
      date = getLocalDateStr(ref);
      period = null;
    }
  }

  return { date, period, durationNumber, durationUnit, exceedsHorizon, scrubbedForNumbers: scrubbed };
}

function hasCommandCue(clause: string): boolean {
  const lower = clause.toLowerCase();
  return /\b(sale|sales|becha|bik|udhaar|udhar|khata|credit|repayment|wapas|vaapas|aa\s*gaye|aaye|diye|diya|expense|kharch|kharcha|bill|electricity|rent|salary|stock|inventory|product|add|minus|update|change|kar\s*do|delete|hata|remove|profit|munafa|report|closing|price|kimat|baki|baaki|pending|debtor|customer|reminder)\b/.test(
    lower
  ) || /\d/.test(lower);
}

/**
 * Layer 1: Split compound utterances cleanly into independent command clauses.
 */
export function splitClauses(transcript: string): string[] {
  const cleaned = transcript.trim();
  if (!cleaned) return [''];

  // First split by hard punctuation (semicolons, newlines, periods followed by space)
  const hardParts = cleaned
    .split(/[;\n]+|\.(?=\s+[A-Za-z\u0900-\u097F\u0A80-\u0AFF])/)
    .map((s) => s.trim())
    .filter(Boolean);

  const clauses: string[] = [];
  for (const part of hardParts) {
    // Split on comma or conjunctions ONLY when both sides look like distinct command clauses
    // Keep split-payment descriptions together ("jisme 300 cash aur 200 udhaar")
    if (/\b(jisme|consisting|split|cash\s+(?:aur|and)\s+\d+\s+(?:udhaar|udhar|credit|upi))\b/i.test(part)) {
      clauses.push(part);
      continue;
    }

    const subParts = part
      .split(/\s*(?:,|(?:\s+(?:aur|and|tatha|pachhi|પછી|અને)\s+))\s*/i)
      .map((s) => s.trim())
      .filter(Boolean);

    if (subParts.length <= 1) {
      clauses.push(part);
      continue;
    }

    // Merge adjacent segments if one side is NOT a standalone clause (e.g., "Ramesh aur Suresh")
    let buffer = subParts[0];
    for (let i = 1; i < subParts.length; i++) {
      const candidate = subParts[i];
      if (hasCommandCue(buffer) && hasCommandCue(candidate)) {
        clauses.push(buffer);
        buffer = candidate;
      } else {
        buffer = `${buffer}, ${candidate}`;
      }
    }
    if (buffer) clauses.push(buffer);
  }

  return clauses.length > 0 ? clauses : [cleaned];
}

function extractPhone(text: string): string | null {
  const m = text.match(/(?:\+?91[-\s]?)?\b([6-9]\d{9})\b/);
  return m ? m[1] : null;
}

function extractAmountsAndQuantities(
  scrubbedText: string,
  phone: string | null
): {
  numbers: number[];
  explicitAmount: number | null;
  explicitQuantity: number | null;
  unit: string | null;
  cashAmount: number | null;
  creditAmount: number | null;
  price: number | null;
  purchasePrice: number | null;
  lowStockThreshold: number | null;
} {
  let text = scrubbedText;
  if (phone) {
    text = text.replace(phone, ' ');
  }

  // Extract explicit cash/credit split if present ("300 cash aur 200 udhaar")
  let cashAmount: number | null = null;
  let creditAmount: number | null = null;
  const cashSplit = text.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:rupaye|rupaya|rs\.?)?\s*(?:cash|nagad)\b/i);
  const creditSplit = text.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:rupaye|rupaya|rs\.?)?\s*(?:udhaar|udhar|credit|baki)\b/i);
  if (cashSplit && creditSplit) {
    cashAmount = Number(cashSplit[1]);
    creditAmount = Number(creditSplit[1]);
  }

  // Quantity + Unit match
  const unitRegex =
    /(\d+(?:\.\d+)?)\s*(packet|packets|pkt|kg|kilo|kilos|gm|gram|grams|litre|litres|liter|liters|l|piece|pieces|pcs|box|boxes|bottle|bottles|tin|tins|jar|jars|pack|packs|tube|tubes|nag)\b/i;
  const unitMatch = text.match(unitRegex);
  let explicitQuantity = unitMatch ? Number(unitMatch[1]) : null;
  const rawUnit = unitMatch ? unitMatch[2].toLowerCase() : null;
  const unitMap: Record<string, string> = {
    pkt: 'packet',
    packets: 'packet',
    packet: 'packet',
    kilo: 'kg',
    kilos: 'kg',
    kg: 'kg',
    gram: 'gm',
    grams: 'gm',
    gm: 'gm',
    liter: 'litre',
    liters: 'litre',
    litres: 'litre',
    litre: 'litre',
    l: 'litre',
    pcs: 'piece',
    pieces: 'piece',
    piece: 'piece',
    nag: 'piece',
    boxes: 'box',
    box: 'box',
    bottles: 'bottle',
    bottle: 'bottle',
    tins: 'tin',
    tin: 'tin',
    jars: 'jar',
    jar: 'jar',
    packs: 'pack',
    pack: 'pack',
    tubes: 'tube',
    tube: 'tube',
  };
  const unit = rawUnit ? unitMap[rawUnit] || rawUnit : null;

  // Quantity before product name ("5 Maggi add karo") if no unit word given
  if (explicitQuantity === null) {
    const qtyStockCue = text.match(/\b(\d+(?:\.\d+)?)\s+(?=[a-zA-Z]{3,}\s+(?:stock|add|bik|bech|remove|minus|kam|reduce))/i);
    if (qtyStockCue && !/^(rupaye|rupaya|rs|inr)/i.test(qtyStockCue[0])) {
      // ensure not followed by rupaye
      const afterNum = text.slice((qtyStockCue.index || 0) + qtyStockCue[1].length).trim().toLowerCase();
      if (!/^(rupaye|rupaya|rs|inr|rp)\b/.test(afterNum)) {
        explicitQuantity = Number(qtyStockCue[1]);
      }
    }
  }

  // Purchase vs selling price extraction
  let price: number | null = null;
  let purchasePrice: number | null = null;
  let lowStockThreshold: number | null = null;

  const purchaseMatch = text.match(/\b(?:purchase\s*price|cost\s*price|khareed|kharid)\s*(?:ko|to|is|=)?\s*(\d+(?:\.\d+)?)/i);
  if (purchaseMatch) purchasePrice = Number(purchaseMatch[1]);

  const sellingMatch = text.match(/\b(?:selling\s*price|mrp|price|rate|kimat)\s*(?:ko|to|is|=)?\s*(\d+(?:\.\d+)?)/i);
  if (sellingMatch) price = Number(sellingMatch[1]);

  const thresholdMatch = text.match(/\b(?:low\s*stock\s*(?:threshold|alert|limit)|threshold|minimum\s*stock)\s*(?:ko|to|is|=)?\s*(\d+(?:\.\d+)?)/i);
  if (thresholdMatch) lowStockThreshold = Number(thresholdMatch[1]);

  // Explicit currency match
  const currencyMatch = text.match(
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rupaye|rupaya|rupees|rupee|rs\.?|rp|inr|₹)\b/i
  );
  const allNumbers = Array.from(text.matchAll(/\b\d+(?:\.\d+)?\b/g)).map((m) => Number(m[0]));

  let explicitAmount: number | null = currencyMatch
    ? Number(currencyMatch[1] || currencyMatch[2])
    : null;

  if (explicitAmount === null && cashAmount !== null && creditAmount !== null) {
    explicitAmount = cashAmount + creditAmount;
  }

  // Check "X se Y kar do" update pattern -> take target new value (Y)
  const changeMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:se|to|from)\s*(\d+(?:\.\d+)?)\s*(?:kar\s*do|karo|change|update|make|set)?/i);
  if (changeMatch) {
    explicitAmount = Number(changeMatch[2]);
  }

  if (explicitAmount === null && allNumbers.length > 0 && explicitQuantity === null && !purchaseMatch && !sellingMatch && !thresholdMatch) {
    explicitAmount = allNumbers[0];
  } else if (explicitAmount === null && allNumbers.length > 0 && explicitQuantity !== null) {
    // If both quantity and another number exist (e.g. "add product Maggi 20 packet 15 rupaye"), pick non-quantity as price/amount
    const remaining = allNumbers.filter((n) => n !== explicitQuantity);
    if (remaining.length > 0) explicitAmount = remaining[0];
  }

  return {
    numbers: allNumbers,
    explicitAmount,
    explicitQuantity,
    unit,
    cashAmount,
    creditAmount,
    price: price ?? (allNumbers.length > 0 && /price|rate|kimat|mrp/.test(text.toLowerCase()) ? explicitAmount : null),
    purchasePrice,
    lowStockThreshold,
  };
}

function extractPaymentMethod(text: string, defaultCredit: boolean = false): PaymentMethodEntity | null {
  const lower = text.toLowerCase();
  const hasCash = /\b(cash|nagad|rokda)\b/.test(lower);
  const hasUpi = /\b(upi|gpay|google\s*pay|phonepe|paytm|online|qr)\b/.test(lower);
  const hasCredit = /\b(udhaar|udhar|credit|baki|baaki|khata)\b/.test(lower);
  const hasBank = /\b(bank|neft|rtgs|imps|transfer)\b/.test(lower);

  if (hasCash && hasCredit) return 'mixed';
  if (hasUpi && hasCredit) return 'mixed';
  if (hasUpi) return 'upi';
  if (hasBank) return 'bank_transfer';
  if (hasCash) return 'cash';
  if (hasCredit || defaultCredit) return 'credit';
  return null;
}

const NON_NAME_TOKENS = new Set([
  'aaj',
  'kal',
  'today',
  'yesterday',
  'last',
  'rupaye',
  'rupaya',
  'rupees',
  'udhaar',
  'udhar',
  'khata',
  'credit',
  'cash',
  'upi',
  'sale',
  'sales',
  'expense',
  'expenses',
  'kharch',
  'kharcha',
  'bill',
  'electricity',
  'rent',
  'stock',
  'inventory',
  'product',
  'add',
  'minus',
  'remove',
  'delete',
  'update',
  'change',
  'karo',
  'kar',
  'do',
  'diye',
  'diya',
  'liye',
  'liya',
  'aaye',
  'gaye',
  'wapas',
  'baki',
  'baaki',
  'khatam',
  'poora',
  'kitna',
  'kitne',
  'kitni',
  'ketla',
  'log',
  'logon',
  'people',
  'person',
  'persons',
  'customers',
  'many',
  'which',
  'kaun',
  'kisne',
  'mujhse',
  'humse',
  'mera',
  'mere',
  'meri',
  'profit',
  'new',
  'naya',
  'customer',
  'phone',
  'number',
  'ko',
  'ke',
  'ka',
  'ki',
  'se',
  'ne',
  'me',
  'mein',
  'pe',
  'par',
  'aur',
  'and',
  'for',
  'to',
  'from',
  'of',
  'in',
  'the',
  'is',
  'jisme',
  'bik',
  'bech',
  'packet',
  'packets',
  'kg',
  'selling',
  'purchase',
  'price',
  'reminder',
  'whatsapp',
  'bhejo',
  'send',
]);

function resolveCustomerFromContext(
  clause: string,
  customers: Customer[],
  requireNameExtraction: boolean
): {
  matchedCustomer: Customer | null;
  spokenName: string | null;
  ambiguousMatches: Customer[];
  isUnknownName: boolean;
} {
  const lower = clause.toLowerCase();

  // 1. Direct match against existing customer names (prefer longer full name matches first)
  const sorted = [...customers]
    .filter((c) => !c.archived)
    .sort((a, b) => b.name.length - a.name.length);

  const fullMatches = sorted.filter((c) => {
    const escaped = c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
  });

  if (fullMatches.length === 1) {
    return { matchedCustomer: fullMatches[0], spokenName: fullMatches[0].name, ambiguousMatches: [], isUnknownName: false };
  }
  if (fullMatches.length > 1) {
    return { matchedCustomer: null, spokenName: fullMatches[0].name, ambiguousMatches: fullMatches, isUnknownName: false };
  }

  // 2. Match first/last name token against existing customers
  const tokenCandidates = sorted.filter((c) => {
    const parts = c.name.toLowerCase().split(/\s+/).filter((p) => p.length >= 3);
    return parts.some((p) => new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower));
  });

  if (tokenCandidates.length === 1) {
    return {
      matchedCustomer: tokenCandidates[0],
      spokenName: tokenCandidates[0].name,
      ambiguousMatches: [],
      isUnknownName: false,
    };
  }
  if (tokenCandidates.length > 1) {
    // Disambiguate if the user spoke a longer matching phrase
    return {
      matchedCustomer: null,
      spokenName: tokenCandidates[0].name.split(' ')[0],
      ambiguousMatches: tokenCandidates.slice(0, 5),
      isUnknownName: false,
    };
  }

  if (!requireNameExtraction) {
    return { matchedCustomer: null, spokenName: null, ambiguousMatches: [], isUnknownName: false };
  }

  // 3. Extract spoken unknown customer name from Hinglish/Hindi/English patterns:
  // "<Name> ko/ke/ka/ne ...", "new customer <Name>", "customer <Name>"
  let candidateName: string | null = null;
  const newCustMatch = clause.match(/\b(?:new\s+)?customer\s+([A-Za-z][A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
  if (newCustMatch) {
    const words = newCustMatch[1]
      .split(/\s+/)
      .filter((w) => !NON_NAME_TOKENS.has(w.toLowerCase()));
    if (words.length > 0) candidateName = words.join(' ');
  }

  if (!candidateName) {
    const postpositionMatch = clause.match(/\b([A-Za-z]{3,20}(?:\s+[A-Za-z]{3,20})?)\s+(?:ko|ke|ka|ki|ne)\b/i);
    if (postpositionMatch) {
      const words = postpositionMatch[1]
        .split(/\s+/)
        .filter((w) => !NON_NAME_TOKENS.has(w.toLowerCase()) && !/^\d+$/.test(w));
      if (words.length > 0) {
        candidateName = words[words.length - 1];
        if (words.length >= 2) candidateName = words.slice(-2).join(' ');
      }
    }
  }

  if (candidateName) {
    const formatted = candidateName
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
    return { matchedCustomer: null, spokenName: formatted, ambiguousMatches: [], isUnknownName: true };
  }

  return { matchedCustomer: null, spokenName: null, ambiguousMatches: [], isUnknownName: false };
}

function resolveProductFromContext(
  clause: string,
  products: Product[]
): {
  matchedProduct: Product | null;
  spokenProductName: string | null;
  ambiguousMatches: Product[];
} {
  const lower = clause.toLowerCase();
  const active = [...products].filter((p) => !p.archived).sort((a, b) => b.name.length - a.name.length);

  // Full product name substring
  const full = active.filter((p) => {
    const escaped = p.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower) || lower.includes(p.name.toLowerCase());
  });
  if (full.length === 1) return { matchedProduct: full[0], spokenProductName: full[0].name, ambiguousMatches: [] };
  if (full.length > 1) return { matchedProduct: null, spokenProductName: full[0].name, ambiguousMatches: full.slice(0, 5) };

  // Significant keyword match (excluding generic units/sizes)
  const genericProductWords = new Set(['pack', 'packet', 'bottle', 'ltr', 'kg', 'gm', 'ml', 'gold', 'classic', 'fresh']);
  const tokenHits = active.filter((p) => {
    const tokens = p.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !genericProductWords.has(t));
    return tokens.some((tok) => new RegExp(`\\b${tok}\\b`, 'i').test(lower));
  });

  if (tokenHits.length === 1) {
    return { matchedProduct: tokenHits[0], spokenProductName: tokenHits[0].name, ambiguousMatches: [] };
  }
  if (tokenHits.length > 1) {
    return { matchedProduct: null, spokenProductName: tokenHits[0].name, ambiguousMatches: tokenHits.slice(0, 5) };
  }

  // Extract new product name if "new product <X>" or "<N> packets <X>"
  const newProdMatch = clause.match(
    /\b(?:new\s+|naya\s+)?product\s+([A-Za-z][A-Za-z0-9\s]{1,30}?)(?:\s+\d|\s+(?:price|selling|purchase|stock|add|karo|mein|rs|rupaye|at|$))/i
  );
  if (newProdMatch) {
    return { matchedProduct: null, spokenProductName: newProdMatch[1].trim(), ambiguousMatches: [] };
  }

  return { matchedProduct: null, spokenProductName: null, ambiguousMatches: [] };
}

function detectExpenseCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/electric|bijli|light|power/.test(lower)) return 'Electricity & Utilities';
  if (/rent|kiraya|dukaan/.test(lower)) return 'Shop Rent';
  if (/salary|staff|wages|tankhah|pagar|helper/.test(lower)) return 'Staff Salary';
  if (/transport|delivery|freight|bhada|petrol|diesel/.test(lower)) return 'Transport & Delivery';
  if (/tea|chai|nashta|cleaning|safai|misc/.test(lower)) return 'Maintenance & Supplies';
  if (/internet|wifi|recharge|phone/.test(lower)) return 'Internet & Phone';
  if (/stock|wholesale|supplier|sabzi|kirana/.test(lower)) return 'Stock Purchase';
  return 'General Shop Expense';
}

function makeCommand(
  index: number,
  clause: string,
  module: ModuleName,
  action: ActionType,
  language: DetectedLanguage,
  entities: ExtractedCommandEntities,
  opts: {
    confidence?: number;
    clarification_required?: boolean;
    missing_information?: string[];
    clarification_options?: CommandMatchOption[];
    spoken_response: string;
    preview_summary?: string;
    requires_confirmation?: boolean;
  }
): StructuredCommand {
  const clarification = Boolean(opts.clarification_required);
  const mutation = isMutationAction(action);
  return {
    id: `cmd_${index + 1}_${Math.random().toString(36).slice(2, 6)}`,
    clause,
    module,
    action,
    confidence: opts.confidence ?? 0.9,
    detected_language: language,
    entities,
    // Rule 4: ALL mutations ALWAYS require confirmation; clarification pauses before confirmation
    requires_confirmation: opts.requires_confirmation ?? (mutation && !clarification),
    clarification_required: clarification,
    missing_information: opts.missing_information ?? [],
    clarification_options: opts.clarification_options ?? [],
    spoken_response: opts.spoken_response,
    preview_summary: opts.preview_summary,
  };
}

function parseSingleClause(clause: string, index: number, context: StoreNluContext): StructuredCommand {
  const language = detectLanguage(clause, context.preferredLanguage || 'en');
  const normalized = normalizeSpokenNumbers(clause);
  const lower = normalized.toLowerCase();

  const { date, period, durationNumber, durationUnit, exceedsHorizon, scrubbedForNumbers } =
    extractDateAndPeriod(normalized);
  const phone = extractPhone(normalized);
  const nums = extractAmountsAndQuantities(scrubbedForNumbers, phone);

  const isDeleteCue = /\b(delete|remove|hatao|hata\s*do|mitao|cancel|void|reverse|ultao)\b/.test(lower);
  const isUpdateCue = /\b(update|change|edit|badlo|modify|sudharo|correct|theek|thik|kar\s*do)\b/.test(lower) && /\b(to|se|kar\s*do|update|change|edit|modify|sudharo|correct|set)\b/.test(lower);
  const isLastCue = /\b(last|latest|pichla|pichli|aakhri|recent)\b/.test(lower);
  const isQueryCue =
    /\?/.test(clause) ||
    /\b(kitna|kitne|kitni|ketla|how\s*much|how\s*many|total|show|check|dikhao|batao|bataiye|tell|give|calculate|compare|vs|versus|what\s+is|what\s+was|who\s+is|who\s+paid|who\s+took|kaun|kiska|kisne|sabse\s+zyada|highest|biggest|average|avg|list|summary|report|closing|status|low\s+stock|out\s+of\s+stock|dead\s+stock|unsold|unpaid|valuation|value|price|kimat|kya\s+hai|kya\s+tha)\b/.test(
      lower
    );

  // ------------------------------------------------------------------
  // 1. REPORTS / PROFIT / CLOSING / SUPPLIER INVOICES QUERIES
  // ------------------------------------------------------------------
  if (
    /\b(supplier|vendor|wholesaler|unpaid\s+invoices?|pending\s+invoices?|purchase\s+bills?|purchase\s+orders?)\b/.test(lower) &&
    (isQueryCue || /\b(unpaid|pending|due|baki|kitna)\b/.test(lower)) &&
    !isDeleteCue
  ) {
    return makeCommand(
      index,
      clause,
      'reports',
      'READ_REPORT',
      language,
      {
        period: period || 'all',
        date,
        query_focus: 'pending_invoices',
      },
      {
        requires_confirmation: false,
        spoken_response: 'Checking unpaid supplier/vendor invoices...',
      }
    );
  }

  if (
    /\b(top\s*\d*\s*selling|best\s*selling|most\s*sold|fastest\s*moving|sabse\s+zyada\s+(?:bika|bikne\s+wala|sold))\b/.test(
      lower
    ) &&
    !isDeleteCue
  ) {
    return makeCommand(
      index,
      clause,
      'sales',
      'READ_SALES',
      language,
      {
        period: period || 'last_7d',
        date,
        query_focus: 'top_selling',
      },
      {
        requires_confirmation: false,
        spoken_response: 'Calculating top-selling items from recorded sales...',
      }
    );
  }

  if (
    (/\b(profit|munafa|faayda|margin|net\s+earning|closing\s*report|daily\s*closing|hisaab\s*kitab|overall\s*report)\b/.test(lower) ||
      (/\b(report|performance)\b/.test(lower) && /\b(today|aaj|yesterday|kal|30|7|month|closing|daily|years?|saal)\b/.test(lower))) &&
    !isDeleteCue
  ) {
    const resolvedPeriod = period || 'today';
    const isClosing = /closing/.test(lower);
    const isComparison = /\b(compare|vs|versus|kal\s+se|yesterday)\b/.test(lower);
    return makeCommand(
      index,
      clause,
      'reports',
      'READ_REPORT',
      language,
      {
        period: resolvedPeriod,
        date,
        query_focus: isClosing ? 'closing' : isComparison ? 'comparison' : 'profit',
        duration_number: durationNumber,
        duration_unit: durationUnit,
        notes: exceedsHorizon ? `EXCEEDS_DATA_HORIZON:${durationNumber || 7}_${durationUnit || 'years'}` : null,
      },
      {
        requires_confirmation: false,
        spoken_response: isClosing
          ? 'Calculating live daily closing summary from stored records...'
          : 'Calculating real-time sales, expenses, and estimated profit from database...',
      }
    );
  }

  // ------------------------------------------------------------------
  // 2. INVENTORY & PRODUCTS CRUD
  // ------------------------------------------------------------------
  const prodRes = resolveProductFromContext(normalized, context.products);
  const hasStockWord = /\b(stock|inventory|maal|packets?|pkt|kg|bottles?|boxes?|jar|tin|product|products|low\s+stock|valuation|threshold|selling\s+price|purchase\s+price|cost\s+price|mrp|kimat)\b/.test(
    lower
  );

  if (hasStockWord || prodRes.matchedProduct || prodRes.ambiguousMatches.length > 0) {
    // Check explicit sale sentence mentioning product? e.g. "5 packets Maggi bik gaye" is stock reduction / sale!
    // Read stock / low stock / out of stock / dead stock / valuation / price
    if (
      (isQueryCue || /\b(low\s+stock|out\s+of\s+stock|zero\s+stock|dead\s+stock|not\s+sold|haven'?t\s+sold|nahi\s+bika|valuation|total\s+inventory\s+value|kya\s+hai|price|kimat)\b/.test(lower)) &&
      !/\b(add|badhao|dal|daalo|bik\s+gaye|sold\s+\d+|damaged|kharaab|minus|reduce|kam|update|change|set|karo|kar\s*do|delete|archive)\b/.test(lower)
    ) {
      const focus = /\b(out\s+of\s+stock|zero\s+stock|0\s+stock|khatam\s+ho\s+gaya|empty)\b/.test(lower)
        ? 'out_of_stock'
        : /\b(dead\s+stock|not\s+sold|haven'?t\s+sold|nahi\s+bika|nahi\s+bik\s+raha|unsold|slow\s+moving)\b/.test(lower)
        ? 'dead_stock'
        : /low\s+stock|reorder|kam\s+stock/.test(lower)
        ? 'low_stock'
        : /valuation|value|worth|kimat\s+total/.test(lower)
        ? 'valuation'
        : /price|rate|kimat|mrp/.test(lower)
        ? 'price'
        : 'summary';
      return makeCommand(
        index,
        clause,
        'inventory',
        'READ_STOCK',
        language,
        {
          product_id: prodRes.matchedProduct?.id || null,
          product_name: prodRes.matchedProduct?.name || prodRes.spokenProductName,
          query_focus: focus,
        },
        {
          requires_confirmation: false,
          spoken_response: 'Fetching live inventory figures...',
        }
      );
    }

    // Archive / Delete product
    if (isDeleteCue && (/\bproduct\b/.test(lower) || prodRes.matchedProduct)) {
      if (!prodRes.matchedProduct) {
        return makeCommand(
          index,
          clause,
          'inventory',
          'ARCHIVE_PRODUCT',
          language,
          { product_name: prodRes.spokenProductName },
          {
            clarification_required: true,
            missing_information: ['product'],
            clarification_options: prodRes.ambiguousMatches.map((p) => ({
              id: p.id,
              label: p.name,
              sublabel: `Stock: ${p.current_stock} ${p.unit} • ₹${p.selling_price}`,
              entitiesPatch: { product_id: p.id, product_name: p.name },
            })),
            spoken_response: 'Which product would you like to archive/remove?',
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'inventory',
        'ARCHIVE_PRODUCT',
        language,
        {
          product_id: prodRes.matchedProduct.id,
          product_name: prodRes.matchedProduct.name,
        },
        {
          spoken_response: `Archive product "${prodRes.matchedProduct.name}"? Past sales history will remain intact.`,
          preview_summary: `Archive product: ${prodRes.matchedProduct.name} (Stock: ${prodRes.matchedProduct.current_stock} ${prodRes.matchedProduct.unit})`,
        }
      );
    }

    // Create new product ("new product ... add karo")
    if (/\b(new|naya|nava)\s+product\b/.test(lower) && !prodRes.matchedProduct) {
      const sellingPrice = nums.price ?? nums.explicitAmount;
      const qty = nums.explicitQuantity ?? 0;
      const missing: string[] = [];
      if (!prodRes.spokenProductName) missing.push('product_name');
      if (sellingPrice === null) missing.push('price');

      return makeCommand(
        index,
        clause,
        'inventory',
        'CREATE_PRODUCT',
        language,
        {
          product_name: prodRes.spokenProductName,
          price: sellingPrice,
          purchase_price: nums.purchasePrice ?? (sellingPrice ? Math.round(sellingPrice * 0.8) : null),
          quantity: qty,
          unit: nums.unit || 'piece',
          category: 'General Grocery',
        },
        {
          clarification_required: missing.length > 0,
          missing_information: missing,
          spoken_response:
            missing.length > 0
              ? `Please specify ${missing.join(' and ')} to add the new product.`
              : `Add new product "${prodRes.spokenProductName}" at ₹${sellingPrice} (${qty} ${nums.unit || 'piece'})?`,
          preview_summary: `New Product: ${prodRes.spokenProductName || '?'} @ ₹${sellingPrice ?? '?'}`,
        }
      );
    }

    // Update product price / threshold / category
    if (
      /\b(selling\s*price|purchase\s*price|cost\s*price|mrp|kimat|threshold|low\s*stock\s*(?:limit|threshold)|category)\b/.test(
        lower
      )
    ) {
      if (prodRes.ambiguousMatches.length > 1) {
        return makeCommand(
          index,
          clause,
          'inventory',
          'UPDATE_PRODUCT',
          language,
          { price: nums.price ?? nums.explicitAmount },
          {
            clarification_required: true,
            missing_information: ['product_disambiguation'],
            clarification_options: prodRes.ambiguousMatches.map((p) => ({
              id: p.id,
              label: p.name,
              sublabel: `Selling ₹${p.selling_price} • Stock ${p.current_stock} ${p.unit}`,
              entitiesPatch: { product_id: p.id, product_name: p.name },
            })),
            spoken_response: 'Multiple matching products found. Which one do you want to update?',
          }
        );
      }

      const targetProd = prodRes.matchedProduct;
      if (!targetProd) {
        return makeCommand(
          index,
          clause,
          'inventory',
          'UPDATE_PRODUCT',
          language,
          { product_name: prodRes.spokenProductName, price: nums.price ?? nums.explicitAmount },
          {
            clarification_required: true,
            missing_information: ['product'],
            spoken_response: 'Which product should I update?',
          }
        );
      }

      const isPurchase = /\b(purchase|cost|khareed|kharid)\b/.test(lower);
      const isThreshold = /\b(threshold|low\s*stock)\b/.test(lower);
      const newVal = isThreshold
        ? nums.lowStockThreshold ?? nums.explicitAmount ?? nums.explicitQuantity
        : nums.price ?? nums.purchasePrice ?? nums.explicitAmount;

      if (newVal === null) {
        return makeCommand(
          index,
          clause,
          'inventory',
          'UPDATE_PRODUCT',
          language,
          { product_id: targetProd.id, product_name: targetProd.name },
          {
            clarification_required: true,
            missing_information: ['amount'],
            spoken_response: `What new value should I set for ${targetProd.name}?`,
          }
        );
      }

      return makeCommand(
        index,
        clause,
        'inventory',
        'UPDATE_PRODUCT',
        language,
        {
          product_id: targetProd.id,
          product_name: targetProd.name,
          price: !isPurchase && !isThreshold ? newVal : null,
          purchase_price: isPurchase ? newVal : null,
          low_stock_threshold: isThreshold ? newVal : null,
        },
        {
          spoken_response: isThreshold
            ? `Update low stock alert threshold of ${targetProd.name} from ${targetProd.low_stock_threshold} to ${newVal}?`
            : isPurchase
            ? `Update purchase price of ${targetProd.name} from ₹${targetProd.purchase_price} to ₹${newVal}?`
            : `Update selling price of ${targetProd.name} from ₹${targetProd.selling_price} to ₹${newVal}?`,
        }
      );
    }

    // Reduce stock vs Direct set stock vs Add stock
    const isReduceStock = /\b(bik\s*gaye|bik\s*gaya|bika|sold|damaged|kharaab|kharab|waste|minus|reduce|kam\s*karo|kam\s*kar\s*do|ghatao|nikal)\b/.test(
      lower
    );
    const isAddStock = /\b(add|plus|aaya|aaye|badhao|dal|daalo|restock|kharida|received|le\s*aaye|stock\s*mein)\b/.test(lower);
    const isSetStock = !isAddStock && !isReduceStock && /\b(stock\s+.*\b(kar\s*do|set|make)|kar\s*do)\b/.test(lower);

    if (isReduceStock || isAddStock || isSetStock) {
      if (prodRes.ambiguousMatches.length > 1) {
        return makeCommand(
          index,
          clause,
          'inventory',
          isReduceStock ? 'REDUCE_STOCK' : isSetStock ? 'UPDATE_STOCK' : 'ADD_STOCK',
          language,
          { quantity: nums.explicitQuantity ?? nums.explicitAmount },
          {
            clarification_required: true,
            missing_information: ['product_disambiguation'],
            clarification_options: prodRes.ambiguousMatches.map((p) => ({
              id: p.id,
              label: p.name,
              sublabel: `Current: ${p.current_stock} ${p.unit}`,
              entitiesPatch: { product_id: p.id, product_name: p.name, unit: p.unit },
            })),
            spoken_response: 'Which product do you mean?',
          }
        );
      }

      const qty = nums.explicitQuantity ?? nums.explicitAmount;
      if (!prodRes.matchedProduct) {
        return makeCommand(
          index,
          clause,
          'inventory',
          isReduceStock ? 'REDUCE_STOCK' : isSetStock ? 'UPDATE_STOCK' : 'ADD_STOCK',
          language,
          { product_name: prodRes.spokenProductName, quantity: qty, unit: nums.unit },
          {
            clarification_required: true,
            missing_information: ['product'],
            spoken_response: 'I could not find that product in your inventory. Please clarify or select a product.',
          }
        );
      }

      if (qty === null || qty <= 0) {
        return makeCommand(
          index,
          clause,
          'inventory',
          isReduceStock ? 'REDUCE_STOCK' : isSetStock ? 'UPDATE_STOCK' : 'ADD_STOCK',
          language,
          { product_id: prodRes.matchedProduct.id, product_name: prodRes.matchedProduct.name },
          {
            clarification_required: true,
            missing_information: ['quantity'],
            spoken_response: `How many ${prodRes.matchedProduct.unit}s of ${prodRes.matchedProduct.name}?`,
          }
        );
      }

      const targetAction: ActionType = isReduceStock
        ? 'REDUCE_STOCK'
        : isSetStock
        ? 'UPDATE_STOCK'
        : 'ADD_STOCK';

      if (isReduceStock && qty > prodRes.matchedProduct.current_stock) {
        return makeCommand(
          index,
          clause,
          'inventory',
          'REDUCE_STOCK',
          language,
          {
            product_id: prodRes.matchedProduct.id,
            product_name: prodRes.matchedProduct.name,
            quantity: qty,
            unit: nums.unit || prodRes.matchedProduct.unit,
          },
          {
            clarification_required: true,
            missing_information: ['valid_quantity'],
            spoken_response: `${prodRes.matchedProduct.name} only has ${prodRes.matchedProduct.current_stock} ${prodRes.matchedProduct.unit} in stock, so you cannot reduce ${qty}.`,
          }
        );
      }

      const verbLabel = isReduceStock ? 'Reduce' : isSetStock ? 'Set' : 'Add';
      const nextStock = isReduceStock
        ? prodRes.matchedProduct.current_stock - qty
        : isSetStock
        ? qty
        : prodRes.matchedProduct.current_stock + qty;

      return makeCommand(
        index,
        clause,
        'inventory',
        targetAction,
        language,
        {
          product_id: prodRes.matchedProduct.id,
          product_name: prodRes.matchedProduct.name,
          quantity: qty,
          unit: nums.unit || prodRes.matchedProduct.unit,
          notes: clause,
        },
        {
          spoken_response: `${verbLabel} ${qty} ${nums.unit || prodRes.matchedProduct.unit} of ${prodRes.matchedProduct.name}? (${prodRes.matchedProduct.current_stock} -> ${nextStock})`,
          preview_summary: `${prodRes.matchedProduct.name}: ${prodRes.matchedProduct.current_stock} → ${nextStock} ${prodRes.matchedProduct.unit}`,
        }
      );
    }
  }

  // ------------------------------------------------------------------
  // 3. CUSTOMERS & UDHAAR LEDGER
  // ------------------------------------------------------------------
  const hasUdhaarWord = /\b(udhaar|udhar|udhaari|udhari|khata|credit|repayment|wapas|vaapas|aa\s*gaye|aaye|mila|mile|wapsi|chuka|khatam|poora|zero|hisaa?b|baki|baaki|pending|debtor|reminder|customer|phone|paid|paied|payed|returned)\b/.test(
    lower
  ) || (/\b(gave|give|sent|return)\b/.test(lower) && /\bback\b/.test(lower));
  const hasPersonGivingCue =
    /\b(ko|ke|ka|ki|ne)\b/.test(lower) && !/\b(sale|expense|kharch|electricity|rent|salary|stock|product)\b/.test(lower);

  const customerRes = resolveCustomerFromContext(
    normalized,
    context.customers,
    hasUdhaarWord || hasPersonGivingCue
  );

  // Payment reminder via WhatsApp
  if (/\b(reminder|yaad\s*dilao|whatsapp|message\s*bhejo)\b/.test(lower) && (customerRes.matchedCustomer || customerRes.spokenName)) {
    if (!customerRes.matchedCustomer) {
      return makeCommand(
        index,
        clause,
        'customers',
        'SEND_REMINDER',
        language,
        { customer_name: customerRes.spokenName },
        {
          clarification_required: true,
          missing_information: ['customer_match'],
          clarification_options: customerRes.ambiguousMatches.map((c) => ({
            id: c.id,
            label: c.name,
            sublabel: `Udhaar: ₹${c.balance || 0}`,
            entitiesPatch: { customer_id: c.id, customer_name: c.name },
          })),
          spoken_response: `Could not uniquely identify customer "${customerRes.spokenName || ''}". Please select who to remind.`,
        }
      );
    }
    return makeCommand(
      index,
      clause,
      'customers',
      'SEND_REMINDER',
      language,
      {
        customer_id: customerRes.matchedCustomer.id,
        customer_name: customerRes.matchedCustomer.name,
        amount: customerRes.matchedCustomer.balance || 0,
      },
      {
        requires_confirmation: false,
        spoken_response: `Prepared WhatsApp payment reminder for ${customerRes.matchedCustomer.name} (Pending: ₹${(customerRes.matchedCustomer.balance || 0).toLocaleString('en-IN')}).`,
      }
    );
  }

  // New Customer creation ("new customer Raju phone 9876543210 add karo")
  if (/\b(new|naya|add)\s+customer\b/.test(lower)) {
    if (!customerRes.spokenName) {
      return makeCommand(
        index,
        clause,
        'customers',
        'CREATE_CUSTOMER',
        language,
        { phone },
        {
          clarification_required: true,
          missing_information: ['customer_name'],
          spoken_response: 'What is the name of the new customer?',
        }
      );
    }
    return makeCommand(
      index,
      clause,
      'customers',
      'CREATE_CUSTOMER',
      language,
      { customer_name: customerRes.spokenName, phone },
      {
        spoken_response: `Add new customer "${customerRes.spokenName}"${phone ? ` (Phone: ${phone})` : ''}?`,
        preview_summary: `New customer: ${customerRes.spokenName}${phone ? ` • ${phone}` : ''}`,
      }
    );
  }

  const hasSaleCueInClause =
    /\b(sale|sales|sell|selling|bikri|becha|bechi|bill|invoice|counter|cash\s*vs\s*upi|cash\s*aur\s*upi)\b/.test(
      lower
    ) && !/\b(khatam|wapas|vaapas|aa\s*gaye|aaye|last\s+sale\s+udhaar)\b/.test(lower);

  if (
    !hasSaleCueInClause &&
    (hasUdhaarWord ||
      customerRes.matchedCustomer ||
      customerRes.ambiguousMatches.length > 0 ||
      (customerRes.isUnknownName && !/\b(sale|expense|kharch)\b/.test(lower)))
  ) {
    // Disambiguate multiple matches FIRST (e.g., multiple "Patel")
    if (customerRes.ambiguousMatches.length > 1) {
      return makeCommand(
        index,
        clause,
        'customers',
        'CLARIFY',
        language,
        { customer_name: customerRes.spokenName, amount: nums.explicitAmount },
        {
          clarification_required: true,
          missing_information: ['customer_disambiguation'],
          clarification_options: customerRes.ambiguousMatches.map((c) => ({
            id: c.id,
            label: c.name,
            sublabel: `Udhaar: ₹${Number(c.balance || 0).toLocaleString('en-IN')}${c.phone ? ` • ${c.phone}` : ''}`,
            entitiesPatch: { customer_id: c.id, customer_name: c.name },
          })),
          spoken_response: `Multiple customers matched "${customerRes.spokenName}". Please select the exact customer.`,
        }
      );
    }

    // READ udhaar queries (people who took udhaar, recent payers, top debtors, balance, period totals)
    const asksCustomerListInPeriod = /\b(all\s+(?:the\s+)?customers?|sabhi\s+customers?|kaun\s+kaun|customer\s+list)\b/.test(
      lower
    );
    const asksTopDebtors = /\b(top\s*\d+|overdue|defaulters|sab\s+zyada\s+walon|highest\s+debtors)\b/.test(lower);
    const asksPeopleWhoTookCredit =
      !asksTopDebtors &&
      /\b(logon|log|people|customers?|person|persons|naam|names|kisne|kis\s+kis|kaun|who)\b/.test(lower) &&
      (/\b(took|taken|liya|liye|li|borrow|borrowed)\b/.test(lower) ||
        (/\b(credit|udhaar|udhar|udhaari|udhari)\b/.test(lower) &&
          /\b(from\s+me|mujhse|humse|new|naye|se\s+udha?ar|ka\s+udha?ar|par\s+udha?ar|baki|baaki|pending|due|dena|lena)\b/.test(
            lower
          ))) &&
      !/\b(paid|wapas|aa\s*gaye|repay|repayment|jama|bhara)\b/.test(lower);

    if (
      asksCustomerListInPeriod ||
      asksPeopleWhoTookCredit ||
      asksTopDebtors ||
      ((isQueryCue || /\b(who\s+paid|highest\s+debtor|sabse\s+zyada|kitna\s+udha?ar|total\s+udha?ar|pending)\b/.test(lower)) &&
        !/\b(add|diya|diye|wapas|aa\s*gaye|khatam|poora|zero|chuka|minus|delete|remove|update)\b/.test(lower))
    ) {
      const focus = asksTopDebtors
        ? 'top_debtors'
        : asksPeopleWhoTookCredit
        ? 'credit_takers'
        : /\b(highest|sabse\s+zyada|top|max)\b/.test(lower)
        ? 'highest_debtor'
        : /\b(who\s+paid|kisne\s+diye|kisne\s+bhara|repayment)\b/.test(lower) || asksCustomerListInPeriod
        ? 'recent_payers'
        : customerRes.matchedCustomer
        ? 'balance'
        : 'total_pending';

      return makeCommand(
        index,
        clause,
        'customers',
        'READ_UDHAAR',
        language,
        {
          customer_id: customerRes.matchedCustomer?.id || null,
          customer_name: customerRes.matchedCustomer?.name || null,
          period: period || (focus === 'recent_payers' || focus === 'credit_takers' ? 'last_7d' : null),
          date,
          query_focus: focus,
          duration_number: durationNumber,
          duration_unit: durationUnit,
          notes: exceedsHorizon
            ? `EXCEEDS_DATA_HORIZON:${durationNumber || 7}_${durationUnit || 'years'}`
            : asksCustomerListInPeriod
            ? 'LIST_PERIOD_CUSTOMERS'
            : null,
        },
        {
          requires_confirmation: false,
          spoken_response: 'Fetching live udhaar ledger data...',
        }
      );
    }

    // Update customer phone/details
    if (/\b(phone|mobile|number|address)\b/.test(lower) && customerRes.matchedCustomer) {
      if (!phone) {
        return makeCommand(
          index,
          clause,
          'customers',
          'UPDATE_CUSTOMER',
          language,
          { customer_id: customerRes.matchedCustomer.id, customer_name: customerRes.matchedCustomer.name },
          {
            clarification_required: true,
            missing_information: ['phone'],
            spoken_response: `Please tell me the new 10-digit phone number for ${customerRes.matchedCustomer.name}.`,
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'customers',
        'UPDATE_CUSTOMER',
        language,
        {
          customer_id: customerRes.matchedCustomer.id,
          customer_name: customerRes.matchedCustomer.name,
          phone,
        },
        {
          spoken_response: `Update phone number for ${customerRes.matchedCustomer.name} to ${phone}?`,
        }
      );
    }

    // Delete / archive customer or transaction
    if (isDeleteCue && /\bcustomer\b/.test(lower) && customerRes.matchedCustomer) {
      return makeCommand(
        index,
        clause,
        'customers',
        'DELETE_CUSTOMER',
        language,
        {
          customer_id: customerRes.matchedCustomer.id,
          customer_name: customerRes.matchedCustomer.name,
        },
        {
          spoken_response: `Archive customer "${customerRes.matchedCustomer.name}"? Their ledger history will be preserved safely.`,
        }
      );
    }

    if ((isDeleteCue || /\bclear\b/.test(lower)) && /\b(transaction|entry|udhaar|udhar|udhaari|udhari|repayment|credit)\b/.test(lower)) {
      if (!customerRes.matchedCustomer && (!isLastCue || period)) {
        const periodCustomers = context.customers
          .filter((c) => !c.archived && Number(c.balance || 0) > 0)
          .slice(0, 4);
        const periodText =
          period === 'last_7d'
            ? ' from the last 7 days'
            : period === 'yesterday'
            ? ' from yesterday'
            : period === 'today'
            ? ' from today'
            : '';
        return makeCommand(
          index,
          clause,
          'customers',
          'DELETE_TRANSACTION',
          language,
          {
            period: period || null,
            date,
          },
          {
            clarification_required: true,
            missing_information: ['customer'],
            clarification_options: periodCustomers.map((c) => ({
              id: c.id,
              label: c.name,
              sublabel: `Pending Udhaar: ₹${Number(c.balance || 0).toLocaleString('en-IN')}`,
              actionOverride: 'CREATE_REPAYMENT',
              entitiesPatch: {
                customer_id: c.id,
                customer_name: c.name,
                amount: Number(c.balance || 0),
                payment_method: 'cash',
                notes: `Settled udhaar${periodText}`,
              },
            })),
            spoken_response: `Which customer's udhaar${periodText} would you like to clear or remove?`,
          }
        );
      }

      const txs = (context.transactions || []).filter((t) =>
        customerRes.matchedCustomer ? t.customer_id === customerRes.matchedCustomer.id && !t.archived : !t.archived
      );
      const targetTx = txs[0] || null;
      return makeCommand(
        index,
        clause,
        'customers',
        'DELETE_TRANSACTION',
        language,
        {
          customer_id: targetTx?.customer_id || customerRes.matchedCustomer?.id || null,
          customer_name: targetTx?.customer_name || customerRes.matchedCustomer?.name || null,
          target_record_id: targetTx?.id || null,
          target_label: targetTx ? `${targetTx.type.toUpperCase()} ₹${targetTx.amount} (${targetTx.customer_name})` : null,
          amount: targetTx?.amount || null,
          target_last: isLastCue || !targetTx,
        },
        {
          clarification_required: !targetTx,
          missing_information: targetTx ? [] : ['target_transaction'],
          spoken_response: targetTx
            ? `Reverse/delete ledger entry: ${targetTx.customer_name} ${targetTx.type} ₹${targetTx.amount}?`
            : 'No matching customer ledger entry found to reverse.',
        }
      );
    }

    // Unknown customer guard (Requirement: DO NOT silently create or guess unknown customer!)
    if (customerRes.isUnknownName && !customerRes.matchedCustomer) {
      const custName = customerRes.spokenName || 'Unknown';
      const isPay = /\b(wapas|vaapas|aa\s*gaye|aaye|mila|mile|repayment|paid|khatam|poora|chuka)\b/.test(lower);
      return makeCommand(
        index,
        clause,
        'customers',
        isPay ? 'CREATE_REPAYMENT' : 'CREATE_CREDIT',
        language,
        {
          customer_name: custName,
          amount: nums.explicitAmount,
          payment_method: extractPaymentMethod(normalized, !isPay) || (isPay ? 'cash' : 'credit'),
        },
        {
          clarification_required: true,
          missing_information: ['customer_match', ...(nums.explicitAmount ? [] : ['amount'])],
          clarification_options: [
            {
              id: `create_${custName}`,
              label: `Create new customer "${custName}" & proceed`,
              sublabel: nums.explicitAmount ? `Then record ₹${nums.explicitAmount}` : 'New khata customer',
              actionOverride: isPay ? 'CREATE_REPAYMENT' : 'CREATE_CREDIT',
              entitiesPatch: { customer_name: custName, notes: 'AUTO_CREATE_CUSTOMER' },
            },
            ...context.customers.slice(0, 3).map((c) => ({
              id: c.id,
              label: `Use existing: ${c.name}`,
              sublabel: `Current udhaar: ₹${Number(c.balance || 0).toLocaleString('en-IN')}`,
              entitiesPatch: { customer_id: c.id, customer_name: c.name },
            })),
          ],
          spoken_response: `I don't see "${custName}" in your customer list yet. Would you like to add "${custName}" as a new customer or pick an existing customer?`,
        }
      );
    }

    // Rule #5: Ambiguous "minus karo" WITHOUT clear repayment vs entry correction intent -> ALWAYS ask clarification!
    const hasBareMinus = /\bminus\s*(?:karo|kar\s*do)?\b/.test(lower) || /\bghatao\b/.test(lower);
    const hasExplicitRepaymentContext = /\b(wapas|vaapas|aa\s*gaye|aaye|mila|mile|repayment|paid|jama|payment\s*aaya|cash\s*diya|upi)\b/.test(
      lower
    );
    const hasExplicitCorrectionContext = /\b(galat|mistake|correction|correct|entry|edit|sudhar|reverse)\b/.test(lower);

    if (hasBareMinus && !hasExplicitRepaymentContext && !hasExplicitCorrectionContext) {
      const cust = customerRes.matchedCustomer;
      const amt = nums.explicitAmount;
      const lastCredit = (context.transactions || []).find(
        (t) => (!cust || t.customer_id === cust.id) && t.type === 'credit' && !t.archived
      );
      return makeCommand(
        index,
        clause,
        'customers',
        'CLARIFY',
        language,
        {
          customer_id: cust?.id || null,
          customer_name: cust?.name || customerRes.spokenName,
          amount: amt,
          target_record_id: lastCredit?.id || null,
        },
        {
          clarification_required: true,
          missing_information: ['transaction_intent', ...(amt === null ? ['amount'] : [])],
          clarification_options: [
            {
              id: 'clarify_repayment',
              label: `Record Payment Received (Repayment${amt ? ` -₹${amt}` : ''})`,
              sublabel: `${cust?.name || 'Customer'} paid back cash/UPI towards udhaar`,
              actionOverride: 'CREATE_REPAYMENT',
              entitiesPatch: {
                customer_id: cust?.id || null,
                customer_name: cust?.name || customerRes.spokenName,
                amount: amt,
                payment_method: 'cash',
              },
            },
            {
              id: 'clarify_correction',
              label: `Correct/Reduce Previous Udhaar Entry${amt ? ` (by ₹${amt})` : ''}`,
              sublabel: lastCredit
                ? `Adjust mistake in credit entry #${lastCredit.id} (₹${lastCredit.amount})`
                : 'Adjust or reverse an incorrect credit entry',
              actionOverride: 'UPDATE_TRANSACTION',
              entitiesPatch: {
                customer_id: cust?.id || null,
                customer_name: cust?.name || customerRes.spokenName,
                target_record_id: lastCredit?.id || null,
                adjustment_delta: amt ? -amt : null,
                amount: lastCredit && amt ? Math.max(0, lastCredit.amount - amt) : amt,
              },
            },
          ],
          spoken_response: `Do you want to record a ₹${amt ?? ''} repayment received from ${
            cust?.name || 'the customer'
          }, or correct an incorrect previous credit entry?`,
        }
      );
    }

    // Rule #3: "udhaar khatam ho gaya" / "poora paisa aa gaya" / "hisaab clear"
    const isFullClear =
      /\b(khatam|poora|pura|sara|saara|zero|nil|clear|chuka|chukta|settled|all\s+paid|complete)\b/.test(lower) &&
      /\b(udhaar|udhar|paisa|paise|hisaab|hishab|balance|dues|payment|baki|baaki)\b/.test(lower);

    if (isFullClear) {
      if (!customerRes.matchedCustomer) {
        return makeCommand(
          index,
          clause,
          'customers',
          'CREATE_REPAYMENT',
          language,
          {},
          {
            clarification_required: true,
            missing_information: ['customer'],
            spoken_response: 'Which customer settled their udhaar balance?',
          }
        );
      }
      const cust = customerRes.matchedCustomer;
      const balance = Number(cust.balance || 0);
      if (balance <= 0) {
        return makeCommand(
          index,
          clause,
          'customers',
          'READ_UDHAAR',
          language,
          { customer_id: cust.id, customer_name: cust.name, query_focus: 'balance' },
          {
            requires_confirmation: false,
            spoken_response: `${cust.name} currently has ₹0 pending udhaar. No repayment needed.`,
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'customers',
        'CREATE_REPAYMENT',
        language,
        {
          customer_id: cust.id,
          customer_name: cust.name,
          amount: balance,
          payment_method: extractPaymentMethod(normalized) === 'upi' ? 'upi' : 'cash',
          notes: 'Full udhaar settlement',
        },
        {
          spoken_response: `Mark ${cust.name}'s full pending udhaar of ₹${balance.toLocaleString('en-IN')} as paid (₹${balance.toLocaleString('en-IN')} -> ₹0)?`,
          preview_summary: `${cust.name} Balance: ₹${balance.toLocaleString('en-IN')} → ₹0`,
        }
      );
    }

    // Distinguish ADD_CREDIT vs RECORD_REPAYMENT strictly!
    // Never default ambiguous or repayment-phrased sentences ("paid me 1500 back", "reduced from udhar") to ADD_CREDIT.
    const hasStrongRepaymentCue =
      /\b(aa\s*gaye|aa\s*gaya|aaye|aaya|aavi\s*gaya|aavya|wapas|vaapas|wapsi|mila|mile|mili|malya|repayment|jama|bhar\s*diya|bhara|chukavya|received|collected|de\s*gaya|de\s*gaye)\b/.test(
        lower
      ) ||
      /\b(paid|paied|payed|pay|gave|give|given|sent|send|return|returned|got|transferred|deposited)\b.*\b(back|me|udhaar|udhar|udhaari|udhari|dues|pending|balance)\b/.test(
        lower
      ) ||
      (/\bback\b/.test(lower) &&
        /\b(paid|paied|payed|pay|gave|give|given|sent|return|returned|udhaar|udhar|udhaari|udhari|\d+)\b/.test(
          lower
        )) ||
      /\b(reduce|reduced|deduct|deducted|subtract|subtracted|less|kam|ghata)\b.*\b(from|se|mein\s+se|out\s+of)\b.*\b(udhaar|udhar|udhaari|udhari|credit|balance|khata|dues)\b/.test(
        lower
      ) ||
      /\b(?:udhaar|udhar|udhaari|udhari)\s+(?:mein\s+)?se\s+(?:\d+|kam|ghata|minus)\b/.test(lower);

    const isExplicitAddCredit =
      !hasStrongRepaymentCue &&
      (/\b(udhaar\s+add|udhar\s+add|udhari\s+add|credit\s+add|udhaar\s+(?:diye|diya|likho|likh|badhao|do)|udhar\s+(?:diye|diya|likho|likh|badhao|do)|khata\s+mein\s+(?:daalo|likho|add)|diya\s+udhaar|took\s+credit|borrowed)\b/.test(
        lower
      ) ||
        (/\b(udhaar|udhar|udhaari|udhari|credit)\b/.test(lower) &&
          /\b(add|diye|diya|likho|badhao|took|borrowed|lent)\b/.test(lower)));

    const isExplicitRepayment = !isExplicitAddCredit && hasStrongRepaymentCue;

    // Update transaction correction ("Ramesh ka last entry 500 se 400 kar do")
    if (isUpdateCue && customerRes.matchedCustomer && /\b(entry|transaction|udhaar|credit)\b/.test(lower)) {
      const cust = customerRes.matchedCustomer;
      const lastTx = (context.transactions || []).find((t) => t.customer_id === cust.id && !t.archived);
      if (!lastTx || nums.explicitAmount === null) {
        return makeCommand(
          index,
          clause,
          'customers',
          'UPDATE_TRANSACTION',
          language,
          { customer_id: cust.id, customer_name: cust.name, amount: nums.explicitAmount },
          {
            clarification_required: true,
            missing_information: [!lastTx ? 'target_transaction' : 'amount'],
            spoken_response: !lastTx
              ? `No recent ledger entry found for ${cust.name}.`
              : `What corrected amount should replace ₹${lastTx.amount} for ${cust.name}?`,
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'customers',
        'UPDATE_TRANSACTION',
        language,
        {
          customer_id: cust.id,
          customer_name: cust.name,
          target_record_id: lastTx.id,
          amount: nums.explicitAmount,
        },
        {
          spoken_response: `Correct ${cust.name}'s ${lastTx.type} entry from ₹${lastTx.amount} to ₹${nums.explicitAmount}?`,
        }
      );
    }

    // If neither repayment nor add-credit phrasing was explicit (and not unambiguous full clear), clarify direction cleanly
    if (!isExplicitRepayment && !isExplicitAddCredit && customerRes.matchedCustomer && nums.explicitAmount) {
      const cust = customerRes.matchedCustomer;
      const amt = nums.explicitAmount;
      return makeCommand(
        index,
        clause,
        'customers',
        'CLARIFY',
        language,
        {
          customer_id: cust.id,
          customer_name: cust.name,
          amount: amt,
        },
        {
          clarification_required: true,
          missing_information: ['transaction_intent'],
          clarification_options: [
            {
              id: 'clarify_credit',
              label: `Add Udhaar Credit (+₹${amt.toLocaleString('en-IN')})`,
              sublabel: `Increase ${cust.name}'s pending udhaar`,
              actionOverride: 'CREATE_CREDIT',
              entitiesPatch: { customer_id: cust.id, customer_name: cust.name, amount: amt, payment_method: 'credit' },
            },
            {
              id: 'clarify_repay',
              label: `Record Payment Received (-₹${amt.toLocaleString('en-IN')})`,
              sublabel: `Reduce ${cust.name}'s pending udhaar`,
              actionOverride: 'CREATE_REPAYMENT',
              entitiesPatch: { customer_id: cust.id, customer_name: cust.name, amount: amt, payment_method: 'cash' },
            },
          ],
          spoken_response: `Did ${cust.name} take ₹${amt.toLocaleString('en-IN')} on udhaar, or pay ₹${amt.toLocaleString('en-IN')} back?`,
        }
      );
    }

    const action: ActionType = isExplicitRepayment ? 'CREATE_REPAYMENT' : 'CREATE_CREDIT';
    const cust = customerRes.matchedCustomer;
    const amt = nums.explicitAmount;

    if (!cust) {
      return makeCommand(
        index,
        clause,
        'customers',
        action,
        language,
        { amount: amt },
        {
          clarification_required: true,
          missing_information: ['customer', ...(amt === null ? ['amount'] : [])],
          spoken_response: 'Please tell me which customer this udhaar transaction is for.',
        }
      );
    }

    // Rule #12: Missing amount -> ask clarification!
    if (amt === null || amt <= 0) {
      return makeCommand(
        index,
        clause,
        'customers',
        action,
        language,
        { customer_id: cust.id, customer_name: cust.name },
        {
          clarification_required: true,
          missing_information: ['amount'],
          spoken_response: `How much amount should I ${
            action === 'CREATE_REPAYMENT' ? 'receive from' : 'add to udhaar for'
          } ${cust.name}?`,
        }
      );
    }

    // Guard against overpayment in repayment!
    const currentBal = Number(cust.balance || 0);
    if (action === 'CREATE_REPAYMENT' && amt > currentBal) {
      return makeCommand(
        index,
        clause,
        'customers',
        'CREATE_REPAYMENT',
        language,
        { customer_id: cust.id, customer_name: cust.name, amount: amt },
        {
          clarification_required: true,
          missing_information: ['valid_repayment_amount'],
          clarification_options:
            currentBal > 0
              ? [
                  {
                    id: 'pay_exact_balance',
                    label: `Settle exact pending balance (₹${currentBal.toLocaleString('en-IN')})`,
                    sublabel: `Reduces ${cust.name}'s balance to ₹0`,
                    actionOverride: 'CREATE_REPAYMENT',
                    entitiesPatch: { customer_id: cust.id, customer_name: cust.name, amount: currentBal },
                  },
                ]
              : [],
          spoken_response: `${cust.name} only owes ₹${currentBal.toLocaleString('en-IN')}. A repayment of ₹${amt.toLocaleString('en-IN')} cannot make the balance negative.`,
        }
      );
    }

    const nextBal = action === 'CREATE_REPAYMENT' ? Math.max(0, currentBal - amt) : currentBal + amt;
    return makeCommand(
      index,
      clause,
      'customers',
      action,
      language,
      {
        customer_id: cust.id,
        customer_name: cust.name,
        amount: amt,
        payment_method: action === 'CREATE_REPAYMENT' ? (extractPaymentMethod(normalized) === 'upi' ? 'upi' : 'cash') : 'credit',
        date,
      },
      {
        spoken_response:
          action === 'CREATE_REPAYMENT'
            ? `Record ₹${amt.toLocaleString('en-IN')} repayment from ${cust.name}? (Balance: ₹${currentBal.toLocaleString('en-IN')} -> ₹${nextBal.toLocaleString('en-IN')})`
            : `Add ₹${amt.toLocaleString('en-IN')} udhaar credit for ${cust.name}? (Balance: ₹${currentBal.toLocaleString('en-IN')} -> ₹${nextBal.toLocaleString('en-IN')})`,
        preview_summary: `${cust.name}: ₹${currentBal.toLocaleString('en-IN')} → ₹${nextBal.toLocaleString('en-IN')}`,
      }
    );
  }

  // ------------------------------------------------------------------
  // 4. EXPENSES CRUD
  // ------------------------------------------------------------------
  const isSalesBillContext = /\b(average\s+bill|highest\s+bill|biggest\s+bill|sabse\s+bada\s+bill|sale\s+bill|counter\s+bill|total\s+bills)\b/.test(
    lower
  );
  const hasExpenseWord =
    !isSalesBillContext &&
    /\b(expense|expenses|kharch|kharcha|bill|electricity|bijli|rent|kiraya|salary|tankhah|freight|transport)\b/.test(
      lower
    );
  if (hasExpenseWord) {
    const category = detectExpenseCategory(normalized);

    if (isDeleteCue) {
      const targetExp = context.expenses.find((e) => !e.archived) || null;
      if (!targetExp) {
        return makeCommand(
          index,
          clause,
          'expenses',
          'DELETE_EXPENSE',
          language,
          { target_last: true },
          {
            clarification_required: true,
            missing_information: ['target_expense'],
            spoken_response: 'No active expense found to delete.',
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'expenses',
        'DELETE_EXPENSE',
        language,
        {
          target_record_id: targetExp.id,
          target_label: `${targetExp.category} • ₹${targetExp.amount} (${targetExp.expense_date})`,
          amount: targetExp.amount,
          category: targetExp.category,
          target_last: true,
        },
        {
          spoken_response: `Delete last expense: ${targetExp.category} of ₹${targetExp.amount.toLocaleString('en-IN')} on ${targetExp.expense_date}?`,
        }
      );
    }

    if (isQueryCue && !/\b(add|likho|record|hua|tha|update|change|kar\s*do)\b/.test(lower)) {
      const focus = /\b(highest|top|category|kis|zyada)\b/.test(lower) ? 'top_expense_category' : 'summary';
      return makeCommand(
        index,
        clause,
        'expenses',
        'READ_EXPENSES',
        language,
        {
          period: period || 'today',
          date,
          category: category !== 'General Shop Expense' ? category : null,
          query_focus: focus,
          duration_number: durationNumber,
          duration_unit: durationUnit,
          notes: exceedsHorizon ? `EXCEEDS_DATA_HORIZON:${durationNumber || 7}_${durationUnit || 'years'}` : null,
        },
        {
          requires_confirmation: false,
          spoken_response: 'Fetching live expense records...',
        }
      );
    }

    if (isUpdateCue && (isLastCue || /\b(expense|kharch)\b/.test(lower))) {
      const targetExp = context.expenses.find((e) => !e.archived) || null;
      if (!targetExp || nums.explicitAmount === null) {
        return makeCommand(
          index,
          clause,
          'expenses',
          'UPDATE_EXPENSE',
          language,
          { target_record_id: targetExp?.id || null, amount: nums.explicitAmount },
          {
            clarification_required: true,
            missing_information: [!targetExp ? 'target_expense' : 'amount'],
            spoken_response: !targetExp
              ? 'No expense record found to update.'
              : `What new amount should replace ₹${targetExp.amount} for ${targetExp.category}?`,
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'expenses',
        'UPDATE_EXPENSE',
        language,
        {
          target_record_id: targetExp.id,
          target_label: `${targetExp.category} (₹${targetExp.amount})`,
          amount: nums.explicitAmount,
          category: category !== 'General Shop Expense' ? category : targetExp.category,
        },
        {
          spoken_response: `Update ${targetExp.category} expense from ₹${targetExp.amount} to ₹${nums.explicitAmount}?`,
        }
      );
    }

    if (nums.explicitAmount === null || nums.explicitAmount <= 0) {
      return makeCommand(
        index,
        clause,
        'expenses',
        'CREATE_EXPENSE',
        language,
        { category, date },
        {
          clarification_required: true,
          missing_information: ['amount'],
          spoken_response: `How much was the ${category} expense?`,
        }
      );
    }

    const method = extractPaymentMethod(normalized) || 'cash';
    return makeCommand(
      index,
      clause,
      'expenses',
      'CREATE_EXPENSE',
      language,
      {
        amount: nums.explicitAmount,
        category,
        payment_method: method === 'credit' ? 'credit' : method,
        date: date || getLocalDateStr(),
        notes: clause,
      },
      {
        spoken_response: `Record ₹${nums.explicitAmount.toLocaleString('en-IN')} ${category} expense (${method})?`,
        preview_summary: `Expense: ${category} • ₹${nums.explicitAmount.toLocaleString('en-IN')}`,
      }
    );
  }

  // ------------------------------------------------------------------
  // 5. SALES CRUD
  // ------------------------------------------------------------------
  const hasSaleWord = /\b(sale|sales|sell|selling|bikri|becha|bechi|bill|invoice|counter|cash\s*vs\s*upi|cash\s*aur\s*upi)\b/.test(
    lower
  );
  if (hasSaleWord) {
    if (isDeleteCue) {
      const targetSale = context.sales.find((s) => !s.archived) || null;
      if (!targetSale) {
        return makeCommand(
          index,
          clause,
          'sales',
          'DELETE_SALE',
          language,
          { target_last: true },
          {
            clarification_required: true,
            missing_information: ['target_sale'],
            spoken_response: 'No active sale record found to delete.',
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'sales',
        'DELETE_SALE',
        language,
        {
          target_record_id: targetSale.id,
          target_label: `${targetSale.invoice_number} • ₹${targetSale.total_amount} (${targetSale.customer_name || 'Counter'})`,
          amount: targetSale.total_amount,
          target_last: true,
        },
        {
          spoken_response: `Delete sale ${targetSale.invoice_number} of ₹${targetSale.total_amount.toLocaleString('en-IN')} (${targetSale.customer_name || 'Counter'})?`,
          preview_summary: `Delete ${targetSale.invoice_number} (₹${targetSale.total_amount.toLocaleString('en-IN')})`,
        }
      );
    }

    if (isQueryCue && !/\b(hui|hua|huya|record|add|create|karo)\b/.test(lower)) {
      const focus = /\b(compare|vs|versus|compared)\b/.test(lower)
        ? 'comparison'
        : /\b(average|avg|order\s+value|basket)\b/.test(lower)
        ? 'average_bill'
        : /\b(highest|biggest|max|largest|sabse\s+bada)\b/.test(lower)
        ? 'highest_sale'
        : /\b(drawer|galla|total\s+cash\s+in)\b/.test(lower)
        ? 'cash_drawer'
        : /\b(cash|upi|split|breakdown|mode|method)\b/.test(lower)
        ? 'payment_split'
        : 'summary';
      return makeCommand(
        index,
        clause,
        'sales',
        'READ_SALES',
        language,
        {
          period: period || 'today',
          date,
          query_focus: focus,
          duration_number: durationNumber,
          duration_unit: durationUnit,
          notes: exceedsHorizon ? `EXCEEDS_DATA_HORIZON:${durationNumber || 7}_${durationUnit || 'years'}` : null,
        },
        {
          requires_confirmation: false,
          spoken_response: 'Fetching live sales figures...',
        }
      );
    }

    if (isUpdateCue) {
      const targetSale = context.sales.find((s) => !s.archived) || null;
      if (!targetSale) {
        return makeCommand(
          index,
          clause,
          'sales',
          'UPDATE_SALE',
          language,
          {},
          {
            clarification_required: true,
            missing_information: ['target_sale'],
            spoken_response: 'No active sale record found to update.',
          }
        );
      }
      const nextMethod = extractPaymentMethod(normalized);
      const nextAmount = nums.explicitAmount;
      if (!nextMethod && nextAmount === null) {
        return makeCommand(
          index,
          clause,
          'sales',
          'UPDATE_SALE',
          language,
          { target_record_id: targetSale.id },
          {
            clarification_required: true,
            missing_information: ['amount_or_payment_method'],
            spoken_response: `What should I change on ${targetSale.invoice_number} (₹${targetSale.total_amount})?`,
          }
        );
      }
      return makeCommand(
        index,
        clause,
        'sales',
        'UPDATE_SALE',
        language,
        {
          target_record_id: targetSale.id,
          target_label: `${targetSale.invoice_number} (₹${targetSale.total_amount} ${targetSale.payment_method})`,
          amount: nextAmount ?? targetSale.total_amount,
          payment_method: nextMethod || (targetSale.payment_method as PaymentMethodEntity),
        },
        {
          spoken_response: `Update ${targetSale.invoice_number}: ₹${targetSale.total_amount} (${targetSale.payment_method}) -> ₹${nextAmount ?? targetSale.total_amount} (${nextMethod || targetSale.payment_method})?`,
        }
      );
    }

    // CREATE SALE (supports split payment e.g. 300 cash + 200 udhaar)
    const cust: Customer | null = customerRes.matchedCustomer;
    const isSplit = nums.cashAmount !== null && nums.creditAmount !== null;
    const totalAmt = isSplit
      ? (nums.cashAmount || 0) + (nums.creditAmount || 0)
      : nums.explicitAmount;

    if (totalAmt === null || totalAmt <= 0) {
      return makeCommand(
        index,
        clause,
        'sales',
        'CREATE_SALE',
        language,
        {},
        {
          clarification_required: true,
          missing_information: ['amount'],
          spoken_response: 'What was the sale amount?',
        }
      );
    }

    const method = isSplit ? 'mixed' : extractPaymentMethod(normalized) || 'cash';
    if (isSplit && !cust) {
      return makeCommand(
        index,
        clause,
        'sales',
        'CREATE_SALE',
        language,
        {
          amount: totalAmt,
          cash_amount: nums.cashAmount,
          credit_amount: nums.creditAmount,
          payment_method: 'mixed',
          customer_name: customerRes.spokenName,
        },
        {
          clarification_required: true,
          missing_information: ['customer'],
          clarification_options: context.customers.slice(0, 4).map((c) => ({
            id: c.id,
            label: c.name,
            sublabel: `Udhaar: ₹${Number(c.balance || 0).toLocaleString('en-IN')}`,
            entitiesPatch: { customer_id: c.id, customer_name: c.name },
          })),
          spoken_response: `This split sale has ₹${nums.creditAmount} on udhaar. Which customer should receive the udhaar balance?`,
        }
      );
    }

    return makeCommand(
      index,
      clause,
      'sales',
      'CREATE_SALE',
      language,
      {
        amount: totalAmt,
        cash_amount: isSplit ? nums.cashAmount : method === 'cash' ? totalAmt : 0,
        credit_amount: isSplit ? nums.creditAmount : method === 'credit' ? totalAmt : 0,
        payment_method: method,
        customer_id: cust?.id || null,
        customer_name: cust?.name || (method === 'credit' ? customerRes.spokenName : null),
        date: date || getLocalDateStr(),
      },
      {
        spoken_response: isSplit
          ? `Record ₹${totalAmt.toLocaleString('en-IN')} split sale (₹${nums.cashAmount} cash + ₹${nums.creditAmount} udhaar${cust ? ` for ${cust.name}` : ''})?`
          : `Record ₹${totalAmt.toLocaleString('en-IN')} ${method.toUpperCase()} sale${cust ? ` for ${cust.name}` : ''}?`,
        preview_summary: `Sale: ₹${totalAmt.toLocaleString('en-IN')} (${method.toUpperCase()})`,
      }
    );
  }

  // Fallback UNKNOWN
  return makeCommand(
    index,
    clause,
    'general',
    'UNKNOWN',
    language,
    {},
    {
      confidence: 0.25,
      requires_confirmation: false,
      clarification_required: false,
      spoken_response:
        'I can help manage Sales, Udhaar/Customers, Expenses, Inventory Stock, and Daily Profit Reports. Try saying "Aaj 2500 rupaye ki sale hui" or "Ramesh ko 500 udhaar diye".',
    }
  );
}

/**
 * Resolves multi-turn follow-up answers inside an ongoing conversation when the previous turn
 * requested clarification or referenced an entity (ChatGPT/Gemini-style context retention).
 */
function resolveFollowUpWithConversation(
  transcript: string,
  context: StoreNluContext
): StructuredCommand | null {
  const conv = context.conversation;
  if (!conv) return null;

  const trimmed = transcript.trim();
  const normalized = normalizeSpokenNumbers(trimmed);
  const lower = normalized.toLowerCase();
  const language = detectLanguage(trimmed, context.preferredLanguage || 'en');
  const phone = extractPhone(normalized);
  const { date, period, durationNumber, durationUnit, exceedsHorizon, scrubbedForNumbers } =
    extractDateAndPeriod(normalized);
  const nums = extractAmountsAndQuantities(scrubbedForNumbers, phone);

  const pending = conv.pendingCommand;
  if (pending && pending.clarification_required) {
    const missing = pending.missing_information || [];

    // 1. Disambiguating or supplying missing customer
    if (
      missing.includes('customer') ||
      missing.includes('customer_match') ||
      missing.includes('customer_disambiguation')
    ) {
      // User wants to see/address all customers in the pending period (e.g. "all the customers from last 7 days")
      if (/\b(all|all\s+of\s+them|everyone|sab|sabhi)\b/.test(lower) && /\b(customer|customers|udhaar|udhar|days?|din)\b/.test(lower) || /^(all|all\s+the\s+customers?|sabhi?)$/i.test(lower)) {
        const activePeriod = period || pending.entities.period || 'last_7d';
        return makeCommand(
          0,
          trimmed,
          'customers',
          'READ_UDHAAR',
          language,
          {
            period: activePeriod,
            query_focus: 'recent_payers',
            notes: 'LIST_PERIOD_CUSTOMERS',
          },
          {
            requires_confirmation: false,
            spoken_response: `Listing customers with udhaar activity for ${activePeriod === 'last_7d' ? 'the last 7 days' : activePeriod}...`,
          }
        );
      }

      // User confirms auto-creating an unknown customer
      if (
        missing.includes('customer_match') &&
        pending.entities.customer_name &&
        /\b(yes|haan|ha|ok|create|add|naya|new)\b/.test(lower)
      ) {
        return makeCommand(
          0,
          trimmed,
          pending.module,
          pending.action,
          language,
          {
            ...pending.entities,
            notes: 'AUTO_CREATE_CUSTOMER',
          },
          {
            spoken_response: `Create new customer "${pending.entities.customer_name}" and record ₹${pending.entities.amount || ''}?`,
          }
        );
      }

      // If user issued a full new command with an amount or new action verb (e.g. "Ramesh paid me 1500 back"),
      // do not hijack it as a short answer to an older customer clarification!
      const isNewFullCommand =
        nums.explicitAmount !== null ||
        /\b(paid|paied|payed|gave|back|returned|wapas|aa\s*gaye|udhaar\s+diye|add\s+karo|sale|expense|stock|reduce|deduct)\b/.test(
          lower
        );

      const custRes = isNewFullCommand
        ? { matchedCustomer: null }
        : resolveCustomerFromContext(normalized, context.customers, true);
      if (custRes.matchedCustomer) {
        const cust = custRes.matchedCustomer;
        // If prior intent was removing/clearing udhaar from a customer, look up latest tx or full balance!
        if (pending.action === 'DELETE_TRANSACTION') {
          const periodTag = pending.entities.period;
          const txs = (context.transactions || []).filter((t) => {
            if (t.customer_id !== cust.id || t.archived) return false;
            if (periodTag === 'last_7d') {
              return Date.now() - new Date(t.created_at).getTime() <= 7 * 86400000;
            }
            return true;
          });
          const latestTx = txs[0];
          const bal = Number(cust.balance || 0);
          if (latestTx) {
            return makeCommand(
              0,
              trimmed,
              'customers',
              'DELETE_TRANSACTION',
              language,
              {
                customer_id: cust.id,
                customer_name: cust.name,
                target_record_id: latestTx.id,
                target_label: `${latestTx.type.toUpperCase()} ₹${latestTx.amount} (${cust.name})`,
                amount: latestTx.amount,
              },
              {
                spoken_response: `Remove ${cust.name}'s ${latestTx.type} entry of ₹${latestTx.amount.toLocaleString('en-IN')}?`,
                preview_summary: `Reverse ₹${latestTx.amount.toLocaleString('en-IN')} ${latestTx.type} for ${cust.name}`,
              }
            );
          }
          if (bal > 0) {
            return makeCommand(
              0,
              trimmed,
              'customers',
              'CREATE_REPAYMENT',
              language,
              {
                customer_id: cust.id,
                customer_name: cust.name,
                amount: bal,
                payment_method: 'cash',
                notes: 'Full udhaar clear via follow-up',
              },
              {
                spoken_response: `Clear ${cust.name}'s pending udhaar of ₹${bal.toLocaleString('en-IN')}?`,
              }
            );
          }
          return makeCommand(
            0,
            trimmed,
            'customers',
            'READ_UDHAAR',
            language,
            { customer_id: cust.id, customer_name: cust.name, query_focus: 'balance' },
            {
              requires_confirmation: false,
              spoken_response: `${cust.name} has ₹0 pending udhaar${periodTag ? ' in that timeframe' : ''}.`,
            }
          );
        }

        // Complete pending CREATE_CREDIT / CREATE_REPAYMENT / CREATE_SALE
        const amt = nums.explicitAmount ?? pending.entities.amount;
        if (!amt) {
          return makeCommand(
            0,
            trimmed,
            pending.module,
            pending.action,
            language,
            { ...pending.entities, customer_id: cust.id, customer_name: cust.name },
            {
              clarification_required: true,
              missing_information: ['amount'],
              spoken_response: `How much amount for ${cust.name}?`,
            }
          );
        }
        return makeCommand(
          0,
          trimmed,
          pending.module,
          pending.action,
          language,
          { ...pending.entities, customer_id: cust.id, customer_name: cust.name, amount: amt },
          {
            spoken_response: `Confirm ${pending.action.replace(/_/g, ' ').toLowerCase()} of ₹${amt} for ${cust.name}?`,
          }
        );
      }
    }

    // 2. Supplying missing amount (e.g., user just says "500" or "500 cash")
    if (missing.includes('amount') && nums.explicitAmount && nums.explicitAmount > 0) {
      const nextMethod = extractPaymentMethod(normalized) || pending.entities.payment_method || null;
      return makeCommand(
        0,
        trimmed,
        pending.module,
        pending.action === 'CLARIFY' ? 'CREATE_CREDIT' : pending.action,
        language,
        {
          ...pending.entities,
          amount: nums.explicitAmount,
          payment_method: nextMethod,
        },
        {
          spoken_response: `Confirm ₹${nums.explicitAmount.toLocaleString('en-IN')}${
            pending.entities.customer_name ? ` for ${pending.entities.customer_name}` : ''
          }?`,
        }
      );
    }

    // 3. Supplying missing quantity
    if (missing.includes('quantity') && (nums.explicitQuantity || nums.explicitAmount)) {
      const qty = nums.explicitQuantity ?? nums.explicitAmount!;
      return makeCommand(
        0,
        trimmed,
        'inventory',
        pending.action,
        language,
        { ...pending.entities, quantity: qty, unit: nums.unit || pending.entities.unit },
        {
          spoken_response: `Confirm updating ${pending.entities.product_name || 'product'} by ${qty}?`,
        }
      );
    }

    // 4. Resolving "minus karo" ambiguity ("repayment" vs "correction")
    if (missing.includes('transaction_intent')) {
      if (/\b(repay|repayment|paid|payment|wapas|aa\s*gaya|cash|upi|first|option\s*1)\b/.test(lower)) {
        return makeCommand(
          0,
          trimmed,
          'customers',
          'CREATE_REPAYMENT',
          language,
          { ...pending.entities, payment_method: extractPaymentMethod(normalized) === 'upi' ? 'upi' : 'cash' },
          {
            spoken_response: `Record ₹${pending.entities.amount || ''} repayment from ${pending.entities.customer_name || 'customer'}?`,
          }
        );
      }
      if (/\b(correct|correction|mistake|galat|entry|edit|reverse|second|option\s*2)\b/.test(lower)) {
        const opt = pending.clarification_options.find((o) => o.actionOverride === 'UPDATE_TRANSACTION');
        return makeCommand(
          0,
          trimmed,
          'customers',
          'UPDATE_TRANSACTION',
          language,
          { ...pending.entities, ...(opt?.entitiesPatch || {}) },
          {
            spoken_response: `Correct ${pending.entities.customer_name || 'customer'}'s previous credit entry by -₹${pending.entities.amount || ''}?`,
          }
        );
      }
    }
  }

  // Conversational pronoun continuation when lastCustomerName is present in chat history
  if (
    conv.lastCustomerName &&
    /\b(his|her|him|their|them|uska|uski|uske|unka|unki|unke)\b/.test(lower)
  ) {
    const substituted = trimmed.replace(
      /\b(his|her|him|their|them|uska|uski|uske|unka|unki|unke)\b/gi,
      conv.lastCustomerName
    );
    return parseSingleClause(substituted, 0, { ...context, conversation: null });
  }

  // Handle reminder/clear follow-up without repeating name
  if (
    conv.lastCustomerId &&
    conv.lastCustomerName &&
    /\b(send\s+reminder|whatsapp\s+reminder|reminder\s+bhejo|clear\s+(?:udhaar|udhar|balance)|khatam\s+karo)\b/.test(lower) &&
    !resolveCustomerFromContext(normalized, context.customers, false).matchedCustomer
  ) {
    return parseSingleClause(`${conv.lastCustomerName} ${trimmed}`, 0, { ...context, conversation: null });
  }

  // Also avoid unused variable warnings if date extracted without period
  void date;
  return null;
}

/**
 * Main Local Hybrid NLU Entry Point (Layers 1, 2, 4). Works 100% deterministically with zero external API keys.
 */
export function parseTranscriptLocally(transcript: string, context: StoreNluContext): ParsedCommandBatch {
  const followUpCmd = resolveFollowUpWithConversation(transcript, context);
  if (followUpCmd) {
    return {
      raw_transcript: transcript,
      provider: 'local',
      fallback_reason: null,
      commands: [followUpCmd],
    };
  }

  const clauses = splitClauses(transcript);
  const commands = clauses.map((clause, idx) => parseSingleClause(clause, idx, context));
  return {
    raw_transcript: transcript,
    provider: 'local',
    fallback_reason: null,
    commands,
  };
}
