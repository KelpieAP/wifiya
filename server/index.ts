import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { PeyClient } from './peyClient.js';
import {
  VENUE_INFO,
  WIFI_PLANS,
  activateSession,
  addSession,
  findSessionByPeyReference,
  generateMacPreview,
  generateVoucherCode,
  getHotspotStats,
  getSessionById,
  listSessions,
  markWebhookProcessed,
  resetDemoState,
  revokeSession,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3008);

const pey = new PeyClient({
  apiKey: process.env.PEY_API_KEY,
  webhookSecret: process.env.PEY_WEBHOOK_SECRET,
  bankAccountId: process.env.PEY_BANK_ACCOUNT_ID,
  baseUrl: process.env.PEY_BASE_URL || 'https://api.pey.mx',
});

const app = express();
app.use(cors());

// Raw body needed for Standard Webhooks signature verification
app.post(
  '/api/webhooks/pey',
  express.raw({ type: 'application/json' }),
  (req, res) => {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body.toString('utf8')
        : typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body || {});

      const { verified, webhookId, payload } = pey.verifyWebhook(rawBody, req.headers);
      if (!verified) {
        res.status(401).json({ ok: false, error: 'Invalid webhook signature' });
        return;
      }

      if (!markWebhookProcessed(webhookId)) {
        res.json({ ok: true, duplicate: true });
        return;
      }

      const refCandidates = [
        payload.codiQrId,
        payload.transactionId,
        payload.id,
        typeof payload.metadata?.sessionId === 'string' ? payload.metadata.sessionId : undefined,
      ].filter((v): v is string => Boolean(v));

      let session = undefined;
      for (const ref of refCandidates) {
        session = getSessionById(ref) || findSessionByPeyReference(ref);
        if (session) break;
      }

      if (session) {
        activateSession(session, 'webhook');
      }

      res.json({ ok: true, matched: Boolean(session), sessionId: session?.id ?? null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Webhook error';
      res.status(400).json({ ok: false, error: message });
    }
  }
);

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'wifiya',
    peyMode: pey.isProduction ? 'production' : 'sandbox',
    hasWebhookSecret: pey.hasWebhookSecret,
  });
});

app.get('/api/plans', (_req, res) => {
  res.json({
    venue: VENUE_INFO,
    plans: WIFI_PLANS,
    peyMode: pey.isProduction ? 'production' : 'sandbox',
  });
});

app.get('/api/sessions', (_req, res) => {
  res.json({
    stats: getHotspotStats(),
    sessions: listSessions(),
  });
});

app.get('/api/sessions/:id', async (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Sesión no encontrada' });
    return;
  }

  if (session.status === 'pending' && pey.isProduction && session.peyReferenceId) {
    try {
      const check =
        session.paymentMethod === 'qr'
          ? await pey.checkQrTransactionStatus(session.peyReferenceId)
          : await pey.checkPushTransactionStatus(session.peyReferenceId);

      if (check.paid) {
        activateSession(session, 'polling');
      }
    } catch {
      // Ignore transient polling errors
    }
  }

  res.json({ session });
});

app.post('/api/sessions/charge', async (req, res) => {
  try {
    const { planId, paymentMethod, phoneNumber, deviceLabel, demoMode } = req.body as {
      planId?: string;
      paymentMethod?: 'qr' | 'push';
      phoneNumber?: string;
      deviceLabel?: string;
      demoMode?: boolean;
    };

    const plan = WIFI_PLANS.find((p) => p.id === planId);
    if (!plan) {
      res.status(400).json({ error: 'Plan de Wi-Fi inválido.' });
      return;
    }

    const method: 'qr' | 'push' = paymentMethod === 'push' ? 'push' : 'qr';
    const isDemo = Boolean(demoMode);
    const chargedAmountMxn = isDemo ? 0.01 : plan.priceMxn;
    const sessionId = `ses_${crypto.randomBytes(6).toString('hex')}`;
    const cleanDevice = (deviceLabel || 'Mi Dispositivo').trim().slice(0, 40) || 'Mi Dispositivo';
    const concept = `WiFiYa ${plan.durationLabel} ${cleanDevice}`.slice(0, 40);

    if (method === 'push') {
      const pushRes = await pey.createPushNotification({
        amount: chargedAmountMxn,
        phoneNumber: String(phoneNumber || ''),
        concept,
        metadata: { sessionId, planId: plan.id, app: 'wifiya' },
      });

      const cleanDigits = String(phoneNumber || '').replace(/\D/g, '').slice(-10);
      const session = addSession({
        id: sessionId,
        voucherCode: generateVoucherCode(),
        deviceLabel: cleanDevice,
        macPreview: generateMacPreview(),
        planId: plan.id,
        planName: plan.name,
        speedMbps: plan.speedMbps,
        durationMinutes: plan.durationMinutes,
        amountMxn: plan.priceMxn,
        chargedAmountMxn,
        status: 'pending',
        paymentMethod: 'push',
        peyMode: pushRes.mode,
        peyReferenceId: pushRes.transactionId,
        phoneMasked: `••••••${cleanDigits.slice(-4)}`,
        createdAt: Date.now(),
        isDemo,
      });

      res.json({ session });
      return;
    }

    const qrRes = await pey.createQrCharge({
      amount: chargedAmountMxn,
      concept,
      metadata: { sessionId, planId: plan.id, app: 'wifiya' },
    });

    const session = addSession({
      id: sessionId,
      voucherCode: generateVoucherCode(),
      deviceLabel: cleanDevice,
      macPreview: generateMacPreview(),
      planId: plan.id,
      planName: plan.name,
      speedMbps: plan.speedMbps,
      durationMinutes: plan.durationMinutes,
      amountMxn: plan.priceMxn,
      chargedAmountMxn,
      status: 'pending',
      paymentMethod: 'qr',
      peyMode: qrRes.mode,
      peyReferenceId: qrRes.id,
      qrDataUrl: qrRes.qrDataUrl,
      qrString: qrRes.qrString,
      createdAt: Date.now(),
      isDemo,
    });

    res.json({ session });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'No se pudo iniciar el cobro CoDi';
    res.status(400).json({ error: message });
  }
});

app.post('/api/sessions/:id/simulate-pay', (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Sesión no encontrada' });
    return;
  }
  activateSession(session, 'simulation');
  res.json({ session });
});

app.post('/api/sessions/:id/test-idempotency', (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Sesión no encontrada' });
    return;
  }
  session.idempotencyBlocked = (session.idempotencyBlocked || 0) + 1;
  res.json({ ok: true, duplicate: true, session });
});

app.post('/api/sessions/:id/revoke', (req, res) => {
  const session = revokeSession(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Sesión no encontrada' });
    return;
  }
  res.json({ session });
});

app.post('/api/reset', (_req, res) => {
  resetDemoState();
  res.json({ ok: true, stats: getHotspotStats(), sessions: listSessions() });
});

// Serve frontend in production
const distDir = path.resolve(__dirname, '../../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(
    `WiFiYa server listening on http://localhost:${PORT} (pey=${pey.isProduction ? 'production' : 'sandbox'})`
  );
});
