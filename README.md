# SyncRoom — Spoiler-Free Live Sports Watch Party

**SyncRoom** solves live-sports group chat spoilers when one friend's OTT stream lags behind another's live TV broadcast.

Built around the **IND vs SA • T20 WC 2024 Final (Chase: 177)** final overs (`18.5`–`19.6`), SyncRoom runs a real-time **3-layer AI spoiler classification pipeline** (`/api/classify`) that holds explicit, implicit, Hinglish slang, and ambiguous hype spoilers until the lagging viewer's stream catches up to the exact ball.

---

## Features

- **Single-Screen Split View**:
  - **Left Pane — Friend A (Live TV • 0s Delay)**: Live scoreboard, ball-by-ball commentary, unmasked chat feed, quick-test spoiler buttons (`NOOO 😭`, `SKY 👑`, `bhai gaya 💀`, `who wants biryani?`), and custom message input.
  - **Right Pane — You (Delayed OTT)**: Delayed scoreboard (`0s`, `15s`, `30s`, or `60s` behind), immediate pass-through for safe/off-topic chat, and blurred amber-bordered **Spoiler Shield Cards** with category badges, `masked_preview`, live ball countdowns, a `"Peek anyway"` toggle, and automatic smooth unlock (`Synced & Unlocked`) when your stream catches up.
- **Top Match Control Bar**: Play/Pause, Reset, `1x` / `2x` playback speed, `18.5`–`19.6` ball timeline scrubber, and OTT lag selector.
- **AI Spoiler Inspector Drawer**: Live log of every classified message showing `verdict` (`SPOILER` / `SAFE`), `category`, `confidence`, `reason`, `unlock_ball`, `latency_ms`, and `source` (`time-gate` | `pre-computed` | `cache` | `gemini` | `fallback`).

---

## Architecture: 3-Layer Classification Pipeline (`api/classify.js`)

1. **Deterministic Time Gate**: If `senderBallIndex <= viewerBallIndex`, returns `safe` immediately (`source: "time-gate"`).
2. **In-Memory Cache**: Caches normalized `(message + unseenEventsHash)` pairs (`source: "cache"`).
3. **Gemini API (`gemini-3.5-flash-lite`)**: Evaluates unseen match events with `responseMimeType: "application/json"` and a 3-second `AbortController` timeout (`source: "gemini"`).
4. **Graceful Heuristic Fallback**: If `GEMINI_API_KEY` is missing, times out, or hits HTTP 429, a local cricket/Hinglish/hype heuristic classifies the message (`source: "fallback"`) so the experience never breaks.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, `lucide-react`
- **Backend**: Vercel Serverless Function (`api/classify.js`) + Vite dev middleware for local `/api/classify`

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Add your Gemini API key to `.env.local` (optional — the heuristic fallback works without a key):
   ```env
   GEMINI_API_KEY=your_key_here
   ```

3. **Start the dev server**:
   ```bash
   npm run dev
   ```

4. **Production build**:
   ```bash
   npm run build
   ```

---

## Deploying to Vercel

1. Import `https://github.com/SwapnilDamale/syncroom` in [Vercel](https://vercel.com/new).
2. Vercel auto-detects **Vite** (`npm run build` → `dist/`) and mounts `api/classify.js` at `/api/classify`.
3. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables** and deploy.
