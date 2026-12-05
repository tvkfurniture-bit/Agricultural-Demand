/* ============================================================================
 * Agricultural Demand Arbitrage — Pricing, Commission & Subscription Offerings
 * File: src/pages/PricingPage.tsx
 * ============================================================================ */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Check, HelpCircle } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { ShareButtons } from '../components/SharedUI';
import { formatCurrency } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';

export const PricingPage: React.FC = () => {
  const { publicBootstrap, user } = useAuth();
  const [monthlyVolume, setMonthlyVolume] = useState<number>(25000);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'QUARTERLY'>('MONTHLY');

  const currency = publicBootstrap?.currencyCode || 'USD';
  const rates = publicBootstrap?.commissionRates || { FREE: 2.5, STANDARD: 1.5, ENTERPRISE: 0.75 };
  const pricing = publicBootstrap?.planPricing || {
    STANDARD_MONTHLY: 49,
    ENTERPRISE_MONTHLY: 149,
    QUARTERLY_DISCOUNT_PCT: 15,
    RFQ_LIMIT_FREE: 2,
    RFQ_LIMIT_STANDARD: 15,
    RFQ_LIMIT_ENTERPRISE: 9999
  };

  const cycleMultiplier = billingCycle === 'QUARTERLY' ? (1 - pricing.QUARTERLY_DISCOUNT_PCT / 100) : 1;
  const stdMonthlyEffective = Number((pricing.STANDARD_MONTHLY * cycleMultiplier).toFixed(2));
  const entMonthlyEffective = Number((pricing.ENTERPRISE_MONTHLY * cycleMultiplier).toFixed(2));

  const safeVol = Math.max(0, Number(monthlyVolume) || 0);
  const freeTotal = Number(((safeVol * rates.FREE) / 100).toFixed(2));
  const stdTotal = Number((stdMonthlyEffective + (safeVol * rates.STANDARD) / 100).toFixed(2));
  const entTotal = Number((entMonthlyEffective + (safeVol * rates.ENTERPRISE) / 100).toFixed(2));

  const bestCost = Math.min(freeTotal, stdTotal, entTotal);
  const recommendedTier =
    bestCost === entTotal && safeVol > 0
      ? 'ENTERPRISE'
      : bestCost === stdTotal && safeVol > 0
      ? 'STANDARD'
      : 'FREE';

  const ctaTarget = (tier: string) =>
    user?.role === 'BUYER' ? '/buyer' : `/register?role=BUYER&plan=${tier}`;

  return (
    <PublicLayout>
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto 36px' }}>
            <span className="badge badge-info" style={{ marginBottom: 10 }}>
              Hybrid Revenue Model: Transaction Commission or Buyer Subscription
            </span>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)' }}>
              Transparent Pricing Built for Real Margin Gains
            </h1>
            <p>
              Farmers and FPOs list harvests for free. Buyers can start with pay-per-deal commission or subscribe to unlock higher RFQ capacity, underserved-zone alerts, and lower commission rates.
            </p>

            <div style={{ display: 'inline-flex', gap: 8, padding: 4, background: 'var(--color-surface-alt)', borderRadius: 10, border: '1px solid var(--color-border)' }}>
              <button
                type="button"
                className={`tab-btn${billingCycle === 'MONTHLY' ? ' active' : ''}`}
                onClick={() => setBillingCycle('MONTHLY')}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                className={`tab-btn${billingCycle === 'QUARTERLY' ? ' active' : ''}`}
                onClick={() => setBillingCycle('QUARTERLY')}
              >
                Quarterly (Save {pricing.QUARTERLY_DISCOUNT_PCT}%)
              </button>
            </div>
          </div>

          {/* Offering Cards */}
          <div className="grid-3" style={{ marginBottom: 42 }}>
            <div className="card">
              <span className="badge badge-neutral" style={{ marginBottom: 10 }}>Pay-Per-Deal</span>
              <h2>Buyer Starter (Free)</h2>
              <div className="stat-value" style={{ margin: '10px 0' }}>
                {formatCurrency(0, currency, 0)} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>/ month</span>
              </div>
              <p style={{ fontSize: '0.9rem' }}>Ideal for occasional regional sourcing without fixed monthly fees.</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Up to <strong>{pricing.RFQ_LIMIT_FREE}</strong> active RFQs / month</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> <strong>{rates.FREE}%</strong> transaction commission on settled deals</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Automated Calendar scheduling &amp; Deal Docs</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Public Market Explorer access</li>
              </ul>
              <Link to={ctaTarget('FREE')} className="btn btn-secondary" style={{ width: '100%' }}>
                Start Free
              </Link>
            </div>

            <div className="card card-highlight">
              <span className="badge badge-success" style={{ marginBottom: 10 }}>Most Popular for Mills &amp; Wholesalers</span>
              <h2>Standard Buyer</h2>
              <div className="stat-value" style={{ margin: '10px 0' }}>
                {formatCurrency(stdMonthlyEffective, currency)} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>/ month</span>
              </div>
              <p style={{ fontSize: '0.9rem' }}>For recurring buyers lowering transaction fees across multiple districts.</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Up to <strong>{pricing.RFQ_LIMIT_STANDARD}</strong> RFQs / month</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Reduced <strong>{rates.STANDARD}%</strong> transaction commission</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Daily underserved-demand in-app alerts</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> PDF Proforma Invoices &amp; priority matching</li>
              </ul>
              <Link to={ctaTarget('STANDARD')} className="btn btn-primary" style={{ width: '100%' }}>
                Choose Standard
              </Link>
            </div>

            <div className="card">
              <span className="badge badge-warning" style={{ marginBottom: 10 }}>High-Volume Procurement</span>
              <h2>Enterprise Buyer</h2>
              <div className="stat-value" style={{ margin: '10px 0' }}>
                {formatCurrency(entMonthlyEffective, currency)} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>/ month</span>
              </div>
              <p style={{ fontSize: '0.9rem' }}>Built for processors, retail chains, and exporters scaling local sourcing.</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Unlimited monthly RFQs</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Lowest <strong>{rates.ENTERPRISE}%</strong> transaction commission</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Multi-commodity underserved zone feed</li>
                <li><Check size={15} style={{ display: 'inline', color: 'var(--color-success)' }} /> Dedicated dispute &amp; onboarding support</li>
              </ul>
              <Link to={ctaTarget('ENTERPRISE')} className="btn btn-accent" style={{ width: '100%' }}>
                Choose Enterprise
              </Link>
            </div>
          </div>

          {/* Deterministic Commission vs Subscription Calculator */}
          <div className="card" style={{ marginBottom: 36 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Calculator size={22} color="var(--color-primary)" />
              <h2 style={{ margin: 0 }}>Deterministic Plan Savings Calculator</h2>
            </div>
            <p>Enter your expected monthly procurement deal value to compare total platform cost deterministically.</p>

            <div className="form-grid" style={{ alignItems: 'end', marginBottom: 20 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="calc-volume">
                  Monthly Settled Procurement Volume ({currency})
                </label>
                <input
                  id="calc-volume"
                  type="number"
                  min={0}
                  step={1000}
                  className="input num"
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                />
              </div>
              <div className="alert-banner alert-success" style={{ marginBottom: 0 }}>
                <span>
                  Lowest-cost plan at {formatCurrency(safeVol, currency, 0)}/mo:{' '}
                  <strong>{recommendedTier}</strong>
                </span>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Plan Tier</th>
                    <th>Subscription Fee / mo</th>
                    <th>Commission Rate</th>
                    <th>Commission on Volume</th>
                    <th>Total Monthly Cost</th>
                  </tr>
                </thead>
                <tbody className="num">
                  <tr>
                    <td><strong>Free Starter</strong></td>
                    <td>{formatCurrency(0, currency)}</td>
                    <td>{rates.FREE}%</td>
                    <td>{formatCurrency((safeVol * rates.FREE) / 100, currency)}</td>
                    <td><strong>{formatCurrency(freeTotal, currency)}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>Standard</strong></td>
                    <td>{formatCurrency(stdMonthlyEffective, currency)}</td>
                    <td>{rates.STANDARD}%</td>
                    <td>{formatCurrency((safeVol * rates.STANDARD) / 100, currency)}</td>
                    <td><strong>{formatCurrency(stdTotal, currency)}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>Enterprise</strong></td>
                    <td>{formatCurrency(entMonthlyEffective, currency)}</td>
                    <td>{rates.ENTERPRISE}%</td>
                    <td>{formatCurrency((safeVol * rates.ENTERPRISE) / 100, currency)}</td>
                    <td><strong>{formatCurrency(entTotal, currency)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Billing & Eligibility FAQs */}
          <div className="grid-2" style={{ marginBottom: 28 }}>
            <div className="card">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={18} color="var(--color-primary)" /> How are subscription payments verified?
              </h3>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                When you request an upgrade in the Buyer Portal, the system generates an itemized PDF Proforma Invoice in Google Drive and emails a copy. Transfer via Bank/UPI and submit your transaction reference for rapid Admin verification—zero third-party card gateway surcharges.
              </p>
            </div>
            <div className="card">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={18} color="var(--color-primary)" /> Do farmers pay to list or match?
              </h3>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                Farmers and FPOs register and list harvests at zero subscription cost. Applicable transaction commission is transparently shown in the Net Realization waterfall before either side confirms a deal.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <ShareButtons shareText="Compare Buyer Subscription vs Commission pricing on Agricultural Demand Arbitrage:" />
            <Link to="/contact" className="btn btn-secondary">Need Custom FPO / Enterprise Onboarding?</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
