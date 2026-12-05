/* ============================================================================
 * Agricultural Demand Arbitrage — Informational, Contact & Legal Pages
 * File: src/pages/InfoPages.tsx
 * ============================================================================ */

import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail, MessageSquare, Search, Shield } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { formatUnitPrice, FRONTEND_CONFIG } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';

export const HowItWorksPage: React.FC = () => {
  const { publicBootstrap } = useAuth();
  const currency = publicBootstrap?.currencyCode || 'USD';
  const rates = publicBootstrap?.logisticsRates || [];

  return (
    <PublicLayout>
      <section className="section">
        <div className="container">
          <div style={{ maxWidth: 760, marginBottom: 32 }}>
            <span className="badge badge-info" style={{ marginBottom: 10 }}>Deterministic Methodology</span>
            <h1>How Net Realization &amp; Underserved Arbitrage Work</h1>
            <p>
              Headline buyer prices often mislead farmers when transport distance, loading, shrinkage, and fees are hidden. Our engine computes every deduction transparently before you accept any offer.
            </p>
          </div>

          <div className="card" style={{ marginBottom: 28 }}>
            <h3>Exact Deterministic Formula</h3>
            <div className="waterfall-box" style={{ fontFamily: 'monospace', fontSize: '0.88rem' }}>
              <div>1. Road Distance (km) = Haversine(Farm Lat/Lng, Buyer Hub Lat/Lng) × Road Tortuosity Factor</div>
              <div>2. Transport Cost (/kg) = (Road Distance × Rate per km per Ton) ÷ 1,000</div>
              <div>3. Handling &amp; Shrinkage (/kg) = Base Loading (/kg) + (Buyer Offer × Shrinkage % ÷ 100)</div>
              <div>4. Platform Commission (/kg) = Buyer Offer × (Buyer Tier Commission % ÷ 100)</div>
              <div>5. Net Realization (/kg) = Buyer Offer − Transport − Handling/Shrinkage − Commission</div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 28 }}>
            <h3>Active Commodity Logistics Benchmarks ({currency})</h3>
            <p style={{ fontSize: '0.9rem' }}>
              Maintained transparently by platform operations in <code>LogisticsRates</code>:
            </p>
            {rates.length > 0 ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Base Loading / kg</th>
                      <th>Transport / km / Ton</th>
                      <th>Road Factor</th>
                      <th>Default Shrinkage</th>
                      <th>Max Radius</th>
                    </tr>
                  </thead>
                  <tbody className="num">
                    {rates.map((r) => (
                      <tr key={r.rateId}>
                        <td><strong>{r.commodityCategory}</strong></td>
                        <td>{formatUnitPrice(r.baseLoadingPerKg, currency)}</td>
                        <td>{formatUnitPrice(r.transportPerKmPerTon, currency).replace('/kg', '')}</td>
                        <td>{r.roadTortuosityFactor}×</td>
                        <td>{r.defaultShrinkagePct}%</td>
                        <td>{r.maxEffectiveRadiusKm} km</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
                Connect the Apps Script backend to display live configured benchmark rates.
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/register?role=FARMER" className="btn btn-primary">List Your Harvest</Link>
            <Link to="/market-explorer" className="btn btn-secondary">Explore Live Demand Gaps</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export const AboutPage: React.FC = () => (
  <PublicLayout>
    <section className="section">
      <div className="container" style={{ maxWidth: 860 }}>
        <span className="badge badge-success" style={{ marginBottom: 10 }}>About the Platform</span>
        <h1>Eliminating Local Agricultural Price &amp; Demand Blind Spots</h1>
        <p style={{ fontSize: '1.05rem' }}>
          {FRONTEND_CONFIG.APP_NAME} was architected to solve two persistent market failures in local agri-trade: farmers selling below true potential because they cannot compare delivered net returns across nearby buyers, and regional buyers struggling with unfulfilled procurement needs in underserved districts.
        </p>

        <div className="grid-2" style={{ marginTop: 28 }}>
          <div className="card">
            <h3>Zero Black-Box Pricing</h3>
            <p style={{ margin: 0, fontSize: '0.92rem' }}>
              Every arbitrage ranking is computed using verifiable mathematical formulas—never opaque AI guesses. Optional Gemini AI briefings strictly summarize anonymized market gaps.
            </p>
          </div>
          <div className="card">
            <h3>Low-Cost Automated Operations</h3>
            <p style={{ margin: 0, fontSize: '0.92rem' }}>
              Built on Google Apps Script, Sheets, Drive, Calendar, and Gmail free-tier infrastructure so operational savings translate into lower transaction commissions.
            </p>
          </div>
        </div>
      </div>
    </section>
  </PublicLayout>
);

const FAQ_ITEMS = [
  {
    q: 'Why does the highest buyer offer not always rank #1 for farmers?',
    a: 'A buyer 140 km away offering $0.45/kg can yield lower Net Realization than a buyer 20 km away offering $0.43/kg once road transport, higher perishable shrinkage, and commission are deducted.'
  },
  {
    q: 'When are farmer and buyer contact details shared?',
    a: 'Counterparty names, phone numbers, emails, and exact hub/farm addresses remain hidden during discovery and matching. They are shared only after both parties explicitly confirm a match into a Deal.'
  },
  {
    q: 'How can rural farmers without smartphones or web access submit supply?',
    a: 'Local field agents or farmers can submit harvest lots via the linked Google Form intake, which automatically normalizes commodities and generates buyer matches.'
  },
  {
    q: 'How are subscription and commission invoices paid?',
    a: 'The platform generates an itemized PDF Proforma Invoice in Google Drive. Buyers transfer via Bank Transfer or UPI and submit the transaction reference for Admin human approval.'
  },
  {
    q: 'Is private farmer or buyer data sent to Google Gemini AI?',
    a: 'Never. Only aggregated, anonymized commodity and district totals are sent for executive market gap briefings, and all features include deterministic fallbacks.'
  }
];

export const FaqsPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const filtered = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          <h1>Frequently Asked Questions</h1>
          <p>Answers on deterministic arbitrage math, counterparty privacy, rural onboarding, and billing.</p>

          <div style={{ position: 'relative', marginBottom: 24 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--color-text-muted)' }} />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search FAQs..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filtered.map((item) => (
              <div key={item.q} className="card">
                <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>{item.q}</h3>
                <p style={{ margin: 0, fontSize: '0.92rem' }}>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export const ContactPage: React.FC = () => {
  const { showToast, user } = useAuth();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'LEAD' | 'SUPPORT'>('LEAD');
  const [busy, setBusy] = useState(false);
  const [submittedRef, setSubmittedRef] = useState('');

  const [leadForm, setLeadForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    organization: '',
    interestType: 'BUYER_DEMO' as 'BUYER_DEMO' | 'FPO_ONBOARDING' | 'MARKET_BRIEF' | 'PARTNERSHIP',
    commodityInterest: '',
    district: ''
  });

  const [ticketForm, setTicketForm] = useState({
    contactEmail: user?.email || '',
    subject: '',
    category: 'GENERAL' as 'GENERAL' | 'DISPUTE' | 'BILLING' | 'TECHNICAL',
    relatedDealId: '',
    message: ''
  });

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.submitPublicLead({
        ...leadForm,
        utmSource: searchParams.get('utm_source') || '',
        utmCampaign: searchParams.get('utm_campaign') || ''
      });
      setSubmittedRef(res.leadId);
      showToast('Inquiry submitted! Check your email for confirmation.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit inquiry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.submitSupportTicket(ticketForm);
      setSubmittedRef(res.ticketId);
      showToast('Support ticket opened successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to open ticket.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 780 }}>
          <h1>Contact, Onboarding &amp; Support</h1>
          <p>Request FPO/Buyer onboarding, subscribe to underserved market briefs, or open a support ticket.</p>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn${mode === 'LEAD' ? ' active' : ''}`}
              onClick={() => { setMode('LEAD'); setSubmittedRef(''); }}
            >
              <Mail size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Onboarding &amp; Market Brief Inquiry
            </button>
            <button
              type="button"
              className={`tab-btn${mode === 'SUPPORT' ? ' active' : ''}`}
              onClick={() => { setMode('SUPPORT'); setSubmittedRef(''); }}
            >
              <MessageSquare size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Support &amp; Dispute Ticket
            </button>
          </div>

          {submittedRef && (
            <div className="alert-banner alert-success">
              <CheckCircle2 size={18} />
              <div>
                <strong>Received!</strong> Your reference ID is <code>{submittedRef}</code>.
              </div>
            </div>
          )}

          {mode === 'LEAD' ? (
            <form className="card form-grid" onSubmit={handleLeadSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  required
                  className="input"
                  value={leadForm.fullName}
                  onChange={(e) => setLeadForm({ ...leadForm, fullName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Work / Contact Email *</label>
                <input
                  required
                  type="email"
                  className="input"
                  value={leadForm.email}
                  onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone / WhatsApp</label>
                <input
                  className="input"
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Organization / FPO Name</label>
                <input
                  className="input"
                  value={leadForm.organization}
                  onChange={(e) => setLeadForm({ ...leadForm, organization: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Inquiry Type *</label>
                <select
                  className="select"
                  value={leadForm.interestType}
                  onChange={(e) => setLeadForm({ ...leadForm, interestType: e.target.value as typeof leadForm.interestType })}
                >
                  <option value="BUYER_DEMO">Buyer Procurement Onboarding</option>
                  <option value="FPO_ONBOARDING">Farmer / FPO Collective Onboarding</option>
                  <option value="MARKET_BRIEF">Underserved Market Brief Updates</option>
                  <option value="PARTNERSHIP">Logistics / Regional Partnership</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Primary Commodity &amp; District</label>
                <input
                  className="input"
                  placeholder="e.g., Onion — Nashik"
                  value={leadForm.commodityInterest}
                  onChange={(e) => setLeadForm({ ...leadForm, commodityInterest: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Submitting...' : 'Submit Inquiry'}
                </button>
              </div>
            </form>
          ) : (
            <form className="card form-grid" onSubmit={handleTicketSubmit}>
              <div className="form-group">
                <label className="form-label">Contact Email *</label>
                <input
                  required
                  type="email"
                  className="input"
                  value={ticketForm.contactEmail}
                  onChange={(e) => setTicketForm({ ...ticketForm, contactEmail: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="select"
                  value={ticketForm.category}
                  onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value as typeof ticketForm.category })}
                >
                  <option value="GENERAL">General Inquiry</option>
                  <option value="DISPUTE">Deal Weight / Quality Dispute</option>
                  <option value="BILLING">Subscription / Commission Billing</option>
                  <option value="TECHNICAL">Technical Issue</option>
                </select>
              </div>
              <div className="form-group full">
                <label className="form-label">Subject *</label>
                <input
                  required
                  className="input"
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Related Deal ID (optional)</label>
                <input
                  className="input"
                  value={ticketForm.relatedDealId}
                  onChange={(e) => setTicketForm({ ...ticketForm, relatedDealId: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Message *</label>
                <textarea
                  required
                  rows={4}
                  className="textarea"
                  value={ticketForm.message}
                  onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Submitting...' : 'Open Support Ticket'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};

export const TermsPage: React.FC = () => (
  <PublicLayout>
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1>Terms &amp; Conditions</h1>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p><strong>1. Facilitation Role:</strong> {FRONTEND_CONFIG.APP_NAME} operates as a market intelligence, arbitrage matching, and deal facilitation platform connecting independent farmers/FPOs and commercial buyers.</p>
          <p><strong>2. Deterministic Estimates:</strong> Net Realization figures deduct estimated road transport, base loading, shrinkage tolerances, and applicable commission rates from buyer offers. Final settlement adjusts for verified delivered weight and grade upon receiving.</p>
          <p><strong>3. Commissions &amp; Subscriptions:</strong> Buyer subscriptions reduce transaction commission percentages during active periods. Unpaid commission invoices or unverified payment references may result in account suspension.</p>
          <p style={{ margin: 0 }}><strong>4. Acceptable Use:</strong> Automated scraping, false supply listings, or bypassing confirmed platform settlements is prohibited.</p>
        </div>
      </div>
    </section>
  </PublicLayout>
);

export const PrivacyPage: React.FC = () => (
  <PublicLayout>
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Shield size={24} color="var(--color-primary)" />
          <h1 style={{ margin: 0 }}>Privacy Policy</h1>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p><strong>1. Data Isolation:</strong> Personal contact details (full name, email, phone, street address) are never displayed on public pages and are isolated between counterparties until both parties confirm a Deal.</p>
          <p><strong>2. Security Controls:</strong> Passwords are stored exclusively as iterated salted SHA-256 digests. Sessions use expiring hashed tokens enforced on the Google Apps Script backend.</p>
          <p><strong>3. Google Infrastructure &amp; Gemini AI:</strong> Operational data is stored in the platform owner's Google Sheets and Drive workspace. No personally identifiable information (PII) is transmitted to Google Gemini AI endpoints.</p>
          <p style={{ margin: 0 }}><strong>4. Auditability:</strong> Administrative actions and deal state transitions are recorded in immutable audit logs.</p>
        </div>
      </div>
    </section>
  </PublicLayout>
);
