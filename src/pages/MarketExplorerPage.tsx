/* ============================================================================
 * Agricultural Demand Arbitrage — Public Underserved Demand Explorer
 * File: src/pages/MarketExplorerPage.tsx
 * ============================================================================ */

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, MapPin, RefreshCw, TrendingUp } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import {
  EmptyState,
  LoadingSkeleton,
  ShareButtons,
  StatCard,
  StatusBadge
} from '../components/SharedUI';
import { formatKg, formatUnitPrice, isBackendConfigured } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type { MarketSummary } from '../types/domain';

export const MarketExplorerPage: React.FC = () => {
  const { publicBootstrap, showToast } = useAuth();
  const [summary, setSummary] = useState<MarketSummary | null>(publicBootstrap?.marketSummary || null);
  const [loading, setLoading] = useState<boolean>(!publicBootstrap?.marketSummary);
  const [commodityFilter, setCommodityFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchMarket = useCallback(async () => {
    if (!isBackendConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiClient.getPublicMarketSummary();
      setSummary(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load market summary.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!summary && isBackendConfigured()) {
      fetchMarket();
    } else {
      setLoading(false);
    }
  }, [summary, fetchMarket]);

  const currency = summary?.currencyCode || publicBootstrap?.currencyCode || 'USD';
  const zones = summary?.zones || [];

  const filteredZones = zones.filter((z) => {
    const matchCommodity = !commodityFilter || z.commodity.toLowerCase().includes(commodityFilter.toLowerCase());
    const matchDistrict = !districtFilter || z.district.toLowerCase().includes(districtFilter.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || z.statusTag === statusFilter;
    return matchCommodity && matchDistrict && matchStatus;
  });

  return (
    <PublicLayout>
      <section className="section-sm">
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
            <div>
              <span className="badge badge-warning" style={{ marginBottom: 8 }}>Live Market Gap Index</span>
              <h1 style={{ marginBottom: 4 }}>Underserved Agricultural Demand Explorer</h1>
              <p style={{ margin: 0 }}>
                Identify where buyer demand exceeds local supply, compare average price spreads, and target underserved districts.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={fetchMarket} disabled={loading}>
                <RefreshCw size={14} /> Refresh Data
              </button>
              <Link to="/register?role=FARMER" className="btn btn-primary btn-sm">
                List Supply to Fill Gap
              </Link>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <StatCard
              label="Active Local Supply"
              value={formatKg(summary?.totals?.totalSupplyKg || 0)}
              icon={<TrendingUp size={18} />}
            />
            <StatCard
              label="Active Buyer Demand"
              value={formatKg(summary?.totals?.totalDemandKg || 0)}
              icon={<BarChart3 size={18} />}
            />
            <StatCard
              label="Total Unmet Demand"
              value={formatKg(summary?.totals?.totalUnmetDemandKg || 0)}
              sub="Immediate arbitrage deficit"
            />
            <StatCard
              label="Underserved Zones"
              value={summary?.underservedZoneCount || 0}
              sub="Fill ratio below 75%"
              icon={<MapPin size={18} />}
            />
          </div>

          {/* Filter Bar */}
          <div className="card" style={{ marginBottom: 24, padding: 16 }}>
            <div className="grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="exp-commodity">Filter by Commodity</label>
                <input
                  id="exp-commodity"
                  className="input"
                  placeholder="e.g., Tomato, Wheat, Onion..."
                  value={commodityFilter}
                  onChange={(e) => setCommodityFilter(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="exp-district">Filter by District</label>
                <input
                  id="exp-district"
                  className="input"
                  placeholder="e.g., Nashik, Pune..."
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="exp-status">Market Status</label>
                <select
                  id="exp-status"
                  className="select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Zones</option>
                  <option value="CRITICAL_GAP">Critical Gap (&lt;35% filled)</option>
                  <option value="UNDERSERVED">Underserved (&lt;75% filled)</option>
                  <option value="BALANCED">Balanced</option>
                  <option value="SURPLUS">Local Supply Surplus</option>
                </select>
              </div>
            </div>
          </div>

          {/* Results */}
          {loading ? (
            <LoadingSkeleton rows={5} />
          ) : filteredZones.length === 0 ? (
            <EmptyState
              icon={<MapPin size={24} />}
              title="No matching commodity/district zones yet"
              description="Either no listings/RFQs match your filter or the marketplace does not yet have active entries in this deployment."
              action={
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link to="/register?role=FARMER" className="btn btn-primary btn-sm">Post Harvest Supply</Link>
                  <Link to="/register?role=BUYER" className="btn btn-secondary btn-sm">Post Buyer RFQ</Link>
                </div>
              }
            />
          ) : (
            <div className="table-wrap" style={{ marginBottom: 24 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Commodity</th>
                    <th>District</th>
                    <th>Status</th>
                    <th>Available Supply</th>
                    <th>Buyer Demand</th>
                    <th>Unmet Gap</th>
                    <th>Fill Ratio</th>
                    <th>Avg Buyer Offer</th>
                    <th>Spread vs Floor</th>
                  </tr>
                </thead>
                <tbody className="num">
                  {filteredZones.map((z) => (
                    <tr key={`${z.commodity}-${z.district}`}>
                      <td>
                        <strong>{z.commodity}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                          {z.activeFarmerCount} seller(s) · {z.activeBuyerCount} buyer(s)
                        </div>
                      </td>
                      <td>{z.district}</td>
                      <td><StatusBadge status={z.statusTag} /></td>
                      <td>{formatKg(z.totalSupplyKg)}</td>
                      <td>{formatKg(z.totalDemandKg)}</td>
                      <td><strong>{formatKg(z.unmetDemandKg)}</strong></td>
                      <td style={{ minWidth: 120 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 8, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.min(100, z.fillRatioPct)}%`,
                                height: '100%',
                                background: z.fillRatioPct < 35 ? '#dc2626' : z.fillRatioPct < 75 ? '#d97706' : '#15803d'
                              }}
                            />
                          </div>
                          <span>{z.fillRatioPct}%</span>
                        </div>
                      </td>
                      <td>{z.avgBuyerOfferPerKg > 0 ? formatUnitPrice(z.avgBuyerOfferPerKg, currency) : '—'}</td>
                      <td>
                        {z.priceSpreadPerKg !== 0 ? (
                          <span style={{ color: z.priceSpreadPerKg > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                            {z.priceSpreadPerKg > 0 ? '+' : ''}
                            {formatUnitPrice(z.priceSpreadPerKg, currency)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <strong>Share Live Local Demand Opportunities</strong>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>
                Help nearby farmers or procurement teams spot underserved regional demand.
              </p>
            </div>
            <ShareButtons shareText="Explore live underserved agricultural demand gaps by commodity and district:" />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
