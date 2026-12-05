/* ============================================================================
 * Agricultural Demand Arbitrage — Farmer / FPO Portal
 * File: src/pages/FarmerDashboard.tsx
 * ============================================================================ */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CalendarCheck,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  RefreshCw,
  Sparkles,
  Sprout,
  User
} from 'lucide-react';
import { DashboardShell, type SidebarItem } from '../components/Layout';
import {
  ConfirmModal,
  EmptyState,
  LoadingSkeleton,
  NetRealizationWaterfall,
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
  FarmerArbitrageOpportunity,
  FarmerDashboardData,
  SupportTicket
} from '../types/domain';

export const FarmerDashboard: React.FC = () => {
  const { user, showToast, refreshMe } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<FarmerDashboardData | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [aiAdvisory, setAiAdvisory] = useState('');
  const [aiComparison, setAiComparison] = useState('');

  const [supplyForm, setSupplyForm] = useState({
    commodity: 'Tomato',
    variety: '',
    grade: 'A',
    totalQtyKg: '1000',
    minFarmGatePricePerKg: '0.35',
    harvestDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    district: '',
    packaging: '25 kg Crates',
    photoDriveUrl: ''
  });

  const [profileForm, setProfileForm] = useState({
    farmOrFpoName: '',
    district: '',
    state: '',
    village: '',
    latitude: '0',
    longitude: '0',
    primaryCommodities: ''
  });

  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'GENERAL' as 'GENERAL' | 'DISPUTE' | 'BILLING' | 'TECHNICAL',
    relatedDealId: '',
    message: ''
  });

  const [confirmMatch, setConfirmMatch] = useState<FarmerArbitrageOpportunity | null>(null);
  const [pickupDate, setPickupDate] = useState(
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, tRes] = await Promise.all([
        apiClient.getFarmerDashboard(),
        apiClient.listMySupportTickets()
      ]);
      setData(dash);
      setTickets(tRes.tickets || []);
      setSupplyForm((prev) => ({
        ...prev,
        district: prev.district || dash.farmerProfile.district
      }));
      setProfileForm({
        farmOrFpoName: dash.farmerProfile.farmOrFpoName,
        district: dash.farmerProfile.district,
        state: dash.farmerProfile.state,
        village: dash.farmerProfile.village,
        latitude: String(dash.farmerProfile.latitude),
        longitude: String(dash.farmerProfile.longitude),
        primaryCommodities: dash.farmerProfile.primaryCommodities
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load Farmer dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const currency = data?.currencyCode || 'USD';
  const activeSupplies = (data?.supplies || []).filter((s) => s.status === 'ACTIVE');
  const totalAvailKg = activeSupplies.reduce((sum, s) => sum + Number(s.availableQtyKg || 0), 0);
  const topOpp = data?.opportunities?.[0];

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { id: 'supply', label: 'My Supply Lots', icon: <Sprout size={17} />, badge: activeSupplies.length },
    { id: 'opportunities', label: 'Arbitrage Matches', icon: <Award size={17} />, badge: data?.opportunities?.length || 0 },
    { id: 'deals', label: 'Confirmed Deals', icon: <CalendarCheck size={17} />, badge: data?.deals?.length || 0 },
    { id: 'profile', label: 'Farm Profile & Referrals', icon: <User size={17} /> },
    { id: 'support', label: 'Support', icon: <HelpCircle size={17} /> }
  ];

  const handleCreateSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.createSupply({
        commodity: supplyForm.commodity,
        variety: supplyForm.variety,
        grade: supplyForm.grade,
        totalQtyKg: Number(supplyForm.totalQtyKg),
        minFarmGatePricePerKg: Number(supplyForm.minFarmGatePricePerKg),
        harvestDate: supplyForm.harvestDate,
        expiryDate: supplyForm.expiryDate,
        district: supplyForm.district,
        packaging: supplyForm.packaging,
        photoDriveUrl: supplyForm.photoDriveUrl
      });
      showToast(
        `Listing created! Generated ${res.generatedMatchesCount} net-realization buyer match(es).`,
        'success'
      );
      setAiAdvisory('');
      await loadDashboard();
      setActiveTab('opportunities');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create supply listing.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSupplyStatus = async (supplyId: string, currentStatus: string) => {
    setBusy(true);
    try {
      await apiClient.updateSupply({
        supplyId,
        status: currentStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
      });
      showToast('Supply listing updated.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSuggestCommodity = async () => {
    setBusy(true);
    try {
      const res = await apiClient.suggestCommodity({
        commodity: supplyForm.commodity,
        notes: `${supplyForm.variety} ${supplyForm.packaging}`
      });
      setSupplyForm((p) => ({ ...p, commodity: res.canonicalCommodity || p.commodity }));
      setAiAdvisory(`${res.advisoryTips} (Source: ${res.source})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI helper unavailable.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptMatch = async () => {
    if (!confirmMatch) return;
    setBusy(true);
    try {
      const res = await apiClient.acceptArbitrageMatch({
        matchId: confirmMatch.matchId,
        pickupDate
      });
      showToast(
        res.deal
          ? 'Both parties confirmed! Deal scheduled and Drive confirmation doc created.'
          : 'Offer accepted! Buyer has been notified to finalize confirmation.',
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

  const handleExplainArbitrage = async () => {
    setBusy(true);
    try {
      const res = await apiClient.explainMyArbitrage();
      setAiComparison(`${res.explanation} [${res.source}]`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate explanation.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDealDispute = async (dealId: string) => {
    setBusy(true);
    try {
      await apiClient.updateDealStatus({ dealId, status: 'DISPUTED' });
      showToast('Deal marked DISPUTED for Admin mediation.', 'info');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update deal.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.updateFarmerProfile({
        farmOrFpoName: profileForm.farmOrFpoName,
        district: profileForm.district,
        state: profileForm.state,
        village: profileForm.village,
        latitude: Number(profileForm.latitude),
        longitude: Number(profileForm.longitude),
        primaryCommodities: profileForm.primaryCommodities
      });
      await refreshMe();
      await loadDashboard();
      showToast('Farm profile updated.', 'success');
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
      showToast(err instanceof Error ? err.message : 'Failed to submit ticket.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const referralUrl = typeof window !== 'undefined' && user
    ? `${window.location.origin}${window.location.pathname}#/register?ref=${user.referralCode}`
    : '';

  return (
    <DashboardShell
      title={`Farmer Portal — ${data?.farmerProfile?.farmOrFpoName || user?.fullName || ''}`}
      subtitle="List harvest inventory, compare nearby buyers by true Net Realization, and manage confirmed pickups."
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
          {activeTab === 'overview' && data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-4">
                <StatCard label="Active Supply Lots" value={activeSupplies.length} icon={<Sprout size={18} />} />
                <StatCard label="Available Volume" value={formatKg(totalAvailKg)} />
                <StatCard
                  label="Best Net Realization"
                  value={topOpp ? formatUnitPrice(topOpp.netRealizationPerKg, currency) : '—'}
                  sub={topOpp ? `${topOpp.commodity} · ${topOpp.buyerDistrict}` : 'No active matches yet'}
                  icon={<Award size={18} />}
                />
                <StatCard
                  label="Settled Deals"
                  value={data.farmerProfile.totalDealsSettled || 0}
                  sub={user?.verified ? 'Verified Supplier' : 'Pending Admin Verification'}
                />
              </div>

              <div className="grid-2">
                <div className="card card-highlight">
                  <h3>Top Net Realization Opportunity</h3>
                  {topOpp ? (
                    <>
                      <p style={{ fontSize: '0.9rem' }}>
                        <strong>{topOpp.commodity}</strong> → {topOpp.buyerType} in <strong>{topOpp.buyerDistrict}</strong> ({topOpp.distanceKm} km road distance)
                      </p>
                      <NetRealizationWaterfall
                        currencyCode={currency}
                        buyerOfferPerKg={topOpp.buyerOfferPerKg}
                        transportCostPerKg={topOpp.transportCostPerKg}
                        handlingShrinkagePerKg={topOpp.handlingShrinkagePerKg}
                        commissionPct={topOpp.commissionPct}
                        commissionPerKg={topOpp.commissionPerKg}
                        netRealizationPerKg={topOpp.netRealizationPerKg}
                        matchableQtyKg={topOpp.matchableQtyKg}
                        totalNetRealization={topOpp.totalNetRealization}
                        farmerFloorPerKg={topOpp.farmerFloorPerKg}
                        meetsFarmerFloor={topOpp.meetsFarmerFloor}
                      />
                      <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('opportunities')}>
                          Compare All Ranked Buyers
                        </button>
                      </div>
                    </>
                  ) : (
                    <EmptyState
                      title="No Buyer Matches Yet"
                      description="Add an active harvest supply lot to automatically rank nearby buyers by Net Realization."
                      action={
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('supply')}>
                          <PlusCircle size={15} /> Add Harvest Lot
                        </button>
                      }
                    />
                  )}
                </div>

                <div className="card">
                  <h3>Nearby Underserved Demand Signals</h3>
                  {data.underservedZones.length === 0 ? (
                    <p style={{ color: 'var(--color-text-muted)' }}>No underserved zone signals available yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {data.underservedZones.slice(0, 5).map((z) => (
                        <div
                          key={`${z.commodity}-${z.district}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 12px',
                            background: 'var(--color-surface-alt)',
                            borderRadius: 8
                          }}
                        >
                          <div>
                            <strong>{z.commodity}</strong> · <MapPin size={12} style={{ display: 'inline' }} /> {z.district}
                            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                              Unmet: {formatKg(z.unmetDemandKg)} · Avg Offer {formatUnitPrice(z.avgBuyerOfferPerKg, currency)}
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

          {activeTab === 'supply' && data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <form className="card form-grid" onSubmit={handleCreateSupply}>
                <div className="form-group full">
                  <h3 style={{ margin: 0 }}>Post New Harvest Supply Lot</h3>
                </div>

                <div className="form-group">
                  <label className="form-label">Commodity *</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      required
                      list="commodity-options"
                      className="input"
                      value={supplyForm.commodity}
                      onChange={(e) => setSupplyForm({ ...supplyForm, commodity: e.target.value })}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleSuggestCommodity}
                      disabled={busy}
                      title="Standardize & get grading checklist"
                    >
                      <Sparkles size={14} /> AI Tips
                    </button>
                  </div>
                  <datalist id="commodity-options">
                    {FRONTEND_CONFIG.COMMODITY_SUGGESTIONS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div className="form-group">
                  <label className="form-label">Variety / Cultivar</label>
                  <input
                    className="input"
                    placeholder="e.g., Roma, Sharbati, Red Nashik"
                    value={supplyForm.variety}
                    onChange={(e) => setSupplyForm({ ...supplyForm, variety: e.target.value })}
                  />
                </div>

                {aiAdvisory && (
                  <div className="form-group full">
                    <div className="alert-banner alert-info" style={{ marginBottom: 0 }}>
                      <Sparkles size={16} />
                      <span>{aiAdvisory}</span>
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Quality Grade *</label>
                  <select
                    className="select"
                    value={supplyForm.grade}
                    onChange={(e) => setSupplyForm({ ...supplyForm, grade: e.target.value })}
                  >
                    <option value="A">Grade A (Premium / Export)</option>
                    <option value="B">Grade B (Standard Commercial)</option>
                    <option value="C">Grade C (Processing / Utility)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Available Quantity (kg) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    step="0.1"
                    className="input num"
                    value={supplyForm.totalQtyKg}
                    onChange={(e) => setSupplyForm({ ...supplyForm, totalQtyKg: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Min Acceptable Farm-Gate Net ({currency}/kg) *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.001"
                    className="input num"
                    value={supplyForm.minFarmGatePricePerKg}
                    onChange={(e) => setSupplyForm({ ...supplyForm, minFarmGatePricePerKg: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Packaging</label>
                  <input
                    className="input"
                    value={supplyForm.packaging}
                    onChange={(e) => setSupplyForm({ ...supplyForm, packaging: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Harvest / Available Date *</label>
                  <input
                    required
                    type="date"
                    className="input"
                    value={supplyForm.harvestDate}
                    onChange={(e) => setSupplyForm({ ...supplyForm, harvestDate: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Availability Expiry Date *</label>
                  <input
                    required
                    type="date"
                    className="input"
                    value={supplyForm.expiryDate}
                    onChange={(e) => setSupplyForm({ ...supplyForm, expiryDate: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">District</label>
                  <input
                    className="input"
                    value={supplyForm.district}
                    onChange={(e) => setSupplyForm({ ...supplyForm, district: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Produce Photo URL (optional https:// Drive link)</label>
                  <input
                    type="url"
                    className="input"
                    placeholder="https://drive.google.com/..."
                    value={supplyForm.photoDriveUrl}
                    onChange={(e) => setSupplyForm({ ...supplyForm, photoDriveUrl: e.target.value })}
                  />
                </div>

                <div className="form-group full">
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    <PlusCircle size={16} /> {busy ? 'Publishing & Matching...' : 'Publish Supply & Rank Buyers'}
                  </button>
                </div>
              </form>

              <div className="card">
                <h3>Your Harvest Supply Lots</h3>
                {data.supplies.length === 0 ? (
                  <EmptyState
                    title="No supply lots posted yet"
                    description="Use the form above to publish your first harvest lot."
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Commodity</th>
                          <th>Grade</th>
                          <th>Available / Total</th>
                          <th>Floor Price</th>
                          <th>Window</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.supplies.map((s) => (
                          <tr key={s.supplyId}>
                            <td>
                              <strong>{s.commodity}</strong>
                              {s.variety && <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{s.variety}</div>}
                            </td>
                            <td>{s.grade}</td>
                            <td>{formatKg(s.availableQtyKg)} / {formatKg(s.totalQtyKg)}</td>
                            <td>{formatUnitPrice(s.minFarmGatePricePerKg, currency)}</td>
                            <td>{formatShortDate(s.harvestDate)} → {formatShortDate(s.expiryDate)}</td>
                            <td><StatusBadge status={s.status} /></td>
                            <td>
                              {(s.status === 'ACTIVE' || s.status === 'PAUSED') && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={busy}
                                  onClick={() => handleToggleSupplyStatus(s.supplyId, s.status)}
                                >
                                  {s.status === 'ACTIVE' ? 'Pause' : 'Activate'}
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

          {activeTab === 'opportunities' && data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ marginBottom: 4 }}>Nearby Buyers Ranked by Net Realization</h2>
                  <p style={{ margin: 0 }}>Sorted highest Net Realization per kg first. Buyer identity unlocks once both sides confirm.</p>
                </div>
                {data.opportunities.length > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleExplainArbitrage} disabled={busy}>
                    <Sparkles size={14} /> Explain Top Ranking
                  </button>
                )}
              </div>

              {aiComparison && (
                <div className="alert-banner alert-info">
                  <Sparkles size={16} />
                  <span>{aiComparison}</span>
                </div>
              )}

              {data.opportunities.length === 0 ? (
                <EmptyState
                  icon={<Award size={24} />}
                  title="No matching buyer RFQs found yet"
                  description="Check that you have an ACTIVE supply lot with available quantity and compatible nearby demand."
                />
              ) : (
                <div className="grid-2">
                  {data.opportunities.map((opp, index) => (
                    <div key={opp.matchId} className={`card${index === 0 ? ' card-highlight' : ''}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {index === 0 && <span className="badge badge-success">#1 Best Net Return</span>}
                            <StatusBadge status={opp.status} />
                          </div>
                          <h3 style={{ marginTop: 6 }}>{opp.commodity} — {opp.buyerType} in {opp.buyerDistrict}</h3>
                          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                            Road Distance: {opp.distanceKm} km · Needed by: {formatShortDate(opp.neededByDate)} · Terms: {opp.paymentTerms}
                          </div>
                        </div>
                      </div>

                      <NetRealizationWaterfall
                        currencyCode={currency}
                        buyerOfferPerKg={opp.buyerOfferPerKg}
                        transportCostPerKg={opp.transportCostPerKg}
                        handlingShrinkagePerKg={opp.handlingShrinkagePerKg}
                        commissionPct={opp.commissionPct}
                        commissionPerKg={opp.commissionPerKg}
                        netRealizationPerKg={opp.netRealizationPerKg}
                        matchableQtyKg={opp.matchableQtyKg}
                        totalNetRealization={opp.totalNetRealization}
                        farmerFloorPerKg={opp.farmerFloorPerKg}
                        meetsFarmerFloor={opp.meetsFarmerFloor}
                      />

                      <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                        {opp.status === 'FARMER_ACCEPTED' ? (
                          <span className="badge badge-warning">Accepted — Awaiting Buyer Confirmation</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setConfirmMatch(opp)}
                            disabled={busy}
                          >
                            {opp.status === 'BUYER_CONFIRMED' ? 'Lock Deal Now' : 'Accept This Offer'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'deals' && data && (
            <div className="card">
              <h3>Confirmed Deals &amp; Pickup Schedules</h3>
              {data.deals.length === 0 ? (
                <EmptyState
                  icon={<CalendarCheck size={24} />}
                  title="No confirmed deals yet"
                  description="Accept an arbitrage match and wait for buyer confirmation to schedule pickup."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Deal ID</th>
                        <th>Buyer &amp; Hub</th>
                        <th>Qty</th>
                        <th>Net / kg</th>
                        <th>Gross Value</th>
                        <th>Pickup Date</th>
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
                              {d.deliveryHub} · {d.counterpartyPhone}
                            </div>
                          </td>
                          <td>{formatKg(d.settledQtyKg > 0 ? d.settledQtyKg : d.agreedQtyKg)}</td>
                          <td>{formatUnitPrice(d.netRealizationPerKg, currency)}</td>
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
                              {['CONFIRMED', 'SCHEDULED', 'DELIVERED'].includes(d.status) && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleDealDispute(d.dealId)}
                                  disabled={busy}
                                >
                                  Dispute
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

          {activeTab === 'profile' && data && (
            <div className="grid-2">
              <form className="card form-grid" onSubmit={handleSaveProfile}>
                <div className="form-group full">
                  <h3 style={{ margin: 0 }}>Farm / FPO Profile</h3>
                </div>
                <div className="form-group full">
                  <label className="form-label">Farm or FPO Name</label>
                  <input
                    required
                    className="input"
                    value={profileForm.farmOrFpoName}
                    onChange={(e) => setProfileForm({ ...profileForm, farmOrFpoName: e.target.value })}
                  />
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
                <div className="form-group full">
                  <label className="form-label">Village / Collection Point</label>
                  <input
                    className="input"
                    value={profileForm.village}
                    onChange={(e) => setProfileForm({ ...profileForm, village: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Latitude</label>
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
                  <label className="form-label">Longitude</label>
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
                  <label className="form-label">Primary Commodities</label>
                  <input
                    className="input"
                    value={profileForm.primaryCommodities}
                    onChange={(e) => setProfileForm({ ...profileForm, primaryCommodities: e.target.value })}
                  />
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    Save Farm Profile
                  </button>
                </div>
              </form>

              <div className="card">
                <h3>Invite Neighboring Farmers &amp; FPOs</h3>
                <p style={{ fontSize: '0.9rem' }}>
                  Share your referral code <code>{user?.referralCode}</code> to bring more local supply and attract higher-density buyer bids.
                </p>
                <div className="waterfall-box" style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Your Referral Link:</div>
                  <code style={{ wordBreak: 'break-all', fontSize: '0.82rem' }}>{referralUrl}</code>
                </div>
                <ShareButtons
                  shareText={`Join Agricultural Demand Arbitrage using my referral code ${user?.referralCode} to compare nearby buyers by net realization:`}
                  shareUrl={referralUrl}
                />
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="grid-2">
              <form className="card form-grid" onSubmit={handleCreateTicket}>
                <div className="form-group full">
                  <h3 style={{ margin: 0 }}>Open Support / Dispute Ticket</h3>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="select"
                    value={ticketForm.category}
                    onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value as typeof ticketForm.category })}
                  >
                    <option value="GENERAL">General</option>
                    <option value="DISPUTE">Deal Dispute</option>
                    <option value="TECHNICAL">Technical</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Related Deal ID (optional)</label>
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
                  <p style={{ color: 'var(--color-text-muted)' }}>No support tickets submitted yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {tickets.map((t) => (
                      <div key={t.ticketId} style={{ padding: 12, borderRadius: 8, background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <strong>{t.subject}</strong>
                          <StatusBadge status={t.status} />
                        </div>
                        <p style={{ fontSize: '0.84rem', margin: '6px 0' }}>{t.message}</p>
                        {t.adminNotes && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--color-primary-ink)' }}>
                            Admin Note: {t.adminNotes}
                          </div>
                        )}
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
        title="Confirm Arbitrage Match Offer"
        message={
          confirmMatch
            ? `Accept ${confirmMatch.buyerType} offer in ${confirmMatch.buyerDistrict} for ${formatKg(confirmMatch.matchableQtyKg)} ${confirmMatch.commodity} at estimated Net Realization ${formatUnitPrice(confirmMatch.netRealizationPerKg, currency)}?`
            : ''
        }
        confirmLabel="Confirm Acceptance"
        busy={busy}
        onConfirm={handleAcceptMatch}
        onCancel={() => setConfirmMatch(null)}
      >
        <div className="form-group">
          <label className="form-label">Preferred Pickup Date</label>
          <input
            type="date"
            className="input"
            value={pickupDate}
            onChange={(e) => setPickupDate(e.target.value)}
          />
        </div>
      </ConfirmModal>
    </DashboardShell>
  );
};
