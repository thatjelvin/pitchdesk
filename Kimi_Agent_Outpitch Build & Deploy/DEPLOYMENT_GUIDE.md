# Outpitch Deployment Guide
## Using GitHub Student Developer Pack

**Version:** 1.0  
**Date:** February 2026  
**Estimated Deployment Time:** 2-3 hours  
**Total Cost with Student Pack:** $0 (for first year)

---

## Table of Contents

1. [Overview](#1-overview)
2. [GitHub Student Pack Benefits for Outpitch](#2-github-student-pack-benefits-for-outpitch)
3. [Prerequisites](#3-prerequisites)
4. [Step-by-Step Deployment](#4-step-by-step-deployment)
5. [Post-Deployment Checklist](#5-post-deployment-checklist)
6. [Cost Breakdown](#6-cost-breakdown)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. Overview

This guide provides a complete, step-by-step walkthrough for deploying the **Outpitch** cold email personalization platform using the **GitHub Student Developer Pack**. By leveraging the free credits and services included in the pack, you can deploy a production-ready application at **zero cost** for your first year.

### What You'll Build

- **Frontend:** Next.js app deployed on Vercel (free tier)
- **Backend:** Next.js API routes + Serverless functions
- **Database:** PostgreSQL on DigitalOcean ($200 credit covers 12+ months)
- **Cache/Queue:** Redis on DigitalOcean
- **File Storage:** AWS S3 or DigitalOcean Spaces
- **Email Service:** SendGrid (free tier: 100 emails/day)
- **AI Services:** OpenAI/Anthropic APIs (pay-as-you-go, ~$50-100/month at scale)
- **Domain:** Free .me domain from Namecheap
- **Monitoring:** New Relic (free for students)
- **Secrets Management:** Doppler (free for students)

---

## 2. GitHub Student Pack Benefits for Outpitch

| Service | Student Pack Offer | Normal Cost | Your Savings |
|---------|-------------------|-------------|--------------|
| **DigitalOcean** | $200 credit for 1 year | $200 | $200 |
| **Namecheap** | Free .me domain + SSL for 1 year | $25 | $25 |
| **Name.com** | Free domain (.app, .dev, .live, etc.) | $15-30 | $15-30 |
| **GitHub Pro** | Unlimited private repos | $84/year | $84 |
| **GitHub Copilot** | Free while student | $100/year | $100 |
| **New Relic** | Free ($300/month value) | $3,600/year | $3,600 |
| **Doppler** | Free Team subscription | $180/year | $180 |
| **Sentry** | 50K errors, 100K transactions | $240/year | $240 |
| **SendGrid** | Free tier (100 emails/day) | $0 | $0 |
| **Stripe** | Waived fees on first $1,000 | ~$30 | $30 |
| **1Password** | Free for 1 year | $36 | $36 |
| **JetBrains IDEs** | Free subscription | $150/year | $150 |
| **Notion** | Free Education plan | $96/year | $96 |
| **TOTAL SAVINGS** | | | **~$4,800+** |

---

## 3. Prerequisites

Before starting, ensure you have:

### Accounts Required
- [ ] GitHub account (verified student status)
- [ ] GitHub Student Developer Pack activated
- [ ] Local development environment (Node.js 18+, Git)

### Knowledge Required
- Basic React/Next.js
- Basic SQL/PostgreSQL
- Basic command line usage

### Time Required
- **Initial Setup:** 30 minutes
- **Deployment:** 1-2 hours
- **Configuration:** 30 minutes
- **Testing:** 30 minutes

---

## 4. Step-by-Step Deployment

### Phase 1: Claim Your GitHub Student Benefits (15 minutes)

#### Step 1.1: Verify GitHub Student Status
```
1. Go to https://education.github.com/pack
2. Click "Get Student Benefits"
3. Verify with your school email or upload student ID
4. Wait for approval (usually instant with .edu email)
```

#### Step 1.2: Claim DigitalOcean Credits
```
1. Visit: https://education.github.com/pack/offers/digitalocean
2. Click "Get Offer"
3. Create DigitalOcean account (or link existing)
4. $200 credit automatically applied to account
```

#### Step 1.3: Claim Namecheap Domain
```
1. Visit: https://education.github.com/pack/offers/namecheap
2. Click "Get Offer"
3. Search for your domain: outpitch.me (or similar)
4. Complete free registration
5. Note: SSL certificate included
```

#### Step 1.4: Claim Additional Services
```
Name.com (alternative domain):
- https://education.github.com/pack/offers/name-com
- Choose from .app, .dev, .studio, .software, .live

New Relic Monitoring:
- https://education.github.com/pack/offers/new-relic
- Sign up with GitHub account

Doppler Secrets Management:
- https://education.github.com/pack/offers/doppler
- Create account and install CLI

Sentry Error Tracking:
- https://education.github.com/pack/offers/sentry
- Create project for outpitch
```

---

### Phase 2: Set Up Infrastructure (30 minutes)

#### Step 2.1: Create PostgreSQL Database on DigitalOcean

```bash
# Log into DigitalOcean console
# Navigate to Databases → Create Database Cluster

Configuration:
- Engine: PostgreSQL 15
- Plan: Basic ($15/month - covered by credits)
- Datacenter: Closest to your users (e.g., NYC3, SFO3, FRA1)
- Node Count: 1 (sufficient for MVP)
- Name: outpitch-db

# Save these credentials securely:
- Host: your-db.ondigitalocean.com
- Port: 25060
- Database: defaultdb
- Username: doadmin
- Password: [generated password]
- SSL Mode: require
```

#### Step 2.2: Create Redis Cache on DigitalOcean

```bash
# In DigitalOcean console:
# Databases → Create Database Cluster

Configuration:
- Engine: Redis 7
- Plan: Basic ($15/month - covered by credits)
- Same datacenter as PostgreSQL
- Name: outpitch-redis

# Save credentials:
- Host: your-redis.ondigitalocean.com
- Port: 25061
- Password: [generated password]
```

#### Step 2.3: Create Spaces (S3-compatible Storage)

```bash
# In DigitalOcean console:
# Spaces → Create Space

Configuration:
- Region: Same as databases
- CDN: Enabled (free)
- Name: outpitch-assets
- Plan: $5/month (250GB storage + 1TB transfer)

# Save credentials:
- Endpoint: nyc3.digitaloceanspaces.com
- Access Key: [generated]
- Secret Key: [generated]
```

---

### Phase 3: Configure Secrets with Doppler (15 minutes)

#### Step 3.1: Install Doppler CLI
```bash
# macOS
brew install doppler

# Windows (PowerShell)
scoop install doppler

# Linux
curl -Ls --tlsv1.2 --proto "=https" --retry 3 https://cli.doppler.com/install.sh | sudo sh
```

#### Step 3.2: Set Up Doppler Project
```bash
# Login
doppler login

# Create project
doppler projects create outpitch

# Create environments
doppler environments create dev --project outpitch
doppler environments create staging --project outpitch
doppler environments create production --project outpitch
```

#### Step 3.3: Add Secrets to Production Environment
```bash
doppler secrets set --project outpitch --config production \
  DATABASE_URL="postgresql://doadmin:password@your-db.ondigitalocean.com:25060/defaultdb?sslmode=require" \
  REDIS_URL="rediss://default:password@your-redis.ondigitalocean.com:25061" \
  NEXTAUTH_SECRET="$(openssl rand -base64 32)" \
  NEXTAUTH_URL="https://outpitch.me" \
  GOOGLE_CLIENT_ID="your-google-oauth-client-id" \
  GOOGLE_CLIENT_SECRET="your-google-oauth-client-secret" \
  OPENAI_API_KEY="sk-your-openai-key" \
  ANTHROPIC_API_KEY="sk-ant-your-anthropic-key" \
  PROXYCURL_API_KEY="your-proxycurl-key" \
  SCRAPINGBEE_API_KEY="your-scrapingbee-key" \
  SENDGRID_API_KEY="SG.your-sendgrid-key" \
  STRIPE_SECRET_KEY="sk_test_your-stripe-key" \
  STRIPE_PUBLISHABLE_KEY="pk_test_your-stripe-key" \
  STRIPE_WEBHOOK_SECRET="whsec_your-webhook-secret" \
  S3_ENDPOINT="nyc3.digitaloceanspaces.com" \
  S3_ACCESS_KEY="your-spaces-key" \
  S3_SECRET_KEY="your-spaces-secret" \
  S3_BUCKET="outpitch-assets" \
  SENTRY_DSN="your-sentry-dsn"
```

---

### Phase 4: Deploy Application (45 minutes)

#### Step 4.1: Clone and Configure Repository

```bash
# Clone your repository
git clone https://github.com/yourusername/outpitch.git
cd outpitch

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Pull secrets from Doppler for local development
doppler secrets download --project outpitch --config dev --format env > .env.local
```

#### Step 4.2: Run Database Migrations

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# (Optional) Seed database
npx prisma db seed
```

#### Step 4.3: Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy to production
vercel --prod

# During deployment, Vercel will ask:
# ? Set up and deploy "~/outpitch"? [Y/n] Y
# ? Which scope do you want to deploy to? [your-username]
# ? Link to existing project? [y/N] N
# ? What's your project name? [outpitch]
# ? In which directory is your code located? [./]
```

#### Step 4.4: Configure Vercel Environment Variables

```bash
# Option 1: Via CLI
vercel env add DATABASE_URL production
# Paste your database URL

# Option 2: Via Vercel Dashboard
# 1. Go to https://vercel.com/dashboard
# 2. Select your outpitch project
# 3. Go to Settings → Environment Variables
# 4. Add all variables from Doppler
```

**Required Vercel Environment Variables:**
```
DATABASE_URL
REDIS_URL
NEXTAUTH_SECRET
NEXTAUTH_URL
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
OPENAI_API_KEY
ANTHROPIC_API_KEY
PROXYCURL_API_KEY
SCRAPINGBEE_API_KEY
SENDGRID_API_KEY
STRIPE_SECRET_KEY
STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
S3_ENDPOINT
S3_ACCESS_KEY
S3_SECRET_KEY
S3_BUCKET
SENTRY_DSN
```

#### Step 4.5: Configure Custom Domain

```bash
# In Vercel Dashboard:
# 1. Go to your project → Settings → Domains
# 2. Add your Namecheap domain: outpitch.me
# 3. Vercel will provide DNS records

# In Namecheap Dashboard:
# 1. Go to Domain List → Manage
# 2. Go to Advanced DNS
# 3. Add records provided by Vercel:
#    Type: A Record, Host: @, Value: 76.76.21.21
#    Type: CNAME Record, Host: www, Value: cname.vercel-dns.com

# Wait 5-30 minutes for DNS propagation
```

---

### Phase 5: Configure Third-Party Services (30 minutes)

#### Step 5.1: Set Up Google OAuth

```
1. Go to https://console.cloud.google.com/
2. Create new project: "Outpitch"
3. Navigate to APIs & Services → Credentials
4. Click "Create Credentials" → "OAuth client ID"
5. Configure consent screen:
   - User Type: External
   - App name: Outpitch
   - User support email: your-email
   - Developer contact: your-email
6. Create OAuth client ID:
   - Application type: Web application
   - Name: Outpitch Web
   - Authorized JavaScript origins:
     * https://outpitch.me
     * http://localhost:3000 (for dev)
   - Authorized redirect URIs:
     * https://outpitch.me/api/auth/callback/google
     * http://localhost:3000/api/auth/callback/google
7. Copy Client ID and Client Secret to Doppler/Vercel
```

#### Step 5.2: Set Up Stripe for Billing

```
1. Go to https://dashboard.stripe.com/
2. Create account (or use existing)
3. Get API keys from Developers → API keys
4. Configure webhook:
   - Developers → Webhooks → Add endpoint
   - Endpoint URL: https://outpitch.me/api/webhooks/stripe
   - Events to listen to:
     * checkout.session.completed
     * invoice.paid
     * invoice.payment_failed
     * customer.subscription.deleted
5. Copy webhook signing secret
6. Add all keys to Doppler/Vercel
```

#### Step 5.3: Set Up SendGrid for Email

```
1. Go to https://signup.sendgrid.com/
2. Create free account (100 emails/day)
3. Complete sender authentication:
   - Settings → Sender Authentication
   - Authenticate your domain (outpitch.me)
4. Create API key:
   - Settings → API Keys → Create API Key
   - Name: Outpitch Production
   - Permissions: Full Access (or restrict as needed)
5. Copy API key to Doppler/Vercel
```

#### Step 5.4: Set Up OpenAI API

```
1. Go to https://platform.openai.com/
2. Create account and add payment method
3. Navigate to API keys → Create new secret key
4. Name: Outpitch Production
5. Copy key to Doppler/Vercel
6. Set usage limits (recommended: $100/month max)
```

#### Step 5.5: Set Up Anthropic API (Claude)

```
1. Go to https://console.anthropic.com/
2. Create account and add payment method
3. Navigate to API keys → Create key
4. Name: Outpitch Production
5. Copy key to Doppler/Vercel
6. Set usage limits (recommended: $100/month max)
```

#### Step 5.6: Set Up Proxycurl (LinkedIn Data)

```
1. Go to https://nubela.co/proxycurl/
2. Create account
3. Purchase credits (start with $50)
4. Navigate to API key
5. Copy key to Doppler/Vercel
```

#### Step 5.7: Set Up ScrapingBee (Website Scraping)

```
1. Go to https://www.scrapingbee.com/
2. Create account (free trial: 1000 API calls)
3. Navigate to Dashboard → API key
4. Copy key to Doppler/Vercel
```

---

### Phase 6: Configure Monitoring (15 minutes)

#### Step 6.1: Set Up New Relic

```bash
# Already claimed via GitHub Student Pack
# 1. Go to https://one.newrelic.com/
# 2. Create new application
# 3. Select Node.js
# 4. Follow installation instructions:

npm install newrelic

# Add to your app entry point (server.js or app.js):
require('newrelic');

# Add license key to environment variables
NEW_RELIC_LICENSE_KEY=your-license-key
```

#### Step 6.2: Set Up Sentry

```bash
# Already claimed via GitHub Student Pack
# 1. Go to https://sentry.io/
# 2. Create new project: Next.js
# 3. Install SDK:

npm install @sentry/nextjs

# Run configuration wizard
npx @sentry/wizard@latest -i nextjs

# DSN automatically added to env vars
```

---

### Phase 7: Final Configuration (15 minutes)

#### Step 7.1: Configure DNS Records

In your Namecheap DNS settings, ensure these records exist:

```
Type     Host    Value                           TTL
A        @       76.76.21.21 (Vercel IP)         Automatic
CNAME    www     cname.vercel-dns.com            Automatic
TXT      @       v=spf1 include:sendgrid.net ~all  Automatic
TXT      _dmarc  v=DMARC1; p=quarantine;         Automatic
```

#### Step 7.2: Enable SSL/HTTPS

```
Vercel automatically provisions SSL certificates via Let's Encrypt.
Verify: https://outpitch.me should show secure lock icon.
```

#### Step 7.3: Configure CORS (if needed)

```javascript
// In your Next.js config (next.config.js)
module.exports = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: 'https://outpitch.me' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
        ],
      },
    ];
  },
};
```

---

## 5. Post-Deployment Checklist

### Immediate Verification (5 minutes)

- [ ] Homepage loads at https://outpitch.me
- [ ] SSL certificate is valid (green lock)
- [ ] Google OAuth login works
- [ ] Database connections successful (check logs)

### Feature Testing (15 minutes)

- [ ] Create agency account
- [ ] Create client workspace
- [ ] Configure workspace (Client DNA)
- [ ] Research a prospect (LinkedIn URL)
- [ ] Generate email with AI
- [ ] View personalization score
- [ ] Submit for approval
- [ ] Client approval workflow (magic link)
- [ ] Export approved emails

### Security Checklist

- [ ] All secrets in Doppler (not in code)
- [ ] Database using SSL
- [ ] Row-level security enabled
- [ ] Rate limiting configured
- [ ] CORS properly set
- [ ] No sensitive data in logs

### Monitoring Setup

- [ ] New Relic dashboard accessible
- [ ] Sentry error tracking active
- [ ] Vercel analytics enabled
- [ ] Database monitoring in DigitalOcean

---

## 6. Cost Breakdown

### Monthly Costs (First Year - Covered by Student Pack)

| Service | Monthly Cost | Annual Cost | Covered By |
|---------|-------------|-------------|------------|
| DigitalOcean PostgreSQL | $15 | $180 | $200 credit |
| DigitalOcean Redis | $15 | $180 | $200 credit |
| DigitalOcean Spaces | $5 | $60 | $200 credit |
| Vercel Pro (optional) | $0 | $0 | Free tier |
| SendGrid | $0 | $0 | Free tier |
| Domain (.me) | $0 | $0 | Namecheap free |
| SSL Certificate | $0 | $0 | Included |
| New Relic | $0 | $0 | Student pack |
| Doppler | $0 | $0 | Student pack |
| Sentry | $0 | $0 | Student pack |
| **TOTAL** | **$35** | **$420** | **$0 actual** |

### Ongoing Costs (After Student Pack)

| Service | Monthly Cost | Notes |
|---------|-------------|-------|
| DigitalOcean (DB + Redis + Spaces) | $35 | Can downgrade if needed |
| Vercel | $0 | Free tier sufficient for MVP |
| SendGrid | $0 | Free tier: 100/day |
| Domain | $2 | Namecheap renewal |
| AI APIs | $50-200 | Depends on usage |
| **TOTAL** | **$87-237** | Scales with usage |

---

## 7. Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check SSL mode
DATABASE_URL="postgresql://...?sslmode=require"

# Verify IP allowlist in DigitalOcean
# Add 0.0.0.0/0 temporarily for testing (remove after)
```

#### Build Fails on Vercel
```bash
# Check build logs in Vercel dashboard
# Common fixes:
1. Ensure all env vars are set
2. Check Node.js version (18+)
3. Verify prisma generate runs before build

# Add to package.json:
"scripts": {
  "postinstall": "prisma generate",
  "build": "prisma generate && next build"
}
```

#### Google OAuth Redirect Error
```
# Verify redirect URIs exactly match:
- No trailing slashes
- HTTPS (not HTTP) in production
- Include /api/auth/callback/google path
```

#### AI API Rate Limits
```
# Implement exponential backoff
# Add retry logic
# Cache responses where possible
# Consider upgrading API tier
```

### Support Resources

| Service | Support Link |
|---------|-------------|
| Vercel | https://vercel.com/help |
| DigitalOcean | https://www.digitalocean.com/support |
| Doppler | https://docs.doppler.com/ |
| NextAuth | https://next-auth.js.org/ |
| Prisma | https://www.prisma.io/docs/ |

---

## Next Steps

1. **Complete the AI Agent Instructions** in `SKILLS.md`
2. **Review Architecture** in `ARCHITECTURE.md`
3. **Set up API integrations** per `API_INTEGRATIONS.md`
4. **Implement database schema** from `DATABASE_SCHEMA.md`
5. **Configure AI prompts** using `PROMPT_TEMPLATES.md`

---

**Document Version:** 1.0  
**Last Updated:** February 2026  
**Questions?** Refer to individual service documentation or GitHub Student Pack support.
