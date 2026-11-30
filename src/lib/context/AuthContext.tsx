'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

type AuthErrorLike = { message?: string } | null;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthErrorLike }>;
  signUp: (email: string, password: string, fullName: string, storeName: string) => Promise<{ error: AuthErrorLike }>;
  signOut: () => Promise<void>;
  demoSignIn: (role?: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const isConfigured = isSupabaseConfigured();

  useEffect(() => {
    // Check saved local/demo session first
    if (typeof window !== 'undefined') {
      const savedDemoUser = localStorage.getItem('vendora_auth_user');
      if (savedDemoUser) {
        try {
          setUser(JSON.parse(savedDemoUser));
        } catch (e) {
          console.warn('Failed parsing saved user', e);
        }
      }
    }

    if (isConfigured) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        if (session?.user) {
          setUser(session.user);
        }
        setIsLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        if (session?.user) {
          setUser(session.user);
        } else if (!localStorage.getItem('vendora_auth_user')) {
          setUser(null);
        }
        setIsLoading(false);
      });

      return () => subscription.unsubscribe();
    } else {
      setIsLoading(false);
    }
  }, [isConfigured]);

  const signIn = async (email: string, password: string): Promise<{ error: AuthErrorLike }> => {
    if (!isConfigured) {
      // Demo sign in fallback
      const mockUser = {
        id: 'usr-demo-001',
        email,
        user_metadata: {
          full_name: email.split('@')[0].toUpperCase(),
          store_name: 'Shree Ganesh General Store & Kirana'
        }
      } as unknown as User;
      setUser(mockUser);
      if (typeof window !== 'undefined') {
        localStorage.setItem('vendora_auth_user', JSON.stringify(mockUser));
      }
      return { error: null };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (data.user) {
        setUser(data.user);
        if (typeof window !== 'undefined') {
          localStorage.setItem('vendora_auth_user', JSON.stringify(data.user));
        }
      }
      return { error };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err : { message: 'Login failed' } };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, storeName: string): Promise<{ error: AuthErrorLike }> => {
    if (!isConfigured) {
      const mockUser = {
        id: `usr-${Date.now()}`,
        email,
        user_metadata: {
          full_name: fullName,
          store_name: storeName
        }
      } as unknown as User;
      setUser(mockUser);
      if (typeof window !== 'undefined') {
        localStorage.setItem('vendora_auth_user', JSON.stringify(mockUser));
      }
      return { error: null };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            store_name: storeName
          }
        }
      });

      if (data.user) {
        setUser(data.user);
        if (typeof window !== 'undefined') {
          localStorage.setItem('vendora_auth_user', JSON.stringify(data.user));
        }

        // Create profile in Supabase table
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName,
            preferred_language: 'en'
          });

          await supabase.from('businesses').insert({
            owner_id: data.user.id,
            name: storeName,
            category: 'Kirana & Grocery',
            currency: 'INR'
          });
        } catch (dbErr) {
          console.warn('Initial profile create error in Supabase:', dbErr);
        }
      }
      return { error };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err : { message: 'Signup failed' } };
    }
  };

  const signOut = async () => {
    if (isConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('vendora_auth_user');
    }
  };

  const demoSignIn = (role = 'Owner') => {
    const mockUser = {
      id: 'demo-user-001',
      email: 'rajesh.kirana@vendora.in',
      user_metadata: {
        full_name: 'Rajesh Kumar',
        store_name: 'Shree Ganesh General Store & Kirana',
        role
      }
    } as unknown as User;
    setUser(mockUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vendora_auth_user', JSON.stringify(mockUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isConfigured,
        signIn,
        signUp,
        signOut,
        demoSignIn
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
