/* ============================================================================
 * Agricultural Demand Arbitrage — Header, Footer & Dashboard Shell
 * File: src/components/Layout.tsx
 * ============================================================================ */

import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ExternalLink,
  LogOut,
  Menu,
  Sprout,
  TrendingUp,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatShortDate, FRONTEND_CONFIG } from '../config/appConfig';
import { BackendNoticeBanner, StatusBadge } from './SharedUI';

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, publicBootstrap, bootstrapError, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'BUYER'
      ? '/buyer'
      : '/farmer';

  const social = {
    ...FRONTEND_CONFIG.DEFAULT_SOCIAL_LINKS,
    ...(publicBootstrap?.socialLinks || {})
  };

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/market-explorer', label: 'Market Explorer' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/about', label: 'About' },
    { to: '/faqs', label: 'FAQs' },
    { to: '/contact', label: 'Contact' }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" onClick={() => setMobileOpen(false)}>
            <span className="brand-badge">
              <TrendingUp size={18} />
            </span>
            <span>{FRONTEND_CONFIG.SHORT_NAME}</span>
          </Link>

          <nav className="nav-desktop" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <Link to={dashboardPath} className="btn btn-primary btn-sm desktop-only">
                  Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm desktop-only"
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm desktop-only">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm desktop-only">
                  Register Free
                </Link>
              </>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <div style={{ display: 'flex', gap: 10, paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
            {user ? (
              <>
                <Link to={dashboardPath} className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                  Open Dashboard
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    setMobileOpen(false);
                    await logout();
                    navigate('/');
                  }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                  Register Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {bootstrapError && (
          <div className="container" style={{ paddingTop: 16 }}>
            <BackendNoticeBanner errorMessage={bootstrapError} />
          </div>
        )}
        {children}
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span className="brand-badge">
                  <Sprout size={18} />
                </span>
                <strong style={{ color: '#ffffff', fontSize: '1.05rem' }}>
                  {FRONTEND_CONFIG.APP_NAME}
                </strong>
              </div>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: 360 }}>
                Deterministic agricultural market intelligence connecting local farmers and nearby
                buyers based on true net realization after logistics, handling, and fees.
              </p>
              <div className="social-row">
                {social.whatsapp && (
                  <a href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="social-pill">
                    WhatsApp <ExternalLink size={12} />
                  </a>
                )}
                {social.linkedin && (
                  <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="social-pill">
                    LinkedIn <ExternalLink size={12} />
                  </a>
                )}
                {social.x && (
                  <a href={social.x} target="_blank" rel="noopener noreferrer" className="social-pill">
                    X <ExternalLink size={12} />
                  </a>
                )}
                {social.youtube && (
                  <a href={social.youtube} target="_blank" rel="noopener noreferrer" className="social-pill">
                    YouTube <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>

            <div>
              <div className="footer-title">Platform</div>
              <ul className="footer-links">
                <li><Link to="/">Home</Link></li>
                <li><Link to="/market-explorer">Market Explorer</Link></li>
                <li><Link to="/how-it-works">How It Works</Link></li>
                <li><Link to="/pricing">Pricing &amp; Plans</Link></li>
              </ul>
            </div>

            <div>
              <div className="footer-title">Resources</div>
              <ul className="footer-links">
                <li><Link to="/about">About Us</Link></li>
                <li><Link to="/faqs">FAQs</Link></li>
                <li><Link to="/contact">Contact &amp; Support</Link></li>
                {FRONTEND_CONFIG.RURAL_FORM_URL && (
                  <li>
                    <a href={FRONTEND_CONFIG.RURAL_FORM_URL} target="_blank" rel="noopener noreferrer">
                      Rural Farmer Intake Form
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <div className="footer-title">Legal &amp; Governance</div>
              <ul className="footer-links">
                <li><Link to="/terms">Terms &amp; Conditions</Link></li>
                <li><Link to="/privacy">Privacy Policy</Link></li>
                <li><Link to="/register">Create Account</Link></li>
                <li><Link to="/login">Member Login</Link></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {FRONTEND_CONFIG.APP_NAME}. All calculations deterministic &amp; auditable.</span>
            <span>Powered by Google Apps Script, Sheets, Drive &amp; GitHub Pages.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export const DashboardShell: React.FC<{
  title: string;
  subtitle?: string;
  sidebarItems: SidebarItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  children: React.ReactNode;
}> = ({ title, subtitle, sidebarItems, activeTab, onSelectTab, children }) => {
  const { user, notifications, unreadCount, markNotificationRead, logout } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="site-header">
        <div className="container header-inner" style={{ maxWidth: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Link to="/" className="brand-link">
              <span className="brand-badge">
                <TrendingUp size={18} />
              </span>
              <span>{FRONTEND_CONFIG.SHORT_NAME}</span>
            </Link>
            {user && <StatusBadge status={user.role} />}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, position: 'relative' }}>
            <Link to="/market-explorer" className="btn btn-ghost btn-sm desktop-only">
              Market Explorer
            </Link>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Toggle notifications"
            >
              <Bell size={15} />
              <span>Alerts</span>
              {unreadCount > 0 && (
                <span className="badge badge-warning" style={{ padding: '1px 6px' }}>
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
            >
              <LogOut size={15} />
              <span className="desktop-only">Sign Out</span>
            </button>

            {notifOpen && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 48,
                  right: 0,
                  width: 340,
                  maxWidth: '90vw',
                  maxHeight: 420,
                  overflowY: 'auto',
                  zIndex: 80,
                  padding: 16,
                  boxShadow: 'var(--shadow-lg)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong>Notifications ({unreadCount} unread)</strong>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNotifOpen(false)}>
                    <X size={15} />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>No notifications yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {notifications.slice(0, 12).map((n) => {
                      const isRead = n.isRead === true || String(n.isRead).toLowerCase() === 'true';
                      return (
                        <div
                          key={n.notifId}
                          style={{
                            padding: 10,
                            borderRadius: 8,
                            background: isRead ? 'var(--color-surface-alt)' : 'var(--color-primary-soft)',
                            border: '1px solid var(--color-border)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: '0.82rem' }}>
                            <strong>{n.title}</strong>
                            <span style={{ color: 'var(--color-text-muted)' }}>{formatShortDate(n.createdAt)}</span>
                          </div>
                          <p style={{ fontSize: '0.8rem', margin: '4px 0 6px' }}>{n.message}</p>
                          {!isRead && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => markNotificationRead(n.notifId)}
                            >
                              Mark Read
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="dashboard-shell">
        <aside className="dashboard-sidebar" aria-label="Portal navigation">
          <div className="sidebar-section-label">Workspace</div>
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sidebar-btn${activeTab === item.id ? ' active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              {item.icon}
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge !== undefined && Number(item.badge) > 0 && (
                <span className="badge badge-warning">{item.badge}</span>
              )}
            </button>
          ))}
        </aside>

        <main className="dashboard-main">
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: '1.6rem' }}>{title}</h1>
            {subtitle && <p style={{ margin: 0 }}>{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};
