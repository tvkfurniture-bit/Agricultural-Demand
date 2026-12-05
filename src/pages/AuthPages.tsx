/* ============================================================================
 * Agricultural Demand Arbitrage — Login & Registration Pages
 * File: src/pages/AuthPages.tsx
 * ============================================================================ */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LocateFixed, Lock, UserPlus } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { FRONTEND_CONFIG } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import type { BuyerType } from '../types/domain';

function readStoredAttribution(key: string): string {
  try {
    return window.sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export const LoginPage: React.FC = () => {
  const { login, user, showToast } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      navigate(user.role === 'ADMIN' ? '/admin' : user.role === 'BUYER' ? '/buyer' : '/farmer', {
        replace: true
      });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    try {
      const loggedIn = await login(email.trim(), password, rememberMe);
      showToast(`Welcome back, ${loggedIn.fullName}!`, 'success');
      navigate(
        loggedIn.role === 'ADMIN' ? '/admin' : loggedIn.role === 'BUYER' ? '/buyer' : '/farmer'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 460 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Lock size={22} color="var(--color-primary)" />
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Sign In</h1>
            </div>
            <p style={{ fontSize: '0.92rem' }}>
              Access your Farmer, Buyer, or Administrator workspace.
            </p>

            {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">Email Address</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  required
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Keep me signed in on this device</span>
              </label>

              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--color-border)', fontSize: '0.88rem', textAlign: 'center' }}>
              New to {FRONTEND_CONFIG.SHORT_NAME}? <Link to="/register">Create a free account</Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, showToast } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get('role')?.toUpperCase() === 'BUYER' ? 'BUYER' : 'FARMER';
  const initialRef =
    searchParams.get('ref') || readStoredAttribution(FRONTEND_CONFIG.STORAGE_KEYS.REFERRAL_CODE);

  const [role, setRole] = useState<'FARMER' | 'BUYER'>(initialRole);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    organizationName: '',
    buyerType: 'PROCESSOR' as BuyerType,
    district: '',
    state: '',
    village: '',
    hubAddress: '',
    latitude: '18.5204',
    longitude: '73.8567',
    primaryCommodities: '',
    referralCode: initialRef
  });

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is unavailable; enter coordinates manually.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(4),
          longitude: pos.coords.longitude.toFixed(4)
        }));
        showToast('Coordinates updated from your device GPS.', 'success');
      },
      () => {
        showToast('Could not read GPS location. Enter latitude & longitude manually.', 'error');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    const utmSource =
      searchParams.get('utm_source') || readStoredAttribution(FRONTEND_CONFIG.STORAGE_KEYS.UTM_SOURCE);
    const utmCampaign =
      searchParams.get('utm_campaign') || readStoredAttribution(FRONTEND_CONFIG.STORAGE_KEYS.UTM_CAMPAIGN);

    setBusy(true);
    try {
      const created = await register({
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        role,
        organizationName: form.organizationName.trim() || form.fullName.trim(),
        buyerType: role === 'BUYER' ? form.buyerType : undefined,
        district: form.district.trim(),
        state: form.state.trim(),
        village: role === 'FARMER' ? form.village.trim() : undefined,
        hubAddress: role === 'BUYER' ? form.hubAddress.trim() : undefined,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        primaryCommodities: role === 'FARMER' ? form.primaryCommodities.trim() : undefined,
        referralCode: form.referralCode.trim(),
        utmSource,
        utmCampaign
      });
      showToast('Account created! Welcome to Agricultural Demand Arbitrage.', 'success');
      navigate(created.role === 'BUYER' ? '/buyer' : '/farmer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 680 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <UserPlus size={22} color="var(--color-primary)" />
              <h1 style={{ margin: 0, fontSize: '1.55rem' }}>Create Your Account</h1>
            </div>
            <p style={{ fontSize: '0.92rem' }}>
              Select your marketplace role to start listing harvest supply or posting procurement demand.
            </p>

            {/* Role Toggle */}
            <div className="tabs" style={{ marginBottom: 20 }}>
              <button
                type="button"
                className={`tab-btn${role === 'FARMER' ? ' active' : ''}`}
                onClick={() => setRole('FARMER')}
              >
                Farmer / FPO Supplier (Free)
              </button>
              <button
                type="button"
                className={`tab-btn${role === 'BUYER' ? ' active' : ''}`}
                onClick={() => setRole('BUYER')}
              >
                Commercial Buyer / Processor
              </button>
            </div>

            {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  required
                  className="input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone / WhatsApp *</label>
                <input
                  required
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  required
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  {role === 'FARMER' ? 'Farm or FPO Name *' : 'Company / Business Name *'}
                </label>
                <input
                  required
                  className="input"
                  value={form.organizationName}
                  onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                />
              </div>

              {role === 'BUYER' && (
                <div className="form-group">
                  <label className="form-label">Buyer Category *</label>
                  <select
                    className="select"
                    value={form.buyerType}
                    onChange={(e) => setForm({ ...form, buyerType: e.target.value as BuyerType })}
                  >
                    {FRONTEND_CONFIG.BUYER_TYPES.map((b) => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {role === 'FARMER' && (
                <div className="form-group">
                  <label className="form-label">Primary Commodities</label>
                  <input
                    className="input"
                    placeholder="e.g., Onion, Tomato, Wheat"
                    value={form.primaryCommodities}
                    onChange={(e) => setForm({ ...form, primaryCommodities: e.target.value })}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">District *</label>
                <input
                  required
                  className="input"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">State / Region *</label>
                <input
                  required
                  className="input"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">
                  {role === 'FARMER' ? 'Village / Collection Point' : 'Receiving Hub Address'}
                </label>
                <input
                  className="input"
                  value={role === 'FARMER' ? form.village : form.hubAddress}
                  onChange={(e) =>
                    setForm(
                      role === 'FARMER'
                        ? { ...form, village: e.target.value }
                        : { ...form, hubAddress: e.target.value }
                    )
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">Latitude (for distance math) *</label>
                <input
                  required
                  type="number"
                  step="any"
                  className="input num"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Longitude (for distance math) *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    required
                    type="number"
                    step="any"
                    className="input num"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleLocateMe}
                    title="Use current GPS"
                  >
                    <LocateFixed size={15} /> GPS
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password (min 8 chars) *</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  className="input"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  className="input"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Referral / FPO Invite Code (optional)</label>
                <input
                  className="input"
                  placeholder="e.g., ADA-XXXX1234"
                  value={form.referralCode}
                  onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
                />
              </div>

              <div className="form-group full">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Creating Account...' : `Register as ${role === 'FARMER' ? 'Farmer / FPO' : 'Commercial Buyer'}`}
                </button>
              </div>
            </form>

            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--color-border)', fontSize: '0.88rem', textAlign: 'center' }}>
              Already have an account? <Link to="/login">Sign in here</Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
