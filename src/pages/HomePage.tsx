/* ============================================================================
 * Agricultural Demand Arbitrage — Public Conversion Homepage
 * File: src/pages/HomePage.tsx
 * ============================================================================ */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sprout,
  Truck,
  Users
} from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { NetRealizationWaterfall, ShareButtons, StatusBadge } from '../components/SharedUI';
import { formatKg, formatUnitPrice } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';

export const HomePage: React.FC = () => {
  const { publicBootstrap } = useAuth();
  const currency = publicBootstrap?.currencyCode || 'USD';
  const topZones = (publicBootstrap?.marketSummary?.zones || []).slice(0, 4);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section
        className="section"
        style={{
          background: 'linear-gradient(135deg, #0f766e 0%, #115e59 55%, #0f172a 100%)',
          color: '#ffffff'
        }}
      >
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 36 }}>
            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(251, 191, 36, 0.2)',
                  color: '#fde68a',
                  marginBottom: 14
                }}
              >
                Spatial Price &amp; Demand Intelligence
              </span>
              <h1 style={{ color: '#ffffff', fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 16 }}>
                Sell to the Buyer Who Delivers the Highest <span style={{ color: '#fbbf24' }}>Net Realization</span>, Not Just the Highest Sticker Price.
              </h1>
              <p style={{ color: '#cbd5e1', fontSize: '1.08rem', marginBottom: 26, maxWidth: 580 }}>
                Discover what local farmers produce, what nearby buyers urgently need, where regional demand is underserved, and which buyer yields the best net return after road transport, shrinkage, and fees.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
                <Link to="/register?role=FARMER" className="btn btn-accent">
                  List Farm Supply <ArrowRight size={16} />
                </Link>
                <Link to="/register?role=BUYER" className="btn btn-primary" style={{ border: '1px solid rgba(255,255,255,0.35)' }}>
                  Post Buyer Demand
                </Link>
                <Link
                  to="/market-explorer"
                  className="btn btn-secondary"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.25)' }}
                >
                  Explore Underserved Zones
                </Link>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.86rem', color: '#e2e8f0' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} color="#fbbf24" /> Deterministic cost waterfall
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} color="#fbbf24" /> Automated Calendar &amp; Docs
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} color="#fbbf24" /> Free for farmers to list
                </span>
              </div>
            </div>

            {/* Custom Inline SVG Illustration + Illustrative Formula Diagram */}
            <div className="card" style={{ background: 'rgba(255,255,255,0.98)', color: 'var(--color-text)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                    Illustrative Formula Breakdown
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>How Net Realization Works</h3>
                </div>
                <span className="badge badge-warning">Formula Example</span>
              </div>

              <svg
                viewBox="0 0 460 120"
                role="img"
                aria-label="Farm to Buyer Arbitrage Network Illustration"
                style={{ width: '100%', height: 'auto', marginBottom: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}
              >
                <line x1="85" y1="60" x2="225" y2="30" stroke="#0f766e" strokeWidth="2.5" strokeDasharray="5,4" />
                <line x1="85" y1="60" x2="225" y2="92" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4,4" />
                <line x1="255" y1="30" x2="380" y2="60" stroke="#0f766e" strokeWidth="2.5" />
                <circle cx="70" cy="60" r="24" fill="#0f766e" />
                <text x="70" y="64" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">FARM</text>
                <rect x="195" y="14" width="90" height="32" rx="8" fill="#ccfbf1" stroke="#0f766e" strokeWidth="1.5" />
                <text x="240" y="34" textAnchor="middle" fill="#115e59" fontSize="10.5" fontWeight="700">Near Buyer A</text>
                <rect x="195" y="76" width="90" height="32" rx="8" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.5" />
                <text x="240" y="96" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="600">Far Buyer B</text>
                <circle cx="395" cy="60" r="26" fill="#d97706" />
                <text x="395" y="57" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">BEST</text>
                <text x="395" y="69" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">NET</text>
              </svg>

              <NetRealizationWaterfall
                currencyCode={currency}
                buyerOfferPerKg={0.43}
                transportCostPerKg={0.005}
                handlingShrinkagePerKg={0.024}
                commissionPct={publicBootstrap?.commissionRates?.STANDARD ?? 1.5}
                commissionPerKg={0.006}
                netRealizationPerKg={0.395}
                matchableQtyKg={5000}
                totalNetRealization={1975}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Public Market Gap Snapshot (Only shows real database zones) */}
      <section className="section-sm" style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>Live Underserved Demand Snapshot</h2>
              <p style={{ margin: 0 }}>Real-time aggregated supply vs. buyer demand gaps across active districts (no private data exposed).</p>
            </div>
            <Link to="/market-explorer" className="btn btn-secondary btn-sm">
              View All Districts <ArrowRight size={14} />
            </Link>
          </div>

          {topZones.length > 0 ? (
            <div className="grid-4">
              {topZones.map((z) => (
                <div key={`${z.commodity}-${z.district}`} className="card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <strong>{z.commodity}</strong>
                    <StatusBadge status={z.statusTag} />
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: 10 }}>
                    <MapPin size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {z.district}
                  </div>
                  <div className="num" style={{ fontSize: '0.86rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div>Unmet Gap: <strong>{formatKg(z.unmetDemandKg)}</strong></div>
                    <div>Fill Ratio: <strong>{z.fillRatioPct}%</strong></div>
                    <div>Avg Offer: <strong>{formatUnitPrice(z.avgBuyerOfferPerKg, currency)}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card" style={{ background: 'var(--color-surface-alt)', textAlign: 'center' }}>
              <p style={{ margin: 0 }}>
                No active supply listings or demand RFQs are published in this deployment yet.{' '}
                <Link to="/register">Register as a Farmer or Buyer</Link> to publish the first live market entries.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 40px' }}>
            <h2>How Agricultural Demand Arbitrage Works</h2>
            <p>Four automated steps from farm harvest listing to verified settlement.</p>
          </div>

          <div className="grid-4">
            <div className="card">
              <Sprout size={26} color="var(--color-primary)" style={{ marginBottom: 12 }} />
              <h3>1. Supply Discovery</h3>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>
                Farmers and FPOs submit harvest volume, grade, harvest window, and floor price via the web portal or low-bandwidth Google Form.
              </p>
            </div>
            <div className="card">
              <MapPin size={26} color="var(--color-accent)" style={{ marginBottom: 12 }} />
              <h3>2. Demand &amp; Gap Detection</h3>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>
                Processors, wholesalers, and retailers post delivered-price RFQs. The engine highlights underserved commodities and districts.
              </p>
            </div>
            <div className="card">
              <Calculator size={26} color="var(--color-primary)" style={{ marginBottom: 12 }} />
              <h3>3. Net Realization Rank</h3>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>
                For every compatible buyer, we deduct road distance transport, loading/shrinkage, and commission to rank true net return.
              </p>
            </div>
            <div className="card">
              <CalendarCheck size={26} color="var(--color-accent)" style={{ marginBottom: 12 }} />
              <h3>4. Scheduled Settlement</h3>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>
                Dual confirmation atomically locks volume, generates a Google Doc deal slip, schedules a Calendar pickup, and issues invoices.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Farmer vs Buyer Benefits */}
      <section className="section" style={{ background: 'var(--color-surface)', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <div className="grid-2">
            <div className="card card-highlight">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Users size={22} color="var(--color-primary)" />
                <h3 style={{ margin: 0 }}>For Local Farmers &amp; FPOs</h3>
              </div>
              <ul style={{ paddingLeft: 18, margin: '0 0 18px', color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <li>Free to list harvest lots via Web App or Google Form.</li>
                <li>Side-by-side comparison of nearby buyers ranked by <strong>Net Realization</strong>.</li>
                <li>Instant visibility into underserved crops and districts before harvest.</li>
                <li>Automated pickup calendar invites and documented deal confirmations.</li>
              </ul>
              <Link to="/register?role=FARMER" className="btn btn-primary btn-sm">
                Join as a Farmer / FPO
              </Link>
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Truck size={22} color="var(--color-accent)" />
                <h3 style={{ margin: 0 }}>For Nearby Commercial Buyers</h3>
              </div>
              <ul style={{ paddingLeft: 18, margin: '0 0 18px', color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <li>Source directly from local farmers matching your grade and delivery window.</li>
                <li>Identify underserved procurement zones early to adjust bids and win supply.</li>
                <li>Choose per-transaction commission or subscribe to lower fees to <strong>{publicBootstrap?.commissionRates?.ENTERPRISE ?? 0.75}%</strong>.</li>
                <li>Automated PDF invoices and unified receiving/deal tracking.</li>
              </ul>
              <Link to="/pricing" className="btn btn-secondary btn-sm">
                Compare Buyer Plans &amp; Commissions
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Honest Pilot Feedback Placeholder */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'stretch' }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <ShieldCheck size={22} color="var(--color-primary)" />
                <h3 style={{ margin: 0 }}>Built for Auditability &amp; Privacy</h3>
              </div>
              <p style={{ fontSize: '0.94rem' }}>
                All financial formulas, transport benchmarks, shrinkage allowances, and commission tiers are deterministic and published transparently. Counterparty contact details stay isolated until both sides confirm a match.
              </p>
              <Link to="/how-it-works" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
                Inspect the Exact Arbitrage Formula <ArrowRight size={14} />
              </Link>
            </div>

            <div className="card" style={{ background: 'var(--color-surface-alt)', borderStyle: 'dashed' }}>
              <span className="badge badge-neutral" style={{ marginBottom: 8 }}>
                Verified Partner Feedback Placeholder
              </span>
              <h3 style={{ fontSize: '1.05rem' }}>Real Settled-Deal Reviews Only</h3>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>
                We never publish fabricated testimonials or unverified yield claims. Verified feedback from confirmed farmer and buyer settlements will appear here as transactions complete on this deployment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Conversion CTA + Social Sharing */}
      <section className="section-sm">
        <div className="container">
          <div className="card" style={{ background: 'var(--color-primary-soft)', borderColor: '#99f6e4', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
            <div>
              <h2 style={{ marginBottom: 6 }}>Ready to Capture Better Local Net Realization?</h2>
              <p style={{ margin: 0, maxWidth: 620 }}>
                Register in under two minutes or share this platform with your local FPO, cooperative, or procurement network.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to="/register" className="btn btn-primary">Create Free Account</Link>
                <Link to="/contact" className="btn btn-secondary">Request B2B Onboarding</Link>
              </div>
              <ShareButtons shareText="Compare nearby agricultural buyers by true net realization on Agricultural Demand Arbitrage:" />
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
