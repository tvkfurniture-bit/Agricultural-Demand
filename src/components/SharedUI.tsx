/* ============================================================================
 * Agricultural Demand Arbitrage — Reusable UI Primitives
 * File: src/components/SharedUI.tsx
 * ============================================================================ */

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Info,
  Share2,
  X
} from 'lucide-react';
import { formatCurrency, formatKg, formatUnitPrice } from '../config/appConfig';

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
}> = ({ label, value, sub, icon }) => (
  <div className="stat-card">
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <span className="stat-label">{label}</span>
      {icon && <span style={{ color: 'var(--color-primary)' }}>{icon}</span>}
    </div>
    <div className="stat-value">{value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = String(status || '').toUpperCase();
  let cls = 'badge-neutral';

  if (
    ['ACTIVE', 'SETTLED', 'PAID', 'BALANCED', 'RESOLVED', 'CONVERTED', 'ENTERPRISE', 'APPROVED'].includes(s)
  ) {
    cls = 'badge-success';
  } else if (
    ['UNDERSERVED', 'PARTIAL', 'PENDING_PAYMENT', 'UNDER_REVIEW', 'PAYMENT_SUBMITTED', 'IN_PROGRESS', 'FARMER_ACCEPTED', 'BUYER_CONFIRMED', 'PENDING', 'STANDARD'].includes(s)
  ) {
    cls = 'badge-warning';
  } else if (
    ['CRITICAL_GAP', 'DISPUTED', 'SUSPENDED', 'REJECTED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(s)
  ) {
    cls = 'badge-danger';
  } else if (
    ['OPEN', 'SUGGESTED', 'CONFIRMED', 'SCHEDULED', 'DELIVERED', 'INVOICED', 'NEW', 'CONTACTED', 'QUALIFIED', 'SURPLUS'].includes(s)
  ) {
    cls = 'badge-info';
  }

  return <span className={`badge ${cls}`}>{s.replace(/_/g, ' ')}</span>;
};

export const NetRealizationWaterfall: React.FC<{
  currencyCode: string;
  buyerOfferPerKg: number;
  transportCostPerKg: number;
  handlingShrinkagePerKg: number;
  commissionPct: number;
  commissionPerKg: number;
  netRealizationPerKg: number;
  matchableQtyKg: number;
  totalNetRealization: number;
  farmerFloorPerKg?: number;
  meetsFarmerFloor?: boolean;
}> = ({
  currencyCode,
  buyerOfferPerKg,
  transportCostPerKg,
  handlingShrinkagePerKg,
  commissionPct,
  commissionPerKg,
  netRealizationPerKg,
  matchableQtyKg,
  totalNetRealization,
  farmerFloorPerKg,
  meetsFarmerFloor
}) => (
  <div className="waterfall-box">
    <div className="waterfall-row">
      <span>Buyer Delivered Offer</span>
      <strong>{formatUnitPrice(buyerOfferPerKg, currencyCode)}</strong>
    </div>
    <div className="waterfall-row" style={{ color: 'var(--color-danger)' }}>
      <span>− Estimated Road Transport</span>
      <span>−{formatUnitPrice(transportCostPerKg, currencyCode)}</span>
    </div>
    <div className="waterfall-row" style={{ color: 'var(--color-warning)' }}>
      <span>− Loading, Handling &amp; Shrinkage</span>
      <span>−{formatUnitPrice(handlingShrinkagePerKg, currencyCode)}</span>
    </div>
    <div className="waterfall-row" style={{ color: 'var(--color-text-muted)' }}>
      <span>− Platform Commission ({commissionPct}%)</span>
      <span>−{formatUnitPrice(commissionPerKg, currencyCode)}</span>
    </div>
    <div className="waterfall-row total">
      <span>Net Realization / kg</span>
      <span>{formatUnitPrice(netRealizationPerKg, currencyCode)}</span>
    </div>
    <div className="waterfall-row" style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
      <span>Matchable Volume ({formatKg(matchableQtyKg)})</span>
      <strong>Total Net: {formatCurrency(totalNetRealization, currencyCode)}</strong>
    </div>
    {farmerFloorPerKg !== undefined && (
      <div
        style={{
          marginTop: 4,
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          color: meetsFarmerFloor ? 'var(--color-success)' : 'var(--color-danger)'
        }}
      >
        {meetsFarmerFloor ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
        <span>
          {meetsFarmerFloor
            ? `Meets your floor price (${formatUnitPrice(farmerFloorPerKg, currencyCode)})`
            : `Below your floor price (${formatUnitPrice(farmerFloorPerKg, currencyCode)})`}
        </span>
      </div>
    )}
  </div>
);

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
  children
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 id="confirm-modal-title" style={{ margin: 0 }}>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <p style={{ marginBottom: 16 }}>{message}</p>
        {children && <div style={{ marginBottom: 16 }}>{children}</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="empty-state">
    {icon && (
      <div style={{ display: 'inline-flex', padding: 12, borderRadius: 999, background: 'var(--color-surface-alt)', color: 'var(--color-primary)', marginBottom: 12 }}>
        {icon}
      </div>
    )}
    <h3 style={{ marginBottom: 6 }}>{title}</h3>
    <p style={{ maxWidth: 460, margin: '0 auto 16px' }}>{description}</p>
    {action}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="skeleton" style={{ width: idx % 2 === 0 ? '100%' : '78%' }} />
    ))}
  </div>
);

export const ShareButtons: React.FC<{
  shareText: string;
  shareUrl?: string;
  compact?: boolean;
}> = ({ shareText, shareUrl, compact = false }) => {
  const [copied, setCopied] = useState(false);
  const urlToShare = shareUrl || (typeof window !== 'undefined' ? window.location.href : '');
  const encodedText = encodeURIComponent(`${shareText} ${urlToShare}`);
  const encodedUrl = encodeURIComponent(urlToShare);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${urlToShare}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      {!compact && (
        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Share2 size={14} /> Share:
        </span>
      )}
      <a
        href={`https://wa.me/?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-secondary btn-sm"
      >
        WhatsApp
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-secondary btn-sm"
      >
        LinkedIn
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-secondary btn-sm"
      >
        X
      </a>
      <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
        <Copy size={13} /> {copied ? 'Copied' : 'Copy Link'}
      </button>
    </div>
  );
};

export const BackendNoticeBanner: React.FC<{ errorMessage: string }> = ({ errorMessage }) => {
  if (!errorMessage) return null;
  return (
    <div className="alert-banner alert-warning" role="status">
      <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong>Backend Connection Notice:</strong> {errorMessage}
      </div>
    </div>
  );
};
