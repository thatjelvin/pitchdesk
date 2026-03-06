# PitchDesk

> **AI-powered cold email personalisation platform** — research prospects at scale, craft hyper-relevant outreach, and track every send from a single dashboard.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Clone the repository](#1-clone-the-repository)
  - [2. Start infrastructure services](#2-start-infrastructure-services)
  - [3. Configure environment variables](#3-configure-environment-variables)
  - [4. Set up the database](#4-set-up-the-database)
  - [5. Run the development server](#5-run-the-development-server)
- [Scripts](#scripts)
- [Environment Variables](#environment-variables)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

PitchDesk (internally **Outpitch**) is a full-stack SaaS application that helps sales teams and solopreneurs send personalised cold emails that actually get replies. It combines:

- **AI-driven prospect research** — automatically enriches lead profiles using LinkedIn data (Proxycurl), job listings (JSearch / RapidAPI), and web scraping (ScrapingBee).
- **LLM-powered copywriting** — generates hyper-personalised email copy via OpenRouter or Groq, grounded in real prospect context.
- **Deliverability tooling** — dispatches campaigns through SendGrid with built-in queue management (BullMQ + Redis) for rate-limiting and retry logic.
- **Analytics dashboard** — tracks opens, clicks, and replies in real time.
- **Billing** — subscription management powered by Paddle.

---

## Features

| Area | Details |
|---|---|
| 🔐 Authentication | Google OAuth + credential login via NextAuth.js |
| 🤖 AI Research | Auto-enrich prospects with LinkedIn, job board, and web data |
| ✉️ Email Generation | LLM-crafted, personalised subject lines and body copy |
| 📬 Campaign Management | Schedule, queue, and send bulk campaigns |
| 📊 Analytics | Real-time open / click / reply tracking |
| 💳 Billing | Paddle-powered subscription tiers |
| 🐞 Observability | Sentry error tracking + New Relic APM |
| 🧪 Testing | Unit tests (Vitest) + E2E tests (Playwright) |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 14](https://nextjs.org/) (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS + Radix UI |
| Database | MongoDB 7 (via Prisma) |
| Queue / Cache | Redis 7 + BullMQ |
| Auth | NextAuth.js v4 |
| Email | SendGrid |
| Payments | Paddle |
| AI | OpenRouter / Groq |
| Monitoring | Sentry + New Relic |
| Testing | Vitest + Playwright |
| Containerisation | Docker + Docker Compose |

---

## Project Structure

```
pitchdesk/
├── src/                   # Application source code
│   └── ...                # Next.js app, components, lib, etc.
├── prisma/                # Prisma schema & seed scripts
├── docker/                # Docker init scripts
├── docker-compose.yml     # Local infrastructure (MongoDB + Redis)
├── .env.example           # Environment variable template
├── next.config.js
├── tailwind.config.js
└── tsconfig.json
```

---

## Prerequisites

- **Node.js** ≥ 18
- **pnpm** / **npm** / **yarn**
- **Docker & Docker Compose** (for local MongoDB and Redis)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/thatjelvin/pitchdesk.git
cd pitchdesk
npm install   # or pnpm install / yarn install
```

### 2. Start infrastructure services

Spin up MongoDB and Redis locally with Docker Compose:

```bash
docker compose up -d
```

This starts:
- **MongoDB 7** on `localhost:27017`
- **Redis 7** on `localhost:6379`

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in the required values (see [Environment Variables](#environment-variables) below).

### 4. Set up the database

Generate the Prisma client and push the schema to MongoDB:

```bash
npm run db:generate
npm run db:push
# (optional) seed demo data
npm run db:seed
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Generate Prisma client & build for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript compiler checks |
| `npm run test` | Run unit tests with Vitest |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run db:push` | Push Prisma schema to the database |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:seed` | Seed the database with sample data |

---

## Environment Variables

Copy `.env.example` to `.env.local` and populate the following:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | MongoDB connection string |
| `REDIS_URL` | ✅ | Redis connection URL |
| `NEXTAUTH_URL` | ✅ | Public app URL (e.g. `http://localhost:3000`) |
| `NEXTAUTH_SECRET` | ✅ | Random secret (≥ 32 chars) |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth client secret |
| `OPENROUTER_API_KEY` | ⚙️ | OpenRouter key — falls back to mock mode if empty |
| `GROQ_API_KEY` | ⚙️ | Groq key — falls back to mock mode if empty |
| `PROXYCURL_API_KEY` | ⚙️ | LinkedIn enrichment — mock mode if empty |
| `SCRAPINGBEE_API_KEY` | ⚙️ | Web scraping — mock mode if empty |
| `RAPIDAPI_KEY` | ⚙️ | JSearch job data — mock mode if empty |
| `SENDGRID_API_KEY` | ⚙️ | Email sending — mock mode if empty |
| `SENDGRID_FROM_EMAIL` | ⚙️ | Sender address |
| `PADDLE_API_KEY` | ⚙️ | Paddle billing |
| `PADDLE_WEBHOOK_SECRET` | ⚙️ | Paddle webhook validation |
| `PADDLE_CLIENT_TOKEN` | ⚙️ | Paddle frontend token |
| `PADDLE_ENVIRONMENT` | ⚙️ | `sandbox` or `production` |
| `SENTRY_DSN` | ➖ | Sentry error reporting |
| `NEW_RELIC_LICENSE_KEY` | ➖ | New Relic APM |
| `APP_URL` | ✅ | Canonical app URL |

> ⚙️ = optional in development (app falls back to mock mode)  
> ➖ = fully optional

---

## Testing

**Unit tests** (Vitest + React Testing Library):

```bash
npm run test
```

**End-to-end tests** (Playwright):

```bash
# Make sure the dev server is running first
npm run dev

# In a separate terminal:
npm run test:e2e
```

---

## Deployment

1. Set all required environment variables in your hosting platform (Vercel, Railway, Render, etc.).
2. Ensure your production MongoDB and Redis instances are reachable.
3. Run the build command:

```bash
npm run build
```

The build step automatically regenerates the Prisma client before compiling Next.js.

> **Tip:** The `docker-compose.yml` is intended for local development only. For production, use a managed database service such as MongoDB Atlas and a managed Redis provider such as Upstash.

---

## Contributing

Contributions are welcome! Please:

1. Fork the repository.
2. Create a feature branch: `git checkout -b feat/your-feature`.
3. Commit your changes following [Conventional Commits](https://www.conventionalcommits.org/).
4. Open a pull request describing what you changed and why.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.