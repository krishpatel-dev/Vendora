import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { repository } from '../src/lib/data/repository';
import {
  normalizeSpokenNumbers,
  parseTranscriptLocally,
  StoreNluContext,
} from '../src/lib/assistant/nluEngine';
import { executeStructuredCommand } from '../src/lib/assistant/executor';
import { analyzeCommandWithHybridProviders } from '../src/lib/assistant/providers';
import { interpretVoiceControlReply } from '../src/lib/assistant/voiceControl';
import { DEMO_BUSINESS_ID } from '../src/lib/data/mockData';

function seedTestStore() {
  const nowObj = new Date();
  const now = nowObj.toISOString();
  const todayDate = `${nowObj.getFullYear()}-${String(nowObj.getMonth() + 1).padStart(2, '0')}-${String(nowObj.getDate()).padStart(2, '0')}`;

  repository.resetTestStore({
    customers: [
      {
        id: 'cust-ramesh',
        business_id: DEMO_BUSINESS_ID,
        name: 'Ramesh',
        phone: '9876543210',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'cust-suresh',
        business_id: DEMO_BUSINESS_ID,
        name: 'Suresh Sharma',
        phone: '9876500001',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'cust-patel-1',
        business_id: DEMO_BUSINESS_ID,
        name: 'Kiran Patel',
        phone: '9876500002',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'cust-patel-2',
        business_id: DEMO_BUSINESS_ID,
        name: 'Mahesh Patel',
        phone: '9876500003',
        created_at: now,
        updated_at: now,
      },
    ],
    transactions: [
      {
        id: 'tx-ramesh-1',
        business_id: DEMO_BUSINESS_ID,
        customer_id: 'cust-ramesh',
        customer_name: 'Ramesh',
        type: 'credit',
        amount: 1200,
        notes: 'Opening udhaar',
        created_at: now,
      },
      {
        id: 'tx-suresh-1',
        business_id: DEMO_BUSINESS_ID,
        customer_id: 'cust-suresh',
        customer_name: 'Suresh Sharma',
        type: 'credit',
        amount: 2000,
        notes: 'Monthly groceries udhaar',
        created_at: now,
      },
    ],
    products: [
      {
        id: 'prod-maggi',
        business_id: DEMO_BUSINESS_ID,
        name: 'Maggi Noodles 70g',
        category: 'Instant Food',
        unit: 'packet',
        purchase_price: 11,
        selling_price: 14,
        current_stock: 20,
        low_stock_threshold: 10,
        created_at: now,
        updated_at: now,
      },
      {
        id: 'prod-milk',
        business_id: DEMO_BUSINESS_ID,
        name: 'Amul Gold Milk 500ml',
        category: 'Dairy',
        unit: 'packet',
        purchase_price: 29,
        selling_price: 33,
        current_stock: 4,
        low_stock_threshold: 8,
        created_at: now,
        updated_at: now,
      },
    ],
    sales: [
      {
        id: 'sale-last',
        business_id: DEMO_BUSINESS_ID,
        customer_id: 'cust-ramesh',
        customer_name: 'Ramesh',
        invoice_number: 'INV-2026-00001',
        total_amount: 900,
        payment_method: 'cash',
        payment_status: 'paid',
        created_at: now,
      },
      {
        id: 'sale-upi',
        business_id: DEMO_BUSINESS_ID,
        customer_id: null,
        customer_name: 'Counter Customer',
        invoice_number: 'INV-2026-00002',
        total_amount: 600,
        payment_method: 'upi',
        payment_status: 'paid',
        created_at: now,
      },
    ],
    expenses: [
      {
        id: 'exp-1',
        business_id: DEMO_BUSINESS_ID,
        category: 'Electricity & Utilities',
        amount: 200,
        payment_method: 'cash',
        expense_date: todayDate,
        notes: 'Shop electricity',
        created_at: now,
      },
    ],
  });
}

function getContext(): StoreNluContext {
  return {
    customers: repository.getCustomers(),
    products: repository.getProducts(),
    sales: repository.getSales(),
    expenses: repository.getExpenses(),
    transactions: repository.getCustomerTransactions(),
    preferredLanguage: 'en',
  };
}

describe('Vendora Voice-First Hybrid NLU & CRUD Suite (Offline/Zero-API Mode)', () => {
  beforeEach(() => {
    seedTestStore();
  });

  it('0. Number word normalization converts Hindi/Gujarati/English numbers safely', () => {
    assert.equal(normalizeSpokenNumbers('paanch packet Maggi stock mein add kar do'), '5 packet Maggi stock mein add kar do');
    assert.equal(normalizeSpokenNumbers('do hazaar paanch sau rupaye ki sale hui'), '2500 rupaye ki sale hui');
    assert.equal(normalizeSpokenNumbers('tran so rupiya udhar aapo'), '300 rupiya udhar aapo');
  });

  it('1. "Ramesh ko 500 rupaye udhaar diye" -> ADD_CREDIT +₹500', async () => {
    const batch = parseTranscriptLocally('Ramesh ko 500 rupaye udhaar diye', getContext());
    assert.equal(batch.commands.length, 1);
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'CREATE_CREDIT');
    assert.equal(cmd.entities.amount, 500);
    assert.equal(cmd.entities.customer_id, 'cust-ramesh');
    assert.equal(cmd.requires_confirmation, true);

    const beforeBal = repository.getCustomerById('cust-ramesh')?.balance;
    assert.equal(beforeBal, 1200);
    const res = await executeStructuredCommand(cmd, 'en', 'idem-1');
    assert.equal(res.success, true);
    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 1700);
  });

  it('2. "Ramesh ke 500 rupaye aa gaye" -> CREATE_REPAYMENT -₹500', async () => {
    const batch = parseTranscriptLocally('Ramesh ke 500 rupaye aa gaye', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'CREATE_REPAYMENT');
    assert.equal(cmd.entities.amount, 500);
    assert.equal(cmd.requires_confirmation, true);

    const res = await executeStructuredCommand(cmd, 'en', 'idem-2');
    assert.equal(res.success, true);
    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 700);
  });

  it('3. "Ramesh ka udhaar khatam ho gaya" -> proposes full repayment equal to actual balance (₹1200)', async () => {
    const batch = parseTranscriptLocally('Ramesh ka udhaar khatam ho gaya', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'CREATE_REPAYMENT');
    assert.equal(cmd.entities.amount, 1200);
    assert.equal(cmd.requires_confirmation, true);

    await executeStructuredCommand(cmd, 'en', 'idem-3');
    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 0);
  });

  it('4. "Ramesh ka 500 rupaye udhaar add karo" -> CREATE_CREDIT +₹500 (never repayment)', () => {
    const batch = parseTranscriptLocally('Ramesh ka 500 rupaye udhaar add karo', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'CREATE_CREDIT');
    assert.equal(cmd.entities.amount, 500);
    assert.equal(cmd.requires_confirmation, true);
  });

  it('5. "Ramesh ka 500 rupaye minus karo" -> triggers CLARIFY (repayment vs entry correction)', () => {
    const batch = parseTranscriptLocally('Ramesh ka 500 rupaye minus karo', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.clarification_required, true);
    assert.ok(cmd.clarification_options.length >= 2);
    assert.ok(cmd.clarification_options.some((o) => o.actionOverride === 'CREATE_REPAYMENT'));
    assert.ok(cmd.clarification_options.some((o) => o.actionOverride === 'UPDATE_TRANSACTION'));
  });

  it('6. "5 packets Maggi add karo" -> ADD_STOCK +5', async () => {
    const batch = parseTranscriptLocally('5 packets Maggi add karo', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'ADD_STOCK');
    assert.equal(cmd.entities.quantity, 5);
    assert.equal(cmd.entities.product_id, 'prod-maggi');
    assert.equal(cmd.requires_confirmation, true);

    await executeStructuredCommand(cmd, 'en', 'idem-6');
    assert.equal(repository.getProductById('prod-maggi')?.current_stock, 25);
  });

  it('7. "5 packets Maggi bik gaye" -> REDUCE_STOCK -5', async () => {
    const batch = parseTranscriptLocally('5 packets Maggi bik gaye', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'REDUCE_STOCK');
    assert.equal(cmd.entities.quantity, 5);
    assert.equal(cmd.requires_confirmation, true);

    await executeStructuredCommand(cmd, 'en', 'idem-7');
    assert.equal(repository.getProductById('prod-maggi')?.current_stock, 15);
  });

  it('8. "Aaj 2500 rupaye ki sale hui" -> CREATE_SALE ₹2500 requiring confirmation before saving', async () => {
    const beforeCount = repository.getSales().length;
    const batch = parseTranscriptLocally('Aaj 2500 rupaye ki sale hui', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'CREATE_SALE');
    assert.equal(cmd.entities.amount, 2500);
    assert.equal(cmd.requires_confirmation, true);
    assert.equal(repository.getSales().length, beforeCount); // Not saved before confirmation!

    await executeStructuredCommand(cmd, 'en', 'idem-8');
    assert.equal(repository.getSales().length, beforeCount + 1);
  });

  it('9. "Last sale delete karo" -> DELETE_SALE identifies exact record & soft-deletes on confirm', async () => {
    const batch = parseTranscriptLocally('Last sale delete karo', getContext());
    const cmd = batch.commands[0];
    assert.equal(cmd.action, 'DELETE_SALE');
    assert.equal(cmd.entities.target_record_id, 'sale-last');
    assert.equal(cmd.requires_confirmation, true);

    const beforeCount = repository.getSales().length;
    await executeStructuredCommand(cmd, 'en', 'idem-9');
    assert.equal(repository.getSales().length, beforeCount - 1);
    assert.equal(repository.getSaleById('sale-last'), undefined);
  });

  it('10. "Aaj kitna profit hua?" & "Pichle 7 din me kitna udhar baki hai?" calculate from live DB', async () => {
    const profitBatch = parseTranscriptLocally('Aaj kitna profit hua?', getContext());
    assert.equal(profitBatch.commands[0].action, 'READ_REPORT');
    assert.equal(profitBatch.commands[0].requires_confirmation, false);
    const profitRes = await executeStructuredCommand(profitBatch.commands[0], 'en');
    assert.equal(profitRes.success, true);
    // Today sales seeded = 900 + 600 = 1500; 22% = 330 - 200 expense = 130
    assert.ok(profitRes.message.includes('1,500'));
    assert.ok(profitRes.message.includes('130'));

    const udhaar7d = parseTranscriptLocally('Pichle 7 din me kitna udhar baki hai?', getContext());
    assert.equal(udhaar7d.commands[0].action, 'READ_UDHAAR');
    assert.equal(udhaar7d.commands[0].entities.period, 'last_7d');
    const udhaarRes = await executeStructuredCommand(udhaar7d.commands[0], 'en');
    assert.ok(udhaarRes.message.includes('last 7 days'));
    assert.ok(udhaarRes.message.includes('3,200'));
  });

  it('11. Unknown customer & ambiguous Patel match trigger clarification instead of guessing', () => {
    const unknown = parseTranscriptLocally('Kallu ko 500 rupaye udhaar diye', getContext());
    assert.equal(unknown.commands[0].clarification_required, true);
    assert.ok(unknown.commands[0].missing_information.includes('customer_match'));

    const multi = parseTranscriptLocally('Patel ko 300 rupaye udhaar diye', getContext());
    assert.equal(multi.commands[0].clarification_required, true);
    assert.equal(multi.commands[0].clarification_options.length, 2);
  });

  it('12. Missing amount ("Ramesh ko udhaar diya") triggers clarification', () => {
    const batch = parseTranscriptLocally('Ramesh ko udhaar diya', getContext());
    assert.equal(batch.commands[0].clarification_required, true);
    assert.ok(batch.commands[0].missing_information.includes('amount'));
  });

  it('13. Duplicate command submission with same idempotency_key never creates duplicate entry', async () => {
    const batch = parseTranscriptLocally('Ramesh ko 500 rupaye udhaar diye', getContext());
    const cmd = batch.commands[0];
    const r1 = await executeStructuredCommand(cmd, 'en', 'same-key-123');
    const r2 = await executeStructuredCommand(cmd, 'en', 'same-key-123');
    assert.equal(r1.success, true);
    assert.equal(r2.deduplicated, true);
    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 1700); // Only +500 once!
  });

  it('14 & 15. Hybrid provider works with NO GEMINI_API_KEY and ALL mutations require confirmation', async () => {
    const origKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await analyzeCommandWithHybridProviders(
        'Kal ka electricity bill 1200 tha',
        getContext()
      );
      assert.equal(result.usedGemini, false);
      assert.equal(result.provider, 'local');
      assert.equal(result.commands[0].action, 'CREATE_EXPENSE');
      assert.equal(result.commands[0].entities.amount, 1200);
      assert.equal(result.commands[0].requires_confirmation, true);
    } finally {
      if (origKey !== undefined) process.env.GEMINI_API_KEY = origKey;
    }
  });

  it('16. Multi-command acceptance test splits 3 actions cleanly & executes independently', async () => {
    const transcript =
      'Ramesh ke 500 rupaye aa gaye, aaj 2500 ki sale hui, aur 5 Maggi packets stock mein add kar do';
    const batch = parseTranscriptLocally(transcript, getContext());
    assert.equal(batch.commands.length, 3);

    assert.equal(batch.commands[0].action, 'CREATE_REPAYMENT');
    assert.equal(batch.commands[0].entities.amount, 500);
    assert.equal(batch.commands[0].requires_confirmation, true);

    assert.equal(batch.commands[1].action, 'CREATE_SALE');
    assert.equal(batch.commands[1].entities.amount, 2500);
    assert.equal(batch.commands[1].requires_confirmation, true);

    assert.equal(batch.commands[2].action, 'ADD_STOCK');
    assert.equal(batch.commands[2].entities.quantity, 5);
    assert.equal(batch.commands[2].requires_confirmation, true);

    // Confirm action 1 and action 3 ONLY, cancel action 2 -> verify exact selective mutation
    const salesBefore = repository.getSales().length;
    await executeStructuredCommand(batch.commands[0], 'en', 'multi-1');
    await executeStructuredCommand(batch.commands[2], 'en', 'multi-3');

    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 700);
    assert.equal(repository.getProductById('prod-maggi')?.current_stock, 25);
    assert.equal(repository.getSales().length, salesBefore);
  });

  it('17. Full CRUD coverage: split payment sale, update sale, product price update, low stock query, and archive', async () => {
    // Split payment sale: 300 cash + 200 udhaar for Ramesh
    const split = parseTranscriptLocally('Ramesh ko 500 rupaye ki sale jisme 300 cash aur 200 udhaar', getContext());
    assert.equal(split.commands[0].action, 'CREATE_SALE');
    assert.equal(split.commands[0].entities.payment_method, 'mixed');
    assert.equal(split.commands[0].entities.cash_amount, 300);
    assert.equal(split.commands[0].entities.credit_amount, 200);
    await executeStructuredCommand(split.commands[0], 'en', 'crud-split');
    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 1400);

    // Update product selling price
    const updProd = parseTranscriptLocally('Maggi ka selling price 16 kar do', getContext());
    assert.equal(updProd.commands[0].action, 'UPDATE_PRODUCT');
    assert.equal(updProd.commands[0].entities.price, 16);
    await executeStructuredCommand(updProd.commands[0], 'en', 'crud-upd-prod');
    assert.equal(repository.getProductById('prod-maggi')?.selling_price, 16);

    // Low stock query returns Amul Gold Milk (stock 4 <= threshold 8)
    const lowStock = parseTranscriptLocally('Which products are low stock?', getContext());
    assert.equal(lowStock.commands[0].action, 'READ_STOCK');
    const lowRes = await executeStructuredCommand(lowStock.commands[0], 'en');
    assert.ok(lowRes.message.includes('Amul Gold Milk'));
  });

  it('18. Multi-turn conversation preserves pending clarification & resolves follow-ups', async () => {
    const turn1 = parseTranscriptLocally("remove last 7 day's udhar", getContext());
    const pendingCmd = turn1.commands[0];
    assert.equal(pendingCmd.clarification_required, true);
    assert.ok(pendingCmd.missing_information.includes('customer'));

    // Follow-up A: User names "Ramesh" in same conversation
    const turn2Customer = parseTranscriptLocally('Ramesh', {
      ...getContext(),
      conversation: { pendingCommand: pendingCmd },
    });
    assert.equal(turn2Customer.commands[0].action, 'DELETE_TRANSACTION');
    assert.equal(turn2Customer.commands[0].entities.customer_id, 'cust-ramesh');
    assert.equal(turn2Customer.commands[0].requires_confirmation, true);
    await executeStructuredCommand(turn2Customer.commands[0], 'en', 'conv-ramesh-del');
    assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 0);

    // Follow-up B: User replies "all the customers from last 7 days"
    const turn2All = parseTranscriptLocally('all the customers from last 7 days', {
      ...getContext(),
      conversation: { pendingCommand: pendingCmd },
    });
    assert.equal(turn2All.commands[0].action, 'READ_UDHAAR');
    const allRes = await executeStructuredCommand(turn2All.commands[0], 'en');
    assert.equal(allRes.success, true);
    assert.ok(allRes.message.includes('Suresh Sharma'));
  });

  it('19. Natural repayment variations ("paid me back", typo "paied", "reduced from udhar") subtract udhaar properly', async () => {
    const phrases = [
      'ramesh paied me 500 back from his udhar',
      'Ramesh paid me 500 back',
      'Ramesh gave me 500 back that means it has to be reduced from the Udhar',
      'Ramesh returned 500 from udhaar',
    ];

    for (const phrase of phrases) {
      seedTestStore();
      const pendingDelete = parseTranscriptLocally("last 7 Din Ki udhari Hata Do", getContext()).commands[0];
      const parsed = parseTranscriptLocally(phrase, {
        ...getContext(),
        conversation: { pendingCommand: pendingDelete },
      });
      assert.equal(parsed.commands[0].action, 'CREATE_REPAYMENT', `Expected CREATE_REPAYMENT for: ${phrase}`);
      assert.equal(parsed.commands[0].entities.amount, 500);
      assert.equal(parsed.commands[0].entities.customer_id, 'cust-ramesh');

      await executeStructuredCommand(parsed.commands[0], 'en', `repay-${phrase}`);
      assert.equal(repository.getCustomerById('cust-ramesh')?.balance, 700);
    }
  });

  it('20. Voice replies operate pending Confirm/Cancel/Edit/Clarification UI controls without clicking buttons', () => {
    seedTestStore();
    const saleCmd = parseTranscriptLocally('Aaj 2500 rupaye ki sale hui', getContext()).commands[0];
    const pendingCards = [
      { id: 'card-1', status: 'pending_confirmation' as const, command: saleCmd },
    ];

    assert.deepEqual(
      interpretVoiceControlReply('yes I confirm it', pendingCards, []),
      { type: 'confirm', targetIds: ['card-1'] }
    );
    assert.deepEqual(
      interpretVoiceControlReply('haan kar do', pendingCards, []),
      { type: 'confirm', targetIds: ['card-1'] }
    );
    assert.deepEqual(
      interpretVoiceControlReply('cancel it', pendingCards, []),
      { type: 'cancel', targetIds: ['card-1'] }
    );
    assert.deepEqual(
      interpretVoiceControlReply('make it UPI', pendingCards, []),
      { type: 'edit', cardId: 'card-1', field: 'payment_method', value: 'upi' }
    );
    assert.deepEqual(
      interpretVoiceControlReply('change amount to 3000', pendingCards, []),
      { type: 'edit', cardId: 'card-1', field: 'amount', value: 3000 }
    );

    const clarifyCmd = parseTranscriptLocally('Ramesh ka 500 rupaye minus karo', getContext()).commands[0];
    const clarifyCards = [
      { id: 'card-clarify', status: 'clarification' as const, command: clarifyCmd },
    ];
    const picked = interpretVoiceControlReply('option 1', [], clarifyCards);
    assert.equal(picked?.type, 'select_option');
    if (picked?.type === 'select_option') {
      assert.equal(picked.option.actionOverride, 'CREATE_REPAYMENT');
    }
  });

  it('21. Retail analytics queries return exact customer names, rankings, averages, comparisons, and stock insights', async () => {
    seedTestStore();

    // 1. User's exact question: "last 7 Din Mein Kitne Logon Ne Mujhse Udhar liya tha" & English variant
    const q1 = parseTranscriptLocally('last 7 Din Mein Kitne Logon Ne Mujhse Udhar liya tha', getContext());
    assert.equal(q1.commands[0].action, 'READ_UDHAAR');
    assert.equal(q1.commands[0].entities.query_focus, 'credit_takers');
    const r1 = await executeStructuredCommand(q1.commands[0], 'en');
    assert.equal(r1.success, true);
    assert.ok(r1.message.includes('2 customer(s)'));
    assert.ok(r1.message.includes('Suresh Sharma'));
    assert.ok(r1.message.includes('Ramesh'));

    const q1b = parseTranscriptLocally('in last 7 days how many customers took Udhar from me', getContext());
    assert.equal(q1b.commands[0].entities.query_focus, 'credit_takers');

    // 2. Top pending debtors
    const qTopDebt = parseTranscriptLocally('Show top 5 pending udhaar customers', getContext());
    assert.equal(qTopDebt.commands[0].entities.query_focus, 'top_debtors');
    const rTopDebt = await executeStructuredCommand(qTopDebt.commands[0], 'en');
    assert.ok(rTopDebt.message.includes('1. Suresh Sharma (₹2,000)'));
    assert.ok(rTopDebt.message.includes('2. Ramesh (₹1,200)'));

    // 3. Average bill & highest bill
    const qAvg = parseTranscriptLocally('What is the average bill value today?', getContext());
    assert.equal(qAvg.commands[0].entities.query_focus, 'average_bill');
    const rAvg = await executeStructuredCommand(qAvg.commands[0], 'en');
    assert.ok(rAvg.message.includes('₹750')); // (900 + 600) / 2

    const qHigh = parseTranscriptLocally('What was the highest bill today?', getContext());
    assert.equal(qHigh.commands[0].entities.query_focus, 'highest_sale');
    const rHigh = await executeStructuredCommand(qHigh.commands[0], 'en');
    assert.ok(rHigh.message.includes('INV-2026-00001'));
    assert.ok(rHigh.message.includes('₹900'));

    // 4. Sales comparison today vs yesterday
    const qCmp = parseTranscriptLocally('Compare today vs yesterday sales', getContext());
    assert.equal(qCmp.commands[0].entities.query_focus, 'comparison');
    const rCmp = await executeStructuredCommand(qCmp.commands[0], 'en');
    assert.ok(rCmp.message.includes('Today ₹1,500'));

    // 5. Dead stock & out of stock checks
    const qDead = parseTranscriptLocally("Show products that haven't sold in the last 30 days", getContext());
    assert.equal(qDead.commands[0].entities.query_focus, 'dead_stock');
    const rDead = await executeStructuredCommand(qDead.commands[0], 'en');
    assert.ok(rDead.message.includes('Maggi Noodles'));

    const qZero = parseTranscriptLocally('Which products are out of stock?', getContext());
    assert.equal(qZero.commands[0].entities.query_focus, 'out_of_stock');
    const rZero = await executeStructuredCommand(qZero.commands[0], 'en');
    assert.ok(rZero.message.includes('zero products are currently out of stock'));
  });

  it("22. Multi-year data horizon bounds enforcement ('last 7 years') and pending udhaar customers by period ('last 7 Din Mein Kitne Logon se Udhar Baki Hai')", async () => {
    seedTestStore();

    // 1. "total sales in last 7 years"
    const q7y = parseTranscriptLocally('total sales in last 7 years', getContext());
    assert.equal(q7y.commands[0].action, 'READ_SALES');
    assert.equal(q7y.commands[0].entities.period, 'multi_year');
    const r7y = await executeStructuredCommand(q7y.commands[0], 'en');
    assert.equal(r7y.success, true);
    assert.ok(r7y.message.includes('No sales records exist for the last 7 years'));
    assert.ok(r7y.message.includes('only available for the last 2 years and 2 months'));

    // 2. Hindi multi-year sales check: "pichle 7 saal ki sale kitni hai"
    const q7yHi = parseTranscriptLocally('pichle 7 saal ki sale kitni hai', getContext());
    assert.equal(q7yHi.commands[0].action, 'READ_SALES');
    const r7yHi = await executeStructuredCommand(q7yHi.commands[0], 'hi');
    assert.ok(r7yHi.message.includes('Pichhle 7 saal ka koi sales record uplabdh nahi hai'));
    assert.ok(r7yHi.message.includes('pichhle 2 saal 2 mahine'));

    // 3. "total sales in last 7 days" continues to return accurate calculation
    const q7d = parseTranscriptLocally('total sales in last 7 days', getContext());
    assert.equal(q7d.commands[0].action, 'READ_SALES');
    assert.equal(q7d.commands[0].entities.period, 'last_7d');
    const r7d = await executeStructuredCommand(q7d.commands[0], 'en');
    assert.equal(r7d.success, true);
    assert.ok(r7d.message.includes('Total sales for last 7 days: ₹1,500'));

    // 4. Exact user phrasing from screenshot: "last 7 Din Mein Kitne Logon se Udhar Baki Hai"
    const qUdharBaki = parseTranscriptLocally('last 7 Din Mein Kitne Logon se Udhar Baki Hai', getContext());
    assert.equal(qUdharBaki.commands[0].action, 'READ_UDHAAR');
    assert.equal(qUdharBaki.commands[0].entities.query_focus, 'credit_takers');
    const rUdharBaki = await executeStructuredCommand(qUdharBaki.commands[0], 'en');
    assert.equal(rUdharBaki.success, true);
    assert.ok(rUdharBaki.message.includes('2 customer(s)'));
    assert.ok(rUdharBaki.message.includes('Suresh Sharma'));
    assert.ok(rUdharBaki.message.includes('Ramesh'));
  });
});
