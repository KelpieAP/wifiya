import { useEffect } from 'react';
import { Code2, ExternalLink, X } from 'lucide-react';

interface LegalModalProps {
  mode: 'privacy' | 'howto' | 'code';
  githubRepoUrl?: string;
  onClose: () => void;
}

export function LegalModal({ mode, githubRepoUrl, onClose }: LegalModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="sticky top-0 float-right cursor-pointer rounded-full border border-slate-200 bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
        >
          <X className="h-4 w-4" />
        </button>

        {mode === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-slate-600">
            <h3 className="text-2xl font-bold text-slate-900">
              Aviso de Privacidad · WiFiYa
            </h3>
            <p>
              De conformidad con la Ley Federal de Protección de Datos Personales en Posesión de
              los Particulares (LFPDPPP), <strong>WiFiYa</strong> informa que el alias del
              dispositivo, el código de pase temporal y el número celular a 10 dígitos (únicamente
              cuando eliges Notificación Push CoDi®) se utilizan exclusivamente para procesar el
              cobro del pase de internet y habilitar temporalmente el acceso en la sesión activa.
            </p>
            <p>
              Los pagos se procesan de banco a banco mediante el API de <strong>pey</strong> y la
              red <strong>CoDi®</strong> de Banco de México. WiFiYa no solicita correos
              electrónicos, contraseñas bancarias ni números de tarjeta.
            </p>
            <p>
              El establecimiento de ejemplo y las sesiones precargadas son ficticios para fines de
              demostración en el Hackatón México 2026.
            </p>
            <p>
              <strong>Sin custodia de fondos:</strong> los cobros se liquidan directamente de cuenta a cuenta vía <strong>Banxico CoDi® / SPEI</strong> mediante la API de <strong>pey</strong> ($0.00 comisión bancaria), conforme a los lineamientos de interoperabilidad CoDi® y cumplimiento LFPDPPP.
            </p>
            <p>
              <strong>Analítica anónima de usabilidad:</strong> utilizamos Microsoft Clarity con enmascaramiento estricto de campos únicamente para analizar navegación y mejorar la experiencia de la demostración; nunca se capturan números telefónicos, RFC, CLABE ni datos bancarios.
            </p>
          </div>
        ) : mode === 'code' ? (
          <div className="space-y-4 text-xs leading-relaxed text-slate-600">
            <div className="flex items-center gap-2 text-slate-900">
              <Code2 className="h-4 w-4 text-sky-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Arquitectura técnica · WiFiYa
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">
              Cómo está construido WiFiYa
            </h3>
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-slate-900">1. Cobro CoDi® QR o Push sin cuenta</p>
                <p className="mt-1">
                  Solicita el cobro con <code className="font-mono">POST /codi/qr</code> o{' '}
                  <code className="font-mono">POST /codi/pn</code> vía pey con modo Demo de $0.01
                  MXN opcional para validación inmediata en producción.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-slate-900">2. Webhooks firmados + polling de respaldo</p>
                <p className="mt-1">
                  Verifica firmas <code className="font-mono">standardwebhooks</code> en{' '}
                  <code className="font-mono">POST /api/webhooks/pey</code> con idempotencia y
                  desbloquea la sesión Wi-Fi en milisegundos.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-slate-900">3. Control del Hotspot en tiempo real</p>
                <p className="mt-1">
                  Emite código de pase (<code className="font-mono">WIFI-XXXX-MX</code>), inicia
                  temporizador y sincroniza ingresos, comisiones ahorradas y revocación en{' '}
                  <code className="font-mono">/hotspot</code>.
                </p>
              </div>
            </div>
            {githubRepoUrl && (
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-xs font-bold text-sky-400 hover:bg-slate-800"
              >
                Abrir repositorio en GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ) : (
          <div className="space-y-4 text-xs leading-relaxed text-slate-600">
            <h3 className="text-2xl font-bold text-slate-900">
              ¿Cómo funciona WiFiYa?
            </h3>
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-slate-900">1. Elige tu pase de tiempo y velocidad</p>
                <p className="mt-1">
                  Selecciona 1 hora (100 Mbps), 3 horas (200 Mbps) o 24 horas (300 Mbps) sin crear
                  usuario ni contraseña.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-slate-900">2. Paga con QR CoDi® o Push ($0 comisión)</p>
                <p className="mt-1">
                  Autoriza directo desde tu app bancaria mexicana en segundos; activa Demo $0.01 MXN
                  para probar un pago real en producción.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-slate-900">3. Navega al instante + código multi-equipo</p>
                <p className="mt-1">
                  En cuanto llega el webhook de pey se libera tu sesión, arranca tu reloj y puedes
                  monitorear o revocar el acceso desde el Panel Hotspot.
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-end border-t border-black/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
