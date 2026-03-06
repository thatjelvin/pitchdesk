# Outpitch - Database Schema

**Version:** 1.0  
**Date:** February 2026  
**Database:** PostgreSQL 15+ with pgvector extension

---

## Table of Contents

1. [Schema Overview](#1-schema-overview)
2. [Entity Relationship Diagram](#2-entity-relationship-diagram)
3. [Table Definitions](#3-table-definitions)
4. [Indexes](#4-indexes)
5. [Row-Level Security](#5-row-level-security)
6. [Triggers & Functions](#6-triggers--functions)
7. [Migration Scripts](#7-migration-scripts)

---

## 1. Schema Overview

### Design Principles

- **Multi-tenancy:** All tables include `agency_id` or `workspace_id` for isolation
- **Audit trails:** `created_at` and `updated_at` on all tables
- **Soft deletes:** `deleted_at` for recoverable deletions
- **JSON flexibility:** Dynamic configurations stored as JSONB
- **Referential integrity:** Foreign keys with appropriate cascade rules

### Extensions Required

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";
```

---

## 2. Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              TENANCY LAYER                                   │
│                                                                              │
│  ┌─────────────┐       ┌─────────────┐       ┌─────────────┐                │
│  │   agencies  │◀──────│    users    │       │  workspace_ │                │
│  │             │       │             │       │   members   │                │
│  │ • id (PK)   │       │ • id (PK)   │       │             │                │
│  │ • name      │       │ • email     │       │ • user_id   │──┐             │
│  │ • owner_id  │──────▶│ • agency_id │◀──────│ • workspace │  │             │
│  │ • stripe_   │       │ • role      │       │   _id (FK)   │  │             │
│  │   cust_id   │       │             │       │ • role      │  │             │
│  └─────────────┘       └─────────────┘       └─────────────┘  │             │
│                                                               │             │
└───────────────────────────────────────────────────────────────┼─────────────┘
                                                                │
┌───────────────────────────────────────────────────────────────┼─────────────┐
│                         WORKSPACE LAYER                        │             │
│                                                                │             │
│  ┌─────────────┐       ┌─────────────┐       ┌─────────────┐   │             │
│  │  workspaces │◀──────│workspaces_  │       │   guardrails│   │             │
│  │             │       │   config    │       │             │   │             │
│  │ • id (PK)   │◀──────│ • workspace │       │ • workspace │◀──┘             │
│  │ • agency_id │       │   _id (FK)  │       │   _id (FK)   │                 │
│  │ • name      │       │ • tone_     │       │ • topics[]  │                 │
│  │ • client_   │       │   voice     │       │             │                 │
│  │   name      │       │ • value_    │       │             │                 │
│  │ • branding  │       │   prop      │       │             │                 │
│  └──────┬──────┘       │ • icp       │       └─────────────┘                 │
│         │              │ • examples  │                                       │
│         │              └─────────────┘                                       │
│         │                                                                    │
│         │              ┌─────────────┐       ┌─────────────┐                 │
│         └─────────────▶│   example_  │       │   campaigns │                 │
│                        │   emails    │       │             │                 │
│                        │             │       │ • id (PK)   │                 │
│                        │ • workspace │◀──────│ • workspace │                 │
│                        │   _id (FK)  │       │   _id (FK)   │                 │
│                        │ • content   │       │ • name      │                 │
│                        │ • subject   │       │ • status    │                 │
│                        └─────────────┘       └──────┬──────┘                 │
│                                                     │                        │
└─────────────────────────────────────────────────────┼────────────────────────┘
                                                      │
┌─────────────────────────────────────────────────────┼────────────────────────┐
│                         CORE DATA LAYER              │                        │
│                                                      │                        │
│  ┌─────────────┐       ┌─────────────┐       ┌──────┴──────┐                 │
│  │  prospects  │◀──────│   emails    │◀──────│ campaign_   │                 │
│  │             │       │             │       │   emails    │                 │
│  │ • id (PK)   │       │ • id (PK)   │       │             │                 │
│  │ • workspace │◀──────│ • prospect  │       │ • campaign  │                 │
│  │   _id (FK)  │       │   _id (FK)  │       │   _id (FK)   │                 │
│  │ • linkedin  │       │ • workspace │       │ • email_id  │                 │
│  │   _url      │       │   _id (FK)  │       │             │                 │
│  │ • company   │       │ • content   │       │             │                 │
│  │   _name     │       │ • score     │       │             │                 │
│  │ • raw_data  │       │ • status    │       │             │                 │
│  └──────┬──────┘       │ • angle     │       └─────────────┘                 │
│         │              └──────┬──────┘                                       │
│         │                     │                                              │
│         │              ┌──────┴──────┐       ┌─────────────┐                 │
│         │              │   email_    │       │  approvals  │                 │
│         │              │   versions  │       │             │                 │
│         │              │             │       │ • id (PK)   │                 │
│         │              │ • email_id  │◀──────│ • email_id  │                 │
│         │              │   (FK)      │       │   (FK)      │                 │
│         │              │ • content   │       │ • token     │                 │
│         │              │ • edited_by │       │ • reviewer  │                 │
│         │              └─────────────┘       │   _email    │                 │
│         │                                    │ • status    │                 │
│         │                                    └─────────────┘                 │
│         │                                                                    │
│         │              ┌─────────────┐                                       │
│         └─────────────▶│   signals   │                                       │
│                        │             │                                       │
│                        │ • id (PK)   │                                       │
│                        │ • prospect  │                                       │
│                        │   _id (FK)  │                                       │
│                        │ • type      │                                       │
│                        │ • desc      │                                       │
│                        │ • conf      │                                       │
│                        └─────────────┘                                       │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│                         AUDIT & LOGGING LAYER                                │
│                                                                              │
│  ┌─────────────┐       ┌─────────────┐       ┌─────────────┐                 │
│  │   audit_    │       │   ai_usage  │       │  email_     │                 │
│  │   logs      │       │             │       │   logs      │                 │
│  │             │       │ • id (PK)   │       │             │                 │
│  │ • id (PK)   │       │ • workspace │       │ • id (PK)   │                 │
│  │ • user_id   │       │   _id (FK)  │       │ • email_id  │                 │
│  │ • action    │       │ • model     │       │ • event     │                 │
│  │ • entity    │       │ • tokens    │       │ • timestamp │                 │
│  │ • details   │       │ • cost      │       │             │                 │
│  └─────────────┘       └─────────────┘       └─────────────┘                 │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Table Definitions

### 3.1 Agencies

```sql
CREATE TABLE agencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    owner_id UUID NOT NULL,
    billing_email VARCHAR(255),
    billing_status VARCHAR(50) DEFAULT 'trial', -- trial, active, past_due, cancelled
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    subscription_plan VARCHAR(50) DEFAULT 'starter', -- starter, growth, enterprise
    subscription_status VARCHAR(50) DEFAULT 'inactive',
    trial_ends_at TIMESTAMP WITH TIME ZONE,
    branding JSONB DEFAULT '{}',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_agencies_owner ON agencies(owner_id);
CREATE INDEX idx_agencies_stripe_customer ON agencies(stripe_customer_id);
CREATE INDEX idx_agencies_deleted_at ON agencies(deleted_at) WHERE deleted_at IS NULL;
```

### 3.2 Users

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    image VARCHAR(500),
    email_verified TIMESTAMP WITH TIME ZONE,
    agency_id UUID REFERENCES agencies(id) ON DELETE SET NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'VIEWER', -- AGENCY_ADMIN, ACCOUNT_MANAGER, VIEWER
    permissions JSONB DEFAULT '{}',
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_agency ON users(agency_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

### 3.3 Workspaces

```sql
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    client_name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    description TEXT,
    branding JSONB DEFAULT '{
        "logo": null,
        "primaryColor": "#007bff",
        "secondaryColor": "#6c757d",
        "favicon": null
    }',
    status VARCHAR(50) DEFAULT 'draft', -- draft, active, archived
    config_completeness_score INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    UNIQUE(agency_id, slug)
);

CREATE INDEX idx_workspaces_agency ON workspaces(agency_id);
CREATE INDEX idx_workspaces_status ON workspaces(status);
CREATE INDEX idx_workspaces_deleted_at ON workspaces(deleted_at) WHERE deleted_at IS NULL;
```

### 3.4 Workspace Members

```sql
CREATE TABLE workspace_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'VIEWER', -- ADMIN, EDITOR, VIEWER
    invited_by UUID REFERENCES users(id),
    invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    joined_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(workspace_id, user_id)
);

CREATE INDEX idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
```

### 3.5 Workspace Config (Client DNA)

```sql
CREATE TABLE workspace_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL UNIQUE REFERENCES workspaces(id) ON DELETE CASCADE,
    
    -- Tone of Voice
    tone_voice_description TEXT NOT NULL DEFAULT '',
    tone_voice_style VARCHAR(50) DEFAULT 'professional', -- professional, casual, aggressive, consultative
    
    -- Value Proposition
    value_prop JSONB DEFAULT '{
        "primaryOffer": "",
        "painPointSolved": "",
        "differentiator": "",
        "socialProof": ""
    }',
    
    -- ICP
    icp JSONB DEFAULT '{
        "industries": [],
        "companySizes": [],
        "roleTitles": [],
        "keyChallenges": [],
        "buyingTriggers": []
    }',
    
    -- Preferences
    preferences JSONB DEFAULT '{
        "length": "medium",
        "ctaType": "book_meeting",
        "closingStyle": "professional"
    }',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_workspace_configs_workspace ON workspace_configs(workspace_id);
```

### 3.6 Example Emails

```sql
CREATE TABLE example_emails (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    subject VARCHAR(500) NOT NULL,
    body TEXT NOT NULL,
    tags TEXT[],
    is_active BOOLEAN DEFAULT true,
    embedding VECTOR(1536), -- For similarity search
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_example_emails_workspace ON example_emails(workspace_id);
CREATE INDEX idx_example_emails_active ON example_emails(is_active) WHERE is_active = true;
```

### 3.7 Guardrails

```sql
CREATE TABLE guardrails (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    prohibited_topics TEXT[] DEFAULT '{}',
    competitor_restrictions TEXT[] DEFAULT '{}',
    phrase_restrictions TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(workspace_id)
);

CREATE INDEX idx_guardrails_workspace ON guardrails(workspace_id);
```

### 3.8 Prospects

```sql
CREATE TABLE prospects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    
    -- Input data
    linkedin_url VARCHAR(500),
    company_website VARCHAR(500),
    company_name VARCHAR(255),
    
    -- Extracted data
    full_name VARCHAR(255),
    title VARCHAR(255),
    company VARCHAR(255),
    location VARCHAR(255),
    email VARCHAR(255),
    
    -- Raw research data
    linkedin_data JSONB,
    website_data JSONB,
    job_data JSONB,
    
    -- Status
    research_status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed
    research_error TEXT,
    researched_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '90 days'),
    
    UNIQUE(workspace_id, linkedin_url)
);

CREATE INDEX idx_prospects_workspace ON prospects(workspace_id);
CREATE INDEX idx_prospects_research_status ON prospects(research_status);
CREATE INDEX idx_prospects_expires_at ON prospects(expires_at);
CREATE INDEX idx_prospects_company ON prospects(company_name);
```

### 3.9 Signals

```sql
CREATE TABLE signals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
    type VARCHAR(100) NOT NULL, -- growth_mode, leadership_change, funding_event, etc.
    description TEXT NOT NULL,
    source VARCHAR(100) NOT NULL, -- linkedin, website, job_postings
    confidence DECIMAL(3,2) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    metadata JSONB DEFAULT '{}',
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_signals_prospect ON signals(prospect_id);
CREATE INDEX idx_signals_type ON signals(type);
CREATE INDEX idx_signals_confidence ON signals(confidence);
CREATE INDEX idx_signals_detected_at ON signals(detected_at);
```

### 3.10 Emails

```sql
CREATE TABLE emails (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
    campaign_id UUID,
    
    -- Content
    subject VARCHAR(500) NOT NULL,
    body TEXT NOT NULL,
    angle VARCHAR(100) NOT NULL, -- growth_hiring, new_role, industry_trend, etc.
    
    -- Personalization score
    personalization_score INTEGER NOT NULL CHECK (personalization_score >= 0 AND personalization_score <= 100),
    score_breakdown JSONB NOT NULL,
    signals_used UUID[], -- References signals table
    
    -- Status
    status VARCHAR(50) DEFAULT 'draft', -- draft, in_review, approved, rejected, sent
    
    -- AI metadata
    model_used VARCHAR(100),
    generation_time_ms INTEGER,
    
    -- Timestamps
    generated_by UUID REFERENCES users(id),
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    submitted_for_approval_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_emails_workspace ON emails(workspace_id);
CREATE INDEX idx_emails_prospect ON emails(prospect_id);
CREATE INDEX idx_emails_campaign ON emails(campaign_id);
CREATE INDEX idx_emails_status ON emails(status);
CREATE INDEX idx_emails_score ON emails(personalization_score);
CREATE INDEX idx_emails_generated_at ON emails(generated_at);
```

### 3.11 Email Versions

```sql
CREATE TABLE email_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email_id UUID NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
    subject VARCHAR(500) NOT NULL,
    body TEXT NOT NULL,
    edited_by UUID REFERENCES users(id),
    edit_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_email_versions_email ON email_versions(email_id);
CREATE INDEX idx_email_versions_created_at ON email_versions(created_at);
```

### 3.12 Approvals

```sql
CREATE TABLE approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email_id UUID NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
    
    -- Reviewer info
    reviewer_email VARCHAR(255) NOT NULL,
    reviewer_name VARCHAR(255),
    token VARCHAR(255) UNIQUE NOT NULL,
    
    -- Request
    requested_by UUID NOT NULL REFERENCES users(id),
    context_note TEXT,
    urgency VARCHAR(20) DEFAULT 'normal', -- normal, urgent
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- pending, approved, approved_with_edits, rejected, expired
    
    -- Response
    edited_content TEXT,
    rejection_reason TEXT,
    decided_at TIMESTAMP WITH TIME ZONE,
    
    -- Expiration
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_approvals_email ON approvals(email_id);
CREATE INDEX idx_approvals_token ON approvals(token);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_expires_at ON approvals(expires_at);
```

### 3.13 Campaigns

```sql
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    goal TEXT,
    target_date_range DATERANGE,
    icp_target JSONB,
    status VARCHAR(50) DEFAULT 'draft', -- draft, active, paused, completed
    metrics JSONB DEFAULT '{}',
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_campaigns_workspace ON campaigns(workspace_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);
```

### 3.14 Campaign Emails

```sql
CREATE TABLE campaign_emails (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    email_id UUID NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
    sequence_order INTEGER,
    scheduled_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    reply_status VARCHAR(50), -- no_reply, replied, bounced
    reply_sentiment VARCHAR(50), -- positive, neutral, negative
    reply_received_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(campaign_id, email_id)
);

CREATE INDEX idx_campaign_emails_campaign ON campaign_emails(campaign_id);
CREATE INDEX idx_campaign_emails_email ON campaign_emails(email_id);
```

### 3.15 AI Usage

```sql
CREATE TABLE ai_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    model VARCHAR(100) NOT NULL,
    operation VARCHAR(100) NOT NULL, -- email_generation, scoring, research
    tokens_input INTEGER NOT NULL DEFAULT 0,
    tokens_output INTEGER NOT NULL DEFAULT 0,
    cost DECIMAL(10,6) NOT NULL DEFAULT 0,
    latency_ms INTEGER,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ai_usage_workspace ON ai_usage(workspace_id);
CREATE INDEX idx_ai_usage_model ON ai_usage(model);
CREATE INDEX idx_ai_usage_created_at ON ai_usage(created_at);
```

### 3.16 Audit Logs

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    agency_id UUID REFERENCES agencies(id) ON DELETE SET NULL,
    workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, -- create, update, delete, login, etc.
    entity_type VARCHAR(100) NOT NULL, -- workspace, email, prospect, etc.
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_agency ON audit_logs(agency_id);
CREATE INDEX idx_audit_logs_workspace ON audit_logs(workspace_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
```

---

## 4. Indexes

### Performance Indexes

```sql
-- Composite indexes for common queries
CREATE INDEX idx_emails_workspace_status ON emails(workspace_id, status);
CREATE INDEX idx_emails_workspace_score ON emails(workspace_id, personalization_score DESC);
CREATE INDEX idx_prospects_workspace_research ON prospects(workspace_id, research_status);
CREATE INDEX idx_signals_prospect_type ON signals(prospect_id, type);

-- Full-text search indexes
CREATE INDEX idx_prospects_name_trgm ON prospects USING gin (full_name gin_trgm_ops);
CREATE INDEX idx_prospects_company_trgm ON prospects USING gin (company gin_trgm_ops);
CREATE INDEX idx_emails_subject_trgm ON emails USING gin (subject gin_trgm_ops);

-- JSONB indexes
CREATE INDEX idx_workspaces_branding ON workspaces USING gin (branding);
CREATE INDEX idx_workspace_configs_value_prop ON workspace_configs USING gin (value_prop);
CREATE INDEX idx_prospects_linkedin_data ON prospects USING gin (linkedin_data);
```

---

## 5. Row-Level Security

### Enable RLS

```sql
-- Enable RLS on all tenant tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE example_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardrails ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;
```

### Create Policies

```sql
-- Helper function to get user's agency
CREATE OR REPLACE FUNCTION get_current_user_agency()
RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_agency_id', TRUE), '')::UUID;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get user's workspaces
CREATE OR REPLACE FUNCTION get_current_user_workspaces()
RETURNS UUID[] AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_workspace_ids', TRUE), '')::UUID[];
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Workspaces policy
CREATE POLICY workspace_isolation ON workspaces
    FOR ALL
    USING (
        agency_id = get_current_user_agency()
        OR id = ANY(get_current_user_workspaces())
    );

-- Prospects policy
CREATE POLICY prospect_isolation ON prospects
    FOR ALL
    USING (workspace_id = ANY(get_current_user_workspaces()));

-- Emails policy
CREATE POLICY email_isolation ON emails
    FOR ALL
    USING (workspace_id = ANY(get_current_user_workspaces()));

-- Signals policy
CREATE POLICY signal_isolation ON signals
    FOR ALL
    USING (
        prospect_id IN (
            SELECT id FROM prospects 
            WHERE workspace_id = ANY(get_current_user_workspaces())
        )
    );

-- Approvals policy (via email)
CREATE POLICY approval_isolation ON approvals
    FOR ALL
    USING (
        email_id IN (
            SELECT id FROM emails 
            WHERE workspace_id = ANY(get_current_user_workspaces())
        )
    );
```

---

## 6. Triggers & Functions

### Updated At Trigger

```sql
-- Function to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER update_agencies_updated_at
    BEFORE UPDATE ON agencies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspaces_updated_at
    BEFORE UPDATE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspace_configs_updated_at
    BEFORE UPDATE ON workspace_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prospects_updated_at
    BEFORE UPDATE ON prospects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_emails_updated_at
    BEFORE UPDATE ON emails
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_approvals_updated_at
    BEFORE UPDATE ON approvals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaigns_updated_at
    BEFORE UPDATE ON campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### Config Completeness Trigger

```sql
-- Function to calculate config completeness
CREATE OR REPLACE FUNCTION calculate_config_completeness()
RETURNS TRIGGER AS $$
DECLARE
    score INTEGER := 0;
BEGIN
    -- Tone voice (20 points)
    IF LENGTH(NEW.tone_voice_description) >= 100 THEN
        score := score + 10;
    END IF;
    IF NEW.tone_voice_style IS NOT NULL THEN
        score := score + 10;
    END IF;
    
    -- Value prop (20 points)
    IF NEW.value_prop->>'primaryOffer' IS NOT NULL AND NEW.value_prop->>'primaryOffer' != '' THEN
        score := score + 5;
    END IF;
    IF NEW.value_prop->>'painPointSolved' IS NOT NULL AND NEW.value_prop->>'painPointSolved' != '' THEN
        score := score + 5;
    END IF;
    IF NEW.value_prop->>'differentiator' IS NOT NULL AND NEW.value_prop->>'differentiator' != '' THEN
        score := score + 5;
    END IF;
    IF NEW.value_prop->>'socialProof' IS NOT NULL AND NEW.value_prop->>'socialProof' != '' THEN
        score := score + 5;
    END IF;
    
    -- ICP (20 points)
    IF jsonb_array_length(NEW.icp->'industries') > 0 THEN
        score := score + 5;
    END IF;
    IF jsonb_array_length(NEW.icp->'roleTitles') > 0 THEN
        score := score + 5;
    END IF;
    IF jsonb_array_length(NEW.icp->'keyChallenges') > 0 THEN
        score := score + 5;
    END IF;
    IF jsonb_array_length(NEW.icp->'buyingTriggers') > 0 THEN
        score := score + 5;
    END IF;
    
    -- Update workspace score
    UPDATE workspaces 
    SET config_completeness_score = score,
        status = CASE 
            WHEN score >= 60 THEN 'active'
            ELSE status
        END
    WHERE id = NEW.workspace_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_config_completeness
    AFTER INSERT OR UPDATE ON workspace_configs
    FOR EACH ROW EXECUTE FUNCTION calculate_config_completeness();
```

### Audit Log Trigger

```sql
-- Function to create audit log
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO audit_logs (
            user_id, agency_id, workspace_id, action, entity_type, entity_id, old_values
        ) VALUES (
            NULLIF(current_setting('app.current_user_id', TRUE), '')::UUID,
            NULLIF(current_setting('app.current_agency_id', TRUE), '')::UUID,
            NULLIF(current_setting('app.current_workspace_id', TRUE), '')::UUID,
            'delete',
            TG_TABLE_NAME,
            OLD.id,
            to_jsonb(OLD)
        );
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_logs (
            user_id, agency_id, workspace_id, action, entity_type, entity_id, old_values, new_values
        ) VALUES (
            NULLIF(current_setting('app.current_user_id', TRUE), '')::UUID,
            NULLIF(current_setting('app.current_agency_id', TRUE), '')::UUID,
            NULLIF(current_setting('app.current_workspace_id', TRUE), '')::UUID,
            'update',
            TG_TABLE_NAME,
            NEW.id,
            to_jsonb(OLD),
            to_jsonb(NEW)
        );
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO audit_logs (
            user_id, agency_id, workspace_id, action, entity_type, entity_id, new_values
        ) VALUES (
            NULLIF(current_setting('app.current_user_id', TRUE), '')::UUID,
            NULLIF(current_setting('app.current_agency_id', TRUE), '')::UUID,
            NULLIF(current_setting('app.current_workspace_id', TRUE), '')::UUID,
            'create',
            TG_TABLE_NAME,
            NEW.id,
            to_jsonb(NEW)
        );
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Apply to key tables
CREATE TRIGGER workspaces_audit
    AFTER INSERT OR UPDATE OR DELETE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER emails_audit
    AFTER INSERT OR UPDATE OR DELETE ON emails
    FOR EACH ROW EXECUTE FUNCTION create_audit_log();
```

---

## 7. Migration Scripts

### Initial Migration

```sql
-- migrations/001_initial_schema.sql
-- Run this in order

-- 1. Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. Create tables (in dependency order)
-- agencies
-- users
-- workspaces
-- workspace_members
-- workspace_configs
-- example_emails
-- guardrails
-- prospects
-- signals
-- emails
-- email_versions
-- approvals
-- campaigns
-- campaign_emails
-- ai_usage
-- audit_logs

-- 3. Create indexes

-- 4. Enable RLS and create policies

-- 5. Create functions and triggers
```

### Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Agency {
  id                   String    @id @default(uuid())
  name                 String
  slug                 String    @unique
  ownerId              String    @map("owner_id")
  billingEmail         String?   @map("billing_email")
  billingStatus        String    @default("trial") @map("billing_status")
  stripeCustomerId     String?   @map("stripe_customer_id")
  stripeSubscriptionId String?   @map("stripe_subscription_id")
  subscriptionPlan     String    @default("starter") @map("subscription_plan")
  subscriptionStatus   String    @default("inactive") @map("subscription_status")
  trialEndsAt          DateTime? @map("trial_ends_at")
  branding             Json      @default("{}")
  settings             Json      @default("{}")
  createdAt            DateTime  @default(now()) @map("created_at")
  updatedAt            DateTime  @updatedAt @map("updated_at")
  deletedAt            DateTime? @map("deleted_at")

  users      User[]
  workspaces Workspace[]

  @@index([ownerId])
  @@index([stripeCustomerId])
  @@index([deletedAt])
  @@map("agencies")
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  name          String?
  image         String?
  emailVerified DateTime? @map("email_verified")
  agencyId      String?   @map("agency_id")
  role          String    @default("VIEWER")
  permissions   Json      @default("{}")
  lastLoginAt   DateTime? @map("last_login_at")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")

  agency          Agency?          @relation(fields: [agencyId], references: [id])
  workspaceMembers WorkspaceMember[]

  @@index([agencyId])
  @@index([email])
  @@map("users")
}

model Workspace {
  id                      String    @id @default(uuid())
  agencyId                String    @map("agency_id")
  name                    String
  clientName              String    @map("client_name")
  slug                    String
  description             String?
  branding                Json      @default("{}")
  status                  String    @default("draft")
  configCompletenessScore Int       @default(0) @map("config_completeness_score")
  createdBy               String?   @map("created_by")
  createdAt               DateTime  @default(now()) @map("created_at")
  updatedAt               DateTime  @updatedAt @map("updated_at")
  deletedAt               DateTime? @map("deleted_at")

  agency          Agency           @relation(fields: [agencyId], references: [id])
  members         WorkspaceMember[]
  config          WorkspaceConfig?
  exampleEmails   ExampleEmail[]
  guardrails      Guardrails?
  prospects       Prospect[]
  emails          Email[]
  campaigns       Campaign[]
  aiUsage         AIUsage[]

  @@unique([agencyId, slug])
  @@index([agencyId])
  @@index([status])
  @@map("workspaces")
}

model WorkspaceMember {
  id          String    @id @default(uuid())
  workspaceId String    @map("workspace_id")
  userId      String    @map("user_id")
  role        String    @default("VIEWER")
  invitedBy   String?   @map("invited_by")
  invitedAt   DateTime  @default(now()) @map("invited_at")
  joinedAt    DateTime? @map("joined_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  workspace Workspace @relation(fields: [workspaceId], references: [id])
  user      User      @relation(fields: [userId], references: [id])

  @@unique([workspaceId, userId])
  @@index([workspaceId])
  @@index([userId])
  @@map("workspace_members")
}

model WorkspaceConfig {
  id                    String   @id @default(uuid())
  workspaceId           String   @unique @map("workspace_id")
  toneVoiceDescription  String   @map("tone_voice_description")
  toneVoiceStyle        String   @default("professional") @map("tone_voice_style")
  valueProp             Json     @map("value_prop")
  icp                   Json
  preferences           Json     @default("{}")
  createdAt             DateTime @default(now()) @map("created_at")
  updatedAt             DateTime @updatedAt @map("updated_at")

  workspace Workspace @relation(fields: [workspaceId], references: [id])

  @@index([workspaceId])
  @@map("workspace_configs")
}

model ExampleEmail {
  id         String   @id @default(uuid())
  workspaceId String  @map("workspace_id")
  subject    String
  body       String
  tags       String[]
  isActive   Boolean  @default(true) @map("is_active")
  createdBy  String?  @map("created_by")
  createdAt  DateTime @default(now()) @map("created_at")
  updatedAt  DateTime @updatedAt @map("updated_at")

  workspace Workspace @relation(fields: [workspaceId], references: [id])

  @@index([workspaceId])
  @@index([isActive])
  @@map("example_emails")
}

model Guardrails {
  id                      String   @id @default(uuid())
  workspaceId             String   @unique @map("workspace_id")
  prohibitedTopics        String[] @map("prohibited_topics")
  competitorRestrictions  String[] @map("competitor_restrictions")
  phraseRestrictions      String[] @map("phrase_restrictions")
  createdAt               DateTime @default(now()) @map("created_at")
  updatedAt               DateTime @updatedAt @map("updated_at")

  workspace Workspace @relation(fields: [workspaceId], references: [id])

  @@index([workspaceId])
  @@map("guardrails")
}

model Prospect {
  id              String    @id @default(uuid())
  workspaceId     String    @map("workspace_id")
  linkedinUrl     String?   @map("linkedin_url")
  companyWebsite  String?   @map("company_website")
  companyName     String?   @map("company_name")
  fullName        String?   @map("full_name")
  title           String?
  company         String?
  location        String?
  email           String?
  linkedinData    Json?     @map("linkedin_data")
  websiteData     Json?     @map("website_data")
  jobData         Json?     @map("job_data")
  researchStatus  String    @default("pending") @map("research_status")
  researchError   String?   @map("research_error")
  researchedAt    DateTime? @map("researched_at")
  createdBy       String?   @map("created_by")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")
  expiresAt       DateTime  @default(dbgenerated("NOW() + INTERVAL '90 days'")) @map("expires_at")

  workspace Workspace @relation(fields: [workspaceId], references: [id])
  signals   Signal[]
  emails    Email[]

  @@unique([workspaceId, linkedinUrl])
  @@index([workspaceId])
  @@index([researchStatus])
  @@index([expiresAt])
  @@map("prospects")
}

model Signal {
  id          String   @id @default(uuid())
  prospectId  String   @map("prospect_id")
  type        String
  description String
  source      String
  confidence  Decimal  @db.Decimal(3, 2)
  metadata    Json     @default("{}")
  detectedAt  DateTime @default(now()) @map("detected_at")
  createdAt   DateTime @default(now()) @map("created_at")

  prospect Prospect @relation(fields: [prospectId], references: [id])

  @@index([prospectId])
  @@index([type])
  @@index([confidence])
  @@map("signals")
}

model Email {
  id                     String    @id @default(uuid())
  workspaceId            String    @map("workspace_id")
  prospectId             String    @map("prospect_id")
  campaignId             String?   @map("campaign_id")
  subject                String
  body                   String
  angle                  String
  personalizationScore   Int       @map("personalization_score")
  scoreBreakdown         Json      @map("score_breakdown")
  signalsUsed            String[]  @map("signals_used")
  status                 String    @default("draft")
  modelUsed              String?   @map("model_used")
  generationTimeMs       Int?      @map("generation_time_ms")
  generatedBy            String?   @map("generated_by")
  generatedAt            DateTime  @default(now()) @map("generated_at")
  submittedForApprovalAt DateTime? @map("submitted_for_approval_at")
  approvedAt             DateTime? @map("approved_at")
  sentAt                 DateTime? @map("sent_at")
  createdAt              DateTime  @default(now()) @map("created_at")
  updatedAt              DateTime  @updatedAt @map("updated_at")

  workspace Workspace      @relation(fields: [workspaceId], references: [id])
  prospect  Prospect       @relation(fields: [prospectId], references: [id])
  versions  EmailVersion[]
  approvals Approval[]

  @@index([workspaceId])
  @@index([prospectId])
  @@index([status])
  @@index([personalizationScore])
  @@map("emails")
}

model EmailVersion {
  id         String   @id @default(uuid())
  emailId    String   @map("email_id")
  subject    String
  body       String
  editedBy   String?  @map("edited_by")
  editReason String?  @map("edit_reason")
  createdAt  DateTime @default(now()) @map("created_at")

  email Email @relation(fields: [emailId], references: [id])

  @@index([emailId])
  @@map("email_versions")
}

model Approval {
  id             String    @id @default(uuid())
  emailId        String    @map("email_id")
  reviewerEmail  String    @map("reviewer_email")
  reviewerName   String?   @map("reviewer_name")
  token          String    @unique
  requestedBy    String    @map("requested_by")
  contextNote    String?   @map("context_note")
  urgency        String    @default("normal")
  status         String    @default("pending")
  editedContent  String?   @map("edited_content")
  rejectionReason String?  @map("rejection_reason")
  decidedAt      DateTime? @map("decided_at")
  expiresAt      DateTime  @map("expires_at")
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")

  email Email @relation(fields: [emailId], references: [id])

  @@index([emailId])
  @@index([token])
  @@index([status])
  @@index([expiresAt])
  @@map("approvals")
}

model Campaign {
  id              String    @id @default(uuid())
  workspaceId     String    @map("workspace_id")
  name            String
  description     String?
  goal            String?
  targetDateRange Json?     @map("target_date_range")
  icpTarget       Json?     @map("icp_target")
  status          String    @default("draft")
  metrics         Json      @default("{}")
  createdBy       String?   @map("created_by")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")
  completedAt     DateTime? @map("completed_at")

  workspace Workspace       @relation(fields: [workspaceId], references: [id])
  emails    CampaignEmail[]

  @@index([workspaceId])
  @@index([status])
  @@map("campaigns")
}

model CampaignEmail {
  id              String    @id @default(uuid())
  campaignId      String    @map("campaign_id")
  emailId         String    @map("email_id")
  sequenceOrder   Int?      @map("sequence_order")
  scheduledAt     DateTime? @map("scheduled_at")
  sentAt          DateTime? @map("sent_at")
  replyStatus     String?   @map("reply_status")
  replySentiment  String?   @map("reply_sentiment")
  replyReceivedAt DateTime? @map("reply_received_at")
  createdAt       DateTime  @default(now()) @map("created_at")

  campaign Campaign @relation(fields: [campaignId], references: [id])
  email    Email    @relation(fields: [emailId], references: [id])

  @@unique([campaignId, emailId])
  @@index([campaignId])
  @@index([emailId])
  @@map("campaign_emails")
}

model AIUsage {
  id           String   @id @default(uuid())
  workspaceId  String   @map("workspace_id")
  model        String
  operation    String
  tokensInput  Int      @default(0) @map("tokens_input")
  tokensOutput Int      @default(0) @map("tokens_output")
  cost         Decimal  @default(0) @db.Decimal(10, 6)
  latencyMs    Int?     @map("latency_ms")
  metadata     Json     @default("{}")
  createdAt    DateTime @default(now()) @map("created_at")

  workspace Workspace @relation(fields: [workspaceId], references: [id])

  @@index([workspaceId])
  @@index([model])
  @@index([createdAt])
  @@map("ai_usage")
}

model AuditLog {
  id           String   @id @default(uuid())
  userId       String?  @map("user_id")
  agencyId     String?  @map("agency_id")
  workspaceId  String?  @map("workspace_id")
  action       String
  entityType   String   @map("entity_type")
  entityId     String?  @map("entity_id")
  oldValues    Json?    @map("old_values")
  newValues    Json?    @map("new_values")
  ipAddress    String?  @map("ip_address")
  userAgent    String?  @map("user_agent")
  createdAt    DateTime @default(now()) @map("created_at")

  @@index([userId])
  @@index([agencyId])
  @@index([workspaceId])
  @@index([action])
  @@index([entityType, entityId])
  @@index([createdAt])
  @@map("audit_logs")
}
```

---

**Document Version:** 1.0  
**Last Updated:** February 2026
