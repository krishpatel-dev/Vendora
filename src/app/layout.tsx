import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/context/AuthContext';
import { AppProvider } from '@/lib/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'Vendora — AI-Powered Voice-First Business Assistant',
  description:
    'Smart voice-first business and accounting assistant for Indian retail, grocery and Kirana stores. Manage sales, customer udhaar khata, inventory and OCR bills naturally by speaking.',
  icons: {
    icon: '/favicon.ico'
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="font-sans antialiased text-[var(--text-primary)]"
        suppressHydrationWarning
      >
        <AuthProvider>
          <AppProvider>
            <AppShell>{children}</AppShell>
          </AppProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
