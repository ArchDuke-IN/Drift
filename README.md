<div align="center">
  <img src=".github/assets/logo-badge.png" alt="Drift" width="148" />
  <p><strong>Zero-server P2P file, folder, and snippet transfer directly between browsers.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/WebRTC-DataChannels-141413?style=flat-square" alt="WebRTC" />
    <img src="https://img.shields.io/badge/Crypto-ECDH%20%2B%20AES--256--GCM-141413?style=flat-square" alt="E2E Encrypted" />
    <img src="https://img.shields.io/badge/React-19%20%2B%20TypeScript-141413?style=flat-square" alt="React + TypeScript" />
    <img src="https://img.shields.io/badge/License-MIT-141413?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## Overview

**Drift** lets you open a tab on two devices, scan a QR code or enter a 4-word room code, and stream files, zipped folders, and live text/code snippets directly device-to-device. **Zero cloud storage, zero file uploads.**

<div align="center">
  <table>
    <tr>
      <td align="center" width="66%">
        <img src=".github/assets/desktop-mockup.png" alt="Drift Desktop Studio" />
        <br /><sub><strong>Desktop</strong> — Drop zone, live snippets &amp; QR pairing</sub>
      </td>
      <td align="center" width="34%">
        <img src=".github/assets/mobile-mockup.png" alt="Drift Mobile & Tablet Shell" />
        <br /><sub><strong>Mobile &amp; Tablet</strong> — Adaptive pairing &amp; bottom nav</sub>
      </td>
    </tr>
  </table>
</div>

## Architecture

```text
[Sender Browser] ◀──(1. 4-word code / SDP & ICE)──▶ [Ephemeral WS Relay] ◀──▶ [Receiver Browser]
       │                                                                              │
       └────────────(2. Direct Encrypted WebRTC DataChannel · ECDH + AES-GCM)─────────┘
```

### Engineering Highlights

- **Ephemeral Signaling (`server/index.ts`):** Stateless WebSocket relay that only forwards room join + SDP/ICE handshake packets. Zero file bytes, filenames, or keys ever touch the server.
- **End-to-End Encryption (`client/src/lib/crypto.ts`):** Performs an ephemeral `ECDH` (`P-256`) key exchange over the DataChannel to derive a session `AES-256-GCM` key. Every 64 KB chunk is encrypted with a fresh 12-byte IV.
- **Backpressure-Controlled Streaming (`client/src/hooks/usePeerDrop.ts`):** Reads files in 64 KB slices via `File.slice()` and pauses on `bufferedAmount > 1 MB` (`bufferedamountlow`) so multi-GB transfers don't overwhelm mobile RAM.
- **Client-Side Folder Zipping:** Lazy-loads `fflate` only when sending folders, keeping the initial bundle lightweight.
- **Adaptive Cross-Platform UI:** Three.js contour-extruded 3D logo preloader (`Logo3D.tsx`), GSAP + Framer Motion micro-interactions, and distinct mobile shells for iOS and Android (`MobileShell.tsx`).

---

## Project Structure

```text
.
├── .github/workflows/ci.yml   # Automated TypeScript + build checks
├── render.yaml                # Render Blueprint for signaling server
├── server/                    # Ephemeral WebSocket signaling relay
│   └── index.ts
└── client/                    # Vite + React + TypeScript + Tailwind v4 app
    ├── public/                # Favicons, 3D-extracted logo, PWA manifest
    └── src/
        ├── components/        # Preloader, Logo3D, Navbar, TransferStudio, MobileShell, Footer
        ├── hooks/             # usePeerDrop (WebRTC + E2E + chunked streaming)
        └── lib/               # crypto, transfer, words, platform, sound, motion
```

---

## Local Development

**1. Start the signaling server**
```bash
cd server
npm install
npm run dev
```

**2. Start the client**
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in two browser tabs (or scan the QR from your phone on the same network).

---

## Deployment

### Signaling Server (Render)
Use the included [`render.yaml`](render.yaml) Blueprint (**New + → Blueprint** in Render) or deploy `server/` as a Node Web Service (`npm install` / `npm start`).

### Frontend (Vercel)
1. Import this repository in Vercel with **Root Directory** set to `client`.
2. Add environment variable:
   ```env
   VITE_SIGNALING_URL=wss://your-render-service.onrender.com
   ```
3. Deploy (`npm run build` → `dist/`).

---

## License

[MIT](LICENSE)
