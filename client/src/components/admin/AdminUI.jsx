import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, Inbox, RefreshCw, X } from 'lucide-react';

/**
 * Reusable Stat Card for Overview metrics.
 */
export function AdminStatCard({
  icon: Icon,
  label,
  value,
  sublabel,
  badge,
  accent = 'navy',
  loading = false,
  to,
}) {
  const accentStyles = {
    navy:   { bg: '#eff6ff', color: '#1e3a8a', border: '#dbeafe' },
    emerald:{ bg: '#ecfdf5', color: '#047857', border: '#d1fae5' },
    amber:  { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
    slate:  { bg: '#f1f5f9', color: '#334155', border: '#e2e8f0' },
  };
  const tone = accentStyles[accent] || accentStyles.navy;

  const content = (
    <div
      className="rounded-2xl bg-white p-5 transition-all duration-200 hover:shadow-md h-full flex flex-col justify-between"
      style={{
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: tone.bg, color: tone.color, border: `1px solid ${tone.border}` }}
          aria-hidden="true"
        >
          <Icon className="w-5 h-5" />
        </div>
        {badge && (
          <span
            className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
            style={{ backgroundColor: tone.bg, color: tone.color }}
          >
            {badge}
          </span>
        )}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="h-8 w-16 rounded-md bg-slate-200 animate-pulse mb-1.5" />
        ) : (
          <p className="font-heading font-bold text-2xl sm:text-3xl tracking-tight text-slate-900">
            {value ?? '—'}
          </p>
        )}
        <p className="text-sm font-medium text-slate-700 mt-0.5">{label}</p>
        {sublabel && (
          <p className="text-xs text-slate-500 mt-1">{sublabel}</p>
        )}
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a] rounded-2xl">
        {content}
      </Link>
    );
  }
  return content;
}

/**
 * Reusable two-step destructive confirmation button.
 */
export function AdminConfirmButton({ onConfirm, label = 'Delete', busy = false }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            await onConfirm();
            setConfirming(false);
          }}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-60"
        >
          {busy ? '...' : 'Confirm'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
      aria-label={label}
    >
      {label}
    </button>
  );
}

/**
 * Accessible Modal dialog styled in navy/white/slate.
 */
export function AdminModal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
          <h2 className="font-heading font-bold text-lg text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * Standardized Error Banner with Retry action.
 */
export function AdminErrorState({ message, onRetry }) {
  return (
    <div
      className="rounded-2xl p-5 bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-red-900">Unable to load data</p>
          <p className="text-xs text-red-700 mt-0.5">{message || 'Please check your connection and try again.'}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-red-700 border border-red-200 hover:bg-red-100 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

/**
 * Standardized Empty State.
 */
export function AdminEmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-heading font-semibold text-base text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/**
 * Honest Placeholder Screen for upcoming modules in Parts 4+.
 */
export function PlannedModulePlaceholder({
  icon: Icon,
  title,
  partLabel = 'Upcoming Module',
  description,
  plannedFeatures = [],
  existingNote,
  actionSlot,
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: '#eff6ff', color: '#1e3a8a', border: '1px solid #dbeafe' }}
          >
            <Icon className="w-7 h-7" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                style={{ backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
              >
                <Clock className="w-3.5 h-3.5" />
                {partLabel}
              </span>
            </div>
            <h2 className="font-heading font-bold text-xl text-slate-900">{title}</h2>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">{description}</p>

            {existingNote && (
              <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {existingNote}
              </div>
            )}

            {actionSlot && <div className="mt-5">{actionSlot}</div>}
          </div>
        </div>
      </div>

      {plannedFeatures.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <h3 className="font-heading font-semibold text-sm uppercase tracking-wider text-slate-500 mb-4">
            Planned Capabilities
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {plannedFeatures.map((feat) => (
              <div
                key={feat}
                className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 font-medium"
              >
                {feat}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
