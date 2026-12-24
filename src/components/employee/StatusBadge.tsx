import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  FileEdit,
  Copy,
  Check,
  AlertTriangle,
  X,
} from 'lucide-react';
import { LeadStatus } from '../../types/employee';

export const LeadStatusBadge: React.FC<{ status: LeadStatus }> = ({ status }) => {
  const styles: Record<LeadStatus, { bg: string; icon: React.ReactNode; label: string }> = {
    draft: {
      bg: 'bg-gray-100 text-gray-700 border-gray-200',
      icon: <FileEdit className="w-3.5 h-3.5" />,
      label: 'Draft',
    },
    pending: {
      bg: 'bg-amber-50 text-amber-800 border-amber-200/80',
      icon: <Clock className="w-3.5 h-3.5" />,
      label: 'Pending Approval',
    },
    approved: {
      bg: 'bg-uploom-50 text-uploom-800 border-uploom-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-uploom-600" />,
      label: 'Approved',
    },
    rejected: {
      bg: 'bg-rose-50 text-rose-700 border-rose-200/80',
      icon: <XCircle className="w-3.5 h-3.5" />,
      label: 'Rejected',
    },
  };

  const config = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${config.bg}`}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
};

export const CopyButton: React.FC<{
  text: string;
  label?: string;
  className?: string;
}> = ({ text, label = 'Copy', className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
        copied
          ? 'bg-uploom-50 text-uploom-800 border-uploom-200'
          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
      } ${className}`}
    >
      {copied ? <Check className="w-3.5 h-3.5 text-uploom-600" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const PortalModal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-2xl border border-gray-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-gray-100 bg-[#FAFBFC]">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-gray-950 tracking-tight">{title}</h3>
            {subtitle && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 sm:px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <PortalModal
      open={open}
      onClose={busy ? () => {} : onCancel}
      title={title}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div
          className={`flex items-start gap-3 p-3.5 rounded-xl border text-sm leading-relaxed ${
            tone === 'danger'
              ? 'bg-rose-50 border-rose-200/80 text-rose-900'
              : 'bg-amber-50 border-amber-200/80 text-amber-900'
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              tone === 'danger' ? 'text-rose-600' : 'text-amber-600'
            }`}
          />
          <p>{description}</p>
        </div>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 rounded-xl transition-colors ${
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-500'
                : 'bg-amber-600 hover:bg-amber-500'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </PortalModal>
  );
};
