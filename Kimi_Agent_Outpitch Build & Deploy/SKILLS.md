# Outpitch - AI Agent Building Instructions

**Project:** Outpitch - Cold Email Personalization Platform  
**Type:** Full-Stack Web Application  
**Stack:** Next.js 14, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Redis  
**AI Models:** OpenAI GPT-4, Anthropic Claude  

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture Principles](#2-architecture-principles)
3. [Directory Structure](#3-directory-structure)
4. [Tech Stack Requirements](#4-tech-stack-requirements)
5. [Feature Implementation Guide](#5-feature-implementation-guide)
6. [AI Integration Patterns](#6-ai-integration-patterns)
7. [Security Requirements](#7-security-requirements)
8. [Performance Guidelines](#8-performance-guidelines)
9. [Testing Strategy](#9-testing-strategy)
10. [Deployment Checklist](#10-deployment-checklist)

---

## 1. Project Overview

Outpitch is a **multi-tenant SaaS platform** for sales agencies to generate personalized cold emails. The platform:

- Supports multiple agencies, each with multiple client workspaces
- Researches prospects across LinkedIn, company websites, and job postings
- Generates AI-powered personalized emails filtered through client brand voice
- Provides approval workflows and campaign tracking
- Offers white-label capabilities for agencies

### Core Workflows

1. **Agency Onboarding** → Create account → Invite team → Set up billing
2. **Workspace Setup** → Configure Client DNA (tone, ICP, examples)
3. **Prospect Research** → Input LinkedIn/website → Auto-research → Generate signals
4. **Email Generation** → AI generates 3 angle variants → Score & review
5. **Approval Workflow** → Submit → Client review → Approve/Reject
6. **Campaign Export** → Export to CSV → Push to sending platform

---

## 2. Architecture Principles

### 2.1 Multi-Tenancy

**CRITICAL:** Every database query MUST include workspace filtering.

```typescript
// CORRECT: Always filter by workspace
const emails = await prisma.email.findMany({
  where: {
    workspaceId: session.user.workspaceId, // NEVER omit this
  },
});

// INCORRECT: Never query without workspace filter
const emails = await prisma.email.findMany(); // SECURITY RISK
```

### 2.2 Row-Level Security (RLS)

Enable RLS on all tables with workspace isolation:

```sql
-- Enable RLS on all tables
ALTER TABLE emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- Create policy for workspace isolation
CREATE POLICY workspace_isolation ON emails
  FOR ALL
  USING (workspace_id = current_setting('app.current_workspace_id')::UUID);
```

### 2.3 API Route Structure

```
/app
  /api
    /auth/[...nextauth]        # Authentication
    /agencies                   # Agency management
    /workspaces                 # Workspace CRUD
    /workspaces/[id]
      /config                   # Client DNA
      /prospects                # Prospect research
      /emails                   # Email generation
      /campaigns                # Campaign management
      /approvals                # Approval workflow
```

### 2.4 Service Layer Pattern

```typescript
// services/emailGeneration.ts
export class EmailGenerationService {
  constructor(
    private aiService: AIService,
    private researchService: ResearchService,
    private scoringService: ScoringService
  ) {}

  async generateEmails(
    prospectId: string,
    workspaceId: string,
    options: GenerationOptions
  ): Promise<GeneratedEmail[]> {
    // 1. Fetch prospect data
    // 2. Fetch workspace config
    // 3. Generate with AI
    // 4. Score outputs
    // 5. Save to database
    // 6. Return results
  }
}
```

---

## 3. Directory Structure

```
outpitch/
├── app/                          # Next.js 14 App Router
│   ├── (auth)/                   # Auth group (no layout)
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/              # Dashboard group (with layout)
│   │   ├── layout.tsx            # Dashboard shell
│   │   ├── page.tsx              # Agency dashboard
│   │   ├── workspaces/
│   │   │   ├── page.tsx          # Workspace list
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx      # Workspace home
│   │   │   │   ├── config/
│   │   │   │   ├── prospects/
│   │   │   │   ├── emails/
│   │   │   │   └── campaigns/
│   │   ├── api/                  # API routes
│   │   │   ├── agencies/
│   │   │   ├── workspaces/
│   │   │   ├── prospects/
│   │   │   ├── emails/
│   │   │   └── webhooks/
│   │   └── settings/
│   ├── (review)/                 # White-label review portal
│   │   ├── review/[token]/
│   │   └── layout.tsx
│   ├── layout.tsx                # Root layout
│   └── globals.css
├── components/                   # React components
│   ├── ui/                       # shadcn/ui components
│   ├── forms/                    # Form components
│   ├── email/                    # Email-related components
│   ├── research/                 # Research components
│   ├── workspace/                # Workspace components
│   └── layout/                   # Layout components
├── lib/                          # Utilities & configs
│   ├── prisma.ts                 # Prisma client
│   ├── auth.ts                   # NextAuth config
│   ├── ai/                       # AI integrations
│   │   ├── openai.ts
│   │   ├── anthropic.ts
│   │   └── prompts/
│   ├── research/                 # Research services
│   │   ├── linkedin.ts
│   │   ├── website.ts
│   │   └── jobs.ts
│   ├── email/                    # Email service
│   ├── queue/                    # Bull/Redis queue
│   └── utils.ts
├── hooks/                        # Custom React hooks
├── types/                        # TypeScript types
├── prisma/
│   └── schema.prisma             # Database schema
├── public/                       # Static assets
└── scripts/                      # Utility scripts
```

---

## 4. Tech Stack Requirements

### 4.1 Core Dependencies

```json
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "typescript": "^5.0.0",
    "@prisma/client": "^5.0.0",
    "next-auth": "^4.24.0",
    "@auth/prisma-adapter": "^1.0.0",
    "tailwindcss": "^3.3.0",
    "@radix-ui/react-*": "latest",
    "class-variance-authority": "latest",
    "clsx": "latest",
    "tailwind-merge": "latest",
    "zod": "^3.22.0",
    "react-hook-form": "^7.47.0",
    "@hookform/resolvers": "^3.3.0",
    "bull": "^4.11.0",
    "ioredis": "^5.3.0",
    "openai": "^4.0.0",
    "@anthropic-ai/sdk": "^0.24.0",
    "@sendgrid/mail": "^7.7.0",
    "stripe": "^14.0.0",
    "@sentry/nextjs": "^7.0.0",
    "newrelic": "^11.0.0"
  }
}
```

### 4.2 Database Requirements

- **PostgreSQL 15+** with pgvector extension (for embeddings)
- **Redis 7+** for caching and job queues
- **Prisma ORM** for type-safe database access

### 4.3 External APIs

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| OpenAI GPT-4 | Email generation | Pay-as-you-go |
| Anthropic Claude | Email generation (primary) | Pay-as-you-go |
| Proxycurl | LinkedIn data | ~$0.01/profile |
| ScrapingBee | Website scraping | 1000 calls trial |
| SendGrid | Transactional email | 100/day |
| Stripe | Billing | 2.9% + $0.30 |

---

## 5. Feature Implementation Guide

### 5.1 Authentication & Authorization

**Use NextAuth.js with Prisma adapter:**

```typescript
// lib/auth.ts
import { NextAuthOptions } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import GoogleProvider from 'next-auth/providers/google';
import { prisma } from './prisma';

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      session.user.id = user.id;
      session.user.agencyId = user.agencyId;
      session.user.role = user.role;
      return session;
    },
  },
};
```

**Role-Based Access Control:**

```typescript
// types/auth.ts
export enum UserRole {
  AGENCY_ADMIN = 'AGENCY_ADMIN',
  ACCOUNT_MANAGER = 'ACCOUNT_MANAGER',
  VIEWER = 'VIEWER',
  CLIENT_REVIEWER = 'CLIENT_REVIEWER',
}

// middleware.ts
export function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  
  // Check role permissions
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (token?.role !== UserRole.AGENCY_ADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  }
}
```

### 5.2 Workspace Management

**Workspace Creation Flow:**

```typescript
// app/api/workspaces/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  
  // Validate agency membership
  const agency = await prisma.agency.findFirst({
    where: { id: body.agencyId, members: { some: { userId: session.user.id } } },
  });
  
  if (!agency) {
    return NextResponse.json({ error: 'Not a member of this agency' }, { status: 403 });
  }

  // Create workspace with default config
  const workspace = await prisma.workspace.create({
    data: {
      name: body.name,
      agencyId: body.agencyId,
      clientName: body.clientName,
      branding: {
        logo: body.logo,
        primaryColor: body.primaryColor,
        secondaryColor: body.secondaryColor,
      },
      config: {
        create: {
          // Default empty config
          toneVoice: '',
          valueProp: {},
          icp: {},
          exampleEmails: [],
        },
      },
    },
  });

  return NextResponse.json(workspace);
}
```

### 5.3 Client DNA Configuration

**Configuration Schema:**

```typescript
// types/workspace.ts
export interface ClientDNA {
  toneVoice: {
    description: string;      // Min 100 chars
    baseStyle: 'professional' | 'casual' | 'aggressive' | 'consultative';
  };
  valueProp: {
    primaryOffer: string;
    painPointSolved: string;
    differentiator: string;
    socialProof: string;
  };
  icp: {
    industries: string[];
    companySizes: string[];
    roleTitles: string[];
    keyChallenges: string[];
    buyingTriggers: string[];
  };
  exampleEmails: string[];    // Min 5 required
  guardrails: {
    prohibitedTopics: string[];
    competitorRestrictions: string[];
  };
  preferences: {
    length: 'short' | 'medium' | 'long';
    ctaType: 'book_meeting' | 'reply_info' | 'download_resource';
    closingStyle: string;
  };
}

// Completeness Score Calculation
export function calculateCompletenessScore(config: ClientDNA): number {
  let score = 0;
  
  // Tone voice (20 points)
  if (config.toneVoice.description.length >= 100) score += 10;
  if (config.toneVoice.baseStyle) score += 10;
  
  // Value prop (20 points)
  if (config.valueProp.primaryOffer) score += 5;
  if (config.valueProp.painPointSolved) score += 5;
  if (config.valueProp.differentiator) score += 5;
  if (config.valueProp.socialProof) score += 5;
  
  // ICP (20 points)
  if (config.icp.industries.length > 0) score += 5;
  if (config.icp.roleTitles.length > 0) score += 5;
  if (config.icp.keyChallenges.length > 0) score += 5;
  if (config.icp.buyingTriggers.length > 0) score += 5;
  
  // Example emails (30 points)
  score += Math.min(config.exampleEmails.length * 6, 30);
  
  // Guardrails (10 points)
  if (config.guardrails.prohibitedTopics.length > 0) score += 5;
  if (config.guardrails.competitorRestrictions.length > 0) score += 5;
  
  return score;
}
```

### 5.4 Prospect Research Engine

**Research Pipeline:**

```typescript
// services/research/prospectResearch.ts
export class ProspectResearchService {
  constructor(
    private linkedInService: LinkedInService,
    private websiteService: WebsiteService,
    private jobService: JobService,
    private queue: Queue
  ) {}

  async researchProspect(
    input: ResearchInput,
    workspaceId: string
  ): Promise<ProspectBrief> {
    // Create job for async processing
    const job = await this.queue.add('research-prospect', {
      input,
      workspaceId,
    });

    return { jobId: job.id, status: 'processing' };
  }

  async executeResearch(input: ResearchInput): Promise<ProspectBrief> {
    const [linkedInData, websiteData, jobData] = await Promise.allSettled([
      input.linkedinUrl ? this.linkedInService.fetchProfile(input.linkedinUrl) : null,
      input.websiteUrl ? this.websiteService.analyze(input.websiteUrl) : null,
      input.companyName ? this.jobService.search(input.companyName) : null,
    ]);

    // Synthesize signals
    const signals = this.synthesizeSignals({
      linkedIn: linkedInData.status === 'fulfilled' ? linkedInData.value : null,
      website: websiteData.status === 'fulfilled' ? websiteData.value : null,
      jobs: jobData.status === 'fulfilled' ? jobData.value : null,
    });

    return {
      prospect: {
        name: linkedInData.value?.name,
        title: linkedInData.value?.title,
        company: linkedInData.value?.company,
      },
      signals,
      dataSources: {
        linkedIn: linkedInData.status === 'fulfilled',
        website: websiteData.status === 'fulfilled',
        jobs: jobData.status === 'fulfilled',
      },
      researchedAt: new Date(),
    };
  }

  private synthesSignals(data: ResearchData): Signal[] {
    const signals: Signal[] = [];

    // Growth Mode Signal
    if (data.jobs?.salesHires > 5) {
      signals.push({
        type: 'growth_mode',
        description: `Hiring ${data.jobs.salesHires} sales roles in last 60 days`,
        confidence: 0.9,
        source: 'job_postings',
      });
    }

    // Leadership Change Signal
    if (data.linkedIn?.tenureMonths < 3) {
      signals.push({
        type: 'leadership_change',
        description: `Started new role ${data.linkedIn.tenureMonths} months ago`,
        confidence: 0.95,
        source: 'linkedin',
      });
    }

    // Funding Signal
    if (data.website?.fundingAnnouncement) {
      signals.push({
        type: 'funding_event',
        description: data.website.fundingAnnouncement,
        confidence: 0.8,
        source: 'website',
      });
    }

    // Pain Indicator Signal
    if (data.jobs?.firstSalesHire) {
      signals.push({
        type: 'pain_indicator',
        description: 'Hiring first sales role - likely no outbound system',
        confidence: 0.85,
        source: 'job_postings',
      });
    }

    return signals.sort((a, b) => b.confidence - a.confidence);
  }
}
```

### 5.5 AI Email Generation

**Generation Pipeline:**

```typescript
// services/ai/emailGeneration.ts
export class EmailGenerationService {
  constructor(
    private anthropic: Anthropic,
    private openai: OpenAI,
    private scoringService: ScoringService
  ) {}

  async generateEmails(
    prospectBrief: ProspectBrief,
    workspaceConfig: ClientDNA,
    options: GenerationOptions
  ): Promise<GeneratedEmail[]> {
    // Build system prompt from Client DNA
    const systemPrompt = this.buildSystemPrompt(workspaceConfig);

    // Prioritize signals by relevance to ICP
    const prioritizedSignals = this.prioritizeSignals(
      prospectBrief.signals,
      workspaceConfig.icp
    );

    // Generate 3 angle variants
    const angles = this.selectAngles(prioritizedSignals, 3);

    const emails = await Promise.all(
      angles.map(async (angle) => {
        const prompt = this.buildGenerationPrompt(
          prospectBrief,
          angle,
          workspaceConfig,
          options
        );

        // Try Claude first, fallback to GPT-4
        let content: string;
        try {
          content = await this.generateWithClaude(systemPrompt, prompt);
        } catch (error) {
          content = await this.generateWithGPT4(systemPrompt, prompt);
        }

        // Validate output
        const validation = this.validateOutput(content, prospectBrief);
        if (!validation.valid) {
          content = await this.regenerateWithFeedback(
            systemPrompt,
            prompt,
            validation.issues
          );
        }

        // Calculate personalization score
        const score = await this.scoringService.calculateScore(
          content,
          prospectBrief,
          workspaceConfig
        );

        return {
          id: generateId(),
          subject: this.extractSubject(content),
          body: this.extractBody(content),
          angle: angle.type,
          score,
          signalMapping: this.mapSignalsToContent(content, prospectBrief.signals),
          generatedAt: new Date(),
        };
      })
    );

    return emails.sort((a, b) => b.score.overall - a.score.overall);
  }

  private buildSystemPrompt(config: ClientDNA): string {
    return `You are an expert sales copywriter writing cold emails on behalf of ${config.clientName}.

TONE OF VOICE:
${config.toneVoice.description}

Base style: ${config.toneVoice.baseStyle}

VALUE PROPOSITION:
- Primary Offer: ${config.valueProp.primaryOffer}
- Pain Point Solved: ${config.valueProp.painPointSolved}
- Differentiator: ${config.valueProp.differentiator}
- Social Proof: ${config.valueProp.socialProof}

TARGET AUDIENCE:
- Industries: ${config.icp.industries.join(', ')}
- Roles: ${config.icp.roleTitles.join(', ')}
- Key Challenges: ${config.icp.keyChallenges.join(', ')}

EXAMPLE EMAILS (for reference):
${config.exampleEmails.slice(0, 3).join('\n\n---\n\n')}

GUARDRAILS - NEVER MENTION:
${config.guardrails.prohibitedTopics.join(', ')}
${config.guardrails.competitorRestrictions.join(', ')}

RULES:
1. Write in the first person as if from the client
2. Reference specific, verifiable details about the prospect
3. Keep emails concise and punchy
4. No generic fluff or buzzwords
5. One clear call-to-action
6. Never make up information not in the prospect brief`;
  }

  private buildGenerationPrompt(
    prospect: ProspectBrief,
    angle: Angle,
    config: ClientDNA,
    options: GenerationOptions
  ): string {
    return `Generate a personalized cold email to ${prospect.prospect.name}, ${prospect.prospect.title} at ${prospect.prospect.company}.

ANGLE: ${angle.name} - ${angle.description}

SIGNALS TO REFERENCE:
${prospect.signals.slice(0, 3).map(s => `- ${s.description} (${s.type})`).join('\n')}

PROSPECT CONTEXT:
${prospect.linkedIn?.recentPost ? `Recent LinkedIn activity: ${prospect.linkedIn.recentPost}` : ''}
${prospect.website?.recentNews ? `Company news: ${prospect.website.recentNews}` : ''}

REQUIREMENTS:
- Length: ${options.length || config.preferences.length}
- CTA: ${options.ctaType || config.preferences.ctaType}
- Reference at least 2 specific signals
- Match the tone of voice from examples

Output format:
Subject: [subject line]

[email body]`;
  }
}
```

### 5.6 Personalization Scoring

```typescript
// services/scoring/personalizationScore.ts
export class PersonalizationScoringService {
  constructor(private openai: OpenAI) {}

  async calculateScore(
    email: string,
    prospect: ProspectBrief,
    config: ClientDNA
  ): Promise<PersonalizationScore> {
    const [signalScore, relevanceScore, toneScore, specificityScore] = await Promise.all([
      this.calculateSignalScore(email, prospect.signals),
      this.calculateRelevanceScore(email, prospect, config),
      this.calculateToneScore(email, config),
      this.calculateSpecificityScore(email),
    ]);

    return {
      overall: signalScore + relevanceScore + toneScore + specificityScore,
      breakdown: {
        signalCount: signalScore,
        relevance: relevanceScore,
        toneMatch: toneScore,
        specificity: specificityScore,
      },
      signalsUsed: this.identifySignalsUsed(email, prospect.signals),
      suggestions: this.generateImprovements(email, {
        signalScore,
        relevanceScore,
        toneScore,
        specificityScore,
      }),
    };
  }

  private calculateSignalScore(email: string, signals: Signal[]): number {
    let count = 0;
    for (const signal of signals) {
      // Check if signal is referenced in email
      const signalKeywords = this.extractKeywords(signal.description);
      if (signalKeywords.some(kw => email.toLowerCase().includes(kw.toLowerCase()))) {
        count++;
      }
    }
    return Math.min(count * 10, 30); // Max 30 points
  }

  private async calculateToneScore(email: string, config: ClientDNA): Promise<number> {
    // Use embeddings to compare to example emails
    const emailEmbedding = await this.getEmbedding(email);
    const exampleEmbeddings = await Promise.all(
      config.exampleEmails.map(e => this.getEmbedding(e))
    );

    // Calculate average similarity
    const similarities = exampleEmbeddings.map(ee =>
      this.cosineSimilarity(emailEmbedding, ee)
    );
    const avgSimilarity = similarities.reduce((a, b) => a + b, 0) / similarities.length;

    return Math.round(avgSimilarity * 20); // Max 20 points
  }

  private calculateSpecificityScore(email: string): number {
    let score = 0;

    // Check for specific details
    const hasNames = /\b[A-Z][a-z]+ [A-Z][a-z]+\b/.test(email);
    const hasNumbers = /\d+/.test(email);
    const hasDates = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.test(email);
    const hasCompanyMentions = /\b(Inc\.|LLC|Ltd|Corp|Company)\b/.test(email);

    if (hasNames) score += 5;
    if (hasNumbers) score += 5;
    if (hasDates) score += 5;
    if (hasCompanyMentions) score += 5;

    return score;
  }

  private async getEmbedding(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });
    return response.data[0].embedding;
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }
}
```

### 5.7 Approval Workflow

```typescript
// services/approval/workflow.ts
export class ApprovalWorkflowService {
  constructor(
    private emailService: EmailService,
    private prisma: PrismaClient
  ) {}

  async submitForApproval(
    emailId: string,
    reviewerEmail: string,
    contextNote?: string
  ): Promise<ApprovalRequest> {
    // Generate magic link token
    const token = generateSecureToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Create approval record
    const approval = await this.prisma.approval.create({
      data: {
        emailId,
        reviewerEmail,
        token,
        expiresAt,
        status: 'pending',
        contextNote,
      },
    });

    // Get email and workspace details
    const email = await this.prisma.email.findUnique({
      where: { id: emailId },
      include: { workspace: true },
    });

    // Send notification email
    await this.emailService.sendApprovalRequest({
      to: reviewerEmail,
      reviewUrl: `${process.env.NEXTAUTH_URL}/review/${token}`,
      email,
      workspace: email.workspace,
      contextNote,
    });

    // Schedule reminders
    await this.scheduleReminders(approval.id);

    return approval;
  }

  async processReview(
    token: string,
    action: 'approve' | 'approve_with_edits' | 'reject',
    data?: { editedContent?: string; reason?: string }
  ): Promise<void> {
    const approval = await this.prisma.approval.findUnique({
      where: { token },
      include: { email: { include: { workspace: true } } },
    });

    if (!approval || approval.expiresAt < new Date()) {
      throw new Error('Invalid or expired token');
    }

    // Update approval status
    await this.prisma.approval.update({
      where: { id: approval.id },
      data: {
        status: action,
        decidedAt: new Date(),
        editedContent: data?.editedContent,
        rejectionReason: data?.reason,
      },
    });

    // Update email status
    const emailStatus = action === 'reject' ? 'rejected' : 'approved';
    await this.prisma.email.update({
      where: { id: approval.emailId },
      data: { status: emailStatus },
    });

    // Notify account manager
    await this.emailService.sendReviewNotification({
      to: approval.requestedBy,
      action,
      email: approval.email,
      reason: data?.reason,
    });

    // Cancel pending reminders
    await this.cancelReminders(approval.id);
  }

  private async scheduleReminders(approvalId: string): Promise<void> {
    // 24h reminder
    await this.queue.add('approval-reminder', { approvalId }, {
      delay: 24 * 60 * 60 * 1000,
    });

    // 48h escalation
    await this.queue.add('approval-escalation', { approvalId }, {
      delay: 48 * 60 * 60 * 1000,
    });
  }
}
```

---

## 6. AI Integration Patterns

### 6.1 Prompt Engineering Guidelines

```typescript
// lib/ai/prompts/emailGeneration.ts
export const emailGenerationPrompts = {
  system: (config: ClientDNA) => `
You are writing cold emails for ${config.clientName}.

TONE: ${config.toneVoice.description}
STYLE: ${config.toneVoice.baseStyle}

VALUE PROP:
- Offer: ${config.valueProp.primaryOffer}
- Pain: ${config.valueProp.painPointSolved}
- Differentiator: ${config.valueProp.differentiator}

EXAMPLES:
${config.exampleEmails.slice(0, 3).join('\n---\n')}

RULES:
1. Be specific, not generic
2. Reference real signals
3. No buzzwords
4. One clear CTA
5. Sound human
`,

  user: (prospect: ProspectBrief, angle: Angle) => `
Write to: ${prospect.prospect.name}, ${prospect.prospect.title} at ${prospect.prospect.company}

ANGLE: ${angle.name}
${angle.description}

SIGNALS:
${prospect.signals.slice(0, 3).map(s => `- ${s.description}`).join('\n')}

FORMAT:
Subject: [subject]

[body]
`,
};
```

### 6.2 Error Handling & Fallbacks

```typescript
// lib/ai/aiService.ts
export class AIService {
  async generateWithFallback(
    primaryPrompt: string,
    fallbackPrompt: string
  ): Promise<string> {
    try {
      // Try Claude first
      return await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 1000,
        messages: [{ role: 'user', content: primaryPrompt }],
      });
    } catch (claudeError) {
      console.warn('Claude failed, falling back to GPT-4:', claudeError);
      
      try {
        // Fallback to GPT-4
        return await this.openai.chat.completions.create({
          model: 'gpt-4-turbo-preview',
          messages: [{ role: 'user', content: fallbackPrompt }],
        });
      } catch (gptError) {
        console.error('Both AI services failed:', gptError);
        throw new AIGenerationError('Unable to generate content');
      }
    }
  }
}
```

### 6.3 Caching Strategy

```typescript
// lib/cache.ts
import { Redis } from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

export async function getCachedOrGenerate<T>(
  key: string,
  ttl: number,
  generator: () => Promise<T>
): Promise<T> {
  // Check cache
  const cached = await redis.get(key);
  if (cached) {
    return JSON.parse(cached);
  }

  // Generate fresh
  const result = await generator();

  // Cache result
  await redis.setex(key, ttl, JSON.stringify(result));

  return result;
}

// Usage in research
const prospectData = await getCachedOrGenerate(
  `prospect:${linkedinUrl}`,
  7 * 24 * 60 * 60, // 7 days
  () => linkedInService.fetchProfile(linkedinUrl)
);
```

---

## 7. Security Requirements

### 7.1 Input Validation

```typescript
// lib/validation.ts
import { z } from 'zod';

export const workspaceSchema = z.object({
  name: z.string().min(1).max(100),
  clientName: z.string().min(1).max(100),
  agencyId: z.string().uuid(),
});

export const prospectInputSchema = z.union([
  z.object({
    type: z.literal('linkedin'),
    url: z.string().url().regex(/linkedin\.com\/in\//),
  }),
  z.object({
    type: z.literal('website'),
    url: z.string().url(),
  }),
  z.object({
    type: z.literal('company'),
    name: z.string().min(1),
  }),
]);

// Use in API routes
export async function POST(req: Request) {
  const body = await req.json();
  const result = workspaceSchema.safeParse(body);
  
  if (!result.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: result.error.flatten() },
      { status: 400 }
    );
  }
  
  // Proceed with validated data
}
```

### 7.2 Rate Limiting

```typescript
// middleware.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '10 s'),
});

export async function middleware(request: NextRequest) {
  const ip = request.ip ?? '127.0.0.1';
  const { success, pending, limit, reset } = await ratelimit.limit(ip);

  if (!success) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'X-RateLimit-Limit': limit.toString() } }
    );
  }

  return NextResponse.next();
}
```

### 7.3 Data Sanitization

```typescript
// lib/sanitize.ts
import DOMPurify from 'isomorphic-dompurify';

export function sanitizeEmailContent(content: string): string {
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a'],
    ALLOWED_ATTR: ['href'],
  });
}

export function sanitizeForDisplay(text: string): string {
  return text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
```

---

## 8. Performance Guidelines

### 8.1 Database Optimization

```typescript
// Use select to fetch only needed fields
const workspaces = await prisma.workspace.findMany({
  select: {
    id: true,
    name: true,
    clientName: true,
    _count: { select: { emails: true } },
  },
  where: { agencyId },
});

// Use pagination
const emails = await prisma.email.findMany({
  where: { workspaceId },
  take: 20,
  skip: (page - 1) * 20,
  orderBy: { createdAt: 'desc' },
});

// Use indexes for common queries
// In schema.prisma:
// @@index([workspaceId, createdAt])
// @@index([prospectId, status])
```

### 8.2 API Response Optimization

```typescript
// Use streaming for long operations
export async function POST(req: Request) {
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(JSON.stringify({ status: 'started' }) + '\n');
      
      // Process in chunks
      for await (const chunk of processProspects()) {
        controller.enqueue(JSON.stringify(chunk) + '\n');
      }
      
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson' },
  });
}
```

### 8.3 Frontend Performance

```typescript
// Use React Suspense for loading states
import { Suspense } from 'react';

export default function WorkspacePage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <WorkspaceContent />
    </Suspense>
  );
}

// Use dynamic imports for heavy components
const EmailEditor = dynamic(() => import('@/components/email/EmailEditor'), {
  ssr: false,
  loading: () => <EditorSkeleton />,
});
```

---

## 9. Testing Strategy

### 9.1 Unit Tests

```typescript
// __tests__/services/scoring.test.ts
import { PersonalizationScoringService } from '@/services/scoring';

describe('PersonalizationScoringService', () => {
  it('should calculate signal score correctly', async () => {
    const service = new PersonalizationScoringService(mockOpenAI);
    const email = 'I noticed you just raised funding...';
    const signals = [{ type: 'funding', description: 'Raised Series B' }];
    
    const score = await service.calculateSignalScore(email, signals);
    
    expect(score).toBeGreaterThan(0);
  });
});
```

### 9.2 Integration Tests

```typescript
// __tests__/api/emails.test.ts
import { POST } from '@/app/api/workspaces/[id]/emails/route';

describe('Email Generation API', () => {
  it('should generate emails for valid input', async () => {
    const req = new Request('http://localhost/api/workspaces/123/emails', {
      method: 'POST',
      body: JSON.stringify({ prospectId: '456' }),
    });
    
    const res = await POST(req, { params: { id: '123' } });
    const data = await res.json();
    
    expect(res.status).toBe(200);
    expect(data.emails).toHaveLength(3);
  });
});
```

### 9.3 E2E Tests

```typescript
// e2e/workspace.spec.ts
import { test, expect } from '@playwright/test';

test('user can create workspace and generate email', async ({ page }) => {
  await page.goto('/login');
  await page.click('button:has-text("Sign in with Google")');
  
  await page.goto('/workspaces/new');
  await page.fill('[name="name"]', 'Test Workspace');
  await page.fill('[name="clientName"]', 'Test Client');
  await page.click('button:has-text("Create")');
  
  await expect(page).toHaveURL(/\/workspaces\/\w+$/);
});
```

---

## 10. Deployment Checklist

### Pre-Deployment

- [ ] All environment variables configured in Doppler
- [ ] Database migrations tested locally
- [ ] Prisma client generated
- [ ] Build passes without errors
- [ ] All tests passing

### Deployment Steps

```bash
# 1. Deploy database migrations
npx prisma migrate deploy

# 2. Build application
npm run build

# 3. Deploy to Vercel
vercel --prod

# 4. Verify deployment
curl https://outpitch.me/api/health
```

### Post-Deployment

- [ ] Health check endpoint responds
- [ ] Database connections successful
- [ ] Authentication working
- [ ] AI generation functional
- [ ] Email sending configured
- [ ] Monitoring active (New Relic, Sentry)

---

## Quick Reference

### Common Commands

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm run test         # Run tests
npm run lint         # Run ESLint

# Database
npx prisma migrate dev    # Create migration
npx prisma migrate deploy # Deploy migrations
npx prisma studio         # Open Prisma Studio
npx prisma generate       # Generate client

# Deployment
vercel               # Deploy to preview
vercel --prod        # Deploy to production
```

### File Naming Conventions

- Components: `PascalCase.tsx` (e.g., `EmailCard.tsx`)
- Hooks: `useCamelCase.ts` (e.g., `useWorkspace.ts`)
- Utils: `camelCase.ts` (e.g., `formatDate.ts`)
- API routes: `route.ts` in folder named after endpoint
- Styles: `kebab-case.module.css` (e.g., `email-card.module.css`)

---

**Document Version:** 1.0  
**Last Updated:** February 2026  
**For detailed API integrations, see:** `API_INTEGRATIONS.md`  
**For database schema, see:** `DATABASE_SCHEMA.md`  
**For AI prompts, see:** `PROMPT_TEMPLATES.md`
