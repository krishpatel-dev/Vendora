'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { Surface, Button, inputClass } from '@/components/ui/Primitives';
import { Store, Lock, Mail, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { signIn, demoSignIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    const { error } = await signIn(email, password);
    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error.message || 'Login failed. Please check your credentials.');
    } else {
      router.push('/dashboard');
    }
  };

  const handleDemoLogin = () => {
    demoSignIn('Owner');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="w-11 h-11 rounded-lg bg-[var(--brand-primary)] flex items-center justify-center text-white mx-auto">
          <Store className="w-5 h-5" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Sign in to Vendora
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Kirana & Local Retail Business Ledger
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <Surface className="p-6 sm:p-8 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-[var(--error-bg)] border border-[var(--error-border)] text-xs font-medium text-[var(--error-text)]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Merchant Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="rajesh.kirana@gmail.com"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-subtle)]" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase">
              <span className="bg-[var(--bg-surface)] px-2 text-[var(--text-muted)] font-medium">
                Or continue with demo store
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={handleDemoLogin}
            className="w-full"
          >
            Enter Demo Store (Rajesh Kumar)
          </Button>

          <p className="text-center text-xs text-[var(--text-secondary)]">
            Need a new store account?{' '}
            <Link href="/signup" className="font-medium text-[var(--brand-primary)] hover:underline">
              Create Account
            </Link>
          </p>
        </Surface>
      </div>
    </div>
  );
}
