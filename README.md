# WiFiYa

Portal cautivo de **Wi-Fi por hora o día con cobro CoDi®** vía **pey** a **$0.00 de comisión bancaria**, diseñado para cafeterías, coworks, terminales y hoteles en México.

- **Demo en vivo:** https://wifiya.onrender.com
- **Video Demo (YouTube):** https://youtu.be/F1csdrhxIfY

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
