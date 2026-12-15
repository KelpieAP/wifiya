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
} from 'lucide-react';
import type { HotspotStats, WifiPlan, WifiSession } from '../shared/types';
import { LegalModal } from './components/LegalModals';
import { ProjectStorySection } from './components/ProjectStorySection';
import { CompactMenu } from './components/CompactMenu';
import { RevealSection } from './components/RevealSection';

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

  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan-3h');
  const [paymentMethod, setPaymentMethod] = useState<'qr' | 'push'>('qr');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [deviceLabel, setDeviceLabel] = useState('Mi Celular');
  const [activeSession, setActiveSession] = useState<WifiSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast((c) => (c?.text === text ? null : c)), 4000);
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        if (data.stats) setStats(data.stats);
        if (data.sessions) setSessions(data.sessions);
        setActiveSession(null);
        showToast('ok', 'Sesiones demo reiniciadas.');
      }
    } finally {
      setResetting(false);
    }
  };
  const [tick, setTick] = useState(0);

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

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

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
      if (!res.ok) throw new Error(data.error || 'No se pudo generar el cobro CoDi');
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
      const res = await fetch(`/api/sessions/${activeSession.id}/simulate-pay`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.session) setActiveSession(data.session);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (id: string) => {
    await fetch(`/api/sessions/${id}/revoke`, { method: 'POST' });
    loadHotspot();
    showToast('ok', 'Sesión revocada en el Hotspot.');
  };

  const handleCopyVoucher = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    showToast('ok', `Código ${code} copiado.`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  return (
    <div className="min-h-screen text-[#0B192C]">
      {toast && (
        <div role="status" aria-live="polite" className="pointer-events-auto fixed bottom-5 right-5 z-[80] max-w-sm rounded-2xl border border-[#CFE8FA] bg-white px-4 py-3 text-xs font-semibold shadow-xl">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${toast.type === 'ok' ? 'bg-emerald-600' : 'bg-rose-600'}`} />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
      {/* Airy Top Nav */}
      <header className="sticky top-0 z-30 border-b border-[#CFE8FA] bg-[#E8F4FE]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-10">
          <div className="flex items-center gap-2.5">
            <span className="text-xl font-extrabold tracking-tight">WiFiYa</span>
            <span className="hidden text-sm font-medium text-[#0284C7] sm:inline">
              · Portal Cautivo CoDi®
            </span>
          </div>

          <div className="flex items-center gap-5 text-xs font-semibold text-[#3B5978]">
            <button
              type="button"
              onClick={() => switchView('portal')}
              className={`hidden cursor-pointer sm:inline ${view === 'portal' ? 'text-[#0284C7]' : 'hover:text-[#0B192C]'}`}
            >
              Pases de acceso
            </button>
            <button
              type="button"
              onClick={() => switchView('hotspot')}
              className={`hidden cursor-pointer sm:inline ${view === 'hotspot' ? 'text-[#0284C7]' : 'hover:text-[#0B192C]'}`}
            >
              Panel Hotspot
            </button>
            <CompactMenu
              isDemoPesoMode={demoMode}
              onToggleDemoPeso={() => {
                setDemoMode((d) => {
                  const next = !d;
                  showToast('ok', next ? 'Modo Jurado ($0.01 MXN) activado.' : 'Modo Monto Real activado.');
                  return next;
                });
              }}
              peyMode={peyMode}
              videoUrl="https://youtu.be/3TwrnWJa9yY"
              githubRepoUrl={GITHUB_REPO_URL}
              view={view}
              onSwitchView={switchView}
              onReset={() => void handleReset()}
              resetting={resetting}
              onOpenHowTo={() => setLegalModal('howto')}
              onOpenCode={() => setLegalModal('code')}
              onOpenPrivacy={() => setLegalModal('privacy')}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-10">
        {view === 'portal' ? (
          <>
            {/* Concentric WiFi Rings Hero */}
            <section className="mx-auto max-w-3xl pb-10 text-center">
              <div className="wifi-rings mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#BAE6FD] bg-white">
                <Wifi className="h-8 w-8 text-[#0284C7]" />
              </div>
              <div className="font-mono text-xs font-bold text-[#0284C7]">
                {venue.venueName} · {venue.ssid}
              </div>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                Conéctate al instante pagando con CoDi®.
              </h1>
              <p className="mt-3 text-base text-[#476482]">
                Elige tu pase tipo boarding pass, escanea el QR bancario y navega en 3 segundos sin
                tarjetas ni registros.
              </p>
            </section>

            {activeSession && activeSession.status === 'active' ? (
              <RevealSection>
                <div className="mx-auto max-w-3xl rounded-3xl border border-emerald-200 bg-white p-7 shadow-lg">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="h-7 w-7" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-emerald-700">● CONECTADO A {venue.ssid}</span>
                        <h2 className="text-xl font-extrabold">Acceso Wi-Fi liberado</h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSession(null)}
                      className="scroll-mt-24 cursor-pointer rounded-xl bg-[#0284C7] px-4 py-2 text-xs font-bold text-white"
                    >
                      Comprar otro pase
                    </button>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-[#CFE8FA] bg-[#F7FBFF] p-4 text-center">
                      <div className="text-xs text-[#476482]">Tiempo restante</div>
                      <div className="mt-1 font-mono text-2xl font-bold" data-tick={tick}>
                        {formatCountdown(activeSession.expiresAt)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#CFE8FA] bg-[#F7FBFF] p-4 text-center">
                      <div className="text-xs text-[#476482]">Velocidad</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                        {activeSession.speedMbps} Mbps
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#CFE8FA] bg-[#F7FBFF] p-4 text-center">
                      <div className="text-xs text-[#476482]">Voucher</div>
                      <div className="mt-1 font-mono text-lg font-bold text-[#0284C7]">
                        {activeSession.voucherCode}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CFE8FA] bg-[#F0F9FF] px-5 py-3.5">
                    <span className="text-xs text-[#3B5978]">
                      Comparte el código con tus otros dispositivos ({activeSession.deviceLabel})
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await fetch(`/api/sessions/${activeSession.id}/test-idempotency`, { method: 'POST' });
                          if (r.ok) {
                            const d = (await r.json()) as { session?: WifiSession };
                            if (d.session) setActiveSession(d.session);
                            showToast('ok', 'Webhook duplicado bloqueado por idempotencia.');
                          }
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#BAE6FD] bg-white px-3 py-2 text-xs font-semibold text-[#0B192C]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Anti-duplicado ({activeSession.idempotencyBlocked || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyVoucher(activeSession.voucherCode)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedCode ? 'Copiado' : 'Copiar código'}
                      </button>
                    </div>
                  </div>
                </div>
              </RevealSection>
            ) : activeSession && activeSession.status === 'pending' ? (
              <RevealSection>
                <div className="mx-auto max-w-xl scroll-mt-24 rounded-3xl border border-[#CFE8FA] bg-white p-7 shadow-lg">
                  <button
                    type="button"
                    onClick={() => setActiveSession(null)}
                    className="mb-4 inline-flex scroll-mt-24 cursor-pointer items-center gap-1 text-xs font-semibold text-[#476482] hover:text-[#0B192C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Cambiar plan o método
                  </button>
                  <div className="flex items-center justify-between border-b border-[#E0F2FE] pb-4">
                    <div>
                      <h2 className="text-lg font-bold">{activeSession.planName} · {activeSession.speedMbps} Mbps</h2>
                      <p className="text-xs text-[#476482]">{activeSession.deviceLabel}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-2xl font-bold text-[#0284C7]">
                        {formatMoney(activeSession.amountMxn)}
                      </div>
                      {activeSession.isDemo && (
                        <span className="mt-0.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                          Demo $0.01 MXN
                        </span>
                      )}
                    </div>
                  </div>

                  {activeSession.paymentMethod === 'qr' && activeSession.qrDataUrl ? (
                    <div className="mt-6 text-center">
                      <img src={activeSession.qrDataUrl} alt="QR CoDi WiFiYa" className="mx-auto h-52 w-52 rounded-2xl border-2 border-[#0B192C] p-2" />
                      <p className="mt-3 text-xs font-semibold">Escanea desde tu app bancaria con CoDi®</p>
                    </div>
                  ) : (
                    <div className="mt-6 rounded-2xl border border-[#CFE8FA] bg-[#F0F9FF] p-6 text-center">
                      <Smartphone className="mx-auto h-9 w-9 text-[#0284C7]" />
                      <p className="mt-2 text-sm font-bold">Push enviado al {activeSession.phoneMasked}</p>
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-[#0284C7]">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Esperando confirmación vía webhook de pey...
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSimulatePay}
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] py-2.5 text-xs font-bold text-[#0284C7]"
                  >
                    <Zap className="h-3.5 w-3.5" /> Simular pago aprobado (vista rápida)
                  </button>
                </div>
              </RevealSection>
            ) : (
              <RevealSection>
                {/* 3 Boarding-Pass Style WiFi Plan Tickets */}
                <div className="grid gap-6 md:grid-cols-3">
                  {plans.length === 0
                    ? [1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="min-h-[226px] animate-pulse rounded-3xl border border-[#CFE8FA] bg-white/70 p-7"
                        />
                      ))
                    : plans.map((plan) => {
                    const selected = plan.id === selectedPlanId;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`boarding-pass cursor-pointer rounded-3xl border bg-white p-7 text-left shadow-md ${
                          selected
                            ? 'border-2 border-[#0284C7] ring-4 ring-sky-500/10'
                            : 'border-[#CFE8FA] hover:border-[#0284C7]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-[#0284C7] uppercase">
                            {plan.durationLabel}
                          </span>
                          {plan.badge && (
                            <span className="rounded-full bg-[#0284C7] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-baseline gap-2">
                          <span className="text-3xl font-extrabold">
                            ${plan.priceMxn.toFixed(2)} <span className="text-sm font-semibold text-[#476482]">MXN</span>
                          </span>
                          {demoMode && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                              Demo $0.01
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-bold">{plan.name}</div>
                        <div className="mt-1 text-xs text-[#476482]">
                          {plan.speedMbps} Mbps · {plan.maxDevices === 1 ? '1 dispositivo' : `${plan.maxDevices} dispositivos`}
                        </div>

                        <div className="-mx-7 my-5 border-t-2 border-dashed border-[#E0F2FE]" />

                        <div className="flex items-center justify-between text-xs font-bold text-[#0284C7]">
                          <span>{selected ? '● Pase seleccionado' : 'Seleccionar pase →'}</span>
                          <span className="font-mono text-[11px] text-slate-400">{plan.speedMbps}M</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Checkout & Device Bar */}
                <div className="mt-8 rounded-3xl border border-[#CFE8FA] bg-white p-7 shadow-sm">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-[#3B5978]">Nombre de tu dispositivo</label>
                      <input
                        type="text"
                        value={deviceLabel}
                        onChange={(e) => setDeviceLabel(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#BAE6FD] bg-[#F7FBFF] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#3B5978]">Método CoDi® ($0 comisión)</label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('qr')}
                          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                            paymentMethod === 'qr' ? 'border-[#0284C7] bg-[#0284C7] text-white' : 'border-[#BAE6FD] bg-white'
                          }`}
                        >
                          <QrCode className="h-4 w-4" /> QR CoDi®
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('push')}
                          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                            paymentMethod === 'push' ? 'border-[#0284C7] bg-[#0284C7] text-white' : 'border-[#BAE6FD] bg-white'
                          }`}
                        >
                          <Smartphone className="h-4 w-4" /> Push celular
                        </button>
                      </div>
                    </div>
                  </div>

                  {paymentMethod === 'push' && (
                    <input
                      type="tel"
                      maxLength={10}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="Celular 10 dígitos con CoDi® activo"
                      className="mt-4 w-full rounded-xl border border-[#BAE6FD] bg-[#F7FBFF] px-3.5 py-2.5 font-mono text-sm"
                    />
                  )}

                  {error && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={loading || !selectedPlan}
                    onClick={handleStartCharge}
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0284C7] py-4 text-sm font-bold text-white shadow-sm hover:bg-[#0369A1] disabled:opacity-60"
                  >
                    <Wifi className="h-4 w-4" />
                    {loading
                      ? 'Generando cobro CoDi®...'
                      : `Pagar ${formatMoney(demoMode ? 0.01 : selectedPlan?.priceMxn ?? 15)} y conectar ahora`}
                  </button>
                </div>

                {/* Live Voucher & Speed Gauge Preview Strip */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#CFE8FA] bg-white px-7 py-5">
                  <div>
                    <div className="font-mono text-[11px] font-bold text-[#0284C7]">● VISTA PREVIA DEL PASE (SE ACTIVA AL PAGAR)</div>
                    <div className="text-lg font-extrabold">Código de acceso liberado automáticamente</div>
                    <div className="text-xs text-[#476482]">Red: {venue.ssid}</div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-4 py-2 text-center">
                      <div className="text-[10px] text-[#476482]">VOUCHER</div>
                      <div className="font-mono text-base font-bold text-[#0284C7]">WIFI-XXXX-MX</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-[#476482]">VELOCIDAD</div>
                      <div className="font-mono text-xl font-bold text-emerald-700">
                        {selectedPlan?.speedMbps || 150} Mbps
                      </div>
                    </div>
                  </div>
                </div>
              </RevealSection>
            )}
          </>
        ) : (
          <RevealSection>
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="flex items-center gap-2 text-2xl font-bold">
                    <Router className="h-6 w-6 text-[#0284C7]" /> Panel Hotspot · {venue.venueName}
                  </h1>
                  <p className="text-sm text-[#476482]">Monitoreo en vivo de pases Wi-Fi cobrados con CoDi®.</p>
                </div>
                <button type="button" onClick={loadHotspot} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#BAE6FD] bg-white px-3.5 py-2 text-xs font-semibold">
                  <RefreshCw className="h-3.5 w-3.5" /> Actualizar
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#CFE8FA] bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#476482]"><Users className="h-4 w-4 text-[#0284C7]" /> Activos</div>
                  <div className="mt-1 text-2xl font-bold">{stats?.activeSessions ?? 0}</div>
                </div>
                <div className="rounded-2xl border border-[#CFE8FA] bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#476482]"><DollarSign className="h-4 w-4 text-emerald-600" /> Ingresos</div>
                  <div className="mt-1 text-2xl font-bold">${(stats?.totalRevenueMxn ?? 0).toFixed(2)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFE8FA] bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#476482]"><Wifi className="h-4 w-4 text-[#0284C7]" /> Pases</div>
                  <div className="mt-1 text-2xl font-bold">{stats?.totalPassesSold ?? 0}</div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-800"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Ahorro</div>
                  <div className="mt-1 text-2xl font-bold text-emerald-700">${(stats?.commissionSavedMxn ?? 0).toFixed(2)}</div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#CFE8FA] bg-white">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="bg-[#F0F9FF] text-[#3B5978]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Dispositivo</th>
                      <th className="px-4 py-3 font-semibold">Plan</th>
                      <th className="px-4 py-3 font-semibold">Código</th>
                      <th className="px-4 py-3 font-semibold">Estado</th>
                      <th className="px-4 py-3 font-semibold text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0F2FE]">
                    {sessions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-semibold">{s.deviceLabel}</td>
                        <td className="px-4 py-3">{s.planName} · {s.speedMbps} Mbps</td>
                        <td className="px-4 py-3 font-mono font-bold whitespace-nowrap">{s.voucherCode}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {s.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                              <Clock className="h-3 w-3" /> {formatCountdown(s.expiresAt)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                              {s.status === 'revoked'
                                ? 'Revocado'
                                : s.status === 'expired'
                                  ? 'Expirado'
                                  : s.status === 'pending'
                                    ? 'Pendiente'
                                    : s.status}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {s.status === 'active' && (
                            <button type="button" onClick={() => handleRevoke(s.id)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-red-600">
                              <Ban className="h-3 w-3" /> Revocar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </RevealSection>
        )}
        <RevealSection delayMs={140}>
          <ProjectStorySection
            githubRepoUrl={GITHUB_REPO_URL}
            onOpenCodeModal={() => setLegalModal('code')}
          />
        </RevealSection>
      </main>

      <footer className="border-t border-[#CFE8FA] bg-white py-7">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[#476482] sm:px-10">
          <div className="space-y-1">
            <p className="font-medium text-[#0B192C]">
              Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
              <strong>Kelpie Alcalá</strong>.
            </p>
            <p className="text-[11px]">
              <strong>WiFiYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
              oficial de pey ni de Banco de México. El negocio de ejemplo y las sesiones precargadas
              son ficticios para demostración.
            </p>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#0B192C]">
            <button type="button" onClick={() => setLegalModal('privacy')} className="cursor-pointer hover:underline">
              Aviso de Privacidad
            </button>
            <button type="button" onClick={() => setLegalModal('howto')} className="cursor-pointer hover:underline">
              Cómo funciona
            </button>
          </div>
        </div>
      </footer>

      {legalModal && <LegalModal mode={legalModal} githubRepoUrl={GITHUB_REPO_URL} onClose={() => setLegalModal(null)} />}
    </div>
  );
}
