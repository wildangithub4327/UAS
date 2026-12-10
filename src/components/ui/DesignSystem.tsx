import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Recycle,
  X,
  XCircle,
  Ban,
} from 'lucide-react';

// --- Button ---
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'orange' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-bold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-bangbin-green text-white hover:bg-bangbin-green-dark shadow-xs',
    orange: 'bg-bangbin-orange text-white hover:bg-bangbin-orange-dark shadow-xs',
    secondary: 'bg-bangbin-green-light text-bangbin-green hover:bg-bangbin-green-soft',
    outline: 'bg-white text-bangbin-ink border border-slate-200 hover:border-bangbin-green hover:text-bangbin-green',
    ghost: 'bg-transparent text-bangbin-muted hover:bg-bangbin-gray hover:text-bangbin-ink',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3.5 py-2 text-xs min-h-[36px]',
    md: 'px-5 py-2.5 text-sm min-h-[42px]',
    lg: 'px-6 py-3 text-base min-h-[48px]',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
      <span>{children}</span>
    </button>
  );
}

// --- Card ---
export function Card({
  children,
  className = '',
  hoverable = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
  onClick?: () => void;
}) {
  const interactive = hoverable
    ? 'hover:-translate-y-0.5 hover:shadow-md hover:border-bangbin-green/30 transition-all duration-200'
    : '';
  const clickable = onClick ? 'cursor-pointer text-left' : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl border border-slate-200/90 ${interactive} ${clickable} ${className}`}
    >
      {children}
    </div>
  );
}

// --- Form Controls ---
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-bold text-bangbin-ink">
          {label}
          {props.required && <span className="text-bangbin-orange ml-1">*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-bangbin-ink placeholder:text-slate-400 transition-colors duration-150 focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/15 focus:outline-none disabled:bg-bangbin-gray disabled:text-slate-500 ${
          error ? 'border-red-400' : 'border-slate-200 hover:border-slate-300'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
      {!error && hint && <p className="text-xs text-bangbin-muted">{hint}</p>}
    </div>
  );
}

export function PasswordInput({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: Omit<InputProps, 'type'>) {
  const [visible, setVisible] = useState(false);
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-bold text-bangbin-ink">
          {label}
          {props.required && <span className="text-bangbin-orange ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={`w-full rounded-xl border bg-white pl-4 pr-11 py-2.5 text-sm text-bangbin-ink placeholder:text-slate-400 transition-colors duration-150 focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/15 focus:outline-none disabled:bg-bangbin-gray disabled:text-slate-500 ${
            error ? 'border-red-400' : 'border-slate-200 hover:border-slate-300'
          } ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-bangbin-muted hover:text-bangbin-green hover:bg-bangbin-green-light/60 transition-colors"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
      {!error && hint && <p className="text-xs text-bangbin-muted">{hint}</p>}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, id, className = '', ...props }: TextareaProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-bold text-bangbin-ink">
          {label}
          {props.required && <span className="text-bangbin-orange ml-1">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-bangbin-ink placeholder:text-slate-400 transition-colors duration-150 focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/15 focus:outline-none disabled:bg-bangbin-gray ${
          error ? 'border-red-400' : 'border-slate-200 hover:border-slate-300'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
      {!error && hint && <p className="text-xs text-bangbin-muted">{hint}</p>}
    </div>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({ label, error, options, id, className = '', ...props }: SelectProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-bold text-bangbin-ink">
          {label}
          {props.required && <span className="text-bangbin-orange ml-1">*</span>}
        </label>
      )}
      <select
        id={inputId}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-bangbin-ink transition-colors duration-150 focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/15 focus:outline-none disabled:bg-bangbin-gray ${
          error ? 'border-red-400' : 'border-slate-200 hover:border-slate-300'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}

// --- Modal ---
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-bangbin-ink/50 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[calc(100vh-2rem)] sm:max-h-[90vh] flex flex-col my-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h2 id="modal-title" className="text-base sm:text-lg font-extrabold text-bangbin-ink leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-bangbin-muted mt-1 leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-9 h-9 inline-flex items-center justify-center shrink-0 rounded-xl text-slate-400 hover:text-bangbin-ink hover:bg-bangbin-gray transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// --- ConfirmDialog ---
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger',
  loading = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary' | 'orange';
  loading?: boolean;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-bangbin-muted leading-relaxed mb-6">{description}</p>
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-100">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={loading}
          className="w-full sm:w-auto"
        >
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={variant}
          onClick={onConfirm}
          loading={loading}
          className="w-full sm:w-auto"
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

// --- StatusIndicator (accessible icon + text, zero static pill clutter) ---
export function StatusIndicator({ status }: { status: string }) {
  const map: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
    Approved: {
      color: 'text-emerald-700',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
      label: 'Disetujui',
    },
    Published: {
      color: 'text-emerald-700',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
      label: 'Published',
    },
    Aktif: {
      color: 'text-emerald-700',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
      label: 'Aktif',
    },
    Completed: {
      color: 'text-emerald-700',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
      label: 'Selesai',
    },
    Selesai: {
      color: 'text-emerald-700',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
      label: 'Selesai',
    },
    Pending: {
      color: 'text-amber-700',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      label: 'Belum Disetujui',
    },
    Requested: {
      color: 'text-amber-700',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      label: 'Diajukan',
    },
    Scheduled: {
      color: 'text-bangbin-green',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      label: 'Terjadwal',
    },
    Draft: {
      color: 'text-slate-600',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      label: 'Draft',
    },
    Baru: {
      color: 'text-bangbin-orange',
      icon: <AlertCircle className="w-4 h-4 shrink-0" />,
      label: 'Baru',
    },
    Dibaca: {
      color: 'text-bangbin-green',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
      label: 'Dibaca',
    },
    Penuh: {
      color: 'text-amber-700',
      icon: <AlertCircle className="w-4 h-4 shrink-0" />,
      label: 'Penuh',
    },
    Maintenance: {
      color: 'text-slate-600',
      icon: <AlertCircle className="w-4 h-4 shrink-0" />,
      label: 'Maintenance',
    },
    Rejected: {
      color: 'text-red-700',
      icon: <XCircle className="w-4 h-4 shrink-0" />,
      label: 'Ditolak',
    },
    Cancelled: {
      color: 'text-red-700',
      icon: <XCircle className="w-4 h-4 shrink-0" />,
      label: 'Dibatalkan',
    },
    Suspended: {
      color: 'text-red-700',
      icon: <Ban className="w-4 h-4 shrink-0" />,
      label: 'Ditangguhkan',
    },
  };

  const entry = map[status] || {
    color: 'text-slate-600',
    icon: <AlertCircle className="w-4 h-4 shrink-0" />,
    label: status,
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap ${entry.color}`}>
      {entry.icon}
      <span>{entry.label}</span>
    </span>
  );
}

// --- ImageWithFallback (Zero-Broken-Image Policy) ---
export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (!src || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-bangbin-green-light via-white to-bangbin-orange-light text-bangbin-green p-6 text-center ${className}`}
        aria-label={alt}
      >
        <Recycle className="w-10 h-10 mb-2 opacity-75" />
        {fallbackTitle && (
          <p className="text-xs font-bold text-bangbin-ink/70 max-w-[200px] line-clamp-2">
            {fallbackTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

// --- Empty / Loading / Error States ---
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-bangbin-gray/50 p-10 text-center">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center mb-4">
        {icon || <Recycle className="w-6 h-6" />}
      </div>
      <h3 className="text-base font-extrabold text-bangbin-ink mb-1.5">{title}</h3>
      <p className="text-sm text-bangbin-muted max-w-md mx-auto mb-5 leading-relaxed">
        {description}
      </p>
      {action}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-14 w-full rounded-xl bg-bangbin-gray animate-pulse border border-slate-100"
        />
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <p className="text-sm font-semibold text-red-900">{message}</p>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Muat Ulang
        </Button>
      )}
    </div>
  );
}
