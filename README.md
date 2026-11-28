# Graviti

An open-source web and Windows desktop client for the **COSMO (Modhaus)** ecosystem, built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **`hls.js`**, and **Tauri v2**.

## Modules

- **Idol Live Theater & Stream Recorder (`/live`)**: Adaptive `.m3u8` HLS player with `9:16` Portrait & `16:9` Theater modes, quality selector, low-latency buffering, live chat adapter (`WebSocket` / REST polling / demo feed), PNG frame snapshots, and `MediaRecorder` stream recording.
- **Objekts Binder (`/objekts`)**: Interactive digital photocard explorer with 3D front/back flip, holo-shimmer, QR metadata inspection, Class & Grid progress stats, and public COSMO ID / `0x` wallet lookup.
- **Gravity Voting (`/gravity`)**: Event & Grand Gravity polls with live countdowns, per-artist COMO balances, slide-over vote drawer, and Past Results Archive.
- **COSMO Proxy & API Relay (`/api/proxy`, `/api/cosmo/[...path]`)**: SSRF-protected local proxy for HLS manifests/segments and server-side authenticated COSMO API forwarding.
- **Traffic Inspector (`tools/cosmo_sniffer.py`)**: `mitmproxy` addon that captures Bearer tokens, profile endpoints, `.m3u8` URLs, and `wss://` chat sockets into `tools/captured_session.json` (gitignored) for one-click import in the Auth modal.

---

## Prerequisites

- **Node.js** `20+` and `npm`
- **Rust & Cargo** (`1.77+`, required for Tauri v2 desktop builds)
- **Windows WebView2 Runtime** (pre-installed on Windows 10/11)

Install dependencies:

```bash
npm install
```

---

## Running Graviti

### Web Development Mode

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Desktop Development Mode (Tauri v2)

Starts the Next.js server automatically and opens the native `Graviti` desktop window (`1440×900`, custom dark titlebar controls):

```bash
npm run tauri dev
```

### Build Windows Desktop Installer (`.exe` / `.msi`)

```bash
npm run tauri build
```

Generated installers are placed under `src-tauri/target/release/bundle/nsis/` (`.exe`) and `src-tauri/target/release/bundle/msi/` (`.msi`).

---

## Desktop-Native Features (Tauri v2)

- **Always-on-Top Mini Player**: Pin a compact `9:16` portrait stream window above other applications directly from the Live Theater player bar.
- **Direct Disk Recording**: Recorded `.webm`/`.mp4` clips and `.png` snapshots automatically write to your user `Videos/Graviti/` directory when running inside the desktop app.
- **Frameless Dark Window Controls**: Custom obsidian minimize, maximize/restore, and close controls integrated into the header bar.
