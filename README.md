<div align="center">

<img src="./public/logo.png" alt="Logo Soufiane HAJJI" width="76" height="76" />

# Soufiane HAJJI — Portfolio Full-Stack

**Portfolio bilingue (FR / EN) de développeur Full-Stack & UI/UX Designer**  
Conçu avec **React 19**, **TypeScript 6**, **Vite 8**, **Tailwind CSS v4**, **Supabase**, **Stockfish 18 WASM** et déployé sur **Vercel**.

<p align="center">
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/ci.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/ci.yml/badge.svg" alt="Statut CI" />
  </a>
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/semgrep.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/semgrep.yml/badge.svg" alt="Semgrep SAST" />
  </a>
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/security-scan.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/security-scan.yml/badge.svg" alt="OWASP ZAP" />
  </a>
  <a href="https://github.com/suufiaane13/mon-portfolio/actions/workflows/lighthouse.yml">
    <img src="https://github.com/suufiaane13/mon-portfolio/actions/workflows/lighthouse.yml/badge.svg" alt="Lighthouse CI" />
  </a>
  <a href="https://suufiaane.vercel.app">
    <img src="https://img.shields.io/badge/D%C3%A9mo_Live-Vercel-000000?style=flat&logo=vercel&logoColor=white" alt="Démo Live" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_17-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p align="center">
  <a href="https://suufiaane.vercel.app"><strong>Démo Live</strong></a>
  &nbsp;·&nbsp;
  <a href="#architecture-système">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#fonctionnalités">Fonctionnalités</a>
  &nbsp;·&nbsp;
  <a href="#moteur-déchecs--laboratoire-interactif">Échecs & Stockfish</a>
  &nbsp;·&nbsp;
  <a href="#sécurité--qualité-devsecops">Sécurité & CI</a>
  &nbsp;·&nbsp;
  <a href="#démarrage-rapide">Démarrage rapide</a>
  &nbsp;·&nbsp;
  <a href="#déploiement-vercel-cli">Vercel CLI</a>
</p>

<br />

<img src="./public/og-card.png" alt="Aperçu du Portfolio" width="840" />

</div>

---

## Vue d'ensemble

| Pilier | Implémentation |
| :--- | :--- |
| **Frontend SPA** | React 19, TypeScript 6, Vite 8, Tailwind CSS v4, Framer Motion, thème sombre/clair sans flash (`theme-init.js`) |
| **Backend & CMS** | Supabase PostgreSQL 17, politiques RLS strictes, buckets Storage, 6 Edge Functions Deno durcies |
| **Labo Interactif** | Échecs contre **Stockfish 18 WASM** (4 bots + répertoire PGN personnel + analyse post-partie), Memory, Guide vocal |
| **DevSecOps & QA** | 38 tests Vitest + LCOV, 25+ tests Playwright E2E + axe-core WCAG AA, Semgrep SAST, Gitleaks, pgTAP, SonarCloud, OWASP ZAP, Sentry |

---

## Architecture système

L'application associe un site public ultra-rapide et bilingue à un **CMS d'administration** (`/admin`) piloté par **Supabase**. En cas d'indisponibilité réseau, un snapshot statique typé (`src/data/` + `src/i18n/`) garantit la continuité d'affichage.

```mermaid
flowchart TB
  subgraph Client["SPA Publique · Vercel Edge Network"]
    Accueil["Sections Portfolio (FR / EN)"]
    Echecs["Échecs · Stockfish 18 WASM"]
    Memory["Jeu de Mémoire"]
    Guide["Guide Vocal (WAV + Web Speech)"]
  end

  subgraph Admin["CMS Admin Protégé (/admin)"]
    CMS["Éditeur de contenu (Projets, Compétences, CV)"]
    Messages["Boîte de réception & Newsletter"]
    Stats["Analytiques & Classements"]
    StudioTTS["Studio Audio TTS (Guide)"]
  end

  subgraph Supabase["Supabase Cloud (eu-west-1)"]
    Auth["Supabase Auth · role = admin"]
    DB[("PostgreSQL 17 + RLS + pgTAP")]
    Storage["Buckets Storage (portfolio · guide-audio)"]
    Edge["6 Edge Functions Deno durcies"]
  end

  subgraph Services["Intégrations & Observabilité"]
    Resend["Resend · Emails transactionnels"]
    Gemini["Google Gemini TTS"]
    Sentry["Sentry EU · Erreurs & Traces"]
  end

  Accueil --> DB
  Guide --> Storage
  Echecs --> Edge
  Memory --> Edge
  Accueil --> Edge

  Admin --> Auth
  CMS --> DB
  CMS --> Storage
  Messages --> DB
  Stats --> DB
  StudioTTS --> Edge

  Edge --> DB
  Edge --> Resend
  Edge --> Gemini
  Edge --> Storage
  Client -.-> Sentry
```

---

## Fonctionnalités

### Site public
| Module | Détails |
| :--- | :--- |
| **Bilingue FR / EN** | Changement de langue instantané synchronisant l'interface et les vues PostgreSQL (`v_*_i18n`) |
| **Thème sombre / clair** | Initialisé de façon synchrone avant le rendu React via `public/theme-init.js` (zéro FOUC) |
| **Projets filtrables** | Filtrage par technologies, modale accessible avec piège de focus (`useFocusTrap`), liens démo & GitHub |
| **Contact & Newsletter** | Validation Zod + React Hook Form, honeypot anti-spam, rate-limit IP côté serveur, emails HTML Resend |
| **Guide vocal interactif** | Assistant structuré 100 % côté client (0 coût LLM à l'exécution) avec pistes WAV pré-générées et fallback Web Speech |
| **Analytiques** | Suivi d'événements respectueux de la vie privée (`track-event`) avec hachage IP salé + support Plausible |

### Espace d'administration (`/admin`)
| Route | Rôle |
| :--- | :--- |
| `/admin` | Tableau de bord synthétique (messages, parties, abonnés, trafic) |
| `/admin/content/*` | CRUD bilingue FR/EN complet (profil, projets, compétences, expériences, formations, réseaux, uploads Storage) |
| `/admin/messages` | Boîte de réception contact avec statuts lu/archivé et suppression |
| `/admin/analytics` | Journal d'activité, pages populaires et graphiques d'évolution |
| `/admin/scores` | Modération des classements Memory et Échecs |
| `/admin/newsletter` | Gestion des abonnés |
| `/admin/guide` | Éditeur des 24 scripts vocaux et génération audio Gemini TTS à la demande |

---

## Moteur d'échecs & Laboratoire interactif

L'espace `/game/chess` embarque **Stockfish 18 Lite (WebAssembly)** dans un Web Worker dédié pour maintenir une fluidité de 60 FPS en jeu comme en analyse.

- **4 adversaires jouables** : Débutant (~500 Elo), Intermédiaire (~1200 Elo), Expert (~2000 Elo) et **Bot Soufiane**, entraîné sur un répertoire d'ouvertures réel généré à partir de parties PGN (`scripts/build-soufiane-book.mjs`).
- **Rythme humain adaptatif** : délai de réflexion naturel (500 à 1950 ms selon la phase de partie, le nombre de coups légaux et la difficulté) pour éviter les coups instantanés robotiques.
- **Expérience plateau soignée** : glisser-déposer synchrone (Pointer Capture), clic-pour-jouer, prémoves, indices tactiques, bandeau d'abandon élégant avec accès direct à la révision, sons et retournement du plateau.
- **Analyse post-partie** : classification de chaque coup (`brillant`, `excellent`, `meilleur`, `bon`, `imprécision`, `erreur`, `gaffe`), détection d'ouverture et enregistrement validé côté serveur.

```mermaid
sequenceDiagram
  autonumber
  actor Joueur
  participant UI as Échiquier / useChessGame
  participant Livre as Répertoire Soufiane
  participant SF as Stockfish 18 WASM (Worker)
  participant API as Edge Function (submit-chess-game)

  Joueur->>UI: Joue un coup (Glisser-déposer ou Clic)
  UI->>UI: Validation chess.js + détection d'ouverture
  alt Bot = Soufiane & position dans le livre
    UI->>Livre: Recherche FEN normalisé (4 champs)
    Livre-->>UI: Coup pondéré (vérifié sans gaffe matérielle)
  else Calcul moteur
    UI->>SF: position fen + go depth / movetime
    SF-->>UI: Meilleur coup + évaluation (centipions / mat)
  end
  UI->>UI: Tempo humain adaptatif (500–1950 ms)
  UI-->>Joueur: Animation du coup + mise à jour barre d'éval
  Note over Joueur,SF: Fin de partie (Mat / Nulle / Abandon)
  UI->>SF: Analyse post-partie coup par coup
  Joueur->>API: Envoi de la partie (UCI + SAN + métadonnées)
  API-->>Joueur: Validation anti-triche & rang au classement
```

---

## Sécurité & Qualité DevSecOps

La sécurité est verrouillée sur chaque couche : en-têtes Edge Vercel, permissions PostgreSQL, Edge Functions Deno et chaîne CI/CD automatisée.

| Couche | Mesures appliquées |
| :--- | :--- |
| **En-têtes HTTP (`vercel.json`)** | CSP stricte (`wasm-unsafe-eval`, sans script inline), HSTS (`preload`), `X-Frame-Options: DENY`, `COOP`/`CORP: same-origin`, `nosniff` |
| **Base de données (`PostgreSQL 17`)** | RLS sur toutes les tables, `is_admin()` en `SECURITY INVOKER`, privilèges colonnes masquant `ip_hash` à `anon` (**0 alerte Security Advisor** + **16/16 tests pgTAP**) |
| **Edge Functions (Deno)** | CORS strict par liste d'origines (`_shared/cors.ts`), rate-limit par IP hachée SHA-256, honeypots, validation stricte et protection path-traversal sur `guide-tts` |
| **Accessibilité & Observabilité** | Audit **axe-core WCAG 2.1 AA** sur toutes les pages (sombre & clair), **Sentry EU** avec traces et source maps privées |

### Pipeline CI/CD automatisé

```mermaid
flowchart LR
  Push["Push / PR vers main"] --> Qualite["npm audit · ESLint · Knip"]
  Qualite --> Tests["Vitest (38 tests + LCOV)"]
  Tests --> Build["tsc -b & vite build"]
  Build --> E2E["Playwright E2E + axe-core WCAG"]
  Build --> LH["Lighthouse CI"]
  Push --> SAST["Semgrep SAST + Gitleaks"]
  Tests -.->|Si SONAR_TOKEN| Sonar["SonarCloud Quality Gate"]
  Cron1["Hebdo / Manuel"] --> ZAP["OWASP ZAP Baseline (Prod)"]
  Cron2["2× / Semaine"] --> KeepAlive["Ping Supabase Keep-Alive"]
```

---

## Stack technique

<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript_6-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" />
</p>
<p>
  <img src="https://img.shields.io/badge/Supabase-1C1C1C?style=for-the-badge&logo=supabase&logoColor=3ECF8E" alt="Supabase" />
  <img src="https://img.shields.io/badge/PostgreSQL_17-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/Deno_Edge-000000?style=for-the-badge&logo=deno&logoColor=white" alt="Deno" />
  <img src="https://img.shields.io/badge/WebAssembly-654FF0?style=for-the-badge&logo=webassembly&logoColor=white" alt="WebAssembly" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>
<p>
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/Sentry-362D59?style=for-the-badge&logo=sentry&logoColor=white" alt="Sentry" />
  <img src="https://img.shields.io/badge/SonarCloud-F3702A?style=for-the-badge&logo=sonarcloud&logoColor=white" alt="SonarCloud" />
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions" />
</p>

---

## Démarrage rapide

### Prérequis
- **Node.js 22+** & npm
- Un projet **Supabase** (PostgreSQL, Auth, Storage, Edge Functions)
- *(Optionnel)* Compte **Resend** (emails contact) et clé **Google AI Studio** (génération audio TTS)

### Installation locale

```bash
git clone https://github.com/suufiaane13/mon-portfolio.git
cd mon-portfolio
npm ci
cp .env.example .env
```

Renseignez `.env` avec vos identifiants Supabase :

```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=<votre-cle-publique-supabase>
VITE_SITE_URL=http://localhost:5173
```

Lancer le serveur local et la suite de vérifications :

```bash
npm run dev            # Serveur de développement → http://localhost:5173
npm run test:coverage  # 38 tests unitaires Vitest + rapport LCOV
npm run lint           # Vérification ESLint
npm run knip           # Détection de code ou dépendances inutilisés
npm run build          # Vérification TypeScript + build de production → dist/
npm run test:e2e       # Tests Playwright E2E + accessibilité axe-core WCAG
```

---

## Déploiement (Vercel CLI)

Le projet est préconfiguré pour **Vercel** via [`vercel.json`](vercel.json) (en-têtes de sécurité, CSP, cache long terme et réécriture SPA).

```bash
# 1. Connexion et liaison du projet
npx vercel login
npx vercel link

# 2. Ajouter les variables d'environnement de production
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_ANON_KEY production
npx vercel env add VITE_SITE_URL production
npx vercel env add VITE_SENTRY_DSN production

# 3. Déployer en aperçu ou en production
npm run deploy         # Déploiement Preview
npm run deploy:prod    # Déploiement Production
```

---

## Configuration avancée

<details>
<summary><strong>Variables d'environnement & Secrets Supabase</strong></summary>

<br />

| Variable | Portée | Description |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Client / Vercel | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Client / Vercel | Clé publique (protégée par RLS) |
| `VITE_SITE_URL` | Client / Vercel | URL canonique (SEO, Open Graph, emails) |
| `VITE_SENTRY_DSN` | Client / Vercel | DSN Sentry pour le suivi d'erreurs & performances |
| `VITE_PLAUSIBLE_DOMAIN` | Client (optionnel) | Domaine Plausible Analytics |
| `RESEND_API_KEY` | Secret Supabase | Clé API Resend pour les emails de contact |
| `CONTACT_TO_EMAIL` / `CONTACT_FROM_EMAIL` | Secret Supabase | Adresse de réception et expéditeur vérifié |
| `IP_HASH_SALT` | Secret Supabase | Sel aléatoire pour le hachage IP du rate-limit |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Secret Supabase | Clé Gemini TTS pour `/guide-tts` (admin uniquement) |

Référence complète : [`.env.example`](.env.example)

</details>

<details>
<summary><strong>Supabase : Migrations, Edge Functions, pgTAP & Admin</strong></summary>

<br />

1. **Appliquer les migrations** :
   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   ```
2. **Déployer les 6 Edge Functions** :
   ```bash
   supabase functions deploy contact
   supabase functions deploy subscribe-newsletter
   supabase functions deploy submit-score
   supabase functions deploy submit-chess-game
   supabase functions deploy track-event
   supabase functions deploy guide-tts
   ```
3. **Attribuer le rôle administrateur** (après création du compte dans Supabase Auth et désactivation des inscriptions publiques) :
   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb
   where email = 'vous@exemple.com';
   ```
4. **Tests RLS pgTAP** : suite complète dans [`supabase/tests/rls_security.test.sql`](supabase/tests/rls_security.test.sql).
5. **Maintien actif (plan gratuit)** : ajoutez `SUPABASE_URL` et `SUPABASE_ANON_KEY` dans *GitHub → Settings → Secrets → Actions* pour le workflow [`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml).

</details>

<details>
<summary><strong>Liste complète des scripts npm</strong></summary>

<br />

| Commande | Utilité |
| :--- | :--- |
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Vérification TypeScript (`tsc -b`) + build de production |
| `npm run preview` | Prévisualisation locale de `dist/` |
| `npm run deploy` / `npm run deploy:prod` | Déploiement Preview / Production via **Vercel CLI** |
| `npm run lint` | Analyse ESLint |
| `npm run knip` | Détection de fichiers, exports et paquets inutilisés |
| `npm test` / `npm run test:coverage` | Tests unitaires Vitest (+ couverture LCOV pour SonarCloud) |
| `npm run test:e2e` | Tests Playwright E2E + accessibilité axe-core WCAG |
| `npm run audit:security` | Audit des vulnérabilités npm (high / critical) |
| `npm run chess:book` | Reconstruire le livre d'ouvertures Soufiane depuis le PGN |
| `npm run guide:audio` | Générer les fichiers audio du guide vocal |
| `npm run cms:seed:sql` | Regénérer le seed SQL idempotent depuis le snapshot CMS |
| `npm run og:generate` | Regénérer la carte sociale `public/og-card.png` |

</details>

---

## Arborescence du projet

```text
mon-portfolio/
├── .github/workflows/       # CI, Semgrep SAST, SonarCloud, Lighthouse, OWASP ZAP, Keep-Alive
├── .zap/                    # Règles OWASP ZAP Baseline
├── e2e/                     # Suites Playwright E2E & accessibilité axe-core WCAG
├── public/                  # Assets statiques, Stockfish 18 WASM, polices, WAV, theme-init.js
├── scripts/                 # Générateurs (livre PGN, audio TTS, carte OG, vérif sécurité)
├── src/
│   ├── components/
│   │   ├── admin/           # Interface CMS & modération
│   │   ├── chat/            # Widget Guide vocal
│   │   ├── chess/           # Échiquier, UI Stockfish, analyse des coups & bandeau abandon
│   │   ├── layout/          # Navigation, pied de page, ErrorBoundary
│   │   ├── sections/        # Accueil, À propos, Compétences, Projets, Contact, Memory
│   │   └── ui/              # Primitives accessibles (Dialog, Sheet, FocusTrap, Toaster)
│   ├── hooks/               # useChessGame, usePortfolioGuide, useTheme, useAuth, useFocusTrap
│   ├── i18n/                # Dictionnaires FR / EN & provider de langue
│   ├── lib/                 # Moteur d'échecs, règles, qualité des coups, Sentry, safeStorage
│   ├── pages/               # Accueil, Jeux, Authentification, Pages Admin
│   └── services/            # Client Supabase, CRUD CMS, contact, newsletter, analytics, jeux
├── supabase/
│   ├── functions/           # 6 Edge Functions Deno durcies + _shared/cors.ts
│   ├── migrations/          # Schéma PostgreSQL, RLS, durcissement sécurité, seeds
│   ├── seed/                # Snapshot JSON du CMS
│   └── tests/               # Suite de tests SQL pgTAP (RLS & privilèges colonnes)
├── sonar-project.properties # Configuration SonarCloud + couverture LCOV
├── vercel.json              # En-têtes de sécurité, CSP, cache et réécritures SPA Vercel
└── playwright.config.ts     # Configuration navigateur E2E & serveur de prévisualisation
```

---

<div align="center">

### Développé par **Soufiane HAJJI**

<p>
  <a href="https://suufiaane.vercel.app">
    <img src="https://img.shields.io/badge/Portfolio-suufiaane.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Portfolio" />
  </a>
  <a href="https://github.com/suufiaane13">
    <img src="https://img.shields.io/badge/GitHub-@suufiaane13-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
  </a>
  <a href="mailto:hjisfn@gmail.com">
    <img src="https://img.shields.io/badge/Email-hjisfn@gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" />
  </a>
</p>

<sub>Projet privé · Tous droits réservés — Soufiane HAJJI</sub>

</div>
