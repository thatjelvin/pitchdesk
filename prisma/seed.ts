/**
 * Seed script for OutPitch platform.
 * Run with: npm run db:seed (or: npx tsx prisma/seed.ts)
 *
 * Prerequisites:
 *   - Database running (docker compose up)
 *   - Prisma client generated (npx prisma generate)
 *   - Schema pushed (npx prisma db push)
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding OutPitch database...\n');

  // ─── 1. Agency ──────────────────────────────────────────────────────────

  const user = await prisma.user.upsert({
    where: { email: 'admin@outpitch.dev' },
    update: {},
    create: {
      email: 'admin@outpitch.dev',
      name: 'Admin User',
      role: 'agency_admin',
    },
  });
  console.log(`✓ User: ${user.email} (${user.id})`);

  const agency = await prisma.agency.upsert({
    where: { slug: 'acme-agency' },
    update: {},
    create: {
      name: 'Acme Agency',
      slug: 'acme-agency',
      ownerId: user.id,
      brandColor: '#6366f1',
      teamSize: '2-10',
      billingStatus: 'trial',
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });
  console.log(`✓ Agency: ${agency.name} (${agency.id})`);

  // Link user to agency
  await prisma.user.update({
    where: { id: user.id },
    data: { agencyId: agency.id },
  });

  // ─── 2. Workspace ──────────────────────────────────────────────────────

  const workspace = await prisma.workspace.upsert({
    where: {
      agencyId_slug: { agencyId: agency.id, slug: 'widget-corp' },
    },
    update: {},
    create: {
      agencyId: agency.id,
      name: 'Widget Corp Outreach',
      clientName: 'Widget Corp',
      slug: 'widget-corp',
      status: 'active',
      createdBy: user.id,
    },
  });
  console.log(`✓ Workspace: ${workspace.name} (${workspace.id})`);

  // Workspace member
  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId: workspace.id, userId: user.id },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      userId: user.id,
      role: 'agency_admin',
      joinedAt: new Date(),
    },
  });

  // ─── 3. Workspace Config ─────────────────────────────────────────────

  await prisma.workspaceConfig.upsert({
    where: { workspaceId: workspace.id },
    update: {},
    create: {
      workspaceId: workspace.id,
      toneVoiceDescription: 'Confident but not pushy. Use data-driven language.',
      toneVoiceStyle: 'professional',
      valueProp: {
        props: [
          { headline: 'Save 40% on cloud costs', proof: 'Avg customer saves $120K/yr', useWhen: 'Cost-conscious prospects' },
          { headline: 'Deploy in 30 minutes', proof: '99.9% uptime SLA', useWhen: 'Tech-forward companies' },
        ],
      },
      icp: {
        industries: ['SaaS', 'FinTech', 'E-commerce'],
        companySizes: ['50-200', '200-1000'],
        roleTitles: ['VP Engineering', 'CTO', 'Head of DevOps'],
        keyChallenges: ['Cloud cost overruns', 'Slow deployments', 'Team scaling'],
        buyingTriggers: ['New funding round', 'Hiring surge', 'Tech stack migration'],
      },
    },
  });
  console.log(`✓ Workspace config created`);

  // ─── 4. Guardrails ──────────────────────────────────────────────────

  await prisma.guardrails.upsert({
    where: { workspaceId: workspace.id },
    update: {},
    create: {
      workspaceId: workspace.id,
      prohibitedTopics: ['pricing guarantees', 'competitor bashing'],
      competitorRestrictions: ['cheap', 'guarantee', 'unlimited'],
      phraseRestrictions: ['act now', 'limited time'],
    },
  });
  console.log(`✓ Guardrails created`);

  // ─── 5. Example Emails ──────────────────────────────────────────────

  await prisma.exampleEmail.createMany({
    data: [
      {
        workspaceId: workspace.id,
        subject: 'Quick thought on {company} cloud spend',
        body: 'Hi {firstName},\n\nNoticed {company} is scaling the engineering team — congrats on the growth.\n\nWhen teams grow fast, cloud costs tend to spike. We helped Acme reduce theirs by 40% in Q1.\n\nWorth a 15-min chat to see if we can do the same for you?\n\nBest,\n{senderName}',
        tags: ['high-performer', 'cloud'],
      },
      {
        workspaceId: workspace.id,
        subject: 'Saw your {role} post on deployments',
        body: 'Hi {firstName},\n\nYour recent post about deployment challenges resonated with a lot of our customers.\n\nWe built a platform that cuts deploy times by 60% — our CTO would love to show you how.\n\nOpen to a quick demo this week?\n\nCheers,\n{senderName}',
        tags: ['engagement-based'],
      },
    ],
  });
  console.log(`✓ Example emails created`);

  // ─── 6. Prospects ───────────────────────────────────────────────────

  const prospect1 = await prisma.prospect.upsert({
    where: {
      workspaceId_linkedinUrl: { workspaceId: workspace.id, linkedinUrl: 'https://linkedin.com/in/janechen' },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      fullName: 'Jane Chen',
      email: 'jane@techstartup.io',
      title: 'VP Engineering',
      companyName: 'TechStartup.io',
      linkedinUrl: 'https://linkedin.com/in/janechen',
      companyWebsite: 'https://techstartup.io',
      researchStatus: 'completed',
      linkedinData: {
        headline: 'VP Engineering at TechStartup.io | Ex-Google',
        recentPosts: [
          { text: 'Excited to announce our Series B!', date: '2024-01-15' },
          { text: 'Hiring 20 engineers this quarter', date: '2024-01-10' },
        ],
      },
      websiteData: {
        description: 'Developer tools platform for cloud-native teams',
        industry: 'SaaS',
        employeeCount: '150-200',
        recentNews: ['Raised $30M Series B', 'Launched enterprise tier'],
      },
      researchedAt: new Date(),
    },
  });

  const prospect2 = await prisma.prospect.upsert({
    where: {
      workspaceId_linkedinUrl: { workspaceId: workspace.id, linkedinUrl: 'https://linkedin.com/in/marcusrivera' },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      fullName: 'Marcus Rivera',
      email: 'marcus@finflow.com',
      title: 'CTO',
      companyName: 'FinFlow',
      linkedinUrl: 'https://linkedin.com/in/marcusrivera',
      companyWebsite: 'https://finflow.com',
      researchStatus: 'completed',
      linkedinData: {
        headline: 'CTO at FinFlow | Building the future of payments',
        recentPosts: [
          { text: 'Our cloud bill just crossed $500K/mo 😬', date: '2024-02-01' },
        ],
      },
      websiteData: {
        description: 'Modern payment infrastructure for B2B',
        industry: 'FinTech',
        employeeCount: '80-120',
        recentNews: ['Expanded to European market'],
      },
      researchedAt: new Date(),
    },
  });

  console.log(`✓ Prospects: ${prospect1.fullName}, ${prospect2.fullName}`);

  // ─── 7. Signals ─────────────────────────────────────────────────────

  await prisma.signal.createMany({
    data: [
      {
        prospectId: prospect1.id,
        type: 'funding_round',
        description: 'TechStartup.io raised $30M Series B',
        source: 'news',
        confidence: 0.9,
        detectedAt: new Date(),
        metadata: { amount: '$30M', round: 'Series B' },
      },
      {
        prospectId: prospect1.id,
        type: 'hiring_surge',
        description: 'Hiring 20 engineers this quarter',
        source: 'linkedin',
        confidence: 0.85,
        detectedAt: new Date(),
        metadata: { positions: 20, department: 'Engineering' },
      },
      {
        prospectId: prospect2.id,
        type: 'pain_indicator',
        description: 'Cloud bill crossed $500K/mo',
        source: 'linkedin',
        confidence: 0.95,
        detectedAt: new Date(),
        metadata: { amount: '$500K/mo' },
      },
    ],
  });
  console.log(`✓ Signals created`);

  // ─── 8. Generated Emails ────────────────────────────────────────────

  const email1 = await prisma.email.create({
    data: {
      workspaceId: workspace.id,
      prospectId: prospect1.id,
      subject: 'Congrats on the Series B, Jane — quick thought on scaling',
      body: 'Hi Jane,\n\nCongrats on TechStartup.io\'s $30M Series B — impressive milestone!\n\nWith 20 new engineers coming on board, your cloud infrastructure costs are about to spike. We helped a similar-stage SaaS company cut their cloud spend by 40% during their own scaling phase.\n\nWould you be open to a 15-minute call to see if we could do the same for TechStartup.io?\n\nBest,\nAcme Agency',
      angle: 'funding_event',
      status: 'approved',
      personalizationScore: 87,
      scoreBreakdown: { signalUsage: 27, relevance: 26, toneMatch: 18, specificity: 16 },
      signalsUsed: ['Series B Funding', 'Engineering Hiring Surge'],
      modelUsed: 'anthropic/claude-3.5-sonnet',
      generationTimeMs: 1200,
    },
  });

  const email2 = await prisma.email.create({
    data: {
      workspaceId: workspace.id,
      prospectId: prospect2.id,
      subject: 'Saw your post about cloud costs, Marcus',
      body: 'Hi Marcus,\n\nYour LinkedIn post about the $500K/mo cloud bill really resonated with us — we hear that pain a lot from fast-growing FinTech companies.\n\nWe specialize in helping teams like FinFlow optimize cloud infrastructure. Our average customer saves 35-40% within the first quarter.\n\nWorth a quick chat to explore if we can help get that number down?\n\nCheers,\nAcme Agency',
      angle: 'pain_indicator',
      status: 'draft',
      personalizationScore: 82,
      scoreBreakdown: { signalUsage: 25, relevance: 24, toneMatch: 17, specificity: 16 },
      signalsUsed: ['Cloud Cost Concern'],
      modelUsed: 'llama-3.3-70b-versatile',
      generationTimeMs: 980,
    },
  });

  console.log(`✓ Emails: ${email1.subject.slice(0, 40)}..., ${email2.subject.slice(0, 40)}...`);

  // ─── 9. Campaign ────────────────────────────────────────────────────

  const campaign = await prisma.campaign.create({
    data: {
      workspaceId: workspace.id,
      name: 'Q1 Cloud Optimization Outreach',
      description: 'Target SaaS and FinTech companies with cloud cost pain points',
      status: 'draft',
      goal: 'Book 10 meetings',
      emails: {
        create: {
          emailId: email1.id,
          sequenceOrder: 1,
        },
      },
    },
  });
  console.log(`✓ Campaign: ${campaign.name}`);

  // ─── Done ──────────────────────────────────────────────────────────

  console.log('\n✅ Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
