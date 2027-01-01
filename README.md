# Drift — Zero-Server P2P Browser AirDrop

Open Drift on two devices, scan the QR or enter the 4-word room code, and stream files, folders, and live snippets directly device-to-device over encrypted WebRTC. **Zero cloud storage, zero file uploads.**

## Architecture

```text
[Sender Browser] ◀──(1. 4-word code / SDP/ICE)──▶ [Ephemeral WS Relay] ◀──▶ [Receiver Browser]
       │                                                                            │
       └────────────(2. Direct Encrypted WebRTC DataChannel · ECDH + AES-GCM)───────┘
```

- **Ephemeral Signaling (`server/index.ts`):** Stateless WebSocket relay (~100 lines) that only forwards room join + SDP/ICE handshake packets. Zero file bytes, filenames, or encryption keys ever touch the server.
- **E2E Encryption (`client/src/lib/crypto.ts`):** Ephemeral `ECDH` (`P-256`) key exchange over the open DataChannel derives a session `AES-256-GCM` key; every 64 KB chunk is encrypted with a fresh 12-byte IV.
- **Backpressure Chunking (`client/src/hooks/usePeerDrop.ts`):** Streams large files via `File.slice()` in 64 KB chunks using `bufferedAmountLowThreshold` flow control so mobile and desktop tabs stay responsive.
- **Client-Side Folder Zipping:** Lazy-loads `fflate` only when sending folders, keeping the initial bundle lightweight.
- **Adaptive UI + 3D Preloader:** Three.js contour-extruded 3D logo preloader, GSAP + Framer Motion micro-interactions, and platform-specific mobile interfaces for iOS and Android.

## Local Development

Start the signaling server:
```bash
cd server
npm install
npm run dev
```

Start the client in a second terminal:
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in two browser tabs (or scan the QR from your phone on the same network).

## Deployment

1. **Signaling Server (`server/`):** Deploy to Render, Railway, or Fly.io (`npm install && npm run start`, exposes `PORT`, defaults to `8787`).
2. **Client (`client/`):** Deploy to Vercel, Cloudflare Pages, or Netlify (`npm run build`, output `dist/`), and set `VITE_SIGNALING_URL=wss://your-signaling-host`.
