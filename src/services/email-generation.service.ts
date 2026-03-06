import { prisma } from '@/lib/prisma';
import type { GeneratedEmail, EmailGenerationResult, PersonalizationScore, ScoreBreakdown } from '@/types/email';
import type { EmailAngle } from '@/types/email';
import type { ClientDNA } from '@/types/workspace';
import type { DetectedSignal, ProspectBrief } from '@/types/prospect';

const ANGLES: EmailAngle[] = [
  'growth_hiring', 'new_role', 'industry_trend',
  'pain_indicator', 'funding_event', 'expansion', 'engagement_opportunity',
];

export class EmailGenerationService {
  /**
   * Generate personalized email variants for a prospect.
   */
  static async generate(
    prospectId: string,
    workspaceId: string,
    numberOfVariants = 3,
    preferredAngles?: EmailAngle[],
    userId?: string
  ): Promise<EmailGenerationResult> {
    const startTime = Date.now();

    // Fetch prospect with signals
    const prospect = await prisma.prospect.findFirst({
      where: { id: prospectId, workspaceId },
      include: { signals: { orderBy: { confidence: 'desc' } } },
    });
    if (!prospect) throw new Error('Prospect not found');
    if (prospect.researchStatus !== 'completed') {
      throw new Error('Research must be completed before generating emails');
    }

    // Fetch workspace Client DNA
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        config: true,
        exampleEmails: { where: { isActive: true }, take: 10 },
        guardrails: true,
      },
    });
    if (!workspace) throw new Error('Workspace not found');
    if (workspace.configCompletenessScore < 60) {
      throw new Error('Workspace configuration must be at least 60% complete');
    }

    const signals = prospect.signals.map(s => ({
      type: s.type,
      description: s.description,
      confidence: Number(s.confidence),
      source: s.source,
    })) as DetectedSignal[];

    // Select angles based on signals
    const selectedAngles = this.selectAngles(signals, preferredAngles, numberOfVariants);

    // Generate emails for each angle
    // In production, this calls Claude/GPT-4 API. For now, use intelligent mock generation.
    const emails: GeneratedEmail[] = [];
    for (const angle of selectedAngles) {
      const email = await this.generateSingleEmail(
        prospect,
        signals,
        workspace,
        angle
      );
      emails.push(email);
    }

    const totalTimeMs = Date.now() - startTime;

    // Save generated emails
    for (const email of emails) {
      await prisma.email.create({
        data: {
          workspaceId,
          prospectId,
          subject: email.subject,
          body: email.body,
          angle: email.angle,
          personalizationScore: email.score.overallScore,
          scoreBreakdown: email.score.breakdown as object,
          signalsUsed: email.signalsUsed,
          status: 'draft',
          modelUsed: email.modelUsed,
          generationTimeMs: email.generationTimeMs,
          generatedBy: userId,
        },
      });
    }

    // Track AI usage
    await prisma.aIUsage.create({
      data: {
        workspaceId,
        model: 'mock-v1', // Replace with actual model in production
        operation: 'email_generation',
        tokensInput: 500 * numberOfVariants,
        tokensOutput: 300 * numberOfVariants,
        cost: 0.03 * numberOfVariants,
        latencyMs: totalTimeMs,
        metadata: { prospectId, angles: selectedAngles },
      },
    });

    return {
      emails,
      totalTimeMs,
      tokensUsed: {
        input: 500 * numberOfVariants,
        output: 300 * numberOfVariants,
        cost: 0.03 * numberOfVariants,
      },
    };
  }

  /**
   * Select the best angles based on detected signals.
   */
  private static selectAngles(
    signals: DetectedSignal[],
    preferred: EmailAngle[] | undefined,
    count: number
  ): EmailAngle[] {
    if (preferred && preferred.length >= count) {
      return preferred.slice(0, count);
    }

    // Map signals to relevant angles
    const angleScores = new Map<EmailAngle, number>();
    for (const signal of signals) {
      const angle = this.signalToAngle(signal.type);
      if (angle) {
        const current = angleScores.get(angle) || 0;
        angleScores.set(angle, current + signal.confidence);
      }
    }

    // Sort by score and pick top angles
    const sorted = [...angleScores.entries()].sort((a, b) => b[1] - a[1]);
    const selected = sorted.map(([angle]) => angle).slice(0, count);

    // Fill with defaults if not enough
    while (selected.length < count) {
      const fallback = ANGLES.find((a) => !selected.includes(a));
      if (fallback) selected.push(fallback);
      else break;
    }

    return selected;
  }

  private static signalToAngle(signalType: string): EmailAngle | null {
    const mapping: Record<string, EmailAngle> = {
      growth_mode: 'growth_hiring',
      leadership_change: 'new_role',
      funding_event: 'funding_event',
      expansion: 'expansion',
      pain_indicator: 'pain_indicator',
      engagement_opportunity: 'engagement_opportunity',
      rebranding: 'industry_trend',
      timing_signal: 'industry_trend',
    };
    return mapping[signalType] || null;
  }

  /**
   * Generate a single email variant (mock — replace with AI in production).
   */
  private static async generateSingleEmail(
    prospect: { fullName: string | null; title: string | null; company: string | null; companyName: string | null },
    signals: DetectedSignal[],
    workspace: {
      config: { toneVoiceDescription: string; toneVoiceStyle: string; valueProp: unknown; icp: unknown } | null;
      exampleEmails: Array<{ subject: string; body: string }>;
      guardrails: { prohibitedTopics: string[]; competitorRestrictions: string[] } | null;
    },
    angle: EmailAngle
  ): Promise<GeneratedEmail> {
    const startTime = Date.now();

    const name = prospect.fullName || 'there';
    const company = prospect.company || prospect.companyName || 'your company';
    const valueProp = workspace.config?.valueProp as Record<string, string> | undefined;

    // Pick relevant signals for this angle
    const relevantSignals = signals.filter((s) => {
      const mapped = this.signalToAngle(s.type);
      return mapped === angle || s.confidence >= 0.7;
    }).slice(0, 3);

    const signalText = relevantSignals.map((s) => s.description).join('; ');

    // Generate mock email content based on angle
    const templates: Record<string, { subject: string; body: string }> = {
      growth_hiring: {
        subject: `${company}'s growth caught my eye`,
        body: `Hi ${name},\n\nI noticed ${company} is on a hiring spree — ${signalText || 'scaling up teams across multiple departments'}.\n\nWhen companies hit this growth stage, ${valueProp?.painPointSolved || 'scaling outbound effectively'} often becomes the bottleneck.\n\n${valueProp?.primaryOffer || 'We help companies like yours scale their outreach without sacrificing personalization'}. ${valueProp?.socialProof || 'Our clients typically see a 40% increase in reply rates'}.\n\nWould it make sense to chat this week about how we could support ${company}'s growth?\n\nBest`,
      },
      new_role: {
        subject: `Congrats on the new role, ${name}`,
        body: `Hi ${name},\n\nCongratulations on stepping into your new role at ${company}. ${signalText || 'New leadership roles always come with ambitious targets'}.\n\nMany leaders in your position tell us that ${valueProp?.painPointSolved || 'building pipeline quickly'} is their top priority in the first 90 days.\n\n${valueProp?.primaryOffer || 'We specialize in helping sales leaders hit the ground running with personalized outreach at scale'}.\n\nWorth a quick chat to see if there's a fit?\n\nBest`,
      },
      funding_event: {
        subject: `Post-funding growth at ${company}?`,
        body: `Hi ${name},\n\n${signalText || `Saw the recent funding news about ${company}`} — exciting times.\n\nPost-funding, ${valueProp?.painPointSolved || 'scaling revenue quickly'} becomes the #1 focus. ${valueProp?.primaryOffer || 'Our platform helps funded companies generate qualified pipeline 3x faster'}.\n\n${valueProp?.socialProof || 'We recently helped a Series B company go from 0 to $2M pipeline in 60 days'}.\n\nOpen to a quick conversation?\n\nBest`,
      },
      pain_indicator: {
        subject: `A thought about ${company}'s outreach`,
        body: `Hi ${name},\n\n${signalText || `I noticed some patterns at ${company} that suggest you might be looking to improve outreach`}.\n\n${valueProp?.primaryOffer || 'We work with companies facing similar challenges to transform their cold outreach from generic to genuinely personalized'}. ${valueProp?.socialProof || 'Most teams see results within the first two weeks.'}\n\nWould you be open to hearing how we approach this differently?\n\nBest`,
      },
      industry_trend: {
        subject: `${company} + what's shifting in the industry`,
        body: `Hi ${name},\n\nThere's been an interesting shift happening in the industry, and ${company} seems well-positioned to benefit from it.\n\n${signalText || 'Companies that adapt their outbound strategy now are seeing significantly better engagement'}.\n\n${valueProp?.primaryOffer || 'We help teams stay ahead of these trends with data-driven personalization'}.\n\nWanting to explore this idea together?\n\nBest`,
      },
      expansion: {
        subject: `${company}'s expansion plans`,
        body: `Hi ${name},\n\n${signalText || `It looks like ${company} is expanding into new markets`} — that's a big move.\n\nExpansion is exciting but it also means building pipeline in unfamiliar territory. ${valueProp?.primaryOffer || 'We specialize in helping companies enter new markets with highly targeted outreach'}.\n\n${valueProp?.socialProof || 'Our clients consistently see faster time-to-first-meeting in new regions.'}\n\nCould we explore how to support ${company}'s growth?\n\nBest`,
      },
      engagement_opportunity: {
        subject: `Loved your recent post, ${name}`,
        body: `Hi ${name},\n\n${signalText || `Your recent post about sales challenges really resonated`}. Clearly you're thinking deeply about the problem.\n\nWe've been working on exactly that — ${valueProp?.primaryOffer || 'helping teams transform cold outreach from spam to conversations'}.\n\n${valueProp?.socialProof || 'Happy to share what we\'ve learned from working with 50+ sales teams'}.\n\nWould love to continue the conversation if you're open to it.\n\nBest`,
      },
    };

    const template = templates[angle] || templates.pain_indicator;

    // Calculate personalization score
    const score = this.calculateScore(relevantSignals, workspace.config?.toneVoiceStyle || 'professional');

    const generationTimeMs = Date.now() - startTime;

    return {
      subject: template.subject,
      body: template.body,
      angle,
      score,
      modelUsed: 'mock-v1',
      generationTimeMs,
      signalsUsed: relevantSignals.map((s) => s.description),
    };
  }

  /**
   * Calculate personalization score for a generated email.
   */
  private static calculateScore(signals: DetectedSignal[], toneStyle: string): PersonalizationScore {
    // Signal count: 10 pts per signal (max 30)
    const signalUsage = Math.min(30, signals.length * 10);

    // Signal relevance: avg confidence * 30
    const avgConfidence = signals.length > 0
      ? signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length
      : 0;
    const relevance = Math.round(avgConfidence * 30);

    // Tone match: mock score (in production, use embedding similarity)
    const toneMatch = toneStyle ? 16 : 10;

    // Specificity: based on signal metadata richness
    const specificity = signals.some((s) => s.metadata && Object.keys(s.metadata).length > 0) ? 16 : 10;

    const breakdown: ScoreBreakdown = { signalUsage, relevance, toneMatch, specificity };
    const overallScore = signalUsage + relevance + toneMatch + specificity;

    return {
      overallScore,
      breakdown,
      signalsIdentified: signals.map((s) => s.type),
      strengths: signals.length >= 2 ? ['Multiple signals incorporated', 'Specific company references'] : ['Basic personalization'],
      weaknesses: signals.length < 2 ? ['Limited signals detected — consider adding manual notes'] : [],
      improvements: overallScore < 70 ? ['Add manual research notes to improve signal depth'] : [],
    };
  }

  /**
   * Get emails for a workspace.
   */
  static async listEmails(workspaceId: string, page: number, limit: number, status?: string) {
    const where = {
      workspaceId,
      ...(status && { status }),
    };

    const [emails, total] = await Promise.all([
      prisma.email.findMany({
        where,
        include: {
          prospect: { select: { fullName: true, company: true, companyName: true, title: true } },
          _count: { select: { approvals: true, versions: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.email.count({ where }),
    ]);

    return { emails, total };
  }

  /**
   * Get a single email with full details.
   */
  static async getEmail(emailId: string, workspaceId: string) {
    return prisma.email.findFirst({
      where: { id: emailId, workspaceId },
      include: {
        prospect: {
          include: { signals: true },
        },
        versions: { orderBy: { createdAt: 'desc' } },
        approvals: { orderBy: { createdAt: 'desc' } },
      },
    });
  }

  /**
   * Update email content (creates a version).
   */
  static async updateEmail(emailId: string, workspaceId: string, subject: string, body: string, userId: string) {
    const email = await prisma.email.findFirst({ where: { id: emailId, workspaceId } });
    if (!email) throw new Error('Email not found');

    // Save version
    await prisma.emailVersion.create({
      data: {
        emailId,
        subject: email.subject,
        body: email.body,
        editedBy: userId,
        editReason: 'Manual edit',
      },
    });

    return prisma.email.update({
      where: { id: emailId },
      data: { subject, body },
    });
  }
}
