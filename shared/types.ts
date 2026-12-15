export interface WifiPlan {
  id: string;
  name: string;
  durationMinutes: number;
  durationLabel: string;
  speedMbps: number;
  priceMxn: number;
  maxDevices: number;
  badge?: string;
  description: string;
}

export type SessionStatus = 'pending' | 'active' | 'revoked' | 'expired';

export interface WifiSession {
  id: string;
  voucherCode: string;
  deviceLabel: string;
  macPreview: string;
  planId: string;
  planName: string;
  speedMbps: number;
  durationMinutes: number;
  amountMxn: number;
  chargedAmountMxn: number;
  status: SessionStatus;
  paymentMethod: 'qr' | 'push';
  peyMode: 'production' | 'sandbox';
  peyReferenceId: string;
  qrDataUrl?: string;
  qrString?: string;
  phoneMasked?: string;
  createdAt: number;
  activatedAt?: number;
  expiresAt?: number;
  paidVia?: 'webhook' | 'polling' | 'simulation';
  idempotencyBlocked?: number;
  isDemo: boolean;
}

export interface HotspotStats {
  venueName: string;
  ssid: string;
  location: string;
  activeSessions: number;
  totalRevenueMxn: number;
  totalPassesSold: number;
  commissionSavedMxn: number;
}
