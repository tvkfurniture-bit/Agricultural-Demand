/* ============================================================================
 * Agricultural Demand Arbitrage — Admin Command Centre
 * File: src/pages/AdminDashboard.tsx
 * ============================================================================ */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart2,
  CheckCircle2,
  DatabaseBackup,
  DollarSign,
  LayoutDashboard,
  Mail,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Truck,
  Users
} from 'lucide-react';
import { DashboardShell, type SidebarItem } from '../components/Layout';
import {
  ConfirmModal,
  EmptyState,
  LoadingSkeleton,
  StatCard,
  StatusBadge
} from '../components/SharedUI';
import {
  formatCurrency,
  formatKg,
  formatShortDate
} from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type { AdminDashboardData, LogisticsRate, PlatformExpense } from '../types/domain';

export const AdminDashboard: React.FC = () => {
  const { showToast } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [aiBrief, setAiBrief] = useState<{
    summaryText: string;
    source: string;
    generatedAt: string;
    fallbackReason: string;
  } | null>(null);

  const [expenseForm, setExpenseForm] = useState({
    category: 'FIELD_OPS' as PlatformExpense['category'],
    description: '',
    amount: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    receiptDriveUrl: ''
  });

  const [rateEdits, setRateEdits] = useState<Record<string, Partial<LogisticsRate>>>({});
  const [settingEdits, setSettingEdits] = useState<Record<string, string>>({});
  const [ticketNotes, setTicketNotes] = useState<Record<string, string>>({});
  const [leadNotes, setLeadNotes] = useState<Record<string, string>>({});

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const dash = await apiClient.getAdminDashboard();
      setData(dash);
      setSettingEdits(dash.settings || {});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load Admin dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const currency = data?.currencyCode || 'USD';

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Overview & P&L', icon: <LayoutDashboard size={17} /> },
    { id: 'users', label: 'Users & Verification', icon: <Users size={17} />, badge: data?.kpis?.totalUsers },
    { id: 'operations', label: 'Ops & Logistics Rates', icon: <Truck size={17} /> },
    {
      id: 'finance',
      label: 'Finance & Approvals',
      icon: <DollarSign size={17} />,
      badge: data?.kpis?.pendingApprovalsCount || 0
    },
    { id: 'automation', label: 'Automation & Backups', icon: <Activity size={17} /> },
    { id: 'ai', label: 'Gemini AI Briefings', icon: <Sparkles size={17} /> },
    { id: 'growth', label: 'Leads & Referrals', icon: <BarChart2 size={17} /> },
    { id: 'settings', label: 'Tickets, Logs & Settings', icon: <Settings size={17} /> }
  ];

  const runWrapped = async (fn: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    try {
      await fn();
      showToast(successMessage, 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Operation failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await runWrapped(async () => {
      await apiClient.recordPlatformExpense({
        category: expenseForm.category,
        description: expenseForm.description,
        amount: Number(expenseForm.amount),
        expenseDate: expenseForm.expenseDate,
        receiptDriveUrl: expenseForm.receiptDriveUrl
      });
      setExpenseForm({
        category: 'FIELD_OPS',
        description: '',
        amount: '',
        expenseDate: new Date().toISOString().slice(0, 10),
        receiptDriveUrl: ''
      });
    }, 'Platform expense recorded.');
  };

  const handleGenerateBrief = async (forceRefresh: boolean) => {
    setBusy(true);
    try {
      const res = await apiClient.runAdminAiBriefing(forceRefresh);
      setAiBrief(res);
      showToast(`Market briefing generated (${res.source}).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI briefing failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const convertedReferrals = (data?.referrals || []).filter(
    (r) => r.convertedToDealOrSub === true || String(r.convertedToDealOrSub).toLowerCase() === 'true'
  ).length;

  return (
    <DashboardShell
      title="Admin Command Centre"
      subtitle="Platform governance, human-in-the-loop financial approvals, logistics math, automation telemetry, and growth analytics."
      sidebarItems={sidebarItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={14} /> Refresh Command Centre
        </button>
      </div>

      {loading && !data ? (
        <LoadingSkeleton rows={7} />
      ) : data ? (
        <>
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-4">
                <StatCard
                  label="Registered Accounts"
                  value={data.kpis.totalUsers}
                  sub={`${data.kpis.totalFarmers} Farmers · ${data.kpis.totalBuyers} Buyers`}
                  icon={<Users size={18} />}
                />
                <StatCard
                  label="Unmet Demand Gap"
                  value={formatKg(data.kpis.unmetDemandKg)}
                  sub={`${data.kpis.underservedZoneCount} underserved zones`}
                />
                <StatCard
                  label="Settled GMV"
                  value={formatCurrency(data.kpis.settledGmv, currency)}
                  sub={`${data.kpis.totalDeals} total deals`}
                  icon={<DollarSign size={18} />}
                />
                <StatCard
                  label="Net Platform Profit"
                  value={formatCurrency(data.kpis.netPlatformProfit, currency)}
                  sub={`Pending approvals: ${data.kpis.pendingApprovalsCount}`}
                />
              </div>

              <div className="grid-2">
                <div className="card">
                  <h3>Deterministic Revenue vs. Expense Summary</h3>
                  <div className="waterfall-box">
                    <div className="waterfall-row">
                      <span>Paid Transaction Commissions</span>
                      <strong>{formatCurrency(data.kpis.paidCommissionRev, currency)}</strong>
                    </div>
                    <div className="waterfall-row">
                      <span>Paid Buyer Subscriptions</span>
                      <strong>{formatCurrency(data.kpis.paidSubscriptionRev, currency)}</strong>
                    </div>
                    <div className="waterfall-row" style={{ color: 'var(--color-danger)' }}>
                      <span>− Recorded Operating Expenses</span>
                      <span>−{formatCurrency(data.kpis.totalExpenses, currency)}</span>
                    </div>
                    <div className="waterfall-row total">
                      <span>Net Platform Profit</span>
                      <span>{formatCurrency(data.kpis.netPlatformProfit, currency)}</span>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3>Top Underserved Demand Zones</h3>
                  {data.marketSummary.zones.length === 0 ? (
                    <p style={{ color: 'var(--color-text-muted)' }}>No active supply/demand records yet.</p>
                  ) : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Commodity</th>
                            <th>District</th>
                            <th>Unmet Gap</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody className="num">
                          {data.marketSummary.zones.slice(0, 6).map((z) => (
                            <tr key={`${z.commodity}-${z.district}`}>
                              <td><strong>{z.commodity}</strong></td>
                              <td>{z.district}</td>
                              <td>{formatKg(z.unmetDemandKg)}</td>
                              <td><StatusBadge status={z.statusTag} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="card">
              <h3>Registered Users &amp; Verification Control</h3>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name &amp; Contact</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Verified</th>
                      <th>Joined</th>
                      <th>Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={u.userId}>
                        <td>
                          <strong>{u.fullName}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                            {u.email} {u.phone ? `· ${u.phone}` : ''}
                          </div>
                        </td>
                        <td><StatusBadge status={u.role} /></td>
                        <td><StatusBadge status={u.status} /></td>
                        <td>{u.verified ? 'Verified' : 'Unverified'}</td>
                        <td>{formatShortDate(u.createdAt)}</td>
                        <td>
                          {u.role !== 'ADMIN' && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  runWrapped(
                                    () => apiClient.verifyOrUpdateUser({ userId: u.userId, verified: !u.verified, status: 'ACTIVE' }).then(() => undefined),
                                    `User verification updated.`
                                  )
                                }
                              >
                                {u.verified ? 'Unverify' : 'Verify'}
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${u.status === 'SUSPENDED' ? 'btn-primary' : 'btn-danger'}`}
                                disabled={busy}
                                onClick={() =>
                                  setConfirmAction({
                                    title: u.status === 'SUSPENDED' ? 'Reactivate Account' : 'Suspend Account',
                                    message: `${u.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'} ${u.fullName} (${u.email})? Suspending revokes all active sessions.`,
                                    danger: u.status !== 'SUSPENDED',
                                    onConfirm: () =>
                                      apiClient.verifyOrUpdateUser({
                                        userId: u.userId,
                                        status: u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
                                      }).then(() => undefined)
                                  })
                                }
                              >
                                {u.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'operations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="card">
                <h3>Logistics &amp; Shrinkage Benchmark Rates ({currency})</h3>
                <p style={{ fontSize: '0.88rem' }}>
                  Updating rates automatically recomputes open Suggested Arbitrage Matches deterministically.
                </p>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Loading / kg</th>
                        <th>Transport / km / Ton</th>
                        <th>Road Factor</th>
                        <th>Shrinkage %</th>
                        <th>Max Radius (km)</th>
                        <th>Save</th>
                      </tr>
                    </thead>
                    <tbody className="num">
                      {data.logisticsRates.map((r) => {
                        const edit = rateEdits[r.rateId] || {};
                        return (
                          <tr key={r.rateId}>
                            <td><strong>{r.commodityCategory}</strong></td>
                            <td>
                              <input
                                type="number"
                                step="0.001"
                                className="input num"
                                style={{ width: 90, padding: '5px 8px' }}
                                value={edit.baseLoadingPerKg ?? r.baseLoadingPerKg}
                                onChange={(e) =>
                                  setRateEdits({ ...rateEdits, [r.rateId]: { ...edit, baseLoadingPerKg: Number(e.target.value) } })
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="input num"
                                style={{ width: 90, padding: '5px 8px' }}
                                value={edit.transportPerKmPerTon ?? r.transportPerKmPerTon}
                                onChange={(e) =>
                                  setRateEdits({ ...rateEdits, [r.rateId]: { ...edit, transportPerKmPerTon: Number(e.target.value) } })
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.05"
                                className="input num"
                                style={{ width: 75, padding: '5px 8px' }}
                                value={edit.roadTortuosityFactor ?? r.roadTortuosityFactor}
                                onChange={(e) =>
                                  setRateEdits({ ...rateEdits, [r.rateId]: { ...edit, roadTortuosityFactor: Number(e.target.value) } })
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.5"
                                className="input num"
                                style={{ width: 75, padding: '5px 8px' }}
                                value={edit.defaultShrinkagePct ?? r.defaultShrinkagePct}
                                onChange={(e) =>
                                  setRateEdits({ ...rateEdits, [r.rateId]: { ...edit, defaultShrinkagePct: Number(e.target.value) } })
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="10"
                                className="input num"
                                style={{ width: 85, padding: '5px 8px' }}
                                value={edit.maxEffectiveRadiusKm ?? r.maxEffectiveRadiusKm}
                                onChange={(e) =>
                                  setRateEdits({ ...rateEdits, [r.rateId]: { ...edit, maxEffectiveRadiusKm: Number(e.target.value) } })
                                }
                              />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  runWrapped(
                                    () =>
                                      apiClient.updateLogisticsRate({
                                        rateId: r.rateId,
                                        baseLoadingPerKg: edit.baseLoadingPerKg ?? r.baseLoadingPerKg,
                                        transportPerKmPerTon: edit.transportPerKmPerTon ?? r.transportPerKmPerTon,
                                        roadTortuosityFactor: edit.roadTortuosityFactor ?? r.roadTortuosityFactor,
                                        defaultShrinkagePct: edit.defaultShrinkagePct ?? r.defaultShrinkagePct,
                                        maxEffectiveRadiusKm: edit.maxEffectiveRadiusKm ?? r.maxEffectiveRadiusKm
                                      }).then(() => undefined),
                                    `Updated ${r.commodityCategory} rates and refreshed matches.`
                                  )
                                }
                              >
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <h3>Deals Oversight &amp; Dispute Mediation</h3>
                {data.deals.length === 0 ? (
                  <EmptyState title="No deals created yet" description="Confirmed farmer-buyer matches will appear here." />
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Deal ID</th>
                          <th>Agreed Qty</th>
                          <th>Gross Value</th>
                          <th>Commission</th>
                          <th>Pickup</th>
                          <th>Status</th>
                          <th>Mediation</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.deals.map((d) => (
                          <tr key={d.dealId}>
                            <td><code>{d.dealId.slice(0, 8)}</code></td>
                            <td>{formatKg(d.agreedQtyKg)}</td>
                            <td>{formatCurrency(d.grossDealValue, currency)}</td>
                            <td>{formatCurrency(d.commissionAmount, currency)}</td>
                            <td>{formatShortDate(d.pickupDate)}</td>
                            <td><StatusBadge status={d.status} /></td>
                            <td>
                              {d.status !== 'SETTLED' && d.status !== 'CANCELLED' && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={busy}
                                    onClick={() =>
                                      runWrapped(
                                        () => apiClient.updateDealStatus({ dealId: d.dealId, status: 'SETTLED' }).then(() => undefined),
                                        'Deal marked SETTLED by Admin.'
                                      )
                                    }
                                  >
                                    Force Settle
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    disabled={busy}
                                    onClick={() =>
                                      runWrapped(
                                        () => apiClient.updateDealStatus({ dealId: d.dealId, status: 'CANCELLED' }).then(() => undefined),
                                        'Deal cancelled.'
                                      )
                                    }
                                  >
                                    Cancel
                                  </button>
                                </div>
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

          {activeTab === 'finance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="card">
                <h3>Human-in-the-Loop Subscription Payment Approvals</h3>
                {data.subscriptions.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No subscription orders recorded.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Sub ID</th>
                          <th>Plan</th>
                          <th>Amount</th>
                          <th>Payment Ref</th>
                          <th>Status</th>
                          <th>Admin Approval</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.subscriptions.map((s) => (
                          <tr key={s.subId}>
                            <td><code>{s.subId.slice(0, 8)}</code></td>
                            <td>{s.planTier} ({s.billingCycle})</td>
                            <td>{formatCurrency(s.amount, s.currency)}</td>
                            <td><code>{s.paymentReference || '—'}</code></td>
                            <td><StatusBadge status={s.status} /></td>
                            <td>
                              {s.status === 'UNDER_REVIEW' || s.status === 'PENDING_PAYMENT' ? (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={busy}
                                    onClick={() =>
                                      setConfirmAction({
                                        title: 'Approve & Activate Subscription',
                                        message: `Verify payment reference "${s.paymentReference || 'N/A'}" and activate ${s.planTier} plan?`,
                                        onConfirm: () => apiClient.approveSubscription({ subId: s.subId, approve: true }).then(() => undefined)
                                      })
                                    }
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    disabled={busy}
                                    onClick={() =>
                                      runWrapped(
                                        () => apiClient.approveSubscription({ subId: s.subId, approve: false }).then(() => undefined),
                                        'Subscription payment rejected.'
                                      )
                                    }
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : 'Processed'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card">
                <h3>Commission Ledger Verification</h3>
                {data.commissions.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No commission invoices issued yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Ledger ID</th>
                          <th>Deal</th>
                          <th>Commission</th>
                          <th>Payment Ref</th>
                          <th>Status</th>
                          <th>Verify</th>
                        </tr>
                      </thead>
                      <tbody className="num">
                        {data.commissions.map((c) => (
                          <tr key={c.ledgerId}>
                            <td><code>{c.ledgerId.slice(0, 8)}</code></td>
                            <td><code>{c.dealId.slice(0, 8)}</code></td>
                            <td><strong>{formatCurrency(c.commissionAmount, currency)}</strong> ({c.commissionPct}%)</td>
                            <td><code>{c.paymentReference || '—'}</code></td>
                            <td><StatusBadge status={c.status} /></td>
                            <td>
                              {(c.status === 'PAYMENT_SUBMITTED' || c.status === 'INVOICED') && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={busy}
                                  onClick={() =>
                                    runWrapped(
                                      () => apiClient.verifyCommissionPayment({ ledgerId: c.ledgerId, approve: true }).then(() => undefined),
                                      'Commission payment marked PAID.'
                                    )
                                  }
                                >
                                  Mark Paid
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

              <div className="grid-2">
                <form className="card form-grid" onSubmit={handleSaveExpense}>
                  <div className="form-group full"><h3 style={{ margin: 0 }}>Record Operating Expense</h3></div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="select"
                      value={expenseForm.category}
                      onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as PlatformExpense['category'] })}
                    >
                      <option value="FIELD_OPS">Field Operations</option>
                      <option value="OUTREACH">Marketing / Outreach</option>
                      <option value="SUPPORT">Customer Support</option>
                      <option value="INFRASTRUCTURE">Infrastructure / Domain</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount ({currency}) *</label>
                    <input
                      required
                      type="number"
                      min={0.01}
                      step="0.01"
                      className="input num"
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expense Date *</label>
                    <input
                      required
                      type="date"
                      className="input"
                      value={expenseForm.expenseDate}
                      onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Receipt Drive URL (optional)</label>
                    <input
                      type="url"
                      className="input"
                      value={expenseForm.receiptDriveUrl}
                      onChange={(e) => setExpenseForm({ ...expenseForm, receiptDriveUrl: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Description *</label>
                    <input
                      required
                      className="input"
                      value={expenseForm.description}
                      onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <button type="submit" className="btn btn-primary" disabled={busy}>Record Expense</button>
                  </div>
                </form>

                <div className="card">
                  <h3>Recorded Platform Expenses</h3>
                  {data.expenses.length === 0 ? (
                    <p style={{ color: 'var(--color-text-muted)' }}>No expenses recorded yet.</p>
                  ) : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th>Amount</th>
                          </tr>
                        </thead>
                        <tbody className="num">
                          {data.expenses.map((ex) => (
                            <tr key={ex.expenseId}>
                              <td>{formatShortDate(ex.expenseDate)}</td>
                              <td>{ex.category}</td>
                              <td>{ex.description}</td>
                              <td>{formatCurrency(ex.amount, ex.currency)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'automation' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-4">
                <StatCard label="Installed Triggers" value={data.automation.triggersInstalled.length} icon={<Activity size={18} />} />
                <StatCard
                  label="Gmail Daily Quota Left"
                  value={data.automation.remainingGmailQuota}
                  sub={`Safety buffer: ${data.automation.gmailReserveBuffer}`}
                  icon={<Mail size={18} />}
                />
                <StatCard label="Queued / Deferred Emails" value={data.automation.emailQueueStats.queued + data.automation.emailQueueStats.deferred} />
                <StatCard label="Failed Emails" value={data.automation.emailQueueStats.failed} />
              </div>

              <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() => runWrapped(() => apiClient.installTriggers().then(() => undefined), 'Scheduled triggers installed/refreshed.')}
                >
                  <CheckCircle2 size={15} /> Install / Repair Triggers
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => runWrapped(() => apiClient.runEmailQueueNow().then(() => undefined), 'Email queue batch processed.')}
                >
                  <Mail size={15} /> Dispatch Email Queue Now
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => runWrapped(() => apiClient.runManualBackup().then(() => undefined), 'Database backup saved to Google Drive.')}
                >
                  <DatabaseBackup size={15} /> Run Drive Backup Now
                </button>
              </div>

              <div className="card">
                <h3>Job Execution Telemetry</h3>
                {Object.keys(data.automation.telemetry).length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No scheduled job runs recorded yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Job Handler</th>
                          <th>Last Run</th>
                          <th>Status</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(data.automation.telemetry).map(([job, info]) => (
                          <tr key={job}>
                            <td><code>{job}</code></td>
                            <td>{formatShortDate(info.lastRunAt)}</td>
                            <td><StatusBadge status={info.status} /></td>
                            <td><code style={{ fontSize: '0.78rem' }}>{JSON.stringify(info.summary)}</code></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                <div>
                  <h3 style={{ marginBottom: 4 }}>Gemini Free-Tier Market Intelligence Briefing</h3>
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>
                    Strictly sends aggregated non-PII commodity/district figures to Gemini (falls back deterministically if key is unset).
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleGenerateBrief(false)}>
                    Load Cached Brief
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => handleGenerateBrief(true)}>
                    <Sparkles size={14} /> Generate Fresh Briefing
                  </button>
                </div>
              </div>

              {aiBrief ? (
                <div className="waterfall-box" style={{ whiteSpace: 'pre-wrap' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <StatusBadge status={aiBrief.source} />
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      Generated: {formatShortDate(aiBrief.generatedAt)}
                      {aiBrief.fallbackReason ? ` (${aiBrief.fallbackReason})` : ''}
                    </span>
                  </div>
                  <div style={{ lineHeight: 1.65 }}>{aiBrief.summaryText}</div>
                </div>
              ) : (
                <EmptyState
                  icon={<Sparkles size={24} />}
                  title="No AI Briefing Loaded Yet"
                  description="Click Generate Fresh Briefing to analyze active underserved commodity gaps."
                />
              )}
            </div>
          )}

          {activeTab === 'growth' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-3">
                <StatCard label="Captured Leads" value={data.leads.length} />
                <StatCard label="Referred Signups" value={data.referrals.length} />
                <StatCard label="Converted Referrals" value={convertedReferrals} sub="Led to settled deal or paid subscription" />
              </div>

              <div className="card">
                <h3>Lead Pipeline (B2B Onboarding &amp; Market Briefs)</h3>
                {data.leads.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No public leads captured yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Lead</th>
                          <th>Interest</th>
                          <th>UTM</th>
                          <th>Status</th>
                          <th>Admin Note &amp; Update</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.leads.map((l) => (
                          <tr key={l.leadId}>
                            <td>
                              <strong>{l.fullName}</strong> ({l.organization || 'Individual'})
                              <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{l.email} · {l.phone}</div>
                            </td>
                            <td>{l.interestType}</td>
                            <td>{l.utmSource || 'direct'} / {l.utmCampaign || '—'}</td>
                            <td><StatusBadge status={l.status} /></td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <input
                                  className="input"
                                  style={{ width: 150, padding: '5px 8px' }}
                                  placeholder="Follow-up note..."
                                  value={leadNotes[l.leadId] ?? l.assignedAdminNote}
                                  onChange={(e) => setLeadNotes({ ...leadNotes, [l.leadId]: e.target.value })}
                                />
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={busy}
                                  onClick={() =>
                                    runWrapped(
                                      () =>
                                        apiClient.updateLeadStatus({
                                          leadId: l.leadId,
                                          status: 'QUALIFIED',
                                          assignedAdminNote: leadNotes[l.leadId] ?? l.assignedAdminNote
                                        }).then(() => undefined),
                                      'Lead updated.'
                                    )
                                  }
                                >
                                  Qualify
                                </button>
                              </div>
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

          {activeTab === 'settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="card">
                <h3>Support &amp; Dispute Tickets</h3>
                {data.tickets.length === 0 ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>No support tickets.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Ticket</th>
                          <th>From</th>
                          <th>Status</th>
                          <th>Admin Resolution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.tickets.map((t) => (
                          <tr key={t.ticketId}>
                            <td>
                              <strong>{t.subject}</strong> ({t.category})
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{t.message}</div>
                            </td>
                            <td>{t.contactEmail}</td>
                            <td><StatusBadge status={t.status} /></td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <input
                                  className="input"
                                  style={{ width: 170, padding: '5px 8px' }}
                                  placeholder="Resolution note..."
                                  value={ticketNotes[t.ticketId] ?? t.adminNotes}
                                  onChange={(e) => setTicketNotes({ ...ticketNotes, [t.ticketId]: e.target.value })}
                                />
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={busy}
                                  onClick={() =>
                                    runWrapped(
                                      () =>
                                        apiClient.resolveSupportTicket({
                                          ticketId: t.ticketId,
                                          status: 'RESOLVED',
                                          adminNotes: ticketNotes[t.ticketId] ?? t.adminNotes
                                        }).then(() => undefined),
                                      'Ticket marked RESOLVED.'
                                    )
                                  }
                                >
                                  Resolve
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card">
                <h3>System Settings (Commission, Plans, Currency &amp; Social Links)</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Setting Key</th>
                        <th>Value</th>
                        <th>Save</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(settingEdits).map((k) => (
                        <tr key={k}>
                          <td><code>{k}</code></td>
                          <td>
                            <input
                              className="input"
                              style={{ padding: '6px 8px' }}
                              value={settingEdits[k] || ''}
                              onChange={(e) => setSettingEdits({ ...settingEdits, [k]: e.target.value })}
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={busy}
                              onClick={() =>
                                runWrapped(
                                  () => apiClient.updateSystemSetting({ settingKey: k, settingValue: settingEdits[k] }).then(() => undefined),
                                  `Updated ${k}.`
                                )
                              }
                            >
                              Save
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldAlert size={18} color="var(--color-primary)" /> Immutable Audit Logs (Latest 100)
                </h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Actor</th>
                        <th>Action</th>
                        <th>Target</th>
                        <th>Outcome</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.auditLogs.map((log) => (
                        <tr key={log.logId}>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatShortDate(log.timestamp)}</td>
                          <td>{log.actorRole} ({log.actorUserId.slice(0, 8)})</td>
                          <td><code>{log.action}</code></td>
                          <td>{log.targetType}</td>
                          <td><StatusBadge status={log.outcome} /></td>
                          <td><code style={{ fontSize: '0.75rem' }}>{log.detailsJson}</code></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      ) : null}

      <ConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        danger={confirmAction?.danger}
        busy={busy}
        onConfirm={async () => {
          if (!confirmAction) return;
          const fn = confirmAction.onConfirm;
          setConfirmAction(null);
          await runWrapped(fn, 'Action completed.');
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </DashboardShell>
  );
};
