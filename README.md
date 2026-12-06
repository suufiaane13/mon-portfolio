<div align="center">

<img src="./public/logo.png" alt="Soufiane HAJJI Logo" width="76" height="76" />

# Soufiane HAJJI — Full-Stack Portfolio

**Bilingual (FR / EN) Full-Stack Developer & UI/UX Designer Portfolio**  
Built with **React 19**, **TypeScript 6**, **Vite 8**, **Tailwind CSS v4**, **Supabase**, and **Stockfish 18 WASM**.

<p align="center">
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/ci.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/security-scan.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/security-scan.yml/badge.svg" alt="Security Scan" />
  </a>
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/lighthouse.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/lighthouse.yml/badge.svg" alt="Lighthouse CI" />
  </a>
  <a href="https://suufiaane.netlify.app">
    <img src="https://img.shields.io/badge/Live_Demo-suufiaane.netlify.app-7c5cff?style=flat&logo=netlify&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Supabase-Postgres_17-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p align="center">
  <a href="https://suufiaane.netlify.app"><strong>Live Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#features">Features</a>
  &nbsp;·&nbsp;
  <a href="#chess-engine--interactive-lab">Chess Engine</a>
  &nbsp;·&nbsp;
  <a href="#security--quality-engineering">Security & CI</a>
  &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a>
</p>

<br />

<img src="./public/og-card.png" alt="Portfolio Preview Banner" width="840" />

</div>

---

## Highlights at a Glance

| Pillar | Implementation |
| :--- | :--- |
| **Frontend SPA** | React 19, TypeScript 6, Vite 8, Tailwind CSS v4, Framer Motion, zero-FOUC theme bootstrap |
| **Backend & CMS** | Supabase PostgreSQL 17, strict Row-Level Security (RLS), Storage buckets, 6 Deno Edge Functions |
| **Interactive Lab** | Stockfish 18 WASM Chess (4 bots + custom PGN opening book + post-game analysis), Memory Game, Voice Guide |
| **Security & QA** | 38 Vitest unit tests, 25 Playwright E2E + Axe WCAG checks, Gitleaks, Knip, Lighthouse CI, OWASP ZAP |

---

## Architecture

The application pairs a fast, bilingual public SPA with a protected **Admin CMS** (`/admin`) backed by **Supabase**. If the backend is ever unreachable, a typed static snapshot (`src/data/` + `src/i18n/`) guarantees zero downtime for visitors.

```mermaid
flowchart TB
  subgraph Client["Public SPA · Netlify Edge CDN"]
    Home["Portfolio Sections (FR / EN)"]
    Chess["Chess vs Stockfish 18 WASM"]
    Memory["Memory Game"]
    Guide["Voice Guide (WAV + Web Speech)"]
  end

  subgraph Admin["Protected Admin CMS (/admin)"]
    CMS["Content Editor (Projects, Skills, CV)"]
    Inbox["Contact Inbox & Newsletter"]
    Analytics["Analytics & Leaderboards"]
    TTS["Voice Guide TTS Studio"]
  end

  subgraph Supabase["Supabase Cloud (eu-west-1)"]
    Auth["Supabase Auth · role = admin"]
    DB[("PostgreSQL 17 + RLS + Column Grants")]
    Storage["Storage Buckets (portfolio · guide-audio)"]
    Edge["6 Hardened Deno Edge Functions"]
  end

  subgraph External["Integrations & Observability"]
    Resend["Resend Transactional Email"]
    Gemini["Google Gemini TTS API"]
    Sentry["Sentry Error & Perf Monitoring"]
  end

  Home --> DB
  Guide --> Storage
  Chess --> Edge
  Memory --> Edge
  Home --> Edge

  Admin --> Auth
  CMS --> DB
  CMS --> Storage
  Inbox --> DB
  Analytics --> DB
  TTS --> Edge

  Edge --> DB
  Edge --> Resend
  Edge --> Gemini
  Edge --> Storage
  Client -.-> Sentry
```

---

## Features

### Public Portfolio
| Module | Highlights |
| :--- | :--- |
| **Bilingual i18n (FR / EN)** | Instant locale toggle syncing both UI copy and PostgreSQL i18n views (`v_*_i18n`) |
| **Zero-FOUC Theme** | Dark / Light mode initialized synchronously via `public/theme-init.js` |
| **Dynamic Projects** | Tag filtering, accessible modal dialog with focus trap, live demo & GitHub links |
| **Contact & Newsletter** | Zod + React Hook Form validation, honeypot, rate-limited Edge Functions, Resend HTML emails |
| **Voice Portfolio Guide** | Client-side interactive guide (zero LLM runtime cost) with pre-generated WAV narration & Web Speech fallback |
| **Analytics** | Privacy-friendly event tracking (`track-event`) with IP hashing + optional Plausible integration |

### Admin CMS (`/admin`)
| Route | Capabilities |
| :--- | :--- |
| `/admin` | Live KPI dashboard (messages, games, subscribers, analytics) |
| `/admin/content/*` | Full FR/EN CRUD for profile, projects, skills, experience, education, social links & Storage uploads |
| `/admin/messages` | Contact inbox with read/archived status management and deletion |
| `/admin/analytics` | Traffic breakdown, top interactions, and time-series activity charts |
| `/admin/scores` | Moderation for Memory and Chess leaderboards |
| `/admin/newsletter` | Subscriber management and export |
| `/admin/guide` | Script editor + on-demand Gemini TTS audio generation to Supabase Storage |

---

## Chess Engine & Interactive Lab

The `/games` hub features a full-featured **Chess** experience running **Stockfish 18 Lite (WebAssembly)** in a dedicated Web Worker, keeping the UI at 60 FPS even during deep search and post-game analysis.

- **4 Playable Opponents**: Beginner, Intermediate, Expert, and **Soufiane Bot** — powered by a custom 4-field FEN opening book generated from real games (`scripts/build-soufiane-book.mjs`).
- **Tactile Board UX**: Synchronous Pointer Capture drag & drop, click-to-move, legal move hints, premoves, keyboard shortcuts, promotion modal, sound effects, and board orientation flip.
- **Post-Game Review**: Evaluates every ply with move quality badges (`brilliant`, `great`, `best`, `good`, `inaccuracy`, `mistake`, `blunder`), opening detection, and server-validated leaderboard submission.

```mermaid
sequenceDiagram
  autonumber
  actor Player
  participant UI as ChessBoard / useChessGame
  participant Book as Soufiane Opening Book
  participant SF as Stockfish 18 WASM Worker
  participant API as Edge Function (submit-chess-game)

  Player->>UI: Plays move (Drag & Drop or Click)
  UI->>UI: Validate via chess.js & detect opening
  alt Bot = Soufiane & position in book
    UI->>Book: Lookup normalized 4-field FEN
    Book-->>UI: Weighted move (safety-checked)
  else Engine search
    UI->>SF: position fen + go depth / movetime
    SF-->>UI: bestmove + centipawn / mate score
  end
  UI-->>Player: Animate move + update eval bar
  Note over Player,SF: On Checkmate / Draw / Resign
  UI->>SF: Run post-game move quality analysis
  Player->>API: Submit game record (UCI + SAN + metadata)
  API-->>Player: Validated rank & leaderboard update
```

---

## Security & Quality Engineering

Security is enforced at every layer — CDN headers, database permissions, Edge Functions, and automated CI pipelines.

| Layer | Controls Implemented |
| :--- | :--- |
| **HTTP Headers (`netlify.toml`)** | Strict CSP (`wasm-unsafe-eval`, no inline scripts), HSTS (`preload`), `X-Frame-Options: DENY`, `COOP`/`CORP: same-origin`, `nosniff` |
| **Database (`PostgreSQL 17`)** | RLS enabled on every table, `public.is_admin()` with `SECURITY INVOKER` + locked `search_path`, column-level `REVOKE/GRANT` hiding `ip_hash` from `anon` (**0 Supabase Security Advisor warnings**) |
| **Edge Functions (Deno)** | Shared `_shared/cors.ts` origin allowlist, `cf-connecting-ip` / `x-real-ip` rate limiting, SHA-256 salted IP hashing, honeypots, path-traversal regex guard on `guide-tts`, admin JWT role verification |
| **Observability** | Sentry SDK with hidden source maps upload in production builds |

### Automated CI/CD Pipeline

```mermaid
flowchart LR
  Push["Push / PR to main"] --> CI1["npm audit · ESLint · Knip"]
  CI1 --> CI2["Vitest (38 unit tests)"]
  CI2 --> CI3["tsc -b & vite build"]
  CI3 --> E2E["Playwright E2E + Axe WCAG (25 tests)"]
  Push --> Leaks["Gitleaks Secret Scan"]
  Push -.->|Weekly / Manual| ZAP["OWASP ZAP Baseline"]
  Push -.->|Deploy| LH["Lighthouse CI"]
  Cron["2x / Week Cron"] --> KeepAlive["Supabase Keep-Alive Ping"]
```

---

## Tech Stack

<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript_6-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" />
</p>
<p>
  <img src="https://img.shields.io/badge/Supabase-1C1C1C?style=for-the-badge&logo=supabase&logoColor=3ECF8E" alt="Supabase" />
  <img src="https://img.shields.io/badge/PostgreSQL_17-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Deno_Edge-000000?style=for-the-badge&logo=deno&logoColor=white" alt="Deno" />
  <img src="https://img.shields.io/badge/WebAssembly-654FF0?style=for-the-badge&logo=webassembly&logoColor=white" alt="WebAssembly" />
  <img src="https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white" alt="Netlify" />
</p>
<p>
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/Sentry-362D59?style=for-the-badge&logo=sentry&logoColor=white" alt="Sentry" />
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions" />
</p>

---

## Quick Start

### Prerequisites
- **Node.js 22+** & npm
- A **Supabase** project (PostgreSQL, Auth, Storage, Edge Functions)
- *(Optional)* **Resend** API key for contact emails and **Google AI Studio** key for TTS generation

### Local Installation

```bash
git clone https://github.com/suufiaane13/mon-portfolio.git
cd mon-portfolio
npm ci
cp .env.example .env
```

Fill in `.env` with your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-publishable-key>
VITE_SITE_URL=http://localhost:5173
```

Start the dev server and verification suite:

```bash
npm run dev          # Local dev server → http://localhost:5173
npm test             # Run 38 Vitest unit tests
npm run lint         # ESLint check
npm run knip         # Dead code & unused dependency check
npm run build        # TypeScript check + production bundle → dist/
npm run test:e2e     # Playwright E2E + Axe accessibility tests
```

---

## Configuration & Deployment

<details>
<summary><strong>Environment Variables & Supabase Secrets</strong></summary>

<br />

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Client / Netlify | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Client / Netlify | Public publishable key (enforced by RLS) |
| `VITE_SITE_URL` | Client / Netlify | Canonical site URL for SEO, OG cards & emails |
| `VITE_SENTRY_DSN` | Client (optional) | Sentry error & performance monitoring DSN |
| `VITE_PLAUSIBLE_DOMAIN` | Client (optional) | Plausible analytics domain |
| `RESEND_API_KEY` | Supabase Secret | Resend key for `/contact` email notifications |
| `CONTACT_TO_EMAIL` / `CONTACT_FROM_EMAIL` | Supabase Secret | Owner inbox & verified sender address |
| `IP_HASH_SALT` | Supabase Secret | Random salt for privacy-preserving rate limiting |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Supabase Secret | Gemini TTS key for `/guide-tts` (admin-only) |

Full template: [`.env.example`](.env.example)

</details>

<details>
<summary><strong>Supabase Schema, Edge Functions & Admin Setup</strong></summary>

<br />

1. **Apply migrations**:
   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   ```
2. **Deploy all 6 Edge Functions**:
   ```bash
   supabase functions deploy contact
   supabase functions deploy subscribe-newsletter
   supabase functions deploy submit-score
   supabase functions deploy submit-chess-game
   supabase functions deploy track-event
   supabase functions deploy guide-tts
   ```
3. **Grant admin role** (after creating your user in Supabase Auth and disabling public sign-ups):
   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb
   where email = 'you@example.com';
   ```
4. **Free-tier keep-alive**: Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to GitHub Repository Secrets to enable [`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml) (runs twice weekly).

</details>

<details>
<summary><strong>Complete npm Scripts Reference</strong></summary>

<br />

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run preview` | Preview production `dist/` locally |
| `npm run lint` | Run ESLint across the codebase |
| `npm run knip` | Detect unused files, exports, and dependencies |
| `npm test` | Run Vitest unit test suite |
| `npm run test:e2e` | Run Playwright E2E + Axe WCAG tests |
| `npm run audit:security` | Check for high/critical npm vulnerabilities |
| `npm run chess:book` | Rebuild Soufiane opening book from PGN dataset |
| `npm run guide:audio` | Generate TTS audio chunks for the portfolio guide |
| `npm run cms:seed:sql` | Regenerate idempotent CMS SQL seed from snapshot |
| `npm run og:generate` | Regenerate `public/og-card.png` social preview |

</details>

---

## Project Structure

```text
mon-portfolio/
├── .github/workflows/       # CI (audit, lint, knip, unit, E2E, Gitleaks), Lighthouse, ZAP, Keep-Alive
├── e2e/                     # Playwright E2E & Axe WCAG accessibility suites
├── public/                  # Static assets, Stockfish 18 WASM, fonts, guide WAVs, theme-init.js
├── scripts/                 # Opening book builder, TTS generator, OG card generator, security checks
├── src/
│   ├── components/
│   │   ├── admin/           # Protected CMS dashboard & editors
│   │   ├── chat/            # Interactive Voice Portfolio Guide widget
│   │   ├── chess/           # ChessBoard, Stockfish UI, move analysis & controls
│   │   ├── layout/          # Navbar, Footer, Container, ErrorBoundary
│   │   ├── sections/        # Hero, About, Skills, Experience, Education, Projects, Contact, Memory
│   │   └── ui/              # Accessible primitives (Dialog, Sheet, FocusTrap, Toaster)
│   ├── hooks/               # useChessGame, usePortfolioGuide, useTheme, useAuth, useFocusTrap
│   ├── i18n/                # FR / EN dictionaries & locale provider
│   ├── lib/                 # Chess engine/rules/book/quality, Sentry, safeStorage, edgeFunction
│   ├── pages/               # Home, Games, Auth (Login/Reset), Admin pages
│   └── services/            # Supabase client, CMS CRUD, contact, newsletter, analytics, games
├── supabase/
│   ├── functions/           # 6 hardened Deno Edge Functions + shared _shared/cors.ts
│   ├── migrations/          # PostgreSQL schema, RLS policies, security hardening, seeds
│   └── seed/                # Portfolio CMS snapshot JSON
├── netlify.toml             # Security headers, CSP, SPA redirects & asset caching
└── playwright.config.ts     # E2E browser & preview server configuration
```

---

<div align="center">

### Built by **Soufiane HAJJI**

<p>
  <a href="https://suufiaane.netlify.app">
    <img src="https://img.shields.io/badge/Portfolio-suufiaane.netlify.app-7c5cff?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Portfolio" />
  </a>
  <a href="https://github.com/suufiaane13">
    <img src="https://img.shields.io/badge/GitHub-@suufiaane13-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
  </a>
  <a href="mailto:hjisfn@gmail.com">
    <img src="https://img.shields.io/badge/Email-hjisfn@gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" />
  </a>
</p>

<sub>Private repository · All rights reserved — Soufiane HAJJI</sub>

</div>
