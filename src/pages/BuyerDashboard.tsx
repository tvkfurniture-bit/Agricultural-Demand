/* ============================================================================
 * Agricultural Demand Arbitrage — Buyer Procurement & Subscription Portal
 * File: src/pages/BuyerDashboard.tsx
 * ============================================================================ */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  ClipboardList,
  CreditCard,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  Truck
} from 'lucide-react';
import { DashboardShell, type SidebarItem } from '../components/Layout';
import {
  ConfirmModal,
  EmptyState,
  LoadingSkeleton,
  ShareButtons,
  StatCard,
  StatusBadge
} from '../components/SharedUI';
import {
  formatCurrency,
  formatKg,
  formatShortDate,
  formatUnitPrice,
  FRONTEND_CONFIG
} from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type {
  BillingCycle,
  BuyerDashboardData,
  BuyerMatchItem,
  BuyerType,
  DealRecord,
  SupportTicket
} from '../types/domain';

export const BuyerDashboard: React.FC = () => {
  const { user, publicBootstrap, showToast, refreshMe } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<BuyerDashboardData | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [demandForm, setDemandForm] = useState({
    commodity: 'Tomato',
    minGrade: 'B',
    requiredQtyKg: '2000',
    offeredPricePerKg: '0.45',
    deliveryDistrict: '',
    neededByDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
    paymentTerms: 'Within 48 hours of verified delivery',
    shrinkageTolerancePct: '2'
  });

  const [profileForm, setProfileForm] = useState({
    companyName: '',
    buyerType: 'PROCESSOR' as BuyerType,
    district: '',
    state: '',
    hubAddress: '',
    latitude: '0',
    longitude: '0'
  });

  const [upgradeForm, setUpgradeForm] = useState({
    planTier: 'STANDARD' as 'STANDARD' | 'ENTERPRISE',
    billingCycle: 'MONTHLY' as BillingCycle
  });

  const [paymentRefInput, setPaymentRefInput] = useState<Record<string, string>>({});
  const [commRefInput, setCommRefInput] = useState<Record<string, string>>({});

  const [confirmMatch, setConfirmMatch] = useState<BuyerMatchItem | null>(null);
  const [pickupDate, setPickupDate] = useState(
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );

  const [settleDeal, setSettleDeal] = useState<DealRecord | null>(null);
  const [settledQtyInput, setSettledQtyInput] = useState('');

  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'GENERAL' as 'GENERAL' | 'DISPUTE' | 'BILLING' | 'TECHNICAL',
    relatedDealId: '',
    message: ''
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, tRes] = await Promise.all([
        apiClient.getBuyerDashboard(),
        apiClient.listMySupportTickets()
      ]);
      setData(dash);
      setTickets(tRes.tickets || []);
      setDemandForm((prev) => ({
        ...prev,
        deliveryDistrict: prev.deliveryDistrict || dash.buyerProfile.district
      }));
      setProfileForm({
        companyName: dash.buyerProfile.companyName,
        buyerType: dash.buyerProfile.buyerType,
        district: dash.buyerProfile.district,
        state: dash.buyerProfile.state,
        hubAddress: dash.buyerProfile.hubAddress,
        latitude: String(dash.buyerProfile.latitude),
        longitude: String(dash.buyerProfile.longitude)
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load Buyer dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const currency = data?.currencyCode || 'USD';
  const buyer = data?.buyerProfile;
  const openDemands = (data?.demands || []).filter((d) => d.status === 'OPEN' || d.status === 'PARTIAL');

  const rfqLimit =
    buyer?.subscriptionStatus === 'ACTIVE' && buyer.subscriptionTier === 'ENTERPRISE'
      ? publicBootstrap?.planPricing?.RFQ_LIMIT_ENTERPRISE || 9999
      : buyer?.subscriptionStatus === 'ACTIVE' && buyer.subscriptionTier === 'STANDARD'
      ? publicBootstrap?.planPricing?.RFQ_LIMIT_STANDARD || 15
      : publicBootstrap?.planPricing?.RFQ_LIMIT_FREE || 2;

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { id: 'demand', label: 'Demand RFQs', icon: <ClipboardList size={17} />, badge: openDemands.length },
    { id: 'matches', label: 'Matched Supply', icon: <PackageCheck size={17} />, badge: data?.matches?.length || 0 },
    { id: 'underserved', label: 'Underserved Zones', icon: <MapPin size={17} /> },
    { id: 'deals', label: 'Deals & Receiving', icon: <Truck size={17} />, badge: data?.deals?.length || 0 },
    { id: 'billing', label: 'Subscription & Invoices', icon: <CreditCard size={17} /> },
    { id: 'profile', label: 'Company & Hub', icon: <Building2 size={17} /> },
    { id: 'support', label: 'Support', icon: <HelpCircle size={17} /> }
  ];

  const handleCreateDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.createDemand({
        commodity: demandForm.commodity,
        minGrade: demandForm.minGrade,
        requiredQtyKg: Number(demandForm.requiredQtyKg),
        offeredPricePerKg: Number(demandForm.offeredPricePerKg),
        deliveryDistrict: demandForm.deliveryDistrict,
        neededByDate: demandForm.neededByDate,
        paymentTerms: demandForm.paymentTerms,
        shrinkageTolerancePct: Number(demandForm.shrinkageTolerancePct)
      });
      showToast(
        `RFQ posted! Found ${res.generatedMatchesCount} compatible local supply match(es).`,
        'success'
      );
      await loadDashboard();
      setActiveTab('matches');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to post RFQ.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseOrReopenDemand = async (demandId: string, currentStatus: string) => {
    setBusy(true);
    try {
      await apiClient.updateDemand({
        demandId,
        status: currentStatus === 'CLOSED' ? 'OPEN' : 'CLOSED'
      });
      showToast('Demand RFQ status updated.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmMatch = async () => {
    if (!confirmMatch) return;
    setBusy(true);
    try {
      const res = await apiClient.confirmArbitrageMatch({
        matchId: confirmMatch.matchId,
        pickupDate
      });
      showToast(
        res.deal
          ? 'Deal locked! Calendar pickup scheduled & Deal Doc generated.'
          : 'Match confirmed! Farmer has been notified to lock the deal.',
        'success'
      );
      setConfirmMatch(null);
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not confirm match.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkDelivered = async (dealId: string) => {
    setBusy(true);
    try {
      await apiClient.updateDealStatus({ dealId, status: 'DELIVERED' });
      showToast('Deal marked DELIVERED. Proceed to settlement once weight is verified.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSettleDeal = async () => {
    if (!settleDeal) return;
    setBusy(true);
    try {
      await apiClient.updateDealStatus({
        dealId: settleDeal.dealId,
        status: 'SETTLED',
        settledQtyKg: settledQtyInput ? Number(settledQtyInput) : settleDeal.agreedQtyKg
      });
      showToast('Deal settled and commission invoice generated!', 'success');
      setSettleDeal(null);
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Settlement failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.requestSubscriptionUpgrade(upgradeForm);
      showToast('Proforma invoice generated! Submit payment reference once transferred.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upgrade request failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitSubProof = async (subId: string) => {
    const ref = (paymentRefInput[subId] || '').trim();
    if (!ref) {
      showToast('Enter a valid Bank/UPI transaction reference.', 'error');
      return;
    }
    setBusy(true);
    try {
      await apiClient.submitSubscriptionPaymentProof({ subId, paymentReference: ref });
      showToast('Payment reference submitted for Admin verification.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitCommProof = async (ledgerId: string) => {
    const ref = (commRefInput[ledgerId] || '').trim();
    if (!ref) {
      showToast('Enter a valid Bank/UPI transaction reference.', 'error');
      return;
    }
    setBusy(true);
    try {
      await apiClient.submitCommissionPaymentProof({ ledgerId, paymentReference: ref });
      showToast('Commission payment reference submitted for Admin review.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.updateBuyerProfile({
        companyName: profileForm.companyName,
        buyerType: profileForm.buyerType,
        district: profileForm.district,
        state: profileForm.state,
        hubAddress: profileForm.hubAddress,
        latitude: Number(profileForm.latitude),
        longitude: Number(profileForm.longitude)
      });
      await refreshMe();
      await loadDashboard();
      showToast('Buyer profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Profile update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.submitSupportTicket(ticketForm);
      setTicketForm({ subject: '', category: 'GENERAL', relatedDealId: '', message: '' });
      showToast('Support ticket submitted.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ticket submission failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const referralUrl =
    typeof window !== 'undefined' && user
      ? `${window.location.origin}${window.location.pathname}#/register?ref=${user.referralCode}`
      : '';

  return (
    <DashboardShell
      title={`Buyer Portal — ${buyer?.companyName || user?.fullName || ''}`}
      subtitle="Post procurement RFQs, discover underserved sourcing zones, lock supply matches, and manage billing."
      sidebarItems={sidebarItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={14} /> Refresh Workspace
        </button>
      </div>

      {loading && !data ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <>
          {activeTab === 'overview' && data && buyer && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-4">
                <StatCard label="Open RFQs" value={openDemands.length} icon={<ClipboardList size={18} />} />
                <StatCard
                  label="Monthly RFQ Quota"
                  value={`${buyer.monthlyRfqCount || 0} / ${rfqLimit >= 9999 ? '∞' : rfqLimit}`}
                  sub={`Reset month: ${buyer.rfqResetMonth}`}
                />
                <StatCard label="Matched Supply Lots" value={data.matches.length} icon={<PackageCheck size={18} />} />
                <StatCard
                  label="Subscription Plan"
                  value={buyer.subscriptionTier}
                  sub={
                    buyer.subscriptionExpiresAt
                      ? `Expires ${formatShortDate(buyer.subscriptionExpiresAt)}`
                      : 'Free pay-per-deal tier'
                  }
                  icon={<CreditCard size={18} />}
                />
              </div>

              <div className="grid-2">
                <div className="card">
                  <h3>Actionable Supply Matches</h3>
                  {data.matches.length === 0 ? (
                    <EmptyState
                      title="No Matched Supply Yet"
                      description="Post a procurement RFQ to automatically match with nearby farmer harvest lots."
                      action={
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('demand')}>
                          <PlusCircle size={15} /> Post Procurement RFQ
                        </button>
                      }
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {data.matches.slice(0, 4).map((m) => (
                        <div key={m.matchId} style={{ padding: 12, borderRadius: 8, background: 'var(--color-surface-alt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                          <div>
                            <strong>{m.commodity} (Grade {m.supplyGrade})</strong> · {m.supplyDistrict} ({m.distanceKm} km)
                            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                              {formatKg(m.matchableQtyKg)} · Offer {formatUnitPrice(m.buyerOfferPerKg, currency)}
                            </div>
                          </div>
                          <StatusBadge status={m.status} />
                        </div>
                      ))}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('matches')}>
                        Review All Matches
                      </button>
                    </div>
                  )}
                </div>

                <div className="card">
                  <h3>Top Underserved Sourcing Gaps</h3>
                  {data.underservedZones.length === 0 ? (
                    <p style={{ color: 'var(--color-text-muted)' }}>No active market gap zones yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {data.underservedZones.slice(0, 5).map((z) => (
                        <div key={`${z.commodity}-${z.district}`} style={{ padding: 10, borderRadius: 8, background: 'var(--color-surface-alt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong>{z.commodity}</strong> in {z.district}
                            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                              Fill ratio {z.fillRatioPct}% · Unmet {formatKg(z.unmetDemandKg)}
                            </div>
                          </div>
                          <StatusBadge status={z.statusTag} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'demand' && data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <form className="card form-grid" onSubmit={handleCreateDemand}>
                <div className="form-group full">
                  <h3 style={{ margin: 0 }}>Post New Procurement Demand (RFQ)</h3>
                </div>

                <div className="form-group">
                  <label className="form-label">Commodity *</label>
                  <input
                    required
                    list="buyer-commodities"
                    className="input"
                    value={demandForm.commodity}
                    onChange={(e) => setDemandForm({ ...demandForm, commodity: e.target.value })}
                  />
                  <datalist id="buyer-commodities">
                    {FRONTEND_CONFIG.COMMODITY_SUGGESTIONS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div className="form-group">
                  <label className="form-label">Minimum Acceptable Grade *</label>
                  <select
                    className="select"
                    value={demandForm.minGrade}
                    onChange={(e) => setDemandForm({ ...demandForm, minGrade: e.target.value })}
                  >
                    <option value="A">Grade A only</option>
                    <option value="B">Grade B or better</option>
                    <option value="C">Grade C or better (All grades)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Required Quantity (kg) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    step="0.1"
                    className="input num"
                    value={demandForm.requiredQtyKg}
                    onChange={(e) => setDemandForm({ ...demandForm, requiredQtyKg: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Delivered Offer Price ({currency}/kg) *</label>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step="0.001"
                    className="input num"
                    value={demandForm.offeredPricePerKg}
                    onChange={(e) => setDemandForm({ ...demandForm, offeredPricePerKg: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Receiving District</label>
                  <input
                    className="input"
                    value={demandForm.deliveryDistrict}
                    onChange={(e) => setDemandForm({ ...demandForm, deliveryDistrict: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Needed By Date *</label>
                  <input
                    required
                    type="date"
                    className="input"
                    value={demandForm.neededByDate}
                    onChange={(e) => setDemandForm({ ...demandForm, neededByDate: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <input
                    className="input"
                    value={demandForm.paymentTerms}
                    onChange={(e) => setDemandForm({ ...demandForm, paymentTerms: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Shrinkage / Quality Allowance (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step="0.5"
                    className="input num"
                    value={demandForm.shrinkageTolerancePct}
                    onChange={(e) => setDemandForm({ ...demandForm, shrinkageTolerancePct: e.target.value })}
                  />
                </div>

                <div className="form-group full">
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    <PlusCircle size={16} /> {busy ? 'Posting RFQ...' : 'Post RFQ & Find Supply'}
                  </button>
                </div>
              </form>

              <div className="card">
                <h3>My Demand RFQs</h3>
                {data.demands.length === 0 ? (
                  <EmptyState title="No RFQs posted yet" description="Create your first RFQ above to discover nearby supply." />
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Commodity</th>
                          <th>Min Grade</th>
                          <th>Unfilled / Total</th>
                          <th>Delivered Offer</th>
                          <th>Needed By</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.demands.map((d) => (
                          <tr key={d.demandId}>
                            <td><strong>{d.commodity}</strong></td>
                            <td>{d.minGrade}</td>
                            <td>{formatKg(d.unfilledQtyKg)} / {formatKg(d.requiredQtyKg)}</td>
                            <td>{formatUnitPrice(d.offeredPricePerKg, currency)}</td>
                            <td>{formatShortDate(d.neededByDate)}</td>
                            <td><StatusBadge status={d.status} /></td>
                            <td>
                              {d.status !== 'FULFILLED' && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={busy}
                                  onClick={() => handleCloseOrReopenDemand(d.demandId, d.status)}
                                >
                                  {d.status === 'CLOSED' ? 'Reopen' : 'Close'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'matches' && data && (
            <div className="card">
              <h3>Matched Local Supply Lots</h3>
              <p style={{ fontSize: '0.9rem' }}>
                Matches marked <strong>FARMER ACCEPTED</strong> are ready for immediate deal lock &amp; pickup scheduling.
              </p>
              {data.matches.length === 0 ? (
                <EmptyState title="No matched supply lots" description="Post an active RFQ or broaden your offered price / grade tolerance." />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Commodity &amp; Grade</th>
                        <th>Origin District</th>
                        <th>Distance</th>
                        <th>Matchable Qty</th>
                        <th>Your Offer</th>
                        <th>Est. Farmer Net</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody className="num">
                      {data.matches.map((m) => (
                        <tr key={m.matchId}>
                          <td>
                            <strong>{m.commodity}</strong> (Grade {m.supplyGrade})
                            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{m.packaging}</div>
                          </td>
                          <td>{m.supplyDistrict}</td>
                          <td>{m.distanceKm} km</td>
                          <td>{formatKg(m.matchableQtyKg)}</td>
                          <td>{formatUnitPrice(m.buyerOfferPerKg, currency)}</td>
                          <td>{formatUnitPrice(m.netRealizationPerKg, currency)}</td>
                          <td><StatusBadge status={m.status} /></td>
                          <td>
                            {m.status === 'BUYER_CONFIRMED' ? (
                              <span className="badge badge-info">Awaiting Farmer</span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={busy}
                                onClick={() => setConfirmMatch(m)}
                              >
                                {m.status === 'FARMER_ACCEPTED' ? 'Lock Deal Now' : 'Confirm Interest'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'underserved' && data && (
            <div className="card">
              <h3>Regional Underserved Demand &amp; Supply Density</h3>
              <p style={{ fontSize: '0.9rem' }}>
                Districts tagged <code>CRITICAL_GAP</code> or <code>UNDERSERVED</code> indicate tight local supply where competitive bids or neighbor-district sourcing is advantageous.
              </p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Commodity</th>
                      <th>District</th>
                      <th>Status</th>
                      <th>Supply</th>
                      <th>Demand</th>
                      <th>Fill %</th>
                      <th>Avg Offer</th>
                    </tr>
                  </thead>
                  <tbody className="num">
                    {data.underservedZones.map((z) => (
                      <tr key={`${z.commodity}-${z.district}`}>
                        <td><strong>{z.commodity}</strong></td>
                        <td>{z.district}</td>
                        <td><StatusBadge status={z.statusTag} /></td>
                        <td>{formatKg(z.totalSupplyKg)}</td>
                        <td>{formatKg(z.totalDemandKg)}</td>
                        <td>{z.fillRatioPct}%</td>
                        <td>{formatUnitPrice(z.avgBuyerOfferPerKg, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'deals' && data && (
            <div className="card">
              <h3>Confirmed Deals &amp; Receiving</h3>
              {data.deals.length === 0 ? (
                <EmptyState title="No confirmed deals yet" description="Confirm a supply match to schedule pickup and generate a Deal Confirmation doc." />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Deal ID</th>
                        <th>Supplier &amp; Origin</th>
                        <th>Agreed Qty</th>
                        <th>Gross Value</th>
                        <th>Pickup</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="num">
                      {data.deals.map((d) => (
                        <tr key={d.dealId}>
                          <td><code>{d.dealId.slice(0, 8)}</code></td>
                          <td>
                            <strong>{d.counterpartyName}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                              {d.originLocation} · {d.counterpartyPhone}
                            </div>
                          </td>
                          <td>{formatKg(d.settledQtyKg > 0 ? d.settledQtyKg : d.agreedQtyKg)}</td>
                          <td>{formatCurrency(d.grossDealValue, currency)}</td>
                          <td>{formatShortDate(d.pickupDate)}</td>
                          <td><StatusBadge status={d.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {d.confirmationDocUrl && (
                                <a href={d.confirmationDocUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                                  Doc <ExternalLink size={12} />
                                </a>
                              )}
                              {(d.status === 'CONFIRMED' || d.status === 'SCHEDULED') && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={busy}
                                  onClick={() => handleMarkDelivered(d.dealId)}
                                >
                                  Mark Delivered
                                </button>
                              )}
                              {['CONFIRMED', 'SCHEDULED', 'DELIVERED'].includes(d.status) && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={busy}
                                  onClick={() => {
                                    setSettleDeal(d);
                                    setSettledQtyInput(String(d.agreedQtyKg));
                                  }}
                                >
                                  Settle Deal
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'billing' && data && buyer && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-2">
                <div className="card card-highlight">
                  <h3>Current Subscription: {buyer.subscriptionTier}</h3>
                  <p style={{ fontSize: '0.9rem' }}>
                    Status: <StatusBadge status={buyer.subscriptionStatus} />{' '}
                    {buyer.subscriptionExpiresAt && `· Valid until ${formatShortDate(buyer.subscriptionExpiresAt)}`}
                  </p>
                  <div className="alert-banner alert-info" style={{ marginBottom: 0 }}>
                    <span>{data.paymentInstructions}</span>
                  </div>
                </div>

                <form className="card form-grid" onSubmit={handleRequestUpgrade}>
                  <div className="form-group full">
                    <h3 style={{ margin: 0 }}>Upgrade / Renew Subscription</h3>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Plan Tier</label>
                    <select
                      className="select"
                      value={upgradeForm.planTier}
                      onChange={(e) => setUpgradeForm({ ...upgradeForm, planTier: e.target.value as 'STANDARD' | 'ENTERPRISE' })}
                    >
                      <option value="STANDARD">Standard ({publicBootstrap?.commissionRates?.STANDARD ?? 1.5}% commission)</option>
                      <option value="ENTERPRISE">Enterprise ({publicBootstrap?.commissionRates?.ENTERPRISE ?? 0.75}% commission)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Billing Cycle</label>
                    <select
                      className="select"
                      value={upgradeForm.billingCycle}
                      onChange={(e) => setUpgradeForm({ ...upgradeForm, billingCycle: e.target.value as BillingCycle })}
                    >
                      <option value="MONTHLY">Monthly</option>
                      <option value="QUARTERLY">Quarterly ({publicBootstrap?.planPricing?.QUARTERLY_DISCOUNT_PCT ?? 15}% off)</option>
                    </select>
                  </div>
                  <div className="form-group full">
                    <button type="submit" className="btn btn-primary" disabled={busy}>
                      Generate Proforma Invoice
                    </button>
                  </div>
                </form>
              </div>

              <div className="card">
                <h3>Subscription Invoices</h3>
                {data.subscriptions.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No subscription invoices yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Plan</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Invoice PDF</th>
                          <th>Payment Reference Submission</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.subscriptions.map((s) => (
                          <tr key={s.subId}>
                            <td><strong>{s.planTier}</strong> ({s.billingCycle})</td>
                            <td>{formatCurrency(s.amount, s.currency)}</td>
                            <td><StatusBadge status={s.status} /></td>
                            <td>
                              {s.invoiceDocUrl ? (
                                <a href={s.invoiceDocUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                                  PDF <ExternalLink size={12} />
                                </a>
                              ) : '—'}
                            </td>
                            <td>
                              {s.status === 'PENDING_PAYMENT' || s.status === 'REJECTED' ? (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <input
                                    className="input"
                                    style={{ minWidth: 150, padding: '6px 8px' }}
                                    placeholder="Bank/UPI Ref #"
                                    value={paymentRefInput[s.subId] || ''}
                                    onChange={(e) => setPaymentRefInput({ ...paymentRefInput, [s.subId]: e.target.value })}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={busy}
                                    onClick={() => handleSubmitSubProof(s.subId)}
                                  >
                                    Submit
                                  </button>
                                </div>
                              ) : (
                                <code>{s.paymentReference || 'Verified'}</code>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card">
                <h3>Transaction Commission Invoices</h3>
                {data.commissions.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No settled-deal commission invoices yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Deal</th>
                          <th>Gross Value</th>
                          <th>Fee %</th>
                          <th>Commission Due</th>
                          <th>Status</th>
                          <th>PDF</th>
                          <th>Payment Reference</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.commissions.map((c) => (
                          <tr key={c.ledgerId}>
                            <td><code>{c.dealId.slice(0, 8)}</code></td>
                            <td>{formatCurrency(c.grossDealValue, currency)}</td>
                            <td>{c.commissionPct}%</td>
                            <td><strong>{formatCurrency(c.commissionAmount, currency)}</strong></td>
                            <td><StatusBadge status={c.status} /></td>
                            <td>
                              {c.invoiceDocUrl ? (
                                <a href={c.invoiceDocUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                                  PDF <ExternalLink size={12} />
                                </a>
                              ) : '—'}
                            </td>
                            <td>
                              {c.status === 'INVOICED' ? (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <input
                                    className="input"
                                    style={{ minWidth: 140, padding: '6px 8px' }}
                                    placeholder="Transfer Ref #"
                                    value={commRefInput[c.ledgerId] || ''}
                                    onChange={(e) => setCommRefInput({ ...commRefInput, [c.ledgerId]: e.target.value })}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={busy}
                                    onClick={() => handleSubmitCommProof(c.ledgerId)}
                                  >
                                    Submit
                                  </button>
                                </div>
                              ) : (
                                <code>{c.paymentReference || '—'}</code>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && data && (
            <div className="grid-2">
              <form className="card form-grid" onSubmit={handleSaveProfile}>
                <div className="form-group full">
                  <h3 style={{ margin: 0 }}>Buyer Company &amp; Receiving Hub</h3>
                </div>
                <div className="form-group full">
                  <label className="form-label">Company Name</label>
                  <input
                    required
                    className="input"
                    value={profileForm.companyName}
                    onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Buyer Category</label>
                  <select
                    className="select"
                    value={profileForm.buyerType}
                    onChange={(e) => setProfileForm({ ...profileForm, buyerType: e.target.value as BuyerType })}
                  >
                    {FRONTEND_CONFIG.BUYER_TYPES.map((b) => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">District</label>
                  <input
                    required
                    className="input"
                    value={profileForm.district}
                    onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    required
                    className="input"
                    value={profileForm.state}
                    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Receiving Hub Address</label>
                  <input
                    className="input"
                    value={profileForm.hubAddress}
                    onChange={(e) => setProfileForm({ ...profileForm, hubAddress: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hub Latitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className="input num"
                    value={profileForm.latitude}
                    onChange={(e) => setProfileForm({ ...profileForm, latitude: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hub Longitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className="input num"
                    value={profileForm.longitude}
                    onChange={(e) => setProfileForm({ ...profileForm, longitude: e.target.value })}
                  />
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-primary" disabled={busy}>Save Buyer Profile</button>
                </div>
              </form>

              <div className="card">
                <h3>Invite Suppliers &amp; Procurement Partners</h3>
                <p style={{ fontSize: '0.9rem' }}>
                  Invite local farmers or FPOs using your referral code <code>{user?.referralCode}</code> so their lots automatically match your RFQs.
                </p>
                <div className="waterfall-box" style={{ marginBottom: 14 }}>
                  <code style={{ wordBreak: 'break-all', fontSize: '0.82rem' }}>{referralUrl}</code>
                </div>
                <ShareButtons
                  shareText={`List your harvest on Agricultural Demand Arbitrage via ${buyer?.companyName}'s partner link (${user?.referralCode}):`}
                  shareUrl={referralUrl}
                />
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="grid-2">
              <form className="card form-grid" onSubmit={handleCreateTicket}>
                <div className="form-group full"><h3 style={{ margin: 0 }}>Open Support Ticket</h3></div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="select"
                    value={ticketForm.category}
                    onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value as typeof ticketForm.category })}
                  >
                    <option value="GENERAL">General</option>
                    <option value="DISPUTE">Deal Dispute</option>
                    <option value="BILLING">Billing / Invoice</option>
                    <option value="TECHNICAL">Technical</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Related Deal ID</label>
                  <input
                    className="input"
                    value={ticketForm.relatedDealId}
                    onChange={(e) => setTicketForm({ ...ticketForm, relatedDealId: e.target.value })}
                  />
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
                  <button type="submit" className="btn btn-primary" disabled={busy}>Submit Ticket</button>
                </div>
              </form>

              <div className="card">
                <h3>Your Support Tickets</h3>
                {tickets.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No support tickets yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {tickets.map((t) => (
                      <div key={t.ticketId} style={{ padding: 12, borderRadius: 8, background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <strong>{t.subject}</strong>
                          <StatusBadge status={t.status} />
                        </div>
                        <p style={{ fontSize: '0.84rem', margin: '6px 0' }}>{t.message}</p>
                        {t.adminNotes && <div style={{ fontSize: '0.8rem', color: 'var(--color-primary-ink)' }}>Admin: {t.adminNotes}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmMatch)}
        title="Confirm Supply Match"
        message={
          confirmMatch
            ? `Confirm ${formatKg(confirmMatch.matchableQtyKg)} of ${confirmMatch.commodity} (Grade ${confirmMatch.supplyGrade}) from ${confirmMatch.supplyDistrict} at ${formatUnitPrice(confirmMatch.buyerOfferPerKg, currency)}?`
            : ''
        }
        confirmLabel="Confirm Match"
        busy={busy}
        onConfirm={handleConfirmMatch}
        onCancel={() => setConfirmMatch(null)}
      >
        <div className="form-group">
          <label className="form-label">Scheduled Pickup Date</label>
          <input
            type="date"
            className="input"
            value={pickupDate}
            onChange={(e) => setPickupDate(e.target.value)}
          />
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={Boolean(settleDeal)}
        title="Confirm Final Deal Settlement"
        message={
          settleDeal
            ? `Confirm verified received weight for Deal #${settleDeal.dealId.slice(0, 8)} to settle the transaction and generate your Commission Invoice.`
            : ''
        }
        confirmLabel="Settle & Issue Invoice"
        busy={busy}
        onConfirm={handleSettleDeal}
        onCancel={() => setSettleDeal(null)}
      >
        <div className="form-group">
          <label className="form-label">Final Verified Weight (kg)</label>
          <input
            type="number"
            min={0.1}
            step="0.1"
            className="input num"
            value={settledQtyInput}
            onChange={(e) => setSettledQtyInput(e.target.value)}
          />
        </div>
      </ConfirmModal>
    </DashboardShell>
  );
};
