import { useEffect, useState, useCallback } from 'react';
import {
  Wifi,
  Zap,
  ShieldCheck,
  QrCode,
  Smartphone,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  Router,
  Users,
  DollarSign,
  Ban,
  RefreshCw,
  ArrowLeft,
  Sparkles,
  Signal,
  Code2,
  HelpCircle,
} from 'lucide-react';
import type { HotspotStats, WifiPlan, WifiSession } from '../shared/types';
import { LegalModal } from './components/LegalModals';
import { ProjectStorySection } from './components/ProjectStorySection';
import { LiveEngineShowcase } from './components/LiveEngineShowcase';

const GITHUB_REPO_URL = 'https://github.com/KelpieAP/wifiya';

function formatMoney(amount: number): string {
  return `$${amount.toFixed(2)} MXN`;
}

function formatCountdown(expiresAt?: number): string {
  if (!expiresAt) return '00:00:00';
  const diff = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function App() {
  const [view, setView] = useState<'portal' | 'hotspot'>(() =>
    window.location.pathname.startsWith('/hotspot') ? 'hotspot' : 'portal'
  );
  const [demoMode, setDemoMode] = useState(true);
  const [plans, setPlans] = useState<WifiPlan[]>([]);
  const [venue, setVenue] = useState({
    venueName: 'Café Central & Cowork',
    ssid: 'CafeCentral_5GHz_WiFiYa',
    location: 'Roma Norte, CDMX',
  });
  const [peyMode, setPeyMode] = useState<'production' | 'sandbox'>('sandbox');

  // Portal client state
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan-3h');
  const [paymentMethod, setPaymentMethod] = useState<'qr' | 'push'>('qr');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [deviceLabel, setDeviceLabel] = useState('Mi Celular');
  const [activeSession, setActiveSession] = useState<WifiSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [tick, setTick] = useState(0);

  // Hotspot admin state
  const [stats, setStats] = useState<HotspotStats | null>(null);
  const [sessions, setSessions] = useState<WifiSession[]>([]);
  const [legalModal, setLegalModal] = useState<'privacy' | 'howto' | 'code' | null>(null);

  const switchView = (next: 'portal' | 'hotspot') => {
    setView(next);
    const targetPath = next === 'hotspot' ? '/hotspot' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  useEffect(() => {
    const onPop = () => {
      setView(window.location.pathname.startsWith('/hotspot') ? 'hotspot' : 'portal');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    fetch('/api/plans')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.plans)) setPlans(data.plans);
        if (data.venue) setVenue(data.venue);
        if (data.peyMode) setPeyMode(data.peyMode);
      })
      .catch(() => {});
  }, []);

  const loadHotspot = useCallback(async () => {
    try {
      const res = await fetch('/api/sessions');
      const data = await res.json();
      if (data.stats) setStats(data.stats);
      if (Array.isArray(data.sessions)) setSessions(data.sessions);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (view === 'hotspot') {
      loadHotspot();
      const id = setInterval(loadHotspot, 4000);
      return () => clearInterval(id);
    }
  }, [view, loadHotspot]);

  // Countdown tick for active Wi-Fi session
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Poll pending session for CoDi payment confirmation
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'pending') return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/sessions/${activeSession.id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.session && data.session.status !== activeSession.status) {
          setActiveSession(data.session);
        }
      } catch {
        // ignore
      }
    }, 2500);
    return () => clearInterval(id);
  }, [activeSession]);

  const handleStartCharge = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/sessions/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlanId,
          paymentMethod,
          phoneNumber: paymentMethod === 'push' ? phoneNumber : undefined,
          deviceLabel,
          demoMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo generar el cobro CoDi');
      }
      setActiveSession(data.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePay = async () => {
    if (!activeSession) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/sessions/${activeSession.id}/simulate-pay`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.session) {
        setActiveSession(data.session);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (id: string) => {
    await fetch(`/api/sessions/${id}/revoke`, { method: 'POST' });
    loadHotspot();
  };

  const handleCopyVoucher = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sky-400 shadow-sm">
              <Wifi className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">WiFiYa</span>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                  CoDi® · $0 comisión
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Red: <span className="font-mono font-medium text-slate-700">{venue.ssid}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Demo $0.01 Toggle */}
            <button
              type="button"
              onClick={() => setDemoMode((d) => !d)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                demoMode
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Demo $0.01 MXN: {demoMode ? 'ON' : 'OFF'}
            </button>

                        <a
              href="https://youtu.be/F1csdrhxIfY"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
            >
              <span>▶</span>
              Video Demo
            </a>
            {/* View Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchView('portal')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  view === 'portal'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Portal Cliente
              </button>
              <button
                type="button"
                onClick={() => switchView('hotspot')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  view === 'hotspot'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Panel Hotspot
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLegalModal('howto')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <HelpCircle className="h-3.5 w-3.5 text-sky-600" />
              Cómo funciona
            </button>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-sky-400 hover:bg-slate-800"
            >
              <Code2 className="h-3.5 w-3.5" />
              Ver el código
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {view === 'portal' ? (
          <div className="mx-auto max-w-2xl">
            {/* Captive Portal Header */}
            <div className="mb-6 rounded-2xl bg-slate-900 p-6 text-white shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-[11px] font-bold tracking-wide text-slate-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                    Hackatón México 2026 · Proyecto participante
                  </div>
                  <br />
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-2.5 py-1 text-xs font-medium text-sky-300">
                    <Signal className="h-3.5 w-3.5" />
                    {venue.venueName} · {venue.location}
                  </div>
                  <h1 className="mt-2.5 text-2xl font-bold tracking-tight">
                    Conéctate a Wi-Fi de alta velocidad al instante
                  </h1>
                  <p className="mt-1 text-sm text-slate-300">
                    Sin crear cuentas, sin contraseñas y sin meter tarjeta. Paga tu pase con{' '}
                    <span className="font-semibold text-sky-300">CoDi®</span> vía{' '}
                    <span className="font-semibold text-white">pey</span> y navega en segundos.
                  </p>
                </div>
              </div>
            </div>

            {/* State 1: Active / Unlocked Wi-Fi Pass */}
            {activeSession && activeSession.status === 'active' ? (
              <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Acceso Wi-Fi liberado ({activeSession.paidVia === 'webhook' ? 'Webhook pey' : activeSession.paidVia === 'polling' ? 'Verificado pey' : 'Simulación'})
                    </span>
                    <h2 className="text-xl font-bold text-slate-900">
                      ¡Ya estás conectado a {venue.ssid}!
                    </h2>
                  </div>
                </div>

                {/* Live Timer & Speed */}
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-sky-600" />
                      Tiempo restante
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold text-slate-900" data-tick={tick}>
                      {formatCountdown(activeSession.expiresAt)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
                      <Zap className="h-3.5 w-3.5 text-sky-600" />
                      Velocidad asignada
                    </div>
                    <div className="mt-1 text-2xl font-bold text-sky-600">
                      {activeSession.speedMbps} Mbps
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Comisión CoDi®
                    </div>
                    <div className="mt-1 text-2xl font-bold text-emerald-600">$0.00</div>
                  </div>
                </div>

                {/* Voucher Code */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                  <div>
                    <p className="text-xs font-medium text-sky-800">
                      Código de pase para tus otros dispositivos ({activeSession.planName})
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-slate-900">
                      {activeSession.voucherCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyVoucher(activeSession.voucherCode)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {copiedCode ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    {copiedCode ? 'Copiado' : 'Copiar código'}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span>
                    Dispositivo: <strong className="text-slate-700">{activeSession.deviceLabel}</strong> ({activeSession.macPreview})
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => switchView('hotspot')}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Ver en Panel Hotspot
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSession(null)}
                      className="rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-700"
                    >
                      Comprar otro pase
                    </button>
                  </div>
                </div>
              </div>
            ) : activeSession && activeSession.status === 'pending' ? (
              /* State 2: Pending CoDi Payment */
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <button
                  type="button"
                  onClick={() => setActiveSession(null)}
                  className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Cambiar plan o método
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {activeSession.planName} · {activeSession.speedMbps} Mbps
                    </h2>
                    <p className="text-xs text-slate-500">
                      Dispositivo: {activeSession.deviceLabel} · Modo:{' '}
                      <span className="font-semibold uppercase">{activeSession.peyMode}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-slate-900">
                      {formatMoney(activeSession.chargedAmountMxn)}
                    </div>
                    {activeSession.isDemo && (
                      <span className="text-[11px] font-medium text-emerald-700">
                        Precio demo (normal {formatMoney(activeSession.amountMxn)})
                      </span>
                    )}
                  </div>
                </div>

                {activeSession.paymentMethod === 'qr' ? (
                  <div className="mt-6 flex flex-col items-center text-center">
                    <p className="text-sm font-medium text-slate-700">
                      Escanea este QR desde tu app bancaria con <strong>CoDi®</strong>
                    </p>
                    {activeSession.qrDataUrl && (
                      <div className="mt-4 rounded-2xl border-2 border-slate-900 bg-white p-3 shadow-sm">
                        <img
                          src={activeSession.qrDataUrl}
                          alt="QR CoDi WiFiYa"
                          className="h-56 w-56"
                        />
                      </div>
                    )}
                    <div className="mt-4 flex items-center gap-2 text-xs text-sky-700">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Esperando confirmación instantánea vía webhook de pey...
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 p-6 text-center">
                    <Smartphone className="mx-auto h-10 w-10 text-sky-600" />
                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      Notificación CoDi® Push enviada
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Revisa tu app bancaria en el número{' '}
                      <strong className="font-mono">{activeSession.phoneMasked}</strong> y aprueba el
                      cobro de <strong>{formatMoney(activeSession.chargedAmountMxn)}</strong>.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-sky-700">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Liberaremos tu Wi-Fi automáticamente al confirmarse el pago...
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-col items-center gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSimulatePay}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Zap className="h-3.5 w-3.5 text-amber-500" />
                    Simular pago aprobado (vista rápida para jueces)
                  </button>
                </div>
              </div>
            ) : (
              /* State 3: Select Plan & Pay */
              <div className="space-y-5">
                {/* Plan Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {plans.map((plan) => {
                    const selected = plan.id === selectedPlanId;
                    const displayPrice = demoMode ? 0.01 : plan.priceMxn;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                          selected
                            ? 'border-sky-500 bg-sky-50/60 ring-2 ring-sky-500/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        {plan.badge && (
                          <span className="absolute -top-2.5 right-3 rounded-full bg-sky-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                            {plan.badge}
                          </span>
                        )}
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                            {plan.durationLabel}
                          </div>
                          <div className="mt-0.5 text-base font-bold text-slate-900">{plan.name}</div>
                          <p className="mt-1 text-xs text-slate-500">{plan.description}</p>
                        </div>

                        <div className="mt-4 border-t border-slate-200/70 pt-3">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-extrabold text-slate-900">
                              ${displayPrice.toFixed(2)}
                            </span>
                            <span className="text-xs font-medium text-slate-500">MXN</span>
                          </div>
                          {demoMode && (
                            <div className="text-[11px] text-slate-400 line-through">
                              ${plan.priceMxn.toFixed(2)} MXN
                            </div>
                          )}
                          <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <Zap className="h-3 w-3 text-sky-600" />
                              {plan.speedMbps} Mbps
                            </span>
                            <span>·</span>
                            <span>{plan.maxDevices} disp.</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Device + Payment Method Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Nombre de tu dispositivo
                      </label>
                      <input
                        type="text"
                        value={deviceLabel}
                        onChange={(e) => setDeviceLabel(e.target.value)}
                        placeholder="Ej. Laptop de Ana"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Método de pago CoDi® ($0 comisión)
                      </label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('qr')}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            paymentMethod === 'qr'
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <QrCode className="h-4 w-4" />
                          QR CoDi®
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('push')}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            paymentMethod === 'push'
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Smartphone className="h-4 w-4" />
                          CoDi® Push
                        </button>
                      </div>
                    </div>
                  </div>

                  {paymentMethod === 'push' && (
                    <div className="mt-4">
                      <label className="block text-xs font-semibold text-slate-700">
                        Número celular con CoDi® activo (10 dígitos)
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="5512345678"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                      />
                    </div>
                  )}

                  {error && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={loading || !selectedPlan}
                    onClick={handleStartCharge}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
                  >
                    <Wifi className="h-4 w-4" />
                    {loading
                      ? 'Generando cobro CoDi®...'
                      : `Pagar ${formatMoney(demoMode ? 0.01 : selectedPlan?.priceMxn ?? 15)} y conectar ahora`}
                  </button>

                  <p className="mt-2.5 text-center text-[11px] text-slate-500">
                    Procesado directo de banco a banco con <strong>CoDi®</strong> vía <strong>pey</strong> ({peyMode}).
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Hotspot Operator Panel (/hotspot) */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
                  <Router className="h-6 w-6 text-sky-600" />
                  Panel Hotspot · {venue.venueName}
                </h1>
                <p className="text-sm text-slate-500">
                  Monitoreo en vivo de pases Wi-Fi cobrados con CoDi® a $0.00 comisión.
                </p>
              </div>
              <button
                type="button"
                onClick={loadHotspot}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Actualizar
              </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Users className="h-4 w-4 text-sky-600" />
                  Dispositivos activos
                </div>
                <div className="mt-1.5 text-2xl font-bold text-slate-900">
                  {stats?.activeSessions ?? 0}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  Ingresos hoy
                </div>
                <div className="mt-1.5 text-2xl font-bold text-slate-900">
                  ${(stats?.totalRevenueMxn ?? 0).toFixed(2)}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Wifi className="h-4 w-4 text-sky-600" />
                  Pases vendidos
                </div>
                <div className="mt-1.5 text-2xl font-bold text-slate-900">
                  {stats?.totalPassesSold ?? 0}
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Comisiones ahorradas
                </div>
                <div className="mt-1.5 text-2xl font-bold text-emerald-700">
                  ${(stats?.commissionSavedMxn ?? 0).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Sessions Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900">Sesiones y pases recientes</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Dispositivo</th>
                      <th className="px-4 py-3 font-semibold">Plan / Velocidad</th>
                      <th className="px-4 py-3 font-semibold">Código</th>
                      <th className="px-4 py-3 font-semibold">Método</th>
                      <th className="px-4 py-3 font-semibold">Estado</th>
                      <th className="px-4 py-3 font-semibold text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{s.deviceLabel}</div>
                          <div className="font-mono text-[11px] text-slate-400">{s.macPreview}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">{s.planName}</div>
                          <div className="text-[11px] text-slate-500">
                            {s.speedMbps} Mbps · {formatMoney(s.chargedAmountMxn)}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                          {s.voucherCode}
                        </td>
                        <td className="px-4 py-3 uppercase text-slate-600">
                          CoDi® {s.paymentMethod}
                        </td>
                        <td className="px-4 py-3">
                          {s.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                              Activo · {formatCountdown(s.expiresAt)}
                            </span>
                          ) : s.status === 'pending' ? (
                            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                              Pendiente
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 font-semibold text-slate-600">
                              {s.status === 'revoked' ? 'Revocado' : 'Expirado'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {s.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleRevoke(s.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50"
                            >
                              <Ban className="h-3 w-3" />
                              Revocar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <LiveEngineShowcase />
        <ProjectStorySection
          githubRepoUrl={GITHUB_REPO_URL}
          onOpenCodeModal={() => setLegalModal('code')}
        />
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white/70 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-medium text-slate-800">
              Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
              <strong>Kelpie Alcalá</strong>.
            </p>
            <p className="text-[11px]">
              <strong>WiFiYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
              oficial de pey ni de Banco de México. El negocio de ejemplo y las sesiones
              precargadas son ficticios para demostración.
            </p>
          </div>
          <div className="flex items-center gap-4 font-semibold text-slate-900">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="cursor-pointer hover:underline"
            >
              Aviso de Privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('howto')}
              className="cursor-pointer hover:underline"
            >
              Cómo funciona
            </button>
          </div>
        </div>
      </footer>

      {legalModal && (
        <LegalModal
          mode={legalModal}
          githubRepoUrl={GITHUB_REPO_URL}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
}
