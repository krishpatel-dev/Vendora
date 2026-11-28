import { IntentAnalysisResult } from '@/types/assistant';
import { repository } from '@/lib/data/repository';
import { syncEngine } from '@/lib/offline/sync';
import { DEMO_BUSINESS_ID } from '@/lib/data/mockData';
import { PaymentMethod } from '@/types/database';

export interface ExecutionResult {
  success: boolean;
  message: string;
  data?: unknown;
  whatsappUrl?: string;
}

function notifyStoreDataUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('vendora:data-updated'));
  }
}

export async function executeConfirmedIntent(
  analysis: IntentAnalysisResult,
  language: 'en' | 'hi' | 'gu' = 'en'
): Promise<ExecutionResult> {
  const { intent, entities } = analysis;

  try {
    switch (intent) {
      case 'CHECK_SALES':
      case 'CHECK_EXPENSES':
      case 'CHECK_UDHAAR':
      case 'CHECK_STOCK':
      case 'GET_BUSINESS_INSIGHT':
      case 'GENERATE_REPORT': {
        const msg = analysis.confirmation_prompt[language] || analysis.confirmation_prompt.en;
        return {
          success: true,
          message: msg,
          data: entities
        };
      }

      case 'ADD_CREDIT': {
        const amount = entities.amount;
        if (!amount || amount <= 0) {
          return { success: false, message: 'Valid amount is required to record credit.' };
        }

        const customers = repository.getCustomers();
        let targetCustomer = customers.find(
          c => c.name.toLowerCase().includes((entities.customer_name || '').toLowerCase())
        );

        if (!targetCustomer) {
          // Create customer if not found
          targetCustomer = repository.addCustomer({
            business_id: DEMO_BUSINESS_ID,
            name: entities.customer_name || 'New Customer',
            phone: entities.customer_phone || '+91 98000 00000',
            notes: 'Created via voice command'
          });
        }

        const tx = repository.recordCustomerCredit(
          targetCustomer.id,
          amount,
          entities.notes || 'Voice recorded udhaar'
        );

        // Queue offline sync
        await syncEngine.queueOperation(DEMO_BUSINESS_ID, 'ADD_CREDIT', {
          customerId: targetCustomer.id,
          amount,
          notes: entities.notes
        });

        const updatedCustomer = repository.getCustomerById(targetCustomer.id);
        notifyStoreDataUpdated();

        return {
          success: true,
          message: language === 'hi'
            ? `${targetCustomer.name} के खाते में ₹${amount} उधार जोड़ा गया। नया बाकी: ₹${updatedCustomer?.balance || 0}`
            : language === 'gu'
            ? `${targetCustomer.name}ના ખાતામાં ₹${amount} ઉધાર નોંધાયું. નવું બાકી: ₹${updatedCustomer?.balance || 0}`
            : `Added ₹${amount} credit for ${targetCustomer.name}. New outstanding balance: ₹${updatedCustomer?.balance || 0}`,
          data: tx
        };
      }

      case 'RECORD_REPAYMENT': {
        const amount = entities.amount;
        if (!amount || amount <= 0) {
          return { success: false, message: 'Valid repayment amount is required.' };
        }

        const customers = repository.getCustomers();
        const targetCustomer = customers.find(
          c => c.name.toLowerCase().includes((entities.customer_name || '').toLowerCase())
        ) || customers[0];

        const tx = repository.recordCustomerRepayment(
          targetCustomer.id,
          amount,
          entities.payment_method === 'upi' ? 'upi' : 'cash',
          entities.notes || 'Voice recorded repayment'
        );

        await syncEngine.queueOperation(DEMO_BUSINESS_ID, 'RECORD_REPAYMENT', {
          customerId: targetCustomer.id,
          amount,
          paymentMethod: entities.payment_method
        });

        const updatedCustomer = repository.getCustomerById(targetCustomer.id);
        notifyStoreDataUpdated();

        return {
          success: true,
          message: language === 'hi'
            ? `${targetCustomer.name} से ₹${amount} भुगतान प्राप्त हुआ। नया बाकी: ₹${updatedCustomer?.balance || 0}`
            : language === 'gu'
            ? `${targetCustomer.name} તરફથી ₹${amount} મળ્યા. નવું બાકી: ₹${updatedCustomer?.balance || 0}`
            : `Recorded ₹${amount} repayment from ${targetCustomer.name}. Remaining balance: ₹${updatedCustomer?.balance || 0}`,
          data: tx
        };
      }

      case 'ADD_SALE': {
        const amount = entities.amount || 0;
        const products = repository.getProducts();
        const matchedProduct = entities.product_name
          ? products.find(p => p.name.toLowerCase().includes(entities.product_name!.toLowerCase()))
          : null;

        const sale = repository.recordSale(
          {
            business_id: DEMO_BUSINESS_ID,
            customer_id: null,
            customer_name: entities.customer_name || 'Walk-in Customer',
            total_amount: amount,
            payment_method: entities.payment_method || 'cash',
            payment_status: 'paid',
            notes: entities.notes || 'Recorded via Voice Assistant'
          },
          matchedProduct
            ? [
                {
                  product_id: matchedProduct.id,
                  product_name: matchedProduct.name,
                  quantity: entities.quantity || 1,
                  unit_price: matchedProduct.selling_price,
                  total_price: matchedProduct.selling_price * (entities.quantity || 1)
                }
              ]
            : [
                {
                  product_id: null,
                  product_name: entities.product_name || 'Counter Item',
                  quantity: entities.quantity || 1,
                  unit_price: amount,
                  total_price: amount
                }
              ]
        );

        await syncEngine.queueOperation(DEMO_BUSINESS_ID, 'ADD_SALE', { sale });
        notifyStoreDataUpdated();

        return {
          success: true,
          message: language === 'hi'
            ? `₹${amount} की बिक्री और बिल (${sale.invoice_number}) सफलतापूर्वक सुरक्षित किया गया।`
            : language === 'gu'
            ? `₹${amount} નું વેચાણ અને બિલ (${sale.invoice_number}) સફળતાપૂર્વક સાચવવામાં આવ્યું.`
            : `Sale bill ${sale.invoice_number} of ₹${amount} saved successfully.`,
          data: sale
        };
      }

      case 'ADD_EXPENSE': {
        const amount = entities.amount || 0;
        const expense = repository.recordExpense({
          business_id: DEMO_BUSINESS_ID,
          category: entities.category || 'Shop Maintenance',
          amount,
          payment_method: (entities.payment_method as PaymentMethod) || 'cash',
          description: entities.notes || 'Voice recorded expense',
          expense_date: new Date().toISOString().split('T')[0]
        });

        await syncEngine.queueOperation(DEMO_BUSINESS_ID, 'ADD_EXPENSE', { expense });
        notifyStoreDataUpdated();

        return {
          success: true,
          message: language === 'hi'
            ? `₹${amount} का खर्च (${expense.category}) सुरक्षित किया गया।`
            : language === 'gu'
            ? `₹${amount} નો kharch (${expense.category}) સાચવવામાં આવ્યો.`
            : `Recorded ₹${amount} expense under ${expense.category}.`,
          data: expense
        };
      }

      case 'UPDATE_INVENTORY': {
        const qty = entities.quantity || 0;
        const products = repository.getProducts();
        const product = products.find(
          p => p.name.toLowerCase().includes((entities.product_name || '').toLowerCase())
        ) || products[0];

        const updated = repository.updateStock(product.id, qty, 'Stock added via voice');
        notifyStoreDataUpdated();

        return {
          success: true,
          message: language === 'hi'
            ? `${product.name} में ${qty} सामान जोड़ा गया। अब कुल स्टॉक: ${updated?.current_stock} है।`
            : language === 'gu'
            ? `${product.name} માં ${qty} ઉમેરાયું. હવે કુલ સ્ટોક: ${updated?.current_stock} છે.`
            : `Added ${qty} units to ${product.name}. Current stock: ${updated?.current_stock}`,
          data: updated
        };
      }

      case 'SEND_PAYMENT_REMINDER': {
        const customers = repository.getCustomers();
        const targetCustomer = customers.find(
          c => c.name.toLowerCase().includes((entities.customer_name || '').toLowerCase())
        ) || customers[0];

        const result = repository.createWhatsAppReminder(targetCustomer.id);

        return {
          success: true,
          message: language === 'hi'
            ? `${targetCustomer.name} के लिए व्हाट्सएप रिमाइंडर तैयार है। लिंक खोलने के लिए नीचे क्लिक करें।`
            : language === 'gu'
            ? `${targetCustomer.name} માટે વોટ્સએપ રીમાઇન્ડર તૈયાર છે. લિંક ખોલવા માટે નીચે ક્લિક કરો.`
            : `WhatsApp reminder prepared for ${targetCustomer.name}. Click to send via WhatsApp.`,
          data: result.reminder,
          whatsappUrl: result.whatsappUrl
        };
      }

      default:
        return {
          success: true,
          message: analysis.confirmation_prompt[language] || analysis.confirmation_prompt.en || 'Operation acknowledged.'
        };
    }
  } catch (error: unknown) {
    console.error('Executor error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to execute transaction.'
    };
  }
}
