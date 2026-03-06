# Outpitch - API Integrations Guide

**Version:** 1.0  
**Date:** February 2026  
**Purpose:** Complete setup guide for all third-party API integrations

---

## Table of Contents

1. [AI Services](#1-ai-services)
2. [Data Sources](#2-data-sources)
3. [Email Services](#3-email-services)
4. [Authentication](#4-authentication)
5. [Payment Processing](#5-payment-processing)
6. [Monitoring & Analytics](#6-monitoring--analytics)
7. [Infrastructure Services](#7-infrastructure-services)

---

## 1. AI Services

### 1.1 Anthropic Claude (Primary)

**Purpose:** Primary AI model for email generation  
**Cost:** ~$0.02-0.04 per email  
**Signup:** https://console.anthropic.com/

#### Setup Instructions

```bash
# 1. Create account and add payment method
# 2. Navigate to API Keys
# 3. Create new key: "Outpitch Production"
# 4. Copy to environment variables
```

#### Environment Variables
```bash
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
```

#### Implementation

```typescript
// lib/ai/anthropic.ts
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateWithClaude(
  systemPrompt: string,
  userPrompt: string,
  options: GenerationOptions = {}
): Promise<string> {
  const response = await anthropic.messages.create({
    model: options.model || 'claude-3-sonnet-20240229',
    max_tokens: options.maxTokens || 1000,
    temperature: options.temperature || 0.7,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  return response.content[0].text;
}

// Usage with retry logic
export async function generateWithRetry(
  systemPrompt: string,
  userPrompt: string,
  maxRetries = 3
): Promise<string> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await generateWithClaude(systemPrompt, userPrompt);
    } catch (error) {
      if (attempt === maxRetries) throw error;
      
      // Exponential backoff
      await delay(Math.pow(2, attempt) * 1000);
    }
  }
  throw new Error('Max retries exceeded');
}
```

#### Rate Limits

| Tier | Requests/min | Tokens/min | Cost |
|------|--------------|------------|------|
| Free | 5 | 25,000 | - |
| Build | 50 | 50,000 | Pay-as-you-go |
| Scale | 4,000 | 400,000 | Custom |

### 1.2 OpenAI GPT-4 (Fallback)

**Purpose:** Fallback AI model when Claude is unavailable  
**Cost:** ~$0.03-0.06 per email  
**Signup:** https://platform.openai.com/

#### Setup Instructions

```bash
# 1. Create OpenAI account
# 2. Add payment method
# 3. Go to API Keys → Create new secret key
# 4. Set usage limits (recommended: $100/month)
```

#### Environment Variables
```bash
OPENAI_API_KEY=sk-proj-your-key-here
```

#### Implementation

```typescript
// lib/ai/openai.ts
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateWithGPT4(
  systemPrompt: string,
  userPrompt: string,
  options: GenerationOptions = {}
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: options.model || 'gpt-4-turbo-preview',
    max_tokens: options.maxTokens || 1000,
    temperature: options.temperature || 0.7,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  return response.choices[0].message.content || '';
}

// Embeddings for tone matching
export async function getEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-ada-002',
    input: text,
  });

  return response.data[0].embedding;
}
```

#### Usage Tracking

```typescript
// lib/ai/usageTracker.ts
export class AIUsageTracker {
  async trackUsage(
    model: string,
    tokens: number,
    cost: number,
    workspaceId: string
  ): Promise<void> {
    await prisma.aiUsage.create({
      data: {
        model,
        tokens,
        cost,
        workspaceId,
        createdAt: new Date(),
      },
    });

    // Check if approaching limits
    const monthlyUsage = await this.getMonthlyUsage(workspaceId);
    if (monthlyUsage > USAGE_THRESHOLD) {
      await this.notifyApproachingLimit(workspaceId);
    }
  }
}
```

---

## 2. Data Sources

### 2.1 Proxycurl (LinkedIn Data)

**Purpose:** Extract LinkedIn profile data  
**Cost:** ~$0.01 per profile  
**Signup:** https://nubela.co/proxycurl/

#### Setup Instructions

```bash
# 1. Create Proxycurl account
# 2. Purchase credits (start with $50)
# 3. Go to Dashboard → API Key
# 4. Copy API key
```

#### Environment Variables
```bash
PROXYCURL_API_KEY=your-proxycurl-api-key
```

#### Implementation

```typescript
// lib/research/linkedin.ts
const PROXYCURL_BASE_URL = 'https://nubela.co/proxycurl/api/v2';

export class LinkedInService {
  async fetchProfile(linkedinUrl: string): Promise<LinkedInProfile> {
    const response = await fetch(
      `${PROXYCURL_BASE_URL}/linkedin?url=${encodeURIComponent(linkedinUrl)}`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.PROXYCURL_API_KEY}`,
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        throw new ProfileNotFoundError();
      }
      if (response.status === 429) {
        throw new RateLimitError();
      }
      throw new APIError(`Proxycurl error: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      name: data.full_name,
      title: data.occupation,
      company: data.company,
      location: data.city,
      summary: data.summary,
      experience: data.experiences?.map((exp: any) => ({
        title: exp.title,
        company: exp.company,
        startDate: exp.starts_at,
        endDate: exp.ends_at,
      })),
      education: data.education?.map((edu: any) => ({
        school: edu.school,
        degree: edu.degree_name,
        field: edu.field_of_study,
      })),
      skills: data.skills || [],
      recentPosts: data.posts?.slice(0, 3).map((post: any) => ({
        text: post.text,
        date: post.created_at,
      })),
    };
  }

  async fetchCompany(linkedinCompanyUrl: string): Promise<CompanyData> {
    const response = await fetch(
      `${PROXYCURL_BASE_URL}/linkedin/company?url=${encodeURIComponent(linkedinCompanyUrl)}`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.PROXYCURL_API_KEY}`,
        },
      }
    );

    const data = await response.json();

    return {
      name: data.name,
      description: data.description,
      website: data.website,
      industry: data.industry,
      companySize: data.company_size,
      headquarters: data.headquarters,
      specialties: data.specialties,
      funding: data.funding_data,
    };
  }
}
```

#### Error Handling

```typescript
// lib/research/errors.ts
export class ProfileNotFoundError extends Error {
  constructor() {
    super('LinkedIn profile not found or is private');
    this.name = 'ProfileNotFoundError';
  }
}

export class RateLimitError extends Error {
  constructor() {
    super('API rate limit exceeded');
    this.name = 'RateLimitError';
  }
}

// Usage with fallback
export async function fetchProfileWithFallback(
  linkedinUrl: string
): Promise<LinkedInProfile | null> {
  try {
    return await linkedInService.fetchProfile(linkedinUrl);
  } catch (error) {
    if (error instanceof ProfileNotFoundError) {
      // Return partial data or prompt for manual input
      return null;
    }
    if (error instanceof RateLimitError) {
      // Queue for retry later
      await queue.add('retry-profile', { linkedinUrl }, { delay: 60000 });
      return null;
    }
    throw error;
  }
}
```

### 2.2 ScrapingBee (Website Scraping)

**Purpose:** Extract company website data  
**Cost:** ~$0.005 per page  
**Signup:** https://www.scrapingbee.com/

#### Setup Instructions

```bash
# 1. Create ScrapingBee account
# 2. Free trial: 1,000 API calls
# 3. Copy API key from dashboard
```

#### Environment Variables
```bash
SCRAPINGBEE_API_KEY=your-scrapingbee-api-key
```

#### Implementation

```typescript
// lib/research/website.ts
const SCRAPINGBEE_BASE_URL = 'https://app.scrapingbee.com/api/v1';

export class WebsiteService {
  async analyze(websiteUrl: string): Promise<WebsiteData> {
    // Scrape homepage
    const homepageData = await this.scrapePage(websiteUrl);
    
    // Scrape about page
    const aboutUrl = new URL('/about', websiteUrl).toString();
    const aboutData = await this.scrapePage(aboutUrl).catch(() => null);
    
    // Scrape careers/jobs page
    const careersUrl = new URL('/careers', websiteUrl).toString();
    const careersData = await this.scrapePage(careersUrl).catch(() => null);

    return {
      homepage: {
        title: homepageData.title,
        description: homepageData.metaDescription,
        mainContent: homepageData.mainContent,
      },
      about: aboutData ? {
        content: aboutData.mainContent,
        mission: this.extractMission(aboutData.mainContent),
      } : null,
      careers: careersData ? {
        hasOpenings: this.hasOpenPositions(careersData.mainContent),
        departments: this.extractDepartments(careersData.mainContent),
      } : null,
      detectedSignals: this.detectSignals({ homepageData, aboutData, careersData }),
    };
  }

  private async scrapePage(url: string): Promise<ScrapedPage> {
    const params = new URLSearchParams({
      api_key: process.env.SCRAPINGBEE_API_KEY!,
      url: url,
      render_js: 'true',
      premium_proxy: 'true',
    });

    const response = await fetch(`${SCRAPINGBEE_BASE_URL}?${params}`);

    if (!response.ok) {
      throw new Error(`ScrapingBee error: ${response.statusText}`);
    }

    const html = await response.text();
    return this.parseHtml(html);
  }

  private parseHtml(html: string): ScrapedPage {
    // Use cheerio or similar for parsing
    const $ = cheerio.load(html);

    return {
      title: $('title').text(),
      metaDescription: $('meta[name="description"]').attr('content') || '',
      mainContent: $('main, article, .content, #content')
        .first()
        .text()
        .slice(0, 5000),
    };
  }

  private detectSignals(data: ScrapedData): WebsiteSignal[] {
    const signals: WebsiteSignal[] = [];

    // Funding announcement
    if (data.homepageData.mainContent.match(/\$\d+\s*(million|billion)\s*funding/i)) {
      signals.push({
        type: 'funding_announcement',
        confidence: 0.8,
      });
    }

    // Rebranding
    if (data.homepageData.mainContent.match(/new\s+brand|rebrand|new\s+logo/i)) {
      signals.push({
        type: 'rebranding',
        confidence: 0.7,
      });
    }

    // Expansion
    if (data.homepageData.mainContent.match(/new\s+office|expanding\s+to|new\s+location/i)) {
      signals.push({
        type: 'expansion',
        confidence: 0.75,
      });
    }

    return signals;
  }
}
```

### 2.3 Job Posting APIs

**Purpose:** Detect hiring signals  
**Options:** JSearch API (RapidAPI), Indeed API

#### JSearch Implementation

```typescript
// lib/research/jobs.ts
const JSEARCH_BASE_URL = 'https://jsearch.p.rapidapi.com';

export class JobService {
  async search(companyName: string): Promise<JobData> {
    const response = await fetch(
      `${JSEARCH_BASE_URL}/search?query=${encodeURIComponent(companyName)}&num_pages=5`,
      {
        headers: {
          'X-RapidAPI-Key': process.env.RAPIDAPI_KEY!,
          'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
        },
      }
    );

    const data = await response.json();

    const jobs = data.data || [];

    return {
      totalJobs: jobs.length,
      recentJobs: jobs.filter((j: any) => 
        new Date(j.job_posted_at_datetime_utc) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      ),
      departments: this.categorizeByDepartment(jobs),
      seniorityLevels: this.categorizeBySeniority(jobs),
      signals: this.extractHiringSignals(jobs),
    };
  }

  private categorizeByDepartment(jobs: any[]): DepartmentCounts {
    const departments: Record<string, number> = {};

    for (const job of jobs) {
      const dept = this.detectDepartment(job.job_title);
      departments[dept] = (departments[dept] || 0) + 1;
    }

    return departments;
  }

  private detectDepartment(title: string): string {
    const deptPatterns = {
      sales: /sales|account executive|sdr|business development/i,
      marketing: /marketing|growth|demand gen/i,
      engineering: /engineer|developer|software/i,
      product: /product manager|product owner/i,
      customer_success: /customer success|account manager/i,
    };

    for (const [dept, pattern] of Object.entries(deptPatterns)) {
      if (pattern.test(title)) return dept;
    }

    return 'other';
  }

  private extractHiringSignals(jobs: any[]): JobSignal[] {
    const signals: JobSignal[] = [];
    const recentSalesJobs = jobs.filter(j => 
      /sales/i.test(j.job_title) &&
      new Date(j.job_posted_at_datetime_utc) > new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
    );

    if (recentSalesJobs.length >= 5) {
      signals.push({
        type: 'growth_mode',
        description: `Hiring ${recentSalesJobs.length} sales roles in last 60 days`,
        confidence: 0.9,
      });
    }

    const firstSalesHire = jobs.find(j => 
      /first sales|first account executive/i.test(j.job_description)
    );

    if (firstSalesHire) {
      signals.push({
        type: 'pain_indicator',
        description: 'Hiring first sales role - likely no outbound system',
        confidence: 0.85,
      });
    }

    return signals;
  }
}
```

---

## 3. Email Services

### 3.1 SendGrid (Transactional Email)

**Purpose:** Send approval requests, notifications  
**Free Tier:** 100 emails/day  
**Signup:** https://signup.sendgrid.com/

#### Setup Instructions

```bash
# 1. Create SendGrid account
# 2. Complete sender authentication:
#    - Settings → Sender Authentication
#    - Authenticate your domain (outpitch.me)
# 3. Create API key:
#    - Settings → API Keys → Create API Key
#    - Name: Outpitch Production
#    - Permissions: Full Access
```

#### Environment Variables
```bash
SENDGRID_API_KEY=SG.your-sendgrid-api-key
SENDGRID_FROM_EMAIL=noreply@outpitch.me
SENDGRID_FROM_NAME=Outpitch
```

#### Implementation

```typescript
// lib/email/sendgrid.ts
import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export class SendGridService {
  async sendApprovalRequest(params: {
    to: string;
    reviewUrl: string;
    email: Email;
    workspace: Workspace;
    contextNote?: string;
  }): Promise<void> {
    const msg = {
      to: params.to,
      from: {
        email: process.env.SENDGRID_FROM_EMAIL!,
        name: params.workspace.clientName,
      },
      subject: `Review: Personalized email for ${params.email.prospectName}`,
      html: this.renderApprovalTemplate(params),
      trackingSettings: {
        clickTracking: { enable: true },
        openTracking: { enable: true },
      },
    };

    await sgMail.send(msg);
  }

  async sendReviewNotification(params: {
    to: string;
    action: 'approve' | 'approve_with_edits' | 'reject';
    email: Email;
    reason?: string;
  }): Promise<void> {
    const actionText = {
      approve: 'approved',
      approve_with_edits: 'approved with edits',
      reject: 'rejected',
    };

    const msg = {
      to: params.to,
      from: process.env.SENDGRID_FROM_EMAIL!,
      subject: `Email ${actionText[params.action]} by reviewer`,
      html: `
        <p>The email for ${params.email.prospectName} has been ${actionText[params.action]}.</p>
        ${params.reason ? `<p>Reason: ${params.reason}</p>` : ''}
        <p><a href="${process.env.NEXTAUTH_URL}/workspaces/${params.email.workspaceId}/emails/${params.email.id}">
          View in dashboard
        </a></p>
      `,
    };

    await sgMail.send(msg);
  }

  private renderApprovalTemplate(params: {
    reviewUrl: string;
    email: Email;
    workspace: Workspace;
    contextNote?: string;
  }): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .email-preview { background: #f5f5f5; padding: 20px; border-radius: 8px; }
          .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 4px; }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Review Personalized Email</h2>
          ${params.contextNote ? `<p><strong>Note:</strong> ${params.contextNote}</p>` : ''}
          
          <div class="email-preview">
            <p><strong>Subject:</strong> ${params.email.subject}</p>
            <hr>
            <p>${params.email.body.replace(/\n/g, '<br>')}</p>
          </div>
          
          <p style="margin-top: 30px;">
            <a href="${params.reviewUrl}" class="button">Review & Approve</a>
          </p>
          
          <p style="color: #666; font-size: 12px;">
            This link expires in 7 days. If you have questions, contact your account manager.
          </p>
        </div>
      </body>
      </html>
    `;
  }
}
```

#### Webhook Handling

```typescript
// app/api/webhooks/sendgrid/route.ts
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const events = await req.json();

  for (const event of events) {
    switch (event.event) {
      case 'delivered':
        await handleDelivered(event);
        break;
      case 'bounce':
        await handleBounce(event);
        break;
      case 'spamreport':
        await handleSpamReport(event);
        break;
      case 'unsubscribe':
        await handleUnsubscribe(event);
        break;
    }
  }

  return NextResponse.json({ received: true });
}

async function handleDelivered(event: any) {
  await prisma.emailLog.updateMany({
    where: { messageId: event.sg_message_id },
    data: { deliveredAt: new Date(event.timestamp * 1000) },
  });
}

async function handleBounce(event: any) {
  // Log bounce and notify
  await prisma.emailBounce.create({
    data: {
      email: event.email,
      reason: event.reason,
      status: event.status,
      createdAt: new Date(event.timestamp * 1000),
    },
  });
}
```

---

## 4. Authentication

### 4.1 Google OAuth

**Purpose:** User authentication  
**Setup:** https://console.cloud.google.com/

#### Configuration

```bash
# 1. Go to https://console.cloud.google.com/
# 2. Create new project: "Outpitch"
# 3. Enable Google+ API
# 4. Configure OAuth consent screen
# 5. Create OAuth 2.0 credentials
```

#### Environment Variables
```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
```

#### NextAuth Configuration

```typescript
// lib/auth.ts
import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from './prisma';

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // Check if user already belongs to another agency
      const existingUser = await prisma.user.findUnique({
        where: { email: user.email! },
        include: { agency: true },
      });

      if (existingUser && existingUser.agency) {
        // Allow sign in - they'll be added to their existing agency
        return true;
      }

      return true;
    },

    async session({ session, user }) {
      session.user.id = user.id;
      session.user.agencyId = user.agencyId;
      session.user.role = user.role;
      return session;
    },

    async jwt({ token, user, account }) {
      if (account && user) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
      }
      return token;
    },
  },
  pages: {
    signIn: '/login',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
};
```

---

## 5. Payment Processing

### 5.1 Stripe

**Purpose:** Subscription billing  
**Fees:** 2.9% + $0.30 per transaction  
**Signup:** https://dashboard.stripe.com/

#### Setup Instructions

```bash
# 1. Create Stripe account
# 2. Get API keys from Developers → API keys
# 3. Create webhook endpoint
# 4. Configure products and prices
```

#### Environment Variables
```bash
STRIPE_SECRET_KEY=sk_test_your-secret-key
STRIPE_PUBLISHABLE_KEY=pk_test_your-publishable-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
```

#### Implementation

```typescript
// lib/billing/stripe.ts
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

export class BillingService {
  async createCustomer(agency: Agency): Promise<string> {
    const customer = await stripe.customers.create({
      email: agency.ownerEmail,
      name: agency.name,
      metadata: {
        agencyId: agency.id,
      },
    });

    await prisma.agency.update({
      where: { id: agency.id },
      data: { stripeCustomerId: customer.id },
    });

    return customer.id;
  }

  async createSubscription(
    customerId: string,
    priceId: string
  ): Promise<Stripe.Subscription> {
    return stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      expand: ['latest_invoice.payment_intent'],
    });
  }

  async createCheckoutSession(
    customerId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string
  ): Promise<Stripe.Checkout.Session> {
    return stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      subscription_data: {
        trial_period_days: 14,
      },
    });
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await stripe.subscriptions.cancel(subscriptionId);
  }

  async getUsage(customerId: string): Promise<UsageData> {
    // Get invoice data for usage tracking
    const invoices = await stripe.invoices.list({
      customer: customerId,
      limit: 12,
    });

    return {
      totalSpent: invoices.data.reduce((sum, inv) => sum + inv.amount_due, 0),
      invoiceHistory: invoices.data.map(inv => ({
        id: inv.id,
        amount: inv.amount_due,
        status: inv.status,
        date: new Date(inv.created * 1000),
      })),
    };
  }
}
```

#### Webhook Handling

```typescript
// app/api/webhooks/stripe/route.ts
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { headers } from 'next/headers';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  const payload = await req.text();
  const signature = headers().get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (err: any) {
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${err.message}` },
      { status: 400 }
    );
  }

  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
      break;

    case 'invoice.paid':
      await handleInvoicePaid(event.data.object as Stripe.Invoice);
      break;

    case 'invoice.payment_failed':
      await handlePaymentFailed(event.data.object as Stripe.Invoice);
      break;

    case 'customer.subscription.deleted':
      await handleSubscriptionCancelled(event.data.object as Stripe.Subscription);
      break;
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const agencyId = session.metadata?.agencyId;
  
  await prisma.agency.update({
    where: { id: agencyId },
    data: {
      stripeSubscriptionId: session.subscription as string,
      subscriptionStatus: 'active',
    },
  });
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  
  await prisma.payment.create({
    data: {
      stripeInvoiceId: invoice.id,
      stripeCustomerId: customerId,
      amount: invoice.amount_paid,
      status: 'paid',
      paidAt: new Date(),
    },
  });
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  const agency = await prisma.agency.findFirst({
    where: { stripeCustomerId: customerId },
  });

  // Notify agency owner
  await emailService.sendPaymentFailedNotification(agency!.ownerEmail);
}

async function handleSubscriptionCancelled(subscription: Stripe.Subscription) {
  const agency = await prisma.agency.findFirst({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (agency) {
    await prisma.agency.update({
      where: { id: agency.id },
      data: { subscriptionStatus: 'cancelled' },
    });
  }
}
```

---

## 6. Monitoring & Analytics

### 6.1 New Relic

**Purpose:** Application performance monitoring  
**Student Pack:** Free ($300/month value)  
**Signup:** Via GitHub Student Pack

#### Setup

```bash
npm install newrelic
```

```javascript
// newrelic.js
exports.config = {
  app_name: ['Outpitch'],
  license_key: process.env.NEW_RELIC_LICENSE_KEY,
  logging: {
    level: 'info',
  },
  allow_all_headers: true,
  attributes: {
    exclude: [
      'request.headers.cookie',
      'request.headers.authorization',
      'request.headers.proxyAuthorization',
      'request.headers.setCookie*',
      'request.headers.x*',
      'response.headers.cookie',
      'response.headers.authorization',
      'response.headers.proxyAuthorization',
      'response.headers.setCookie*',
      'response.headers.x*',
    ],
  },
};
```

```typescript
// server.js or app entry point
require('newrelic');

import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  }).listen(3000, () => {
    console.log('> Ready on http://localhost:3000');
  });
});
```

### 6.2 Sentry

**Purpose:** Error tracking  
**Student Pack:** 50K errors, 100K transactions  
**Signup:** Via GitHub Student Pack

#### Setup

```bash
npx @sentry/wizard@latest -i nextjs
```

#### Configuration

```typescript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1.0,
  debug: false,
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
});
```

```typescript
// sentry.server.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 1.0,
  debug: false,
});
```

---

## 7. Infrastructure Services

### 7.1 Doppler (Secrets Management)

**Purpose:** Secure secrets management  
**Student Pack:** Free Team subscription  
**Signup:** Via GitHub Student Pack

#### Setup

```bash
# Install CLI
brew install doppler

# Login
doppler login

# Setup project
doppler projects create outpitch
doppler setup

# Add secrets
doppler secrets set DATABASE_URL="postgresql://..."
```

#### Integration

```typescript
// lib/doppler.ts
export async function getSecrets(): Promise<Record<string, string>> {
  const response = await fetch(
    'https://api.doppler.com/v3/configs/config/secrets/download',
    {
      headers: {
        Authorization: `Bearer ${process.env.DOPPLER_TOKEN}`,
      },
    }
  );

  const data = await response.json();
  return data;
}
```

### 7.2 Redis (Cache & Queue)

**Purpose:** Caching, session storage, job queues  
**Provider:** DigitalOcean Managed Redis

#### Connection

```typescript
// lib/redis.ts
import { Redis } from 'ioredis';

export const redis = new Redis(process.env.REDIS_URL!, {
  tls: {
    rejectUnauthorized: false,
  },
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
});

redis.on('error', (err) => {
  console.error('Redis error:', err);
});

redis.on('connect', () => {
  console.log('Redis connected');
});
```

---

## Quick Reference: Environment Variables

```bash
# Application
NODE_ENV=production
NEXTAUTH_URL=https://outpitch.me
NEXTAUTH_SECRET=your-random-secret

# Database
DATABASE_URL=postgresql://...
REDIS_URL=rediss://...

# AI Services
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Data Sources
PROXYCURL_API_KEY=...
SCRAPINGBEE_API_KEY=...
RAPIDAPI_KEY=...

# Email
SENDGRID_API_KEY=SG...
SENDGRID_FROM_EMAIL=noreply@outpitch.me

# Authentication
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Payments
STRIPE_SECRET_KEY=sk_...
STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Storage
S3_ENDPOINT=...
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_BUCKET=outpitch-assets

# Monitoring
SENTRY_DSN=...
NEW_RELIC_LICENSE_KEY=...

# Secrets Management
DOPPLER_TOKEN=...
```

---

**Document Version:** 1.0  
**Last Updated:** February 2026
