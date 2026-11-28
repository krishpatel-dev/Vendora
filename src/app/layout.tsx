import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/context/AuthContext';
import { AppProvider } from '@/lib/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'Vendora — Business & Accounting Assistant',
  description:
    'Voice-first business and accounting software for Indian Kirana stores and local retailers. Manage sales, customer udhaar khata, inventory, and bills effortlessly.',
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
        className="font-sans antialiased bg-[var(--bg-canvas)] text-[var(--text-primary)]"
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
