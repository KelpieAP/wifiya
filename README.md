# WiFiYa

[![CI](https://github.com/KelpieAP/wifiya/actions/workflows/ci.yml/badge.svg)](https://github.com/KelpieAP/wifiya/actions/workflows/ci.yml)

Portal cautivo de **Wi-Fi por hora o día con cobro CoDi®** vía **pey** a **$0.00 de comisión bancaria**, diseñado para cafeterías, coworks, terminales y hoteles en México.

- **Demo en vivo:** https://wifiya.onrender.com
- **Video Demo (YouTube):** https://youtu.be/F1csdrhxIfY

<!-- HACKATON-CRITERIA-START -->
## Guía rápida para el Jurado (5 Criterios Oficiales · Hackatón México 2026)

> Cada fila enlaza al segundo exacto del video demo (`0:47`) y al archivo de código en este repositorio:

| Criterio Oficial (Peso) | Segundo en Video | Qué demuestra | Evidencia en Código |
| :--- | :---: | :--- | :--- |
| **1. Uso de CoDi® y API de `pey` (30%)** | [`0:09` Generación QR](https://youtu.be/F1csdrhxIfY?t=9) · [`0:17` Escaneo real](https://youtu.be/F1csdrhxIfY?t=17) | Generación de QR CoDi® real en producción + escaneo en app bancaria | [server/peyClient.ts](server/peyClient.ts) |
| **2. Impacto y relevancia (25%)** | [`0:00` Problema](https://youtu.be/F1csdrhxIfY?t=0) · [`0:23` Ahorro 4.06%](https://youtu.be/F1csdrhxIfY?t=23) | Cafeterías, hoteles y terminales monetizan su Wi-Fi con micropagos CoDi® sin comisión mínima | [README.md](README.md) |
| **3. Experiencia y diseño (15%)** | [`0:09` Flujo UX](https://youtu.be/F1csdrhxIfY?t=9) | Portal cautivo tipo boarding pass (1h, 3h, 24h) en 1 clic sin crear cuentas ni bajar apps | [src/App.tsx](src/App.tsx) |
| **4. Ejecución técnica (15%)** | [`0:23` Webhook e Idempotencia](https://youtu.be/F1csdrhxIfY?t=23) | Generación de voucher multi-equipo con temporizador en vivo, webhook HMAC-SHA256 y Panel Hotspot | [server/index.ts](server/index.ts) · [server/store.ts](server/store.ts) |
| **5. Originalidad (15%)** | [`0:00` Propuesta](https://youtu.be/F1csdrhxIfY?t=0) · [`0:32` Ventajas](https://youtu.be/F1csdrhxIfY?t=32) | Micropagos CoDi® desde $15 MXN (o $0.01 demo) rentables gracias al 0% de comisión en SPEI | [src/App.tsx](src/App.tsx) |

## Ventajas clave frente a otras propuestas

- **Demo web en 1 clic (sin descargas ni APKs):** funciona directo en cualquier navegador móvil o de escritorio sin instalar apps.
- **Código 100% abierto y auditable:** frontend + backend completos en GitHub con validación de tipos y build en producción.
- **Uso multi-endpoint real de `pey`:** `POST /codi/qr` + `POST /codi/pn` (Push) + Standard Webhooks HMAC-SHA256.
- **Cobros reales a `$0.01 MXN`:** modo jurado activo en producción para validar con cualquier app bancaria de México.
<!-- HACKATON-CRITERIA-END -->


> **Por qué nace:** En micropagos de \$15 a \$65 MXN, una terminal bancaria tradicional se queda con hasta 4.06% en comisiones. WiFiYa convierte la pantalla cautiva en un pase tipo *boarding pass* que libera acceso inmediato con código `WIFI-XXXX-MX` multi-equipo tras el webhook de `pey`.

## Para el Jurado (Verificación en 30 segundos)

1. Abre **[wifiya.onrender.com](https://wifiya.onrender.com)** y elige **Pase Express (\$15.00 MXN)**, **Pase Trabajo (\$35.00 MXN)** o **Pase Día Completo (\$65.00 MXN)** (con **Modo Jurado \$0.01 MXN** activo).
2. Presiona **Pagar y conectar ahora** para generar el QR real en `api.pey.mx`, luego **Simular pago aprobado**.
3. Copia tu código `WIFI-XXXX-MX`, entra a **Panel Hotspot** (`/hotspot`) para ver el ahorro exacto del **4.06%** y prueba **Revocar** o **Reiniciar sesiones demo** en **Menú**.

## Flujo de arquitectura

```mermaid
sequenceDiagram
    participant U as Usuario Wi-Fi
    participant W as WiFiYa (Portal Cautivo + Hotspot)
    participant P as pey API (CoDi®)

    U->>W: Elige plan (1h / 3h / 24h) + CoDi® QR o Push
    W->>P: POST /codi/qr o /codi/pn
    P-->>U: QR CoDi® o Push bancario
    U->>P: Autoriza pago ($0 comisión)
    P->>W: Webhook firmado (Standard Webhooks)
    W-->>U: Libera pase WIFI-XXXX-MX + temporizador en vivo
    W-->>W: Sincroniza Panel Hotspot (/hotspot) y ahorro 4.06%
```

## Seguridad y Cumplimiento

- **Cero custodia de fondos:** Liquidación directa cuenta-a-cuenta vía **Banxico CoDi® / SPEI** con `pey`.
- **Webhooks verificados:** Firma `standardwebhooks` + bloqueo de duplicados por idempotencia.
- **Privacidad (LFPDPPP):** Sin captura de correos, tarjetas ni contraseñas.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend:** Node.js, Express 5, `qrcode`, `standardwebhooks`, integración directa con `https://api.pey.mx`.
