# WiFiYa

Portal cautivo de **Wi-Fi de alta velocidad por hora o por día** con **CoDi®** vía **pey** a **$0.00 de comisión**, sin crear cuentas ni ingresar tarjetas.

- **Demo en vivo:** https://wifiya.onrender.com
- **Video Demo (YouTube):** https://youtu.be/F1csdrhxIfY
> **Por qué nace:** Cafeterías, coworkings, centrales camioneras y hoteles enfrentan comisiones bancarias que vuelven incosteables los micropagos de $15–$35 MXN por acceso a internet. WiFiYa permite comprar un pase de Wi-Fi en segundos con CoDi® QR o Push y liberar la sesión automáticamente vía webhook en cuanto se confirma el pago.

## Flujo de arquitectura

```mermaid
sequenceDiagram
    participant U as Usuario (Celular/Laptop)
    participant W as WiFiYa (Portal Cautivo + API)
    participant P as pey API (CoDi®)
    participant H as Panel Hotspot (/hotspot)

    U->>W: Elige pase (1h / 3h / 24h) y método (QR o Push)
    W->>P: POST /codi/qr o /codi/pn
    P-->>W: QR CoDi® o Notificación Push
    U->>P: Aprueba pago en su app bancaria ($0 comisión)
    P->>W: Webhook firmado (Standard Webhooks)
    W-->>U: Libera acceso Wi-Fi + temporizador + código de pase
    W-->>H: Actualiza dispositivos activos e ingresos en vivo
```

## Funcionalidades principales

- **Portal cautivo sin fricción (`/`):** Selección de pase (1 hora, 3 horas o 24 horas), **Modo Demo $0.01 MXN** para pruebas reales con cualquier app bancaria CoDi®, y soporte para **QR CoDi®** y **CoDi® Push**.
- **Liberación automática de acceso:** Verificación de webhooks firmados (`standardwebhooks`) + polling de respaldo para desbloquear el pase al instante con temporizador en vivo y código multi-dispositivo.
- **Panel Hotspot (`/hotspot`):** Vista en tiempo real para el operador del lugar con sesiones activas, ingresos acumulados, comisiones ahorradas frente a terminales bancarias y revocación de pases en 1 clic.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend:** Node.js, Express 5, `qrcode`, `standardwebhooks`, integración directa con `https://api.pey.mx`.
