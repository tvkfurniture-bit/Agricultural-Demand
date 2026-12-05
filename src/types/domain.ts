/* ============================================================================
 * Agricultural Demand Arbitrage — Frontend Domain Type Definitions
 * File: src/types/domain.ts
 * ============================================================================ */

export type UserRole = 'FARMER' | 'BUYER' | 'ADMIN';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type BuyerType = 'PROCESSOR' | 'WHOLESALER' | 'RETAILER' | 'HORECA' | 'EXPORTER';
export type Grade = 'A' | 'B' | 'C';
export type SubscriptionTier = 'FREE' | 'STANDARD' | 'ENTERPRISE';
export type BillingCycle = 'MONTHLY' | 'QUARTERLY';

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: ApiError;
  meta: {
    timestamp: string;
    requestId: string;
  };
}

export interface SafeUser {
  userId: string;
  email: string;
  phone: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  verified: boolean;
  referralCode: string;
  referredBy: string;
  createdAt: string;
}

export interface FarmerProfile {
  farmerId: string;
  userId: string;
  farmOrFpoName: string;
  district: string;
  state: string;
  village: string;
  latitude: number;
  longitude: number;
  primaryCommodities: string;
  totalDealsSettled: number;
  ratingAvg: number;
  createdAt: string;
  updatedAt: string;
}

export interface BuyerProfile {
  buyerId: string;
  userId: string;
  companyName: string;
  buyerType: BuyerType;
  district: string;
  state: string;
  hubAddress: string;
  latitude: number;
  longitude: number;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: string;
  subscriptionExpiresAt: string;
  monthlyRfqCount: number;
  rfqResetMonth: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplyListing {
  supplyId: string;
  farmerId: string;
  commodity: string;
  variety: string;
  grade: Grade;
  totalQtyKg: number;
  availableQtyKg: number;
  minFarmGatePricePerKg: number;
  harvestDate: string;
  expiryDate: string;
  district: string;
  latitude: number;
  longitude: number;
  packaging: string;
  photoDriveUrl: string;
  status: 'ACTIVE' | 'PAUSED' | 'ALLOCATED' | 'EXPIRED';
  source: 'WEB' | 'GOOGLE_FORM';
  createdAt: string;
  updatedAt: string;
}

export interface DemandRequest {
  demandId: string;
  buyerId: string;
  commodity: string;
  minGrade: Grade;
  requiredQtyKg: number;
  unfilledQtyKg: number;
  offeredPricePerKg: number;
  deliveryDistrict: string;
  hubLat: number;
  hubLng: number;
  neededByDate: string;
  paymentTerms: string;
  shrinkageTolerancePct: number;
  status: 'OPEN' | 'PARTIAL' | 'FULFILLED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsRate {
  rateId: string;
  commodityCategory: string;
  baseLoadingPerKg: number;
  transportPerKmPerTon: number;
  roadTortuosityFactor: number;
  defaultShrinkagePct: number;
  maxEffectiveRadiusKm: number;
  updatedBy: string;
  updatedAt: string;
}

export interface FarmerArbitrageOpportunity {
  matchId: string;
  supplyId: string;
  demandId: string;
  commodity: string;
  supplyGrade: string;
  minGrade: string;
  matchableQtyKg: number;
  distanceKm: number;
  buyerOfferPerKg: number;
  transportCostPerKg: number;
  handlingShrinkagePerKg: number;
  commissionPct: number;
  commissionPerKg: number;
  netRealizationPerKg: number;
  totalNetRealization: number;
  farmerFloorPerKg: number;
  meetsFarmerFloor: boolean;
  status: string;
  buyerDistrict: string;
  buyerType: string;
  buyerTier: string;
  paymentTerms: string;
  neededByDate: string;
}

export interface BuyerMatchItem {
  matchId: string;
  supplyId: string;
  demandId: string;
  commodity: string;
  supplyGrade: string;
  supplyDistrict: string;
  packaging: string;
  matchableQtyKg: number;
  distanceKm: number;
  buyerOfferPerKg: number;
  netRealizationPerKg: number;
  commissionPct: number;
  meetsFarmerFloor: boolean;
  status: string;
}

export interface DealRecord {
  dealId: string;
  matchId: string;
  supplyId: string;
  demandId: string;
  farmerId: string;
  buyerId: string;
  agreedQtyKg: number;
  settledQtyKg: number;
  agreedOfferPerKg: number;
  netRealizationPerKg: number;
  grossDealValue: number;
  commissionAmount: number;
  pickupDate: string;
  calendarEventId: string;
  confirmationDocUrl: string;
  status: 'CONFIRMED' | 'SCHEDULED' | 'DELIVERED' | 'SETTLED' | 'DISPUTED' | 'CANCELLED';
  farmerConfirmedAt: string;
  buyerConfirmedAt: string;
  settledAt: string;
  createdAt: string;
  updatedAt: string;
  counterpartyName?: string;
  counterpartyPhone?: string;
  counterpartyEmail?: string;
  deliveryHub?: string;
  originLocation?: string;
}

export interface SubscriptionRecord {
  subId: string;
  buyerId: string;
  planTier: SubscriptionTier;
  billingCycle: BillingCycle;
  amount: number;
  currency: string;
  invoiceDocUrl: string;
  paymentReference: string;
  status: 'PENDING_PAYMENT' | 'UNDER_REVIEW' | 'ACTIVE' | 'REJECTED' | 'EXPIRED';
  approvedBy: string;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommissionRecord {
  ledgerId: string;
  dealId: string;
  buyerId: string;
  farmerId: string;
  grossDealValue: number;
  commissionPct: number;
  commissionAmount: number;
  invoiceDocUrl: string;
  paymentReference: string;
  status: 'INVOICED' | 'PAYMENT_SUBMITTED' | 'PAID' | 'WAIVED';
  verifiedBy: string;
  verifiedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  notifId: string;
  userId: string;
  title: string;
  message: string;
  category: 'MATCH' | 'DEAL' | 'BILLING' | 'SYSTEM';
  isRead: boolean | string;
  emailRequired: boolean | string;
  emailStatus: string;
  retryCount: number;
  createdAt: string;
}

export interface SupportTicket {
  ticketId: string;
  userId: string;
  contactEmail: string;
  subject: string;
  category: 'GENERAL' | 'DISPUTE' | 'BILLING' | 'TECHNICAL';
  relatedDealId: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformExpense {
  expenseId: string;
  expenseDate: string;
  category: 'OUTREACH' | 'FIELD_OPS' | 'SUPPORT' | 'INFRASTRUCTURE' | 'OTHER';
  description: string;
  amount: number;
  currency: string;
  receiptDriveUrl: string;
  recordedBy: string;
  createdAt: string;
}

export interface LeadCapture {
  leadId: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  interestType: 'BUYER_DEMO' | 'FPO_ONBOARDING' | 'MARKET_BRIEF' | 'PARTNERSHIP';
  commodityInterest: string;
  district: string;
  utmSource: string;
  utmCampaign: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'ARCHIVED';
  assignedAdminNote: string;
  followUpDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingReferral {
  trackingId: string;
  referralCode: string;
  utmSource: string;
  utmCampaign: string;
  referredUserId: string;
  role: string;
  convertedToDealOrSub: boolean | string;
  createdAt: string;
}

export interface AuditLogEntry {
  logId: string;
  timestamp: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  outcome: string;
  detailsJson: string;
}

export interface UnderservedZone {
  commodity: string;
  district: string;
  totalSupplyKg: number;
  totalDemandKg: number;
  unmetDemandKg: number;
  fillRatioPct: number;
  underservedGapPct: number;
  avgBuyerOfferPerKg: number;
  avgFarmerFloorPerKg: number;
  priceSpreadPerKg: number;
  activeFarmerCount: number;
  activeBuyerCount: number;
  statusTag: 'CRITICAL_GAP' | 'UNDERSERVED' | 'BALANCED' | 'SURPLUS';
}

export interface MarketSummary {
  generatedAt: string;
  currencyCode: string;
  totals: {
    totalSupplyKg: number;
    totalDemandKg: number;
    totalUnmetDemandKg: number;
  };
  underservedZoneCount: number;
  zones: UnderservedZone[];
}

export interface PublicBootstrapData {
  appName: string;
  currencyCode: string;
  commissionRates: Record<SubscriptionTier, number>;
  planPricing: {
    STANDARD_MONTHLY: number;
    ENTERPRISE_MONTHLY: number;
    QUARTERLY_DISCOUNT_PCT: number;
    RFQ_LIMIT_FREE: number;
    RFQ_LIMIT_STANDARD: number;
    RFQ_LIMIT_ENTERPRISE: number;
  };
  paymentInstructions: string;
  socialLinks: Record<string, string>;
  logisticsRates: LogisticsRate[];
  marketSummary: MarketSummary;
}

export interface FarmerDashboardData {
  currencyCode: string;
  farmerProfile: FarmerProfile;
  supplies: SupplyListing[];
  opportunities: FarmerArbitrageOpportunity[];
  deals: DealRecord[];
  underservedZones: UnderservedZone[];
}

export interface BuyerDashboardData {
  currencyCode: string;
  paymentInstructions: string;
  buyerProfile: BuyerProfile;
  demands: DemandRequest[];
  matches: BuyerMatchItem[];
  deals: DealRecord[];
  subscriptions: SubscriptionRecord[];
  commissions: CommissionRecord[];
  underservedZones: UnderservedZone[];
}

export interface AutomationHealth {
  triggersInstalled: Array<{ uniqueId: string; handlerFunction: string; eventType: string }>;
  telemetry: Record<string, { lastRunAt: string; status: string; summary: Record<string, unknown> }>;
  emailQueueStats: { queued: number; deferred: number; sent: number; failed: number };
  remainingGmailQuota: number;
  gmailReserveBuffer: number;
  checkedAt: string;
}

export interface AdminDashboardData {
  kpis: {
    totalUsers: number;
    totalFarmers: number;
    totalBuyers: number;
    activeSupplyKg: number;
    activeDemandKg: number;
    unmetDemandKg: number;
    underservedZoneCount: number;
    totalDeals: number;
    settledGmv: number;
    paidCommissionRev: number;
    paidSubscriptionRev: number;
    totalExpenses: number;
    netPlatformProfit: number;
    pendingApprovalsCount: number;
  };
  currencyCode: string;
  users: SafeUser[];
  supplies: SupplyListing[];
  demands: DemandRequest[];
  deals: DealRecord[];
  subscriptions: SubscriptionRecord[];
  commissions: CommissionRecord[];
  expenses: PlatformExpense[];
  leads: LeadCapture[];
  tickets: SupportTicket[];
  referrals: MarketingReferral[];
  logisticsRates: LogisticsRate[];
  settings: Record<string, string>;
  marketSummary: MarketSummary;
  automation: AutomationHealth;
  auditLogs: AuditLogEntry[];
}
