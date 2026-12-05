/* ============================================================================
 * Agricultural Demand Arbitrage — Auth, Bootstrap & Toast Context
 * File: src/context/AuthContext.tsx
 * ============================================================================ */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { FRONTEND_CONFIG, isBackendConfigured } from '../config/appConfig';
import {
  apiClient,
  type AuthPayloadResponse,
  getStoredSessionToken,
  setStoredSessionToken
} from '../services/apiClient';
import type {
  BuyerProfile,
  FarmerProfile,
  NotificationItem,
  PublicBootstrapData,
  SafeUser
} from '../types/domain';

interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface AuthContextValue {
  user: SafeUser | null;
  farmerProfile: FarmerProfile | null;
  buyerProfile: BuyerProfile | null;
  publicBootstrap: PublicBootstrapData | null;
  bootstrapError: string;
  notifications: NotificationItem[];
  unreadCount: number;
  loadingAuth: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<SafeUser>;
  register: (payload: Parameters<typeof apiClient.register>[0]) => Promise<SafeUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  showToast: (message: string, variant?: 'success' | 'error' | 'info') => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function captureLandingAttribution(): void {
  try {
    const searchParams = new URLSearchParams(window.location.search || '');
    const hashQueryIdx = window.location.hash.indexOf('?');
    const hashParams =
      hashQueryIdx !== -1
        ? new URLSearchParams(window.location.hash.slice(hashQueryIdx + 1))
        : new URLSearchParams('');

    const ref = hashParams.get('ref') || searchParams.get('ref');
    const utmSource = hashParams.get('utm_source') || searchParams.get('utm_source');
    const utmCampaign = hashParams.get('utm_campaign') || searchParams.get('utm_campaign');

    if (ref) {
      window.sessionStorage.setItem(FRONTEND_CONFIG.STORAGE_KEYS.REFERRAL_CODE, ref.trim().toUpperCase());
    }
    if (utmSource) {
      window.sessionStorage.setItem(FRONTEND_CONFIG.STORAGE_KEYS.UTM_SOURCE, utmSource.trim());
    }
    if (utmCampaign) {
      window.sessionStorage.setItem(FRONTEND_CONFIG.STORAGE_KEYS.UTM_CAMPAIGN, utmCampaign.trim());
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [buyerProfile, setBuyerProfile] = useState<BuyerProfile | null>(null);
  const [publicBootstrap, setPublicBootstrap] = useState<PublicBootstrapData | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string>('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, variant: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  }, []);

  const applyAuthResponse = useCallback((res: AuthPayloadResponse, rememberMe = false) => {
    setStoredSessionToken(res.sessionToken, rememberMe);
    setUser(res.user);
    setFarmerProfile(res.farmerProfile);
    setBuyerProfile(res.buyerProfile);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredSessionToken() || !isBackendConfigured()) {
      setNotifications([]);
      return;
    }
    try {
      const res = await apiClient.getMyNotifications();
      setNotifications(res.notifications || []);
    } catch {
      // Non-fatal background refresh
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getStoredSessionToken();
    if (!token || !isBackendConfigured()) {
      setUser(null);
      setFarmerProfile(null);
      setBuyerProfile(null);
      setLoadingAuth(false);
      return;
    }
    try {
      const me = await apiClient.getMe();
      setUser(me.user);
      setFarmerProfile(me.farmerProfile);
      setBuyerProfile(me.buyerProfile);
      await refreshNotifications();
    } catch {
      setStoredSessionToken('');
      setUser(null);
      setFarmerProfile(null);
      setBuyerProfile(null);
    } finally {
      setLoadingAuth(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    let active = true;
    captureLandingAttribution();

    async function init() {
      if (!isBackendConfigured()) {
        if (active) {
          setBootstrapError('Backend API URL (VITE_GAS_API_URL) is not configured in this build.');
          setLoadingAuth(false);
        }
        return;
      }

      try {
        const boot = await apiClient.getPublicBootstrap();
        if (active) {
          setPublicBootstrap(boot);
          setBootstrapError('');
        }
      } catch (err) {
        if (active) {
          setBootstrapError(err instanceof Error ? err.message : 'Could not reach backend.');
        }
      }

      await refreshMe();
    }

    init();
    return () => {
      active = false;
    };
  }, [refreshMe]);

  const login = useCallback(
    async (email: string, password: string, rememberMe = false): Promise<SafeUser> => {
      const res = await apiClient.login({ email, password });
      applyAuthResponse(res, rememberMe);
      await refreshNotifications();
      return res.user;
    },
    [applyAuthResponse, refreshNotifications]
  );

  const register = useCallback(
    async (payload: Parameters<typeof apiClient.register>[0]): Promise<SafeUser> => {
      const res = await apiClient.register(payload);
      applyAuthResponse(res, false);
      await refreshNotifications();
      return res.user;
    },
    [applyAuthResponse, refreshNotifications]
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredSessionToken() && isBackendConfigured()) {
        await apiClient.logout();
      }
    } catch {
      // Proceed with local cleanup even if network fails
    } finally {
      setStoredSessionToken('');
      setUser(null);
      setFarmerProfile(null);
      setBuyerProfile(null);
      setNotifications([]);
      showToast('Signed out securely.', 'info');
    }
  }, [showToast]);

  const markNotificationRead = useCallback(async (notifId: string) => {
    await apiClient.markNotificationRead(notifId);
    setNotifications((prev) =>
      prev.map((n) => (n.notifId === notifId ? { ...n, isRead: true } : n))
    );
  }, []);

  const unreadCount = notifications.filter(
    (n) => !(n.isRead === true || String(n.isRead).toLowerCase() === 'true')
  ).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        farmerProfile,
        buyerProfile,
        publicBootstrap,
        bootstrapError,
        notifications,
        unreadCount,
        loadingAuth,
        login,
        register,
        logout,
        refreshMe,
        refreshNotifications,
        markNotificationRead,
        showToast
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="toast-container" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.variant}`}>
              <span>{t.message}</span>
              <button
                type="button"
                className="btn-ghost btn-sm"
                style={{ color: '#e2e8f0', padding: '2px 6px' }}
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
