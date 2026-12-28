# Tuckshop Rush

A classroom-ready South African CAPS mental math store roguelike PWA for Grades 1–9. Play completely offline in the browser with IndexedDB persistence, or run the optional Express + SQLite backend for classroom leaderboards and teacher analytics.

## Features

- **3 CAPS Phases:**
  - **Foundation (Grades 1–3):** Picture-first snack orders, optional read-aloud TTS, Cozy Daylight Mode default, focused R1–R20 till.
  - **Intermediate (Grades 4–6):** Multiplication array badges, optional 50c coins, full till up to R100.
  - **Senior (Grades 7–9):** Thermal receipt view, `% OFF` sale tags, algebra packs (`2x + R5 = R37`), dual-customer queue preview, optional Rush Hour modifier, full till up to R200.
- **Zero-Shame Guided Retry:** Pauses the timer on incorrect change, displays the visual bridging-to-10 number line (`R37 → +R3 → R40 → +R10 → R50`), and lets learners complete every calculation successfully.
- **Mobile-First `100dvh` Zero-Scroll UI:** Portrait-first layout (`360×740` through `430×932`) adapting seamlessly to a 2-column theater on tablets and desktops (`≥900px`).
- **Cel-Shaded Sprite Atlas & Choreographed Handover:** DPR-cached SA tuckshop snacks, colorblind-safe Big 5 banknotes and coins, articulated customers with reaching hands, shelf-to-tray snack arcs, open/snap-shut wooden register drawer, and brown kraft paper bag packing.
- **5-Day School Week Campaign & Procedural Audio:** Mon–Fri themed weather/event days + Endless Mode, Shop Customizer (4 SA regional themes, counter pets, Ndebele awnings), 12-sticker corkboard, and offline Web Audio API South African marimba soundtrack + foley.
- **Accessibility & Multilingual Ready:** Calm Mode, `prefers-reduced-motion`, audio-optional visual cues, tap targets `≥48px`, and 5 South African languages (`en`, `zu`, `xh`, `st`, `af`).

## Quickstart (Frontend / Google AI Studio)

```bash
npm install
npm run dev
```

Run tests and build:

```bash
npm test
npm run build
```

## Optional Full-Stack Server (Express + SQLite)

```bash
npm --prefix server install
npm run build:full
npm start
```

Serves the built frontend from `./dist` and exposes `/api/health`, `/api/profile`, `/api/daily`, `/api/runs`, and `/api/classes` on `http://localhost:3001`.

## Import into Google AI Studio

1. Open [Google AI Studio](https://aistudio.google.com) → **Build**.
2. Click **`+` (Add files) → Import from GitHub**.
3. Authorize GitHub and select `LFakazi/tuckshop-rush`.
4. AI Studio will boot the root Vite + React app immediately with two-way GitHub sync under **Settings → GitHub**.
