'use client';

import React, { useEffect } from 'react';
import { Banknote, Smartphone, Clock, X } from 'lucide-react';
import { PaymentMethod } from '@/types/database';

/* ---------------- Shared Input & Control Styles ---------------- */
export const inputClass =
  'w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15 transition-colors disabled:opacity-60 disabled:bg-[var(--bg-subtle)]';

export const selectClass =
  'h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15 transition-colors cursor-pointer';

/* ---------------- Surface Container ---------------- */
interface SurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'subtle';
}

export function Surface({ children, className = '', variant = 'default', ...rest }: SurfaceProps) {
  const base =
    variant === 'subtle'
      ? 'bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl'
      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl';
  return (
    <div className={`${base} ${className}`} {...rest}>
      {children}
    </div>
  );
}

/* ---------------- Page Header ---------------- */
interface PageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, badge, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
            {title}
          </h2>
          {badge}
        </div>
        {subtitle && (
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

/* ---------------- Button ---------------- */
type ButtonVariant = 'primary' | 'secondary' | 'amber' | 'destructive' | 'ghost';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const sizeStyles: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-9 px-4 text-sm rounded-lg gap-2'
  };

  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white border border-transparent shadow-xs',
    secondary:
      'bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
    amber:
      'bg-[var(--warn-text)] hover:opacity-90 text-white border border-transparent shadow-xs',
    destructive:
      'bg-[var(--error-text)] hover:opacity-90 text-white border border-transparent shadow-xs',
    ghost:
      'bg-transparent hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
  };

  return (
    <button
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* ---------------- Semantic Badge ---------------- */
type BadgeTone = 'success' | 'warning' | 'error' | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  const tones: Record<BadgeTone, string> = {
    success: 'bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]',
    warning: 'bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]',
    error: 'bg-[var(--error-bg)] text-[var(--error-text)] border-[var(--error-border)]',
    neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium leading-tight ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ---------------- Payment Mode Badge (Zero Blue) ---------------- */
export function PaymentModeBadge({ mode }: { mode: PaymentMethod | string }) {
  const normalized = (mode || 'cash').toLowerCase();

  if (normalized === 'cash') {
    return (
      <Badge tone="success">
        <Banknote className="w-3 h-3" />
        <span>Cash</span>
      </Badge>
    );
  }

  if (normalized === 'upi' || normalized === 'bank_transfer') {
    return (
      <Badge tone="neutral" className="text-[var(--text-primary)] border-[var(--border-strong)]">
        <Smartphone className="w-3 h-3 text-[var(--text-secondary)]" />
        <span>{normalized === 'bank_transfer' ? 'Bank Transfer' : 'UPI'}</span>
      </Badge>
    );
  }

  if (normalized === 'credit') {
    return (
      <Badge tone="warning">
        <Clock className="w-3 h-3" />
        <span>Udhaar</span>
      </Badge>
    );
  }

  return (
    <Badge tone="neutral">
      <span className="capitalize">{mode}</span>
    </Badge>
  );
}

/* ---------------- Segmented Tabs ---------------- */
export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface SegmentedTabsProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (val: T) => void;
  size?: 'sm' | 'md';
  tone?: 'brand' | 'neutral';
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  size = 'sm',
  tone = 'brand'
}: SegmentedTabsProps<T>) {
  const activeStyle =
    tone === 'brand'
      ? 'bg-[var(--brand-primary)] text-white shadow-xs'
      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs';

  return (
    <div
      role="tablist"
      className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
    >
      {options.map(opt => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.id)}
            className={`px-2.5 ${
              size === 'sm' ? 'py-1 text-xs' : 'py-1.5 text-sm'
            } rounded-md font-medium transition-colors duration-150 whitespace-nowrap flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              isActive
                ? activeStyle
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`text-[10px] px-1.5 py-0 rounded-full tabular-nums ${
                  isActive
                    ? tone === 'brand'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Accessible Modal ---------------- */
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  children
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidthClass} bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]`}
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4 bg-[var(--bg-subtle)]/50">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
