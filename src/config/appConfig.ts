/* ============================================================================
 * Agricultural Demand Arbitrage — Frontend Runtime Configuration
 * File: src/config/appConfig.ts
 * ============================================================================ */

import type { BuyerType, Grade } from '../types/domain';

export const FRONTEND_CONFIG = {
  APP_NAME: 'Agricultural Demand Arbitrage',
  SHORT_NAME: 'AgriArbitrage',
  GAS_API_URL: String(import.meta.env.VITE_GAS_API_URL || '').trim(),
  RURAL_FORM_URL: String(import.meta.env.VITE_RURAL_FORM_URL || '').trim(),
  STORAGE_KEYS: {
    SESSION_TOKEN: 'ada_session_token',
    REMEMBER_ME: 'ada_remember_me',
    REFERRAL_CODE: 'ada_referral_code',
    UTM_SOURCE: 'ada_utm_source',
    UTM_CAMPAIGN: 'ada_utm_campaign'
  },
  COMMODITY_SUGGESTIONS: [
    'Tomato',
    'Onion',
    'Potato',
    'Wheat',
    'Rice',
    'Maize',
    'Soybean',
    'Mustard Seed',
    'Groundnut',
    'Mango',
    'Banana',
    'Apple',
    'Chilli',
    'Turmeric',
    'Chickpea',
    'Lentil'
  ],
  GRADES: ['A', 'B', 'C'] as Grade[],
  BUYER_TYPES: [
    { value: 'PROCESSOR', label: 'Food Processor / Mill' },
    { value: 'WHOLESALER', label: 'Wholesale Trader / Mandi' },
    { value: 'RETAILER', label: 'Supermarket / Retail Chain' },
    { value: 'HORECA', label: 'Hotel / Restaurant / Catering' },
    { value: 'EXPORTER', label: 'Export Consolidator' }
  ] as Array<{ value: BuyerType; label: string }>,
  DEFAULT_SOCIAL_LINKS: {
    whatsapp: 'https://wa.me/',
    linkedin: 'https://www.linkedin.com/',
    x: 'https://x.com/',
    youtube: 'https://www.youtube.com/'
  }
};

export function isBackendConfigured(): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(FRONTEND_CONFIG.GAS_API_URL) ||
    /^https:\/\/.+/.test(FRONTEND_CONFIG.GAS_API_URL);
}

export function formatCurrency(amount: number | string | undefined, currencyCode = 'USD', decimals = 2): string {
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode || 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(safe);
  } catch {
    return `${currencyCode || 'USD'} ${safe.toFixed(decimals)}`;
  }
}

export function formatUnitPrice(amount: number | string | undefined, currencyCode = 'USD'): string {
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  const decimals = Math.abs(safe) > 0 && Math.abs(safe) < 1 ? 3 : 2;
  return `${formatCurrency(safe, currencyCode, decimals)}/kg`;
}

export function formatKg(qtyKg: number | string | undefined): string {
  const num = Number(qtyKg || 0);
  const safe = Number.isFinite(num) ? num : 0;
  if (safe >= 1000) {
    return `${(safe / 1000).toLocaleString('en-US', { maximumFractionDigits: 2 })} MT (${safe.toLocaleString('en-US', { maximumFractionDigits: 0 })} kg)`;
  }
  return `${safe.toLocaleString('en-US', { maximumFractionDigits: 1 })} kg`;
}

export function formatShortDate(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toISOString().slice(0, 10);
}
