/* ============================================================================
 * Agricultural Demand Arbitrage — Google Apps Script API Client
 * File: src/services/apiClient.ts
 * ============================================================================ */

import { FRONTEND_CONFIG, isBackendConfigured } from '../config/appConfig';
import type {
  AdminDashboardData,
  ApiResponse,
  BillingCycle,
  BuyerDashboardData,
  BuyerProfile,
  DealRecord,
  DemandRequest,
  FarmerDashboardData,
  FarmerProfile,
  LogisticsRate,
  MarketSummary,
  NotificationItem,
  PlatformExpense,
  PublicBootstrapData,
  SafeUser,
  SubscriptionRecord,
  SubscriptionTier,
  SupplyListing,
  SupportTicket,
  UserRole,
  UserStatus
} from '../types/domain';

export class ApiClientError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
  }
}

export function getStoredSessionToken(): string {
  try {
    return (
      window.sessionStorage.getItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN) ||
      window.localStorage.getItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN) ||
      ''
    );
  } catch {
    return '';
  }
}

export function setStoredSessionToken(token: string, rememberMe = false): void {
  try {
    if (!token) {
      window.sessionStorage.removeItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN);
      window.localStorage.removeItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN);
      return;
    }
    if (rememberMe) {
      window.localStorage.setItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN, token);
      window.sessionStorage.removeItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN);
    } else {
      window.sessionStorage.setItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN, token);
      window.localStorage.removeItem(FRONTEND_CONFIG.STORAGE_KEYS.SESSION_TOKEN);
    }
  } catch {
    // Ignore storage quota errors
  }
}

async function callApi<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  if (!isBackendConfigured()) {
    throw new ApiClientError(
      'BACKEND_NOT_CONFIGURED',
      'Google Apps Script Web App URL (VITE_GAS_API_URL) is not configured yet.'
    );
  }

  const sessionToken = getStoredSessionToken();

  let response: Response;
  try {
    // Using text/plain prevents CORS OPTIONS preflight, which Google Apps Script does not handle.
    response = await fetch(FRONTEND_CONFIG.GAS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action,
        sessionToken,
        payload
      }),
      redirect: 'follow'
    });
  } catch (networkErr) {
    throw new ApiClientError(
      'NETWORK_ERROR',
      networkErr instanceof Error ? networkErr.message : 'Unable to reach backend server.'
    );
  }

  if (!response.ok) {
    throw new ApiClientError('HTTP_ERROR', `Backend returned HTTP ${response.status}`);
  }

  let parsed: ApiResponse<T>;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError('INVALID_RESPONSE', 'Backend returned a non-JSON response.');
  }

  if (!parsed.ok) {
    const code = parsed.error?.code || 'API_ERROR';
    const message = parsed.error?.message || 'Request failed.';
    if (code === 'UNAUTHORIZED') {
      setStoredSessionToken('');
    }
    throw new ApiClientError(code, message);
  }

  return parsed.data as T;
}

export interface AuthPayloadResponse {
  sessionToken: string;
  expiresAt: string;
  user: SafeUser;
  farmerProfile: FarmerProfile | null;
  buyerProfile: BuyerProfile | null;
}

export const apiClient = {
  // ---- Public ----
  health: () => callApi<{ service: string; version: string; status: string; serverTime: string }>('health'),

  getPublicBootstrap: () => callApi<PublicBootstrapData>('publicBootstrap'),

  getPublicMarketSummary: () => callApi<MarketSummary>('publicMarketSummary'),

  submitPublicLead: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    organization?: string;
    interestType: 'BUYER_DEMO' | 'FPO_ONBOARDING' | 'MARKET_BRIEF' | 'PARTNERSHIP';
    commodityInterest?: string;
    district?: string;
    utmSource?: string;
    utmCampaign?: string;
  }) => callApi<{ leadId: string; status: string }>('submitPublicLead', payload),

  submitSupportTicket: (payload: {
    contactEmail?: string;
    subject: string;
    category: 'GENERAL' | 'DISPUTE' | 'BILLING' | 'TECHNICAL';
    relatedDealId?: string;
    message: string;
  }) => callApi<{ ticketId: string; status: string }>('submitSupportTicket', payload),

  // ---- Auth ----
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    role: Exclude<UserRole, 'ADMIN'>;
    organizationName: string;
    buyerType?: string;
    district: string;
    state: string;
    village?: string;
    hubAddress?: string;
    latitude: number;
    longitude: number;
    primaryCommodities?: string;
    referralCode?: string;
    utmSource?: string;
    utmCampaign?: string;
  }) => callApi<AuthPayloadResponse>('register', payload),

  login: (payload: { email: string; password: string }) => callApi<AuthPayloadResponse>('login', payload),

  logout: () => callApi<{ loggedOut: boolean }>('logout'),

  getMe: () =>
    callApi<{ user: SafeUser; farmerProfile: FarmerProfile | null; buyerProfile: BuyerProfile | null }>('getMe'),

  // ---- Shared Authenticated ----
  getMyNotifications: () => callApi<{ notifications: NotificationItem[] }>('getMyNotifications'),

  markNotificationRead: (notifId: string) =>
    callApi<{ notification: NotificationItem }>('markNotificationRead', { notifId }),

  listMySupportTickets: () => callApi<{ tickets: SupportTicket[] }>('listMySupportTickets'),

  updateDealStatus: (payload: { dealId: string; status: DealRecord['status']; settledQtyKg?: number }) =>
    callApi<{ deal: DealRecord }>('updateDealStatus', payload),

  suggestCommodity: (payload: { commodity: string; notes?: string }) =>
    callApi<{ canonicalCommodity: string; logisticsCategory: string; advisoryTips: string; source: string }>(
      'suggestCommodity',
      payload
    ),

  // ---- Farmer ----
  getFarmerDashboard: () => callApi<FarmerDashboardData>('getFarmerDashboard'),

  createSupply: (payload: {
    commodity: string;
    variety?: string;
    grade: string;
    totalQtyKg: number;
    minFarmGatePricePerKg: number;
    harvestDate: string;
    expiryDate: string;
    district?: string;
    latitude?: number;
    longitude?: number;
    packaging?: string;
    photoDriveUrl?: string;
  }) => callApi<{ supply: SupplyListing; generatedMatchesCount: number }>('createSupply', payload),

  updateSupply: (payload: {
    supplyId: string;
    status?: SupplyListing['status'];
    availableQtyKg?: number;
    minFarmGatePricePerKg?: number;
    expiryDate?: string;
  }) => callApi<{ supply: SupplyListing }>('updateSupply', payload),

  acceptArbitrageMatch: (payload: { matchId: string; pickupDate?: string }) =>
    callApi<{ match: Record<string, unknown>; deal: DealRecord | null }>('acceptArbitrageMatch', payload),

  explainMyArbitrage: () =>
    callApi<{ explanation: string; source: string }>('explainMyArbitrage'),

  updateFarmerProfile: (payload: Partial<FarmerProfile>) =>
    callApi<{ farmerProfile: FarmerProfile }>('updateFarmerProfile', payload as Record<string, unknown>),

  // ---- Buyer ----
  getBuyerDashboard: () => callApi<BuyerDashboardData>('getBuyerDashboard'),

  createDemand: (payload: {
    commodity: string;
    minGrade: string;
    requiredQtyKg: number;
    offeredPricePerKg: number;
    deliveryDistrict?: string;
    hubLat?: number;
    hubLng?: number;
    neededByDate: string;
    paymentTerms?: string;
    shrinkageTolerancePct?: number;
  }) => callApi<{ demand: DemandRequest; generatedMatchesCount: number }>('createDemand', payload),

  updateDemand: (payload: {
    demandId: string;
    status?: DemandRequest['status'];
    offeredPricePerKg?: number;
    neededByDate?: string;
  }) => callApi<{ demand: DemandRequest }>('updateDemand', payload),

  confirmArbitrageMatch: (payload: { matchId: string; pickupDate?: string }) =>
    callApi<{ match: Record<string, unknown>; deal: DealRecord | null }>('confirmArbitrageMatch', payload),

  requestSubscriptionUpgrade: (payload: { planTier: Exclude<SubscriptionTier, 'FREE'>; billingCycle: BillingCycle }) =>
    callApi<{ subscription: SubscriptionRecord }>('requestSubscriptionUpgrade', payload),

  submitSubscriptionPaymentProof: (payload: { subId: string; paymentReference: string }) =>
    callApi<{ subscription: SubscriptionRecord }>('submitSubscriptionPaymentProof', payload),

  submitCommissionPaymentProof: (payload: { ledgerId: string; paymentReference: string }) =>
    callApi<{ commission: Record<string, unknown> }>('submitCommissionPaymentProof', payload),

  updateBuyerProfile: (payload: Partial<BuyerProfile>) =>
    callApi<{ buyerProfile: BuyerProfile }>('updateBuyerProfile', payload as Record<string, unknown>),

  // ---- Admin ----
  getAdminDashboard: () => callApi<AdminDashboardData>('getAdminDashboard'),

  verifyOrUpdateUser: (payload: { userId: string; status?: UserStatus; verified?: boolean }) =>
    callApi<{ user: SafeUser }>('verifyOrUpdateUser', payload),

  updateLogisticsRate: (payload: Partial<LogisticsRate> & { rateId: string }) =>
    callApi<{ rate: LogisticsRate }>('updateLogisticsRate', payload),

  approveSubscription: (payload: { subId: string; approve: boolean }) =>
    callApi<{ subscription: SubscriptionRecord }>('approveSubscription', payload),

  verifyCommissionPayment: (payload: { ledgerId: string; approve: boolean }) =>
    callApi<{ commission: Record<string, unknown> }>('verifyCommissionPayment', payload),

  recordPlatformExpense: (payload: {
    category: PlatformExpense['category'];
    description: string;
    amount: number;
    expenseDate: string;
    receiptDriveUrl?: string;
  }) => callApi<{ expense: PlatformExpense }>('recordPlatformExpense', payload),

  updateLeadStatus: (payload: {
    leadId: string;
    status: string;
    assignedAdminNote?: string;
    followUpDate?: string;
  }) => callApi<{ lead: Record<string, unknown> }>('updateLeadStatus', payload),

  resolveSupportTicket: (payload: { ticketId: string; status: SupportTicket['status']; adminNotes?: string }) =>
    callApi<{ ticket: SupportTicket }>('resolveSupportTicket', payload),

  updateSystemSetting: (payload: { settingKey: string; settingValue: string }) =>
    callApi<{ setting: Record<string, unknown> }>('updateSystemSetting', payload),

  runAdminAiBriefing: (forceRefresh = false) =>
    callApi<{ summaryText: string; source: string; generatedAt: string; fallbackReason: string; zoneCount: number }>(
      'runAdminAiBriefing',
      { forceRefresh }
    ),

  runManualBackup: () =>
    callApi<{ backupFileId: string; backupName: string; purgedCount: number }>('runManualBackup'),

  installTriggers: () =>
    callApi<{ installedCount: number; handlers: string[] }>('installTriggers'),

  runEmailQueueNow: () =>
    callApi<{ processed: number; sent: number; deferred: number; failed: number; remainingQuota: number }>(
      'runEmailQueueNow'
    )
};
