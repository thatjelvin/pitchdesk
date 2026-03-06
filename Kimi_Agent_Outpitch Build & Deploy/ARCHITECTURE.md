# Outpitch - Technical Architecture

**Version:** 1.0  
**Date:** February 2026  
**Status:** Implementation Guide

---

## Table of Contents

1. [System Architecture Overview](#1-system-architecture-overview)
2. [Technology Stack](#2-technology-stack)
3. [Data Flow Diagrams](#3-data-flow-diagrams)
4. [Service Architecture](#4-service-architecture)
5. [Caching Strategy](#5-caching-strategy)
6. [Queue System](#6-queue-system)
7. [Security Architecture](#7-security-architecture)
8. [Scalability Considerations](#8-scalability-considerations)
9. [Disaster Recovery](#9-disaster-recovery)

---

## 1. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │   Browser    │  │   Browser    │  │   Browser    │  │   Browser    │    │
│  │  (Agency)    │  │  (Agency)    │  │  (Agency)    │  │ (Reviewer)   │    │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘    │
└─────────┼─────────────────┼─────────────────┼─────────────────┼────────────┘
          │                 │                 │                 │
          └─────────────────┴─────────┬───────┴─────────────────┘
                                      │
┌─────────────────────────────────────▼──────────────────────────────────────┐
│                           CDN / EDGE LAYER                                   │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    Vercel Edge Network                               │    │
│  │  - Static asset caching                                             │    │
│  │  - API route edge functions                                         │    │
│  │  - DDoS protection                                                  │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────▼──────────────────────────────────────┐
│                         APPLICATION LAYER                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    Next.js 14 Application                            │    │
│  │                                                                      │    │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌────────────┐ │    │
│  │  │   Agency    │  │   Client    │  │   Review    │  │    API     │ │    │
│  │  │  Dashboard  │  │  Workspace  │  │   Portal    │  │   Routes   │ │    │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └────────────┘ │    │
│  │                                                                      │    │
│  │  ┌──────────────────────────────────────────────────────────────┐  │    │
│  │  │                    Service Layer                              │  │    │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │  │    │
│  │  │  │  Email   │ │ Research │ │   AI     │ │ Approval │        │  │    │
│  │  │  │ Service  │ │ Service  │ │ Service  │ │ Service  │        │  │    │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘        │  │    │
│  │  └──────────────────────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          │                           │                           │
┌─────────▼─────────┐    ┌───────────▼────────────┐  ┌───────────▼──────────┐
│   DATA LAYER      │    │      QUEUE LAYER       │  │    EXTERNAL APIs     │
│  ┌─────────────┐  │    │  ┌──────────────────┐  │  │  ┌────────────────┐  │
│  │ PostgreSQL  │  │    │  │      Redis       │  │  │  │    OpenAI      │  │
│  │  (Primary)  │  │    │  │   ┌──────────┐   │  │  │  │   GPT-4        │  │
│  └─────────────┘  │    │  │   │   Bull   │   │  │  │  └────────────────┘  │
│  ┌─────────────┐  │    │  │   │  Queue   │   │  │  │  ┌────────────────┐  │
│  │    Redis    │  │    │  │   └──────────┘   │  │  │  │   Anthropic    │  │
│  │   (Cache)   │  │    │  │  ┌───────────┐   │  │  │  │    Claude      │  │
│  └─────────────┘  │    │  │  │  Workers  │   │  │  │  └────────────────┘  │
│  ┌─────────────┐  │    │  │  └───────────┘   │  │  │  ┌────────────────┐  │
│  │     S3      │  │    │  └──────────────────┘  │  │  │   Proxycurl    │  │
│  │  (Assets)   │  │    └────────────────────────┘  │  │  │   LinkedIn     │  │
│  └─────────────┘  │                                  │  │  └────────────────┘  │
└───────────────────┘                                  │  │  ┌────────────────┐  │
                                                       │  │  │  ScrapingBee   │  │
                                                       │  │  │   Website      │  │
                                                       │  │  └────────────────┘  │
                                                       │  │  ┌────────────────┐  │
                                                       │  │  │    SendGrid    │  │
                                                       │  │  │     Email      │  │
                                                       │  │  └────────────────┘  │
                                                       │  └──────────────────────┘
                                                       └──────────────────────────┘
```

---

## 2. Technology Stack

### 2.1 Frontend

| Technology | Purpose | Version |
|------------|---------|---------|
| Next.js | React framework with App Router | 14.x |
| React | UI library | 18.x |
| TypeScript | Type safety | 5.x |
| Tailwind CSS | Utility-first styling | 3.x |
| shadcn/ui | Component library | Latest |
| Radix UI | Headless UI primitives | Latest |
| React Query | Server state management | 5.x |
| Zustand | Client state management | 4.x |
| React Hook Form | Form handling | 7.x |
| Zod | Schema validation | 3.x |

### 2.2 Backend

| Technology | Purpose | Version |
|------------|---------|---------|
| Next.js API Routes | API endpoints | 14.x |
| NextAuth.js | Authentication | 4.x |
| Prisma | ORM | 5.x |
| tRPC (optional) | Type-safe APIs | 11.x |

### 2.3 Database & Storage

| Technology | Purpose | Provider |
|------------|---------|----------|
| PostgreSQL | Primary database | DigitalOcean |
| Redis | Cache & queue | DigitalOcean |
| S3/Spaces | File storage | DigitalOcean |

### 2.4 AI & External Services

| Service | Purpose | Fallback |
|---------|---------|----------|
| Anthropic Claude | Primary AI model | OpenAI GPT-4 |
| OpenAI GPT-4 | Fallback AI model | None |
| Proxycurl | LinkedIn data | Manual input |
| ScrapingBee | Website scraping | Manual input |
| SendGrid | Transactional email | Postmark |
| Stripe | Billing | - |

### 2.5 Infrastructure

| Service | Purpose | Cost |
|---------|---------|------|
| Vercel | Hosting | Free tier |
| DigitalOcean | Database, cache, storage | $35/mo (credits) |
| Namecheap | Domain | Free (student) |
| New Relic | Monitoring | Free (student) |
| Sentry | Error tracking | Free (student) |
| Doppler | Secrets management | Free (student) |

---

## 3. Data Flow Diagrams

### 3.1 Email Generation Flow

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   User   │────▶│  Input URL   │────▶│   Validate   │────▶│   Check      │
│          │     │  (LinkedIn/  │     │   Input      │     │   Cache      │
│          │     │  Website)    │     │              │     │              │
└──────────┘     └──────────────┘     └──────────────┘     └──────┬───────┘
                                                                   │
                              ┌────────────────────────────────────┘
                              │ Cache Hit
                              ▼
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Return  │◀────│  Generate    │◀────│   Fetch      │◀────│  Research    │
│  Cached  │     │   Emails     │     │   Client     │     │   Services   │
│  Data    │     │   (AI)       │     │   DNA        │     │   (Async)    │
└──────────┘     └──────────────┘     └──────────────┘     └──────────────┘
       │
       │ Cache Miss
       ▼
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Queue   │────▶│   Workers    │────▶│   Store      │────▶│  WebSocket   │
│  Job     │     │   Process    │     │   Results    │     │  Notify      │
│          │     │              │     │              │     │  Client      │
└──────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### 3.2 Approval Workflow Flow

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   AM     │────▶│   Submit     │────▶│   Generate   │────▶│   Send       │
│          │     │   for        │     │   Magic      │     │   Email      │
│          │     │   Approval   │     │   Link       │     │   (SendGrid) │
└──────────┘     └──────────────┘     └──────────────┘     └──────┬───────┘
                                                                   │
                                                                   ▼
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Notify  │◀────│   Update     │◀────│   Reviewer   │◀────│   Click      │
│   AM     │     │   Status     │     │   Actions    │     │   Magic      │
│          │     │              │     │   (Approve/  │     │   Link       │
│          │     │              │     │   Reject)    │     │              │
└──────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### 3.3 Multi-Tenant Data Isolation

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           AGENCY A                                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                      │
│  │ Workspace 1 │  │ Workspace 2 │  │ Workspace 3 │                      │
│  │  (Client A) │  │  (Client B) │  │  (Client C) │                      │
│  │             │  │             │  │             │                      │
│  │ • Prospects │  │ • Prospects │  │ • Prospects │                      │
│  │ • Emails    │  │ • Emails    │  │ • Emails    │                      │
│  │ • Config    │  │ • Config    │  │ • Config    │                      │
│  └─────────────┘  └─────────────┘  └─────────────┘                      │
│                                                                          │
│  RLS Policy: WHERE workspace_id IN (user's workspace_ids)               │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                           AGENCY B                                        │
│  ┌─────────────┐  ┌─────────────┐                                        │
│  │ Workspace 4 │  │ Workspace 5 │                                        │
│  │  (Client D) │  │  (Client E) │                                        │
│  │             │  │             │                                        │
│  │ • Prospects │  │ • Prospects │                                        │
│  │ • Emails    │  │ • Emails    │                                        │
│  │ • Config    │  │ • Config    │                                        │
│  └─────────────┘  └─────────────┘                                        │
│                                                                          │
│  CANNOT ACCESS Agency A's data - enforced by RLS                        │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Service Architecture

### 4.1 Service Layer Design

```typescript
// services/index.ts
export * from './email/emailGenerationService';
export * from './research/prospectResearchService';
export * from './scoring/personalizationScoringService';
export * from './approval/approvalWorkflowService';
export * from './billing/billingService';

// Dependency Injection Container
export class ServiceContainer {
  private static instance: ServiceContainer;
  
  public readonly emailService: EmailGenerationService;
  public readonly researchService: ProspectResearchService;
  public readonly scoringService: PersonalizationScoringService;
  public readonly approvalService: ApprovalWorkflowService;
  public readonly billingService: BillingService;
  
  private constructor() {
    const aiService = new AIService(openai, anthropic);
    const queueService = new QueueService(redis);
    
    this.researchService = new ProspectResearchService(
      new LinkedInService(),
      new WebsiteService(),
      new JobService(),
      queueService
    );
    
    this.scoringService = new PersonalizationScoringService(openai);
    
    this.emailService = new EmailGenerationService(
      aiService,
      this.researchService,
      this.scoringService
    );
    
    this.approvalService = new ApprovalWorkflowService(
      new SendGridService(),
      prisma,
      queueService
    );
    
    this.billingService = new BillingService(stripe);
  }
  
  static getInstance(): ServiceContainer {
    if (!ServiceContainer.instance) {
      ServiceContainer.instance = new ServiceContainer();
    }
    return ServiceContainer.instance;
  }
}

// Usage in API routes
const services = ServiceContainer.getInstance();
```

### 4.2 API Route Structure

```
/app/api
├── auth/[...nextauth]/route.ts          # NextAuth configuration
├── agencies/
│   ├── route.ts                          # List/create agencies
│   └── [id]/
│       ├── route.ts                      # Get/update/delete agency
│       ├── members/route.ts              # Manage members
│       └── billing/route.ts              # Billing info
├── workspaces/
│   ├── route.ts                          # List/create workspaces
│   └── [id]/
│       ├── route.ts                      # Get/update/delete workspace
│       ├── config/route.ts               # Client DNA config
│       ├── prospects/
│       │   ├── route.ts                  # List prospects
│       │   └── [prospectId]/
│       │       ├── route.ts              # Get prospect
│       │       └── research/route.ts     # Trigger research
│       ├── emails/
│       │   ├── route.ts                  # List emails
│       │   └── [emailId]/
│       │       ├── route.ts              # Get/update email
│       │       ├── generate/route.ts     # Generate new emails
│       │       └── approve/route.ts      # Submit for approval
│       └── campaigns/
│           ├── route.ts                  # List/create campaigns
│           └── [campaignId]/
│               ├── route.ts              # Get/update campaign
│               └── export/route.ts       # Export campaign
├── research/
│   └── route.ts                          # Research endpoint
├── approvals/
│   └── [token]/
│       ├── route.ts                      # Get approval details
│       └── action/route.ts               # Approve/reject
└── webhooks/
    ├── stripe/route.ts                   # Stripe webhooks
    └── sendgrid/route.ts                 # SendGrid webhooks
```

### 4.3 Middleware Stack

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, '1 m'),
});

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  
  // 1. Authentication check for protected routes
  if (request.nextUrl.pathname.startsWith('/api/workspaces') ||
      request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }
  
  // 2. Rate limiting
  const ip = request.ip ?? '127.0.0.1';
  const { success, limit, reset, remaining } = await ratelimit.limit(ip);
  
  if (!success) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': remaining.toString(),
          'X-RateLimit-Reset': reset.toString(),
        }
      }
    );
  }
  
  // 3. Add security headers
  const response = NextResponse.next();
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  return response;
}

export const config = {
  matcher: ['/api/:path*', '/dashboard/:path*', '/workspaces/:path*'],
};
```

---

## 5. Caching Strategy

### 5.1 Cache Layers

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CACHE HIERARCHY                                  │
│                                                                          │
│  L1: In-Memory (React Query)                                            │
│  ├── Client-side state                                                  │
│  ├── Stale-while-revalidate                                             │
│  └── TTL: 5 minutes                                                     │
│                                                                          │
│  L2: Redis (Application Cache)                                          │
│  ├── Prospect research data                                             │
│  ├── AI generation results                                              │
│  └── TTL: 24 hours                                                      │
│                                                                          │
│  L3: CDN (Vercel Edge)                                                  │
│  ├── Static assets                                                      │
│  ├── Public pages                                                       │
│  └── TTL: 1 hour                                                        │
│                                                                          │
│  L4: Database Query Cache                                               │
│  ├── Prisma query results                                               │
│  └── Connection pooling                                                 │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Cache Implementation

```typescript
// lib/cache/redisCache.ts
import { Redis } from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

export class RedisCache {
  async get<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    await redis.setex(key, ttlSeconds, JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    await redis.del(key);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  }
}

// Cache keys pattern
export const cacheKeys = {
  prospect: (url: string) => `prospect:${hash(url)}`,
  email: (id: string) => `email:${id}`,
  workspace: (id: string) => `workspace:${id}`,
  workspaceConfig: (id: string) => `workspace:${id}:config`,
  userWorkspaces: (userId: string) => `user:${userId}:workspaces`,
};

// Usage in services
export class ProspectResearchService {
  constructor(private cache: RedisCache) {}

  async getProspect(url: string): Promise<Prospect | null> {
    // Check cache first
    const cached = await this.cache.get<Prospect>(cacheKeys.prospect(url));
    if (cached) return cached;

    // Fetch fresh data
    const prospect = await this.fetchFromSources(url);
    
    // Cache for 7 days
    await this.cache.set(cacheKeys.prospect(url), prospect, 7 * 24 * 60 * 60);
    
    return prospect;
  }
}
```

### 5.3 Cache Invalidation

```typescript
// lib/cache/invalidation.ts
export class CacheInvalidator {
  constructor(private cache: RedisCache) {}

  async onWorkspaceUpdate(workspaceId: string): Promise<void> {
    // Invalidate workspace cache
    await this.cache.delete(cacheKeys.workspace(workspaceId));
    await this.cache.delete(cacheKeys.workspaceConfig(workspaceId));
    
    // Invalidate all related emails (config changed)
    await this.cache.invalidatePattern(`workspace:${workspaceId}:emails:*`);
  }

  async onProspectResearch(prospectId: string): Promise<void> {
    await this.cache.delete(cacheKeys.prospect(prospectId));
  }

  async onEmailGenerated(emailId: string): Promise<void> {
    await this.cache.delete(cacheKeys.email(emailId));
  }
}
```

---

## 6. Queue System

### 6.1 Queue Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         JOB QUEUE SYSTEM                                 │
│                                                                          │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                  │
│  │   Queue     │    │   Queue     │    │   Queue     │                  │
│  │  (research) │    │  (generate) │    │  (email)    │                  │
│  │             │    │             │    │             │                  │
│  │ • Prospect  │    │ • AI email  │    │ • Approval  │                  │
│  │   research  │    │   generation│    │   reminders │                  │
│  │ • Website   │    │ • Scoring   │    │ • Batch     │                  │
│  │   scraping  │    │             │    │   exports   │                  │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                  │
│         │                  │                  │                          │
│         └──────────────────┼──────────────────┘                          │
│                            │                                             │
│                   ┌────────▼────────┐                                    │
│                   │  Redis (Bull)   │                                    │
│                   │                 │                                    │
│                   │ • Job storage   │                                    │
│                   │ • Scheduling    │                                    │
│                   │ • Retries       │                                    │
│                   └────────┬────────┘                                    │
│                            │                                             │
│         ┌──────────────────┼──────────────────┐                         │
│         │                  │                  │                         │
│  ┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐                 │
│  │   Worker    │    │   Worker    │    │   Worker    │                 │
│  │  (research) │    │  (generate) │    │  (email)    │                 │
│  │             │    │             │    │             │                 │
│  │ Concurrent: │    │ Concurrent: │    │ Concurrent: │                 │
│  │ 5 jobs      │    │ 3 jobs      │    │ 10 jobs     │                 │
│  └─────────────┘    └─────────────┘    └─────────────┘                 │
└─────────────────────────────────────────────────────────────────────────┘
```

### 6.2 Queue Implementation

```typescript
// lib/queue/index.ts
import Queue from 'bull';
import { Redis } from 'ioredis';

const redisConnection = new Redis(process.env.REDIS_URL);

// Define queues
export const researchQueue = new Queue('research', {
  redis: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export const generationQueue = new Queue('generation', {
  redis: redisConnection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'fixed',
      delay: 10000,
    },
  },
});

export const emailQueue = new Queue('email', {
  redis: redisConnection,
});

// Job processors
researchQueue.process('research-prospect', 5, async (job) => {
  const { input, workspaceId } = job.data;
  
  await job.progress(10);
  
  // LinkedIn research
  const linkedInData = await linkedInService.fetchProfile(input.linkedinUrl);
  await job.progress(40);
  
  // Website research
  const websiteData = await websiteService.analyze(input.websiteUrl);
  await job.progress(70);
  
  // Job posting research
  const jobData = await jobService.search(input.companyName);
  await job.progress(90);
  
  // Synthesize
  const brief = await researchService.synthesize({
    linkedIn: linkedInData,
    website: websiteData,
    jobs: jobData,
  });
  
  await job.progress(100);
  
  return brief;
});

// Queue events
researchQueue.on('completed', (job, result) => {
  console.log(`Research job ${job.id} completed`);
  // Notify client via WebSocket
  websocketService.notify(job.data.workspaceId, {
    type: 'research_complete',
    jobId: job.id,
    result,
  });
});

researchQueue.on('failed', (job, err) => {
  console.error(`Research job ${job.id} failed:`, err);
  // Notify client
  websocketService.notify(job.data.workspaceId, {
    type: 'research_failed',
    jobId: job.id,
    error: err.message,
  });
});
```

### 6.3 Job Scheduling

```typescript
// lib/queue/scheduler.ts
export class JobScheduler {
  constructor(private queue: Queue) {}

  // Schedule approval reminders
  async scheduleApprovalReminders(approvalId: string): Promise<void> {
    // 24h reminder
    await this.queue.add('approval-reminder', { approvalId }, {
      delay: 24 * 60 * 60 * 1000,
      jobId: `reminder-24h-${approvalId}`,
    });

    // 48h escalation
    await this.queue.add('approval-escalation', { approvalId }, {
      delay: 48 * 60 * 60 * 1000,
      jobId: `escalation-48h-${approvalId}`,
    });

    // 7d expiration
    await this.queue.add('approval-expire', { approvalId }, {
      delay: 7 * 24 * 60 * 60 * 1000,
      jobId: `expire-7d-${approvalId}`,
    });
  }

  // Cancel scheduled jobs
  async cancelApprovalReminders(approvalId: string): Promise<void> {
    await this.queue.removeJobs(`reminder-24h-${approvalId}`);
    await this.queue.removeJobs(`escalation-48h-${approvalId}`);
    await this.queue.removeJobs(`expire-7d-${approvalId}`);
  }

  // Bulk processing
  async scheduleBulkGeneration(
    workspaceId: string,
    prospects: ProspectInput[]
  ): Promise<string> {
    const batchId = generateId();
    
    const jobs = prospects.map((prospect, index) => ({
      name: 'generate-email',
      data: { prospect, workspaceId, batchId, index },
      opts: {
        delay: index * 1000, // Stagger by 1 second
      },
    }));
    
    await this.queue.addBulk(jobs);
    
    return batchId;
  }
}
```

---

## 7. Security Architecture

### 7.1 Authentication Flow

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   User   │────▶│   Google     │────▶│   NextAuth   │────▶│   Create/    │
│          │     │   OAuth      │     │   Callback   │     │   Update     │
│          │     │              │     │              │     │   Session    │
└──────────┘     └──────────────┘     └──────────────┘     └──────┬───────┘
                                                                    │
                                                                    ▼
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Access  │◀────│   Validate   │◀────│   JWT Token  │◀────│   Store      │
│  Granted │     │   Session    │     │   (HttpOnly  │     │   in DB      │
│          │     │              │     │   Cookie)    │     │              │
└──────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### 7.2 Magic Link Authentication (Reviewers)

```typescript
// lib/auth/magicLink.ts
import { createHash, randomBytes } from 'crypto';

export class MagicLinkService {
  generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  async createMagicLink(
    email: string,
    workspaceId: string,
    expiresInHours: number = 168 // 7 days
  ): Promise<string> {
    const token = this.generateToken();
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

    await prisma.magicLink.create({
      data: {
        token: createHash('sha256').update(token).digest('hex'),
        email,
        workspaceId,
        expiresAt,
      },
    });

    return `${process.env.NEXTAUTH_URL}/review/${token}`;
  }

  async validateToken(token: string): Promise<MagicLink | null> {
    const hashedToken = createHash('sha256').update(token).digest('hex');
    
    const magicLink = await prisma.magicLink.findUnique({
      where: { token: hashedToken },
      include: { workspace: true },
    });

    if (!magicLink || magicLink.expiresAt < new Date()) {
      return null;
    }

    if (magicLink.usedAt) {
      return null;
    }

    // Mark as used
    await prisma.magicLink.update({
      where: { id: magicLink.id },
      data: { usedAt: new Date() },
    });

    return magicLink;
  }
}
```

### 7.3 Data Encryption

```typescript
// lib/encryption.ts
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

export class EncryptionService {
  private algorithm = 'aes-256-gcm';

  async encrypt(text: string, password: string): Promise<string> {
    const key = (await scryptAsync(password, 'salt', 32)) as Buffer;
    const iv = randomBytes(16);
    const cipher = createCipheriv(this.algorithm, key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  async decrypt(encryptedData: string, password: string): Promise<string> {
    const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
    
    const key = (await scryptAsync(password, 'salt', 32)) as Buffer;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = createDecipheriv(this.algorithm, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
```

---

## 8. Scalability Considerations

### 8.1 Horizontal Scaling

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         LOAD BALANCER                                    │
│                         (Vercel Edge)                                    │
└─────────────────────────┬───────────────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
┌─────────▼────┐  ┌───────▼──────┐  ┌────▼─────────┐
│  Next.js     │  │  Next.js     │  │  Next.js     │
│  Instance 1  │  │  Instance 2  │  │  Instance 3  │
│              │  │              │  │              │
│  (Stateless) │  │  (Stateless) │  │  (Stateless) │
└──────┬───────┘  └───────┬──────┘  └──────┬───────┘
       │                  │                │
       └──────────────────┼────────────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
┌─────────▼────┐  ┌───────▼──────┐  ┌────▼─────────┐
│  PostgreSQL  │  │    Redis     │  │     S3       │
│  (Primary)   │  │   (Cache)    │  │  (Storage)   │
└──────────────┘  └──────────────┘  └──────────────┘
```

### 8.2 Database Scaling Strategy

```typescript
// Read replicas for scaling
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// For read-heavy operations, use replica
const readPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_REPLICA_URL,
    },
  },
});

// Write operations go to primary
export async function createWorkspace(data: WorkspaceInput) {
  return prisma.workspace.create({ data });
}

// Read operations can use replica
export async function getWorkspaces(agencyId: string) {
  return readPrisma.workspace.findMany({
    where: { agencyId },
  });
}
```

### 8.3 Connection Pooling

```typescript
// lib/prisma.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
  // Connection pooling
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// PgBouncer configuration for serverless
// In connection string: ?pgbouncer=true&connection_limit=10
```

---

## 9. Disaster Recovery

### 9.1 Backup Strategy

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         BACKUP STRATEGY                                  │
│                                                                          │
│  Database (PostgreSQL)                                                  │
│  ├── Automated daily backups (DigitalOcean managed)                     │
│  ├── Point-in-time recovery (7 days)                                    │
│  └── Manual snapshots before major changes                              │
│                                                                          │
│  Redis Cache                                                            │
│  ├── No backup needed (rebuildable from source)                         │
│  └── AOF persistence enabled                                            │
│                                                                          │
│  File Storage (S3)                                                      │
│  ├── Versioning enabled                                                 │
│  ├── Cross-region replication                                           │
│  └── Lifecycle policies for old versions                                │
│                                                                          │
│  Configuration                                                          │
│  ├── Infrastructure as Code (Terraform)                                 │
│  ├── Environment variables in Doppler                                   │
│  └── Database migrations versioned                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

### 9.2 Recovery Procedures

```typescript
// scripts/disaster-recovery.ts
export class DisasterRecovery {
  async restoreDatabase(backupId: string): Promise<void> {
    // 1. Create new database from backup
    // 2. Verify data integrity
    // 3. Update connection strings
    // 4. Switch traffic
  }

  async failoverToReplica(): Promise<void> {
    // 1. Promote read replica to primary
    // 2. Update DNS/connection strings
    // 3. Notify team
  }

  async rebuildCache(): Promise<void> {
    // 1. Clear corrupted cache
    // 2. Rebuild from database
    // 3. Warm critical paths
  }
}
```

---

**Document Version:** 1.0  
**Last Updated:** February 2026
