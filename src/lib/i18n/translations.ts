import { Language } from '@/types/database';

export const translations = {
  en: {
    appTitle: 'Vendora',
    tagline: 'Your Business, Smarter Every Day.',
    nav: {
      dashboard: 'Dashboard',
      assistant: 'AI Voice Assistant',
      sales: 'Sales',
      expenses: 'Expenses',
      customers: 'Customers & Udhaar',
      inventory: 'Inventory',
      invoices: 'Invoice OCR',
      insights: 'Business Insights',
      reports: 'Daily Closing Report',
      settings: 'Settings'
    },
    common: {
      search: 'Search...',
      add: 'Add',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      confirm: 'Confirm',
      status: 'Status',
      actions: 'Actions',
      date: 'Date',
      amount: 'Amount',
      total: 'Total',
      balance: 'Balance',
      offline: 'Offline Mode',
      online: 'Online',
      synced: 'All changes synced',
      pendingSync: 'changes pending sync',
      demoMode: 'Demo Mode Active',
      demoNotice: 'Realistic Kirana store demo data is active. Any changes are stored safely in local memory.',
      loading: 'Loading...'
    },
    dashboard: {
      title: 'Business Overview',
      subtitle: 'Real-time performance of Shree Ganesh General Store',
      todaySales: "Today's Sales",
      todayExpenses: "Today's Expenses",
      estimatedProfit: 'Estimated Gross Profit',
      outstandingUdhaar: 'Total Outstanding Udhaar',
      inventoryValue: 'Stock Valuation',
      lowStockAlerts: 'Low Stock Alerts',
      recentSales: 'Recent Transactions',
      quickActions: 'Quick Voice Actions',
      salesTrend: 'Sales & Expense Trends (Last 7 Days)',
      udhaarDistribution: 'Customer Udhaar Distribution'
    },
    assistant: {
      title: 'Vendora Voice Assistant',
      listening: 'Listening to your command...',
      tapToSpeak: 'Tap microphone to speak',
      processing: 'Vendora is understanding your command...',
      confirmTitle: 'Action Confirmation',
      saySomethingLike: 'Try saying naturally in Hindi, English, or Gujarati:',
      example1: '"Ramesh ko 500 rupaye udhaar diye"',
      example2: '"Aaj 2500 rupaye ki sale hui"',
      example3: '"Mera kitna stock bacha hai?"',
      example4: '"5 packets Maggi stock add karo"',
      example5: '"Suresh ne 400 rupaye wapas diye"',
      example6: '"Aaj ka total profit batao"'
    },
    customers: {
      title: 'Customers & Udhaar Khata',
      subtitle: 'Track customer balances, credit, and send WhatsApp reminders',
      addCustomer: 'Add New Customer',
      sendWhatsApp: 'WhatsApp Reminder',
      recordCredit: '+ Give Udhaar (Credit)',
      recordRepayment: '✓ Receive Payment',
      outstanding: 'Pending Balance',
      totalGiven: 'Total Credit',
      totalRecovered: 'Total Repaid',
      ledgerHistory: 'Transaction History'
    },
    inventory: {
      title: 'Inventory & Stock Management',
      subtitle: 'Track products, stock quantities, and low-inventory warnings',
      addProduct: 'Add New Product',
      stockLeft: 'Stock Remaining',
      lowStockBadge: 'Low Stock Warning',
      inStock: 'In Stock',
      purchasePrice: 'Cost Price',
      sellingPrice: 'Selling Price'
    },
    sales: {
      title: 'Sales & Invoicing',
      subtitle: 'Record counter sales, generate bills, and view revenue breakdown',
      newSale: 'New Sale Bill',
      invoiceNumber: 'Invoice #',
      customer: 'Customer',
      paymentMethod: 'Payment Mode',
      items: 'Items'
    },
    expenses: {
      title: 'Business Expenses',
      subtitle: 'Track operational costs, rent, utilities, and vendor payouts',
      addExpense: 'Record Expense',
      category: 'Category',
      description: 'Description'
    },
    invoices: {
      title: 'Smart Invoice & Receipt OCR',
      subtitle: 'Upload photo of vendor bills or receipts to auto-extract line items',
      dropzoneTitle: 'Drag & drop invoice image or click to capture',
      supportedFormats: 'Supports JPG, PNG, WebP up to 10MB',
      extracting: 'Analyzing invoice image with AI vision...',
      reviewHeader: 'Extracted Invoice Details (Please verify before saving)'
    },
    reports: {
      title: 'Daily Closing Business Report',
      subtitle: 'Complete evening tally: Cash, UPI, Udhaar recovery & Stock changes',
      generateToday: 'Generate Today Closing Report',
      printReport: 'Print / Save Report',
      tallySummary: 'Financial Tally Summary'
    }
  },
  hi: {
    appTitle: 'Vendora',
    tagline: 'आपका व्यापार, हर दिन और भी स्मार्ट।',
    nav: {
      dashboard: 'डैशबोर्ड',
      assistant: 'AI वॉयस सहायक',
      sales: 'बिक्री (Sales)',
      expenses: 'खर्चे (Expenses)',
      customers: 'ग्राहक और उधार (Khata)',
      inventory: 'स्टॉक (Inventory)',
      invoices: 'बिल OCR स्कैनर',
      insights: 'व्यापार सलाह (Insights)',
      reports: 'दैनिक क्लोजिंग रिपोर्ट',
      settings: 'सेटिंग्स'
    },
    common: {
      search: 'खोजें...',
      add: 'जोड़ें',
      save: 'सुरक्षित करें',
      cancel: 'रद्द करें',
      delete: 'हटाएं',
      confirm: 'पुष्टि करें',
      status: 'स्थिति',
      actions: 'कार्रवाई',
      date: 'तारीख',
      amount: 'रकम',
      total: 'कुल',
      balance: 'बाकी (उधार)',
      offline: 'ऑफ़लाइन मोड',
      online: 'ऑनलाइन',
      synced: 'सभी बदलाव सिंक हो चुके हैं',
      pendingSync: 'बदलाव सिंक होना बाकी',
      demoMode: 'डेमो मोड सक्रिय',
      demoNotice: 'किराना स्टोर का वास्तविक डेमो डेटा सक्रिय है। सभी बदलाव सुरक्षित हैं।',
      loading: 'लोड हो रहा है...'
    },
    dashboard: {
      title: 'व्यापार का सारांश',
      subtitle: 'श्री गणेश जनरल स्टोर का ताज़ा विवरण',
      todaySales: 'आज की कुल बिक्री',
      todayExpenses: 'आज के खर्चे',
      estimatedProfit: 'अनुमानित मुनाफा',
      outstandingUdhaar: 'कुल बाकी उधार',
      inventoryValue: 'स्टॉक की कीमत',
      lowStockAlerts: 'कम स्टॉक वाले सामान',
      recentSales: 'हाल की बिक्री',
      quickActions: 'वॉयस बोलकर करें',
      salesTrend: 'पिछले 7 दिनों की बिक्री और खर्चे',
      udhaarDistribution: 'ग्राहकों का उधार विवरण'
    },
    assistant: {
      title: 'Vendora AI वॉयस पार्टनर',
      listening: 'आपकी आवाज़ सुन रहे हैं...',
      tapToSpeak: 'बोलने के लिए माइक दबाएं',
      processing: 'Vendora आपकी बात समझ रहा है...',
      confirmTitle: 'लेन-देन की पुष्टि',
      saySomethingLike: 'हिंदी, हिंग्लिश या गुजराती में स्वाभाविक रूप से बोलें:',
      example1: '"रमेश को 500 रुपये उधार दिए"',
      example2: '"आज 2500 रुपये की सेल हुई"',
      example3: '"मेरा कितना स्टॉक बचा है?"',
      example4: '"5 पैकेट मैगी स्टॉक जोड़ो"',
      example5: '"सुरेश ने 400 रुपये वापस दिए"',
      example6: '"आज का कुल मुनाफा बताओ"'
    },
    customers: {
      title: 'ग्राहक और उधार खाता',
      subtitle: 'उधार का हिसाब रखें और ग्राहकों को व्हाट्सएप पर तकादा भेजें',
      addCustomer: 'नया ग्राहक जोड़ें',
      sendWhatsApp: 'व्हाट्सएप तकादा भेजें',
      recordCredit: '+ उधार दें (Credit)',
      recordRepayment: '✓ भुगतान प्राप्त करें',
      outstanding: 'बाकी रकम',
      totalGiven: 'कुल दिया उधार',
      totalRecovered: 'कुल प्राप्त रकम',
      ledgerHistory: 'खाता विवरण (लेजर)'
    },
    inventory: {
      title: 'स्टॉक और सामान प्रबंधन',
      subtitle: 'दुकान के सामान की मात्रा और खत्म होने की चेतावनी',
      addProduct: 'नया सामान जोड़ें',
      stockLeft: 'उपलब्ध स्टॉक',
      lowStockBadge: 'स्टॉक कम है!',
      inStock: 'उपलब्ध',
      purchasePrice: 'खरीद मूल्य',
      sellingPrice: 'बिक्री मूल्य'
    },
    sales: {
      title: 'बिक्री और बिलिंग',
      subtitle: 'दुकान की बिक्री दर्ज करें और बिल बनाएं',
      newSale: 'नया बिल बनाएं',
      invoiceNumber: 'बिल नं.',
      customer: 'ग्राहक',
      paymentMethod: 'भुगतान का तरीका',
      items: 'सामान'
    },
    expenses: {
      title: 'दुकान के खर्चे',
      subtitle: 'दुकान का किराया, बिजली, टेम्पो भाड़ा और अन्य खर्चे',
      addExpense: 'खर्चा दर्ज करें',
      category: 'श्रेणी',
      description: 'विवरण'
    },
    invoices: {
      title: 'स्मार्ट बिल और रसीद स्कैनर',
      subtitle: 'होलसेलर के बिल का फोटो खींचकर सीधे सामान दर्ज करें',
      dropzoneTitle: 'बिल का फोटो अपलोड करें या कैमरा से लें',
      supportedFormats: 'JPG, PNG, WebP (अधिकतम 10MB)',
      extracting: 'AI बिल को स्कैन कर रहा है...',
      reviewHeader: 'निकाला गया विवरण (सहेजने से पहले जांच लें)'
    },
    reports: {
      title: 'दैनिक क्लोजिंग रिपोर्ट',
      subtitle: 'शाम का पूरा हिसाब: नकद, UPI, उधार वसूली और स्टॉक',
      generateToday: 'आज की क्लोजिंग रिपोर्ट तैयार करें',
      printReport: 'प्रिंट / सुरक्षित करें',
      tallySummary: 'आज का वित्तीय हिसाब'
    }
  },
  gu: {
    appTitle: 'Vendora',
    tagline: 'તમારો વેપાર, દરરોજ વધુ સ્માર્ટ.',
    nav: {
      dashboard: 'ડેશબોર્ડ',
      assistant: 'AI વૉઇસ સહાયક',
      sales: 'વેચાણ (Sales)',
      expenses: 'ખર્ચા (Expenses)',
      customers: 'ગ્રાહકો અને ઉધાર (ખાતાવહી)',
      inventory: 'સ્ટોક (Inventory)',
      invoices: 'બિલ OCR સ્કેનર',
      insights: 'વેપાર સલાહ (Insights)',
      reports: 'દૈનિક ક્લોઝિંગ રિપોર્ટ',
      settings: 'સેટિંગ્સ'
    },
    common: {
      search: 'શોધો...',
      add: 'ઉમેરો',
      save: 'સાચવો',
      cancel: 'રદ કરો',
      delete: 'કાઢી નાખો',
      confirm: 'પુષ્ટિ કરો',
      status: 'સ્થિતિ',
      actions: 'ક્રિયાઓ',
      date: 'તારીખ',
      amount: 'રકમ',
      total: 'કુલ',
      balance: 'બાકી (ઉધાર)',
      offline: 'ઑફલાઇન મોડ',
      online: 'ઓનલાઇન',
      synced: 'બધા ફેરફારો સિંક થઈ ગયા છે',
      pendingSync: 'ફેરફારો સિંક થવાના બાકી',
      demoMode: 'ડેમો મોડ ચાલુ છે',
      demoNotice: 'વાસ્તવિક કરિયાણા સ્ટોરનો ડેમો ડેટા સક્રિય છે. બધા ફેરફારો સુરક્ષિત છે.',
      loading: 'લોડ થઈ રહ્યું છે...'
    },
    dashboard: {
      title: 'વેપારની ઝાંખી',
      subtitle: 'શ્રી ગણેશ જનરલ સ્ટોરનું લાઇવ વિવરણ',
      todaySales: 'આજનું કુલ વેચાણ',
      todayExpenses: 'આજના ખર્ચા',
      estimatedProfit: 'અંદાજિત નફો',
      outstandingUdhaar: 'કુલ બાકી ઉધાર',
      inventoryValue: 'સ્ટોકની કિંમત',
      lowStockAlerts: 'ઓછા સ્ટોકની ચેતવણી',
      recentSales: 'તાજેતરના વેચાણ',
      quickActions: 'વૉઇસ કમાન્ડ્સ',
      salesTrend: 'છેલ્લા 7 દિવસનું વેચાણ અને ખર્ચ',
      udhaarDistribution: 'ગ્રાહકોનું ઉધાર વિતરણ'
    },
    assistant: {
      title: 'Vendora AI વૉઇસ પાર્ટનર',
      listening: 'તમારો અવાજ સાંભળી રહ્યા છીએ...',
      tapToSpeak: 'બોલવા માટે માઇક દબાવો',
      processing: 'Vendora તમારી વાત સમજી રહ્યું છે...',
      confirmTitle: 'વ્યવહારની પુષ્ટિ',
      saySomethingLike: 'ગુજરાતી, હિન્દી અથવા અંગ્રેજીમાં બોલો:',
      example1: '"રમેશને 500 રૂપિયા ઉધાર આપ્યા"',
      example2: '"આજે 2500 રૂપિયાનું વેચાણ થયું"',
      example3: '"મારો કેટલો સ્ટોક બાકી છે?"',
      example4: '"5 પેકેટ મેગી સ્ટોક ઉમેરો"',
      example5: '"સુરેશે 400 રૂપિયા પાછા આપ્યા"',
      example6: '"આજનો કુલ નફો જણાવો"'
    },
    customers: {
      title: 'ગ્રાહકો અને ઉધાર ખાતાવહી',
      subtitle: 'ઉધારનો હિસાબ રાખો અને વોટ્સએપ પર ઉઘરાણી મોકલો',
      addCustomer: 'નવા ગ્રાહક ઉમેરો',
      sendWhatsApp: 'વોટ્સએપ રીમાઇન્ડર',
      recordCredit: '+ ઉધાર આપો (Credit)',
      recordRepayment: '✓ નાણાં પ્રાપ્ત થયા',
      outstanding: 'બાકી રકમ',
      totalGiven: 'કુલ આપેલ ઉધાર',
      totalRecovered: 'કુલ મળેલ રકમ',
      ledgerHistory: 'ખાતાવહી વ્યવહારો'
    },
    inventory: {
      title: 'સ્ટોક વ્યવસ્થાપન',
      subtitle: 'દુકાનની વસ્તુઓ અને ખાલી થતા સ્ટોકની ચેતવણી',
      addProduct: 'નવો માલ ઉમેરો',
      stockLeft: 'હાજર સ્ટોક',
      lowStockBadge: 'સ્ટોક ઓછો છે!',
      inStock: 'હાજર છે',
      purchasePrice: 'ખરીદ કિંમત',
      sellingPrice: 'વેચાણ કિંમત'
    },
    sales: {
      title: 'વેચાણ અને બિલિંગ',
      subtitle: 'દુકાનનું વેચાણ નોંધો અને બિલ બનાવો',
      newSale: 'નવું બિલ બનાવો',
      invoiceNumber: 'બિલ નં.',
      customer: 'ગ્રાહક',
      paymentMethod: 'ચુકવણી પદ્ધતિ',
      items: 'વસ્તુઓ'
    },
    expenses: {
      title: 'દુકાનના ખર્ચા',
      subtitle: 'દુકાનનું ભાડું, લાઈટ બિલ, ટેમ્પો ભાડું વગેરે',
      addExpense: 'ખર્ચ નોંધો',
      category: 'કેટેગરી',
      description: 'વિગત'
    },
    invoices: {
      title: 'સ્માર્ટ બિલ OCR સ્કેનર',
      subtitle: 'વેપારીના બિલનો ફોટો પાડીને આપોઆપ વસ્તુઓ ઉમેરો',
      dropzoneTitle: 'બિલનો ફોટો અપલોડ કરો',
      supportedFormats: 'JPG, PNG, WebP (10MB સુધી)',
      extracting: 'AI બિલ સ્કેન કરી રહ્યું છે...',
      reviewHeader: 'સ્કેન કરેલી વિગત (સાચવતા પહેલા ચકાસો)'
    },
    reports: {
      title: 'દૈનિક ક્લોઝિંગ રિપોર્ટ',
      subtitle: 'સાંજનો પૂરો હિસાબ: રોકડ, UPI, ઉઘરાણી અને સ્ટોક',
      generateToday: 'આજનો ક્લોઝિંગ રિપોર્ટ બનાવો',
      printReport: 'પ્રિન્ટ / સેવ કરો',
      tallySummary: 'આજનો નાણાકીય હિસાબ'
    }
  }
};
