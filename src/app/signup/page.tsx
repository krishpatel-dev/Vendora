'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { Surface, Button, inputClass } from '@/components/ui/Primitives';
import { Store, Lock, Mail, User, Building, ArrowRight } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    const { error } = await signUp(email, password, fullName, storeName);
    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error.message || 'Signup failed. Please try again.');
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="w-11 h-11 rounded-lg bg-[var(--brand-primary)] flex items-center justify-center text-white mx-auto">
          <Store className="w-5 h-5" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Create Vendora Store Account
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Set up your Kirana billing, udhaar khata, and stock ledger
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
                Owner Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Rajesh Kumar"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Store Name
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={e => setStoreName(e.target.value)}
                  placeholder="Shree Ganesh General Store"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Email Address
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
                  minLength={6}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              <span>{isSubmitting ? 'Creating...' : 'Create Store Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <p className="text-center text-xs text-[var(--text-secondary)]">
            Already have a store account?{' '}
            <Link href="/login" className="font-medium text-[var(--brand-primary)] hover:underline">
              Sign In
            </Link>
          </p>
        </Surface>
      </div>
    </div>
  );
}
