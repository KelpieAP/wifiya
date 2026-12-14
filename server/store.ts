import crypto from 'node:crypto';
import type { HotspotStats, WifiPlan, WifiSession } from '../shared/types.js';

export const VENUE_INFO = {
  venueName: 'Café Central & Cowork',
  ssid: 'CafeCentral_5GHz_WiFiYa',
  location: 'Roma Norte, CDMX',
};

export const WIFI_PLANS: WifiPlan[] = [
  {
    id: 'plan-1h',
    name: 'Pase Express',
    durationMinutes: 60,
    durationLabel: '1 hora',
    speedMbps: 100,
    priceMxn: 15,
    maxDevices: 1,
    description: 'Ideal para videollamadas rápidas, correo y mensajería sin lag.',
  },
  {
    id: 'plan-3h',
    name: 'Pase Trabajo',
    durationMinutes: 180,
    durationLabel: '3 horas',
    speedMbps: 200,
    priceMxn: 35,
    maxDevices: 2,
    badge: 'Más popular',
    description: 'Fibra simétrica prioritaria para laptop + celular al mismo tiempo.',
  },
  {
    id: 'plan-day',
    name: 'Pase Día Completo',
    durationMinutes: 1440,
    durationLabel: '24 horas',
    speedMbps: 300,
    priceMxn: 65,
    maxDevices: 3,
    description: 'Acceso ilimitado todo el día con ancho de banda dedicado.',
  },
];

const now = Date.now();

const sessions: WifiSession[] = [
  {
    id: 'ses_demo_01',
    voucherCode: 'WIFI-4821-MX',
    deviceLabel: 'MacBook Air — Mesa 4',
    macPreview: 'A4:83:E7:••:9F:12',
    planId: 'plan-3h',
    planName: 'Pase Trabajo',
    speedMbps: 200,
    durationMinutes: 180,
    amountMxn: 35,
    chargedAmountMxn: 35,
    status: 'active',
    paymentMethod: 'qr',
    peyMode: 'production',
    peyReferenceId: 'qr_seed_01',
    createdAt: now - 42 * 60_000,
    activatedAt: now - 41 * 60_000,
    expiresAt: now + 139 * 60_000,
    paidVia: 'webhook',
    isDemo: false,
  },
  {
    id: 'ses_demo_02',
    voucherCode: 'WIFI-7390-MX',
    deviceLabel: 'iPhone 15 — Barra',
    macPreview: 'F0:18:98:••:2C:4B',
    planId: 'plan-1h',
    planName: 'Pase Express',
    speedMbps: 100,
    durationMinutes: 60,
    amountMxn: 15,
    chargedAmountMxn: 15,
    status: 'active',
    paymentMethod: 'push',
    peyMode: 'production',
    peyReferenceId: 'pn_seed_02',
    phoneMasked: '••••••4812',
    createdAt: now - 18 * 60_000,
    activatedAt: now - 17 * 60_000,
    expiresAt: now + 43 * 60_000,
    paidVia: 'webhook',
    isDemo: false,
  },
  {
    id: 'ses_demo_03',
    voucherCode: 'WIFI-9104-MX',
    deviceLabel: 'iPad Pro — Terraza',
    macPreview: '6C:96:CF:••:8A:01',
    planId: 'plan-day',
    planName: 'Pase Día Completo',
    speedMbps: 300,
    durationMinutes: 1440,
    amountMxn: 65,
    chargedAmountMxn: 65,
    status: 'active',
    paymentMethod: 'qr',
    peyMode: 'production',
    peyReferenceId: 'qr_seed_03',
    createdAt: now - 125 * 60_000,
    activatedAt: now - 124 * 60_000,
    expiresAt: now + 1316 * 60_000,
    paidVia: 'webhook',
    isDemo: false,
  },
];

const processedWebhooks = new Set<string>();

export function generateVoucherCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `WIFI-${digits}-MX`;
}

export function generateMacPreview(): string {
  const hex = () => crypto.randomBytes(1).toString('hex').toUpperCase();
  return `${hex()}:${hex()}:${hex()}:••:${hex()}:${hex()}`;
}

export function listSessions(): WifiSession[] {
  const current = Date.now();
  for (const s of sessions) {
    if (s.status === 'active' && s.expiresAt && s.expiresAt <= current) {
      s.status = 'expired';
    }
  }
  return [...sessions].sort((a, b) => b.createdAt - a.createdAt);
}

export function getSessionById(id: string): WifiSession | undefined {
  return sessions.find((s) => s.id === id);
}

export function findSessionByPeyReference(refId: string): WifiSession | undefined {
  if (!refId) return undefined;
  return sessions.find((s) => s.peyReferenceId === refId);
}

export function addSession(session: WifiSession): WifiSession {
  sessions.unshift(session);
  return session;
}

export function activateSession(
  session: WifiSession,
  paidVia: 'webhook' | 'polling' | 'simulation'
): WifiSession {
  if (session.status === 'active') return session;
  const ts = Date.now();
  session.status = 'active';
  session.activatedAt = ts;
  session.expiresAt = ts + session.durationMinutes * 60_000;
  session.paidVia = paidVia;
  return session;
}

export function revokeSession(id: string): WifiSession | undefined {
  const s = getSessionById(id);
  if (!s) return undefined;
  s.status = 'revoked';
  return s;
}

export function markWebhookProcessed(webhookId: string): boolean {
  if (processedWebhooks.has(webhookId)) return false;
  processedWebhooks.add(webhookId);
  return true;
}

export function getHotspotStats(): HotspotStats {
  const all = listSessions();
  const paid = all.filter((s) => s.status === 'active' || s.status === 'expired' || s.status === 'revoked');
  const activeSessions = all.filter((s) => s.status === 'active').length;
  const totalRevenueMxn = Number(
    paid.reduce((acc, s) => acc + s.amountMxn, 0).toFixed(2)
  );
  // Standard bank terminal fee benchmark in Mexico (4.06% IVA incl.)
  const commissionSavedMxn = Number(
    paid.reduce((acc, s) => acc + s.amountMxn * 0.0406, 0).toFixed(2)
  );

  return {
    ...VENUE_INFO,
    activeSessions,
    totalRevenueMxn,
    totalPassesSold: paid.length,
    commissionSavedMxn,
  };
}

const INITIAL_SEED_SESSIONS: WifiSession[] = sessions.map((s) => ({ ...s }));

export function resetDemoState(): void {
  sessions.splice(0, sessions.length, ...INITIAL_SEED_SESSIONS.map((s) => ({ ...s })));
  processedWebhooks.clear();
}
