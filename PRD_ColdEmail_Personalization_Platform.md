# Product Requirements Document
## Cold Email Personalization Platform for Sales Agencies

**Version:** 2.0  
**Date:** February 2026  
**Status:** Draft  

---

## Table of Contents

1. Overview
2. Problem Statement
3. Goals & Success Metrics
4. User Personas
5. Feature Requirements
6. User Flows
7. Technical Requirements
8. Data Sources & Integrations
9. Constraints & Risks
10. Release Criteria
11. Roadmap & Prioritization
12. Open Questions
13. Glossary

---

## 1. Overview

This platform is a web-based cold email personalization tool built specifically for sales agencies that manage outreach campaigns on behalf of multiple clients. The core premise is simple: a user inputs a prospect's LinkedIn URL, company name, or company website, and the platform automatically researches that prospect across multiple data sources, synthesizes meaningful buying signals, and generates a personalized cold email that sounds like it was written by a human — filtered through the specific brand voice, value proposition, and ICP of the client the agency is running outreach for.

The platform is multi-tenant. Each agency manages multiple client workspaces. Each workspace stores the client's tone, offer, ideal customer profile, and approved example emails. Every piece of generated content is shaped by that context.

---

## 2. Problem Statement

Sales agencies managing outreach for multiple clients face three critical challenges:

**The Personalization Paradox:** High-quality personalization requires 15–30 minutes of research per prospect. At scale (100+ prospects per day), this becomes impossible without sacrificing quality or burning out the team. Existing AI writing tools help with speed but not with depth — they pull surface-level data like a job title or company name rather than actual signals that indicate timing, pain points, or growth stage. Prospects recognize these emails immediately.

**Brand Voice Fragmentation:** Each client has distinct positioning, tone, and value props. Generic AI tools produce cookie-cutter output that sounds like the AI, not the client — damaging sender reputation and reply rates. Agencies manually context-switch between clients constantly, and a single off-brand email can erode weeks of client trust.

**Operational Chaos:** Agencies juggle multiple client workspaces, approval workflows, and campaign tracking across disconnected tools — spreadsheets, Notion, multiple AI subscriptions — creating version control nightmares, compliance risks, and no single source of truth for campaign status.

The gap in the market is a tool purpose-built for agencies that automates deep prospect research, generates emails filtered through each client's unique context, and wraps the entire workflow in a structured approval and tracking system.

---

## 3. Goals & Success Metrics

### 3.1 Business Goals (12-Month Horizon)

| Goal | Metric | Target | Measurement Method |
|------|--------|--------|--------------------|
| Product-Market Fit | Monthly Churn Rate | <5% | Stripe subscription analytics |
| Revenue Growth | MRR | $50K | Stripe dashboard |
| Market Position | NPS Score | >50 | Quarterly user surveys |
| Operational Efficiency | Support Tickets per User | <0.5/month | Intercom data |

### 3.2 User Outcome Goals

| Goal | Metric | Target | Measurement Method |
|------|--------|--------|--------------------|
| Research Efficiency | Time to Generate Email | <3 minutes | In-app timing + user surveys |
| Quality Assurance | First-Draft Approval Rate | >75% | Platform approval workflow data |
| Personalization Depth | Avg. Signals per Email | >3 | AI output analysis |
| Campaign Performance | Reply Rate vs. Baseline | +40% | Email sending integration data |
| Workspace Setup | Time to First Email | <30 minutes | Onboarding funnel analytics |
| Agency Capacity | Client Workspaces per AM | 5–20 | Platform usage data |

### 3.3 Technical Goals

| Goal | Metric | Target | Measurement Method |
|------|--------|--------|--------------------|
| System Reliability | Uptime | 99.9% | Status page + monitoring |
| Data Freshness | Signal Detection Latency | <24 hours | Data pipeline logs |
| Generation Quality | Hallucination Rate | <2% | Human review sampling |
| Scalability | Concurrent Users | 500+ | Load testing results |

---

## 4. User Personas

### Persona 1: Agency Owner / Founder
**Name:** Marcus, 38, founder of a 12-person B2B lead generation agency ($2.4M ARR)  
**Goal:** Scale client capacity without linear headcount growth; create competitive differentiation through "AI-powered personalization" positioning  
**Pain Points:** Current team spends 60% of time on research, 40% on writing; clients complain emails "sound robotic" despite using AI tools; losing pitches to agencies promising AI outreach  
**Success Metrics:** Client capacity per account manager, reply rate improvements, team utilization rates  
**Tech Profile:** Uses HubSpot, Slack, Notion. Values integrations and clean UX over feature depth.  
**What he needs:** A platform he can white-label and present to clients as his agency's proprietary technology, with reporting he can use in client QBRs

### Persona 2: Account Manager (Power User)
**Name:** James, 28, Senior AM managing 4 clients simultaneously  
**Daily Workflow:** Reviews 50+ prospects per client campaign, writes/edits 20–30 personalized emails, coordinates client approval on messaging, reports on campaign performance  
**Goals:** Hit weekly email output targets without sacrificing quality; get client approval on first draft; identify "hot" prospects through signal detection  
**Pain Points:** Context-switching between 4 different client voices is mentally exhausting; explaining *why* an email is personalized to clients (transparency gap); managing approval status across email threads and Slack  
**Success Metrics:** Emails generated per hour, approval rate on first draft, client satisfaction scores  
**Tech Profile:** Lives in browser tabs. Wants keyboard shortcuts, bulk actions, and a fast approval workflow.

### Persona 3: End Client (Client of the Agency)
**Name:** Sarah, CRO at a B2B SaaS startup (client of the agency)  
**Interaction Model:** Doesn't use the platform daily; accesses via white-labeled portal for approvals and reporting  
**Goals:** Maintain brand integrity in all outbound; understand what signals triggered specific outreach angles; track ROI on agency spend  
**Pain Points:** Previous agencies sent embarrassing emails with wrong company references; no visibility into outreach until replies (or complaints) come in; can't tell if "personalization" is real or just mail-merge  
**What she needs:** Confidence that every email sent on her behalf sounds human, on-brand, and relevant — with transparency into why each email was written the way it was

---

## 5. Feature Requirements

### 5.1 Agency Dashboard (Must Have)

The top-level view when an agency logs in. Displays all active client workspaces with summary stats — emails generated this week, pending reviews, and recent activity. Agencies can create, edit, archive, or switch between client workspaces from this view.

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| AG-001 | Agency onboarding flow | New agency can sign up, configure billing, and invite team members within 10 minutes | P0 |
| AG-002 | Client workspace creation | Agency admin can create unlimited client workspaces with unique names, logos, and colors | P0 |
| AG-003 | Role-based access control | Roles: Agency Admin, Account Manager, Viewer. Permissions matrix enforced for each role | P0 |
| AG-004 | Workspace isolation | Data leakage prevention: users cannot see prospects, emails, or settings from workspaces they don't have access to | P0 |
| AG-005 | Team member invitation | Invite via email with role assignment; supports bulk invite via CSV | P1 |
| AG-006 | Usage tracking per workspace | Dashboard shows emails generated, prospects researched, and team activity per client | P1 |

**Technical Notes:** Implement row-level security (RLS) at database level for workspace isolation. Consider soft-delete for client workspaces — retain data for 30 days post-deletion.

---

### 5.2 Client Workspace Configuration (Must Have)

Each client workspace stores the full context needed to personalize and generate emails on that client's behalf. This is the foundation of the platform's quality advantage — referred to internally as the "Client DNA" system.

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| CC-001 | Tone of voice configuration | Free-text field (min 100 chars) describing voice + dropdown for base style (Professional, Casual, Aggressive, Consultative) | P0 |
| CC-002 | Value proposition input | Structured fields: Primary Offer, Target Pain Point, Unique Differentiator, Social Proof/Results | P0 |
| CC-003 | ICP definition | Fields: Industry, Company Size, Role Titles, Key Challenges, Buying Triggers | P0 |
| CC-004 | Example email library | Upload 5–20 example emails per client; system uses these for few-shot prompting and tone calibration | P0 |
| CC-005 | Email structure preferences | Length preference (short/medium/long), CTA type, closing style | P1 |
| CC-006 | "Do Not Mention" guardrails | Text field for topics, competitor names, or phrases to never include | P1 |
| CC-007 | Configuration completeness score | Visual indicator (0–100%) showing if config is sufficient for quality generation; blocks generation below 60% | P1 |

**Configuration Completeness Scoring:** Real-time indicator shown in the workspace sidebar throughout setup. Below 60% = red, generation blocked. 60–80% = yellow with specific suggestions. 80%+ = green, workspace ready. If a user tries to exit setup early, the system prompts: "Save as Draft" vs. "Continue Setup."

---

### 5.3 Prospect Research Engine (Must Have)

The core intelligence of the platform. When a user inputs a LinkedIn profile URL, company name, or company website URL, the system automatically pulls data from multiple sources and synthesizes it into a structured Prospect Brief.

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| RE-001 | Multi-source input | Accept: LinkedIn profile URL, company website URL, company name (with LinkedIn search fallback) | P0 |
| RE-002 | LinkedIn profile extraction | Current role, tenure, previous roles, recent activity/posts, skills | P0 |
| RE-003 | Company website analysis | Homepage messaging, about page, recent blog posts, leadership changes | P0 |
| RE-004 | Job posting intelligence | Active job listings, hiring velocity (new posts in last 30 days), role categories, seniority levels | P0 |
| RE-005 | Signal synthesis | AI-generated summary of "Why now?" signals with confidence scores per signal | P0 |
| RE-006 | Manual research notes | Text field for AM to add insights not captured by automation | P1 |
| RE-007 | Data freshness indicator | Timestamp showing when each data point was last updated | P1 |

**Signal Categories to Detect:**

| Signal Type | Data Source | Example Trigger |
|-------------|-------------|-----------------|
| Growth Mode | Job postings | 5+ new sales hires in 60 days |
| Leadership Change | LinkedIn | New VP Sales hired within last 30 days |
| Funding Event | Website/News | Series B announced |
| Rebranding | Website monitoring | New homepage messaging, logo change |
| Expansion | Job postings | First hires in new geography |
| Pain Indicator | Job postings | Hiring for role that signals a gap (e.g., "first sales hire" = no outbound system) |
| Engagement Opportunity | LinkedIn activity | Prospect posted about a challenge relevant to client's offer |

**Technical Notes:** LinkedIn data via Proxycurl API. Website scraping via ScrapingBee or similar. Job postings via JSearch or Indeed API. Rate limiting: max 100 research requests per day per agency in MVP. Research pipeline runs asynchronously via job queue (Redis/Bull) with WebSocket/SSE updates to the UI.

---

### 5.4 AI Email Generation (Must Have)

Using the Prospect Brief and the active Client Workspace context, the system generates a personalized cold email.

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| GE-001 | Context-aware generation | Email must reference at least 2 detected signals and match client's tone/voice config | P0 |
| GE-002 | Multiple angle options | Generate 3 distinct angle variations per prospect (e.g., "growth hiring," "new role," "industry trend") | P0 |
| GE-003 | Regeneration with feedback | "Try again" button with optional text feedback (e.g., "make it shorter," "more direct") | P0 |
| GE-004 | Length configuration | Short (50–75 words), Medium (100–150), Long (200+) | P1 |
| GE-005 | CTA customization | Dropdown: book meeting, reply for info, download resource | P1 |
| GE-006 | Edit in place | Inline editing of generated email with version history | P1 |

**Generation Pipeline:**

```
Input: Prospect Data + Client DNA
↓
Signal Prioritization (AI ranks signals by relevance to client's ICP)
↓
Angle Selection (Top 3 angles based on signal-ICP match)
↓
Draft Generation (Few-shot prompting with client example emails)
↓
Quality Filter (Hallucination check, tone match verification)
↓
Personalization Scoring (Score based on signal usage, tone, specificity)
↓
Output: 3 Email Variants + Score Breakdown
```

**Technical Notes:** Output validation layer fact-checks generated claims against source data before returning to user. Cache generated emails for 24 hours to reduce API costs on regeneration requests.

---

### 5.5 Personalization Score & Transparency System (Must Have)

After each email is generated, the platform displays a personalization score with a full breakdown. This gives account managers confidence in the output and gives agencies a tangible quality metric to share with clients.

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| PS-001 | Composite score display | 0–100 score with color coding (red: <60, yellow: 60–80, green: 80+) | P0 |
| PS-002 | Score breakdown | Expandable: Signal Count (30 pts), Relevance (30 pts), Tone Match (20 pts), Specificity (20 pts) | P0 |
| PS-003 | Signal highlighting | Visual indicators in email text showing which phrases map to which detected signals | P0 |
| PS-004 | "Why this angle" explanation | 1–2 sentence AI rationale for why this angle was chosen for this prospect | P0 |
| PS-005 | Improvement suggestions | If score <70, specific recommendations shown (e.g., "Add manual research note about recent webinar") | P1 |

**Scoring Algorithm:**

| Component | Max Points | Calculation |
|-----------|------------|-------------|
| Signal Count | 30 | 10 pts per signal used (max 3) |
| Signal Relevance | 30 | AI judgment of signal-prospect-offer alignment |
| Tone Match | 20 | Embedding similarity to client example emails |
| Specificity | 20 | Presence of specific details (names, numbers, dates) vs. generic statements |

---

### 5.6 Email Review & Approval Workflow (Must Have)

Agencies need a structured QA layer before emails are sent or exported. Nothing leaves the platform without proper sign-off.

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| AP-001 | Submit for approval | One-click send to client reviewer with optional context note | P0 |
| AP-002 | Client notification | Email to reviewer with secure magic link to white-labeled review portal; no account creation required | P0 |
| AP-003 | Review actions | Client can: Approve, Approve with Edits, Request Changes, Reject (with required reason) | P0 |
| AP-004 | Approval status dashboard | Kanban: Draft → Pending Approval → Approved → Sent/Rejected | P0 |
| AP-005 | Inline editing for reviewers | Client can edit email directly in review portal with tracked changes visible to AM | P1 |
| AP-006 | Version comparison | Side-by-side view of original AI output vs. client edits | P1 |
| AP-007 | Bulk approval | Select multiple emails for batch approve/reject | P1 |
| AP-008 | Approval audit log | Timestamped record of all approval actions, edits, and comments | P1 |
| AP-009 | Inactivity escalation | 24h no response → reminder to reviewer; 48h → escalation to agency owner; 7 days → auto-expire | P1 |

**Technical Notes:** Magic link authentication for external client reviewers (token expires in 7 days). White-labeled review portal displays client's configured logo and colors. Email notifications via SendGrid with white-label domain support.

---

### 5.7 Campaign Management & Tracking (Must Have)

| ID | Requirement | Acceptance Criteria | Priority |
|----|-------------|---------------------|----------|
| TR-001 | Campaign creation | Group emails with a name, goal, target date range, and ICP | P0 |
| TR-002 | Email status tracking | Statuses: Generated, In Review, Approved, Sent, Replied | P0 |
| TR-003 | Volume tracking | Count of emails generated, approved, and exported per client/campaign | P0 |
| TR-004 | CSV/text export | Export approved emails as CSV or individual .txt files | P0 |
| TR-005 | Performance dashboard | Charts: emails sent (7/30/90 days), reply rate trend, top-performing angles | P1 |
| TR-006 | Sending integrations | Push to Apollo, Outreach, Instantly, Smartlead via API | P1 |
| TR-007 | Client reporting export | PDF/CSV of monthly activity for client QBRs | P1 |

**Integration Priority:** Apollo.io → Outreach → Salesloft → Instantly → Smartlead

---

### 5.8 White-Label Mode (Must Have)

Agencies can present the platform under their own branding when sharing access with end clients. This turns the tool from a SaaS subscription into infrastructure — reinforcing the agency relationship and improving retention.

Key requirements: agency logo and brand colors replace all platform branding, shared subdomain in V1 (clientname.agencyname.com), custom domain support in Phase 2, end clients can be granted view-only or reviewer access to their specific workspace, all email notifications sent from the agency's configured sender domain.

---

### 5.9 Bulk Prospect Upload (Nice to Have — Phase 2)

Upload a CSV of prospect LinkedIn URLs or company names. System processes the list asynchronously and notifies the user when the batch is ready for review. Target: 100 emails processed in under 30 minutes.

---

### 5.10 Advanced Features (Future)

| ID | Feature | Description |
|----|---------|-------------|
| AD-001 | A/B testing | Test 2 angles across 50 prospects each; auto-winner selection |
| AD-002 | CRM sync | Two-way sync with HubSpot/Salesforce |
| AD-003 | Signal alert system | Proactive notifications when saved prospects trigger new signals |
| AD-004 | Reply sentiment analysis | AI-classified reply sentiment (positive/neutral/negative) |
| AD-005 | Multi-language support | Generate emails in Spanish, German, French |
| AD-006 | AI learning per workspace | Surface which signal types generate the most replies per client's ICP |

---

## 6. User Flows

### Flow 1: Agency Onboarding

1. Agency owner signs up (Google OAuth or email/password)
2. Email verification (token expires in 24 hours; resend flow available)
3. 3-step onboarding wizard: Agency name, team size, primary use case
4. If team size >20, flag for sales outreach
5. Agency dashboard shown in empty state with "Create Your First Client Workspace" CTA and onboarding checklist (0/3 steps: Workspace → Config → First Email)
6. Optional: invite team members with role assignment (bulk invite via CSV supported)

**Edge Case — Invitee Already Has Account:** If email belongs to a different agency, show error: "User already associated with another agency. Contact support to transfer."

---

### Flow 2: Setting Up a Client Workspace

1. From agency dashboard, click "New Workspace"
2. Step 1: Client name, industry, optional logo upload
3. Step 2: Tone of voice — base style dropdown + descriptive text (min 100 chars). Helper text: "Describe how this client speaks. Avoid generic terms like 'professional.'"
4. Step 3: Value proposition — Primary Offer, Pain Point Solved, Differentiator, Social Proof. Helper text: "Be specific: 'We reduce sales cycle by 30%' not 'We improve sales.'"
5. Step 4: ICP — target industries, company sizes, role titles, key challenges
6. Step 5: Upload or paste 5–20 example emails (minimum 5 required)
7. Step 6: Guardrails — "do not mention" topics, competitor restrictions (optional)
8. Configuration completeness score shown throughout; below 60% blocks generation
9. If user exits early: prompt to "Save as Draft" or "Continue Setup"

---

### Flow 3: Researching a Prospect and Generating an Email

1. Inside a client workspace, click "New Email"
2. Paste a LinkedIn URL, company website URL, or type a company name
3. Input validation runs (URL format check, reachability check)
4. Research pipeline triggered asynchronously; progress shown (0–100% with status messages)
5. Prospect Brief displayed: signals detected sorted by recency, personalization angles suggested, source and confidence per signal
6. AM reviews brief — can remove signals, add manual notes, or regenerate
7. If fewer than 2 signals detected: warning shown with options (add manual context, generate anyway, save and retry later)
8. Click "Generate Email"
9. 3 angle variants generated; each shows subject line, email body, personalization score, and signal breakdown
10. AM can switch between variants, edit inline, regenerate with feedback text, or proceed to approval

---

### Flow 4: Client Approval

1. AM clicks "Request Approval" on a reviewed email
2. Approval modal: select reviewer (workspace members or external email), add optional context note, set urgency (Normal 24h / Urgent 4h)
3. System sends white-labeled email to reviewer with magic link (expires in 7 days)
4. Reviewer sees: "Why this prospect" summary (signals detected), full email with signal highlights, optional inline editing, and approve / approve with edits / reject actions
5. On Approve: status → `approved`, AM notified in-app and by email
6. On Reject: reviewer must select reason (Off-brand / Wrong angle / Factually incorrect / Other + text); AM notified with reason
7. If no response in 24h: reminder sent. 48h: escalation to agency owner. 7 days: auto-expire, email returns to AM queue

---

### Flow 5: Bulk Generation (Phase 2)

1. Navigate to "Bulk Upload" inside a workspace
2. Upload CSV with prospect LinkedIn URLs or company names (one per row)
3. System validates file format and confirms upload with estimated processing time
4. Processing runs asynchronously; user notified by in-app notification and email on completion
5. Batch appears in Review Queue with all generated emails and individual scores
6. AM reviews and approves/rejects individually or uses bulk approval

---

### Edge Cases

**Partial data failure:** If LinkedIn is unavailable (private profile), continue with website and job postings, showing: "Limited LinkedIn data. Personalization based on company signals." If website is also blocked, prompt: "Add website context manually?" with a free-text input. If all sources fail, show error with "Try Manual Research Mode."

**Low personalization score:** If a generated email scores below 60, block approval and surface specific improvement suggestions. If score is 60–74, show yellow warning but allow submission.

**Conflicting tone signals:** If example emails contradict the selected tone preset during workspace setup, flag the conflict and ask the agency to confirm which takes precedence.

**AI hallucination detected:** Fact-check layer flags a claim not found in source data — highlight the claim in red, block approval, and prompt to regenerate.

**Repeated rejections:** If a client rejects 3+ consecutive emails for the same workspace, alert the agency owner: "Client [Name] rejecting frequently. Review workspace configuration?"

---

## 7. Technical Requirements

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                              │
│  React/Next.js App Router | Tailwind CSS | Vercel Hosting   │
│  - Agency Dashboard (Internal)                              │
│  - Client Review Portal (White-labeled)                     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                      API GATEWAY                             │
│  Next.js API Routes | Rate Limiting | Auth Middleware       │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
┌───────▼───────┐    ┌────────▼────────┐   ┌──────▼──────┐
│  WORKSPACE    │    │ RESEARCH ENGINE │   │   AI CORE   │
│    SERVICE    │    │                 │   │             │
│  Tenant Mgmt  │    │  LinkedIn API   │   │  Claude /   │
│  User Roles   │    │  Web Scraper    │   │  GPT-4      │
│  Billing      │    │  Job Aggregator │   │  Prompt Eng │
│               │    │  Signal Analysis│   │             │
└───────────────┘    └─────────────────┘   └─────────────┘
        │                     │                     │
        └─────────────────────┼─────────────────────┘
                              │
┌─────────────────────────────▼─────────────────────────────┐
│                        DATA LAYER                            │
│  PostgreSQL (Tenant data) | Redis (Cache) | S3 (Assets)   │
│  Row-level security for multi-tenancy                       │
│  Encrypted at rest (AES-256)                                │
└────────────────────────────────────────────────────────────┘
```

### Data Model

```sql
-- Tenancy & Access
agencies (id, name, billing_status, created_at)
workspaces (id, agency_id, client_name, config_json, branding_settings)
users (id, email, agency_id, role, workspace_access[])
workspace_members (workspace_id, user_id, role)

-- Client DNA
client_configs (workspace_id, tone_voice, value_prop, icp_json, example_emails[])
guardrails (workspace_id, prohibited_topics[])

-- Research & Prospects
prospects (id, workspace_id, linkedin_url, company_name, raw_data_json, signals_json, researched_at)
signals (id, prospect_id, type, description, source, confidence, detected_at)

-- Email Generation
emails (id, prospect_id, workspace_id, generated_content, angle_used, personalization_score,
        score_breakdown_json, status, created_by)
email_versions (email_id, content, edited_by, created_at)

-- Workflow
approvals (email_id, requested_by, reviewer_email, status, comments, decided_at)
approval_audit (approval_id, action, actor, timestamp)

-- Tracking
campaigns (id, workspace_id, name, created_at)
campaign_emails (campaign_id, email_id, sent_at, reply_status, reply_sentiment)
```

### Authentication & Multi-Tenancy

Authentication via email/password and Google OAuth. Magic link authentication for external client reviewers (no account creation required). Role-based access: Agency Owner, Account Manager, Client Viewer. Data is strictly isolated per agency via row-level security — no cross-agency data access. White-label subdomains handled via DNS configuration and tenant detection middleware.

### AI Integration

Primary model: Claude (Anthropic API) with GPT-4 as fallback — final model selection to be determined by head-to-head quality evaluation (see Open Questions). Each generation request includes the Prospect Brief, the full Client Workspace context, and the email structure instructions. System prompt is constructed dynamically per generation using client tone, ICP, and example emails. Personalization score is generated by a secondary AI evaluation call. Output validation layer fact-checks all generated claims against source data before returning to user.

### Data & Storage

Prospect Briefs are cached per prospect URL for 7 days to avoid redundant research calls. Generated emails are stored and associated with the prospect, workspace, and campaign. Client Workspace configurations are versioned so changes don't retroactively affect previously generated emails. All data encrypted at rest (AES-256) and in transit (TLS 1.3). Prospect data auto-purged after 90 days unless saved; configurable per workspace.

### Security & Compliance

| Requirement | Implementation |
|-------------|----------------|
| Data Encryption | AES-256 at rest, TLS 1.3 in transit |
| Authentication | Google OAuth + email magic links |
| Authorization | RBAC; row-level security in PostgreSQL |
| Audit Logging | All data access logged with user ID, timestamp, IP |
| GDPR Compliance | Right to deletion (30-day purge), data export (JSON download) |
| Data Retention | Prospect data auto-purged after 90 days unless saved; configurable per workspace |

### Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load (Dashboard) | <2 seconds | Lighthouse |
| Research Request | <60 seconds end-to-end | In-app timer |
| Email Generation | <20 seconds | In-app timer |
| API Response (p95) | <500ms | APM monitoring |
| Concurrent Users | 500+ | Load testing |
| Bulk Processing | 100 emails in <30 minutes | Job queue logs |

---

## 8. Data Sources & Integrations

### API Integrations

| Service | Purpose | Integration Type | Cost Estimate | Fallback |
|---------|---------|------------------|---------------|---------|
| Proxycurl | LinkedIn profile data | REST API | ~$0.01/profile | Manual profile paste |
| ScrapingBee | Website scraping | REST API | ~$0.005/page | Manual website input |
| JSearch/Indeed | Job posting data | REST API | Free tier: 100/day | LinkedIn Jobs only |
| Claude (Anthropic) | Email generation (primary) | API | ~$0.02–0.04/email | GPT-4 fallback |
| OpenAI GPT-4 | Email generation (fallback) | API | ~$0.03–0.06/email | Claude primary |
| SendGrid | Transactional email | SMTP/API | ~$0.0001/email | Postmark fallback |
| Stripe | Billing | SDK | 2.9% + $0.30/txn | — |

### Email Sending Integrations (Phase 2)

Integrations built using OAuth where available (Gmail, HubSpot) and API key authentication where not (Instantly, Smartlead, Apollo). Each integration allows approved emails to be pushed directly to the connected platform as drafts or scheduled sends. Priority order: Apollo.io → Outreach → Salesloft → Instantly → Smartlead.

---

## 9. Constraints & Risks

### Technical Constraints

| Constraint | Impact | Mitigation |
|------------|--------|------------|
| LinkedIn ToS prohibits scraping | Risk of API shutdown | Use Proxycurl; build manual input fallback; diversify data sources |
| AI hallucination in generation | Brand damage, factual errors | Output validation layer; fact-check against source data; human-in-loop approval |
| API rate limits | Throttling during peak usage | Queue system with retry logic; aggressive caching; usage alerts |
| Multi-tenant data isolation | Security breach risk | RLS at database level; automated isolation testing; quarterly security audits |

### Business Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Agencies export data and cancel | Medium | High | Build workflow lock-in via approval system and tracking; annual contracts |
| Clients bypass agency for direct platform access | Low | High | White-label reinforces agency relationship; no direct prospecting features for end clients |
| AI quality plateau (emails feel same-y at scale) | Medium | Medium | Continuous prompt engineering; angle diversification; human feedback loop |
| Competitor with deeper pockets enters | Medium | High | Agency-specific workflows (multi-tenancy, approval) as moat; community building |

### Compliance Risks

Agencies using the platform are responsible for ensuring their outreach complies with CAN-SPAM, GDPR, and other applicable regulations. The platform generates emails — it does not send them directly in V1, which reduces direct compliance exposure. Terms of service must clearly prohibit spam use. Educational content on compliant outreach practices should be included in onboarding.

---

## 10. Release Criteria

### MVP Launch (Month 3)

- [ ] Agency can onboard and create 3 client workspaces in under 30 minutes
- [ ] Account manager can research a prospect and generate 3 email variations in under 3 minutes
- [ ] Personalization score displays with accurate signal breakdown
- [ ] Client approval workflow completes end-to-end (submit → notify → approve → export)
- [ ] Zero critical security vulnerabilities (penetration test passed)
- [ ] 99.5% uptime over 2-week beta period with 10+ beta agencies

### GA Release (Month 6)

- [ ] 10 paying agency customers with >80% monthly active usage
- [ ] Average personalization score >75 across all generated emails
- [ ] First-draft approval rate >60% (measured via workflow data)
- [ ] Integration with at least 2 email sending platforms (Apollo + one other)
- [ ] White-label portal live with 3+ agency customizations active

---

## 11. Roadmap & Prioritization

### Phase 1 — Core Product (0–3 months)
The goal of Phase 1 is a working product that agencies can use to generate, review, and export personalized emails.

- Agency account creation, authentication, and team management
- Multi-client workspace setup with full Client DNA configuration
- Prospect research engine (LinkedIn via Proxycurl, company website, job postings)
- AI email generation with 3 angle variants and personalization score
- Signal highlighting and "why this angle" transparency layer
- Review and approval workflow with magic link client portal
- Campaign organization and CSV export
- Basic white-label (logo + brand colors)

### Phase 2 — Growth & Integration (3–6 months)
The goal of Phase 2 is to reduce friction and deepen the platform's value within agency workflows.

- Bulk prospect upload and async processing
- Sending integrations (Apollo, HubSpot, Instantly)
- White-label custom subdomains
- Client viewer access (read-only workspace login for end clients)
- Approval audit log and version comparison UI
- Improved personalization scoring with historical benchmarks per workspace
- Client reporting export (PDF/CSV for QBRs)

### Phase 3 — Intelligence Layer (6–12 months)
The goal of Phase 3 is to make the platform smarter over time using usage data.

- Reply tracking and signal performance analytics
- AI learning per workspace (surfaces which signal types generate the most replies per client's ICP)
- A/B variant testing for subject lines and openers
- Signal alert system (proactive notifications for saved prospects)
- Multi-language email generation
- Advanced white-label with full custom domain support

---

## 12. Open Questions

1. **LinkedIn API:** Confirm Proxycurl terms allow commercial use at intended scale. Explore Clearbit and ZoomInfo as backup data providers.
2. **AI Model Selection:** Run head-to-head quality test (Claude vs. GPT-4) with 20–30 real agency users before finalizing primary model. Evaluate on tone accuracy, hallucination rate, and output speed.
3. **Pricing Strategy:** Validate willingness to pay at $500/month per agency + $50/client workspace vs. usage-based pricing. Survey 10 target agencies before launch.
4. **Compliance Review:** Legal review of email generation output to confirm no automatic CAN-SPAM violation triggers in the generated content.
5. **White-Label V1 Scope:** Confirm whether shared subdomain (client.agencyname.platform.com) is sufficient for MVP or if custom subdomain (client.agencyname.com) is a hard requirement for early adopters.

---

## 13. Glossary

| Term | Definition |
|------|------------|
| Agency | The sales agency using the platform to run outreach on behalf of clients |
| Client | The end client whose brand and voice is being represented in outreach |
| Workspace | Isolated container for a single client's data, config, and emails |
| Client DNA | Stored configuration: tone, value prop, ICP, example emails, guardrails |
| Signal | A detected event or data point indicating a timely outreach opportunity |
| Prospect Brief | Synthesized research output shown to the AM before email generation |
| Angle | The specific narrative approach for an email (e.g., "hiring growth," "new leadership") |
| Personalization Score | 0–100 rating of email quality based on signal usage, tone match, and specificity |
| White-Label | Custom-branded review portal shown to end clients under the agency's branding |
| Magic Link | Passwordless authentication link sent to client reviewers; no account creation required |
| Hallucination | An AI-generated claim not supported by the source research data |

---

*Document Owner: Product Lead*  
*Version 2.0 — Last Updated: February 2026*  
*Next Review: Sprint Planning (bi-weekly updates expected)*
