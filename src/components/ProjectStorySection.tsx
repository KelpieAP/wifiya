import { CheckCircle2, Code2, Cpu, Gauge, Globe, ShieldCheck, Smartphone, Wifi } from 'lucide-react';

interface ProjectStorySectionProps {
  githubRepoUrl?: string;
  onOpenCodeModal: () => void;
}

export function ProjectStorySection({ githubRepoUrl, onOpenCodeModal }: ProjectStorySectionProps) {
  return (
    <section className="mx-auto mt-10 max-w-5xl space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-400">
          ¿Por qué nace WiFiYa?
        </span>
        <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
          Internet de alta velocidad por hora o día, sin registros ni comisiones que matan el micropago.
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          En cafeterías, centrales camioneras, hoteles y coworkings de México, cobrar pases de
          $15 a $65 MXN con tarjeta de crédito o débito deja gran parte del cobro en comisiones, y
          obligar al usuario a crear una cuenta hace que abandone. Con{' '}
          <strong>WiFiYa + CoDi® vía pey</strong>, el cliente escanea un QR o aprueba un Push desde su
          banco a $0.00 de comisión y queda conectado en segundos.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <ShieldCheck className="h-5 w-5 text-slate-800" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">
              Micropagos rentables ($0 comisión)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Las terminales tradicionales cobran ~3.6% + tarifa fija por transacción. Con CoDi® vía
              pey, un pase de $15 MXN llega íntegro a la cuenta del negocio.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <Smartphone className="h-5 w-5 text-sky-600" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">
              Cero cuentas, cero contraseñas
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              El usuario no tiene que llenar formularios ni exponer su tarjeta en un portal cautivo
              público: solo elige tiempo y confirma en su app bancaria.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">
              Liberación automática vía Webhook
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              En cuanto cae el webhook firmado de pey, se activa el pase con temporizador en vivo,
              código multi-dispositivo y visibilidad en el Panel Hotspot.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Gauge className="h-3.5 w-3.5 text-sky-600" />
              Próximas actualizaciones
            </span>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              De portal cautivo web a control real de red para comercios y eventos
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Hoy en vivo: Cobro CoDi® real + Liberación automática + Panel Hotspot
            </span>
            {githubRepoUrl ? (
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-sky-400 hover:bg-slate-800"
              >
                <Code2 className="h-3.5 w-3.5" />
                Ver el código
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenCodeModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-sky-400 hover:bg-slate-800"
              >
                <Code2 className="h-3.5 w-3.5" />
                Ver el código
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Cpu className="h-4 w-4 text-sky-600" />
              Integración MikroTik / UniFi / RADIUS
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Conector directo hacia routers comerciales y servidores FreeRADIUS para autorizar la
              MAC del dispositivo al recibir el webhook de pey.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Globe className="h-4 w-4 text-sky-600" />
              Roaming multi-sucursal
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Un mismo código de pase (<code className="font-mono">WIFI-XXXX-MX</code>) válido en toda la cadena de cafeterías o
              terminales de autobús de una misma red.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Wifi className="h-4 w-4 text-sky-600" />
              Pases para eventos y congresos
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Generación masiva de vouchers prepagados para expos, hoteles y estadios con control de
              ancho de banda dedicado por nivel.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
