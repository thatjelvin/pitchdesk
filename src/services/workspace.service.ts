import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/utils';
import type { WorkspaceCreateInput, WorkspaceUpdateInput, WorkspaceConfigInput } from '@/lib/validations';
import type { CompletenessBreakdown } from '@/types/workspace';

export class WorkspaceService {
  /**
   * Create a new workspace under an agency.
   */
  static async create(agencyId: string, userId: string, input: WorkspaceCreateInput) {
    const slug = slugify(input.name);

    // Check slug uniqueness within agency
    const existing = await prisma.workspace.findUnique({
      where: { agencyId_slug: { agencyId, slug } },
    });
    if (existing) {
      throw new Error('A workspace with a similar name already exists in this agency');
    }

    const workspace = await prisma.workspace.create({
      data: {
        agencyId,
        name: input.name,
        clientName: input.clientName,
        industry: input.industry || null,
        slug,
        description: input.description || null,
        status: 'draft',
        createdBy: userId,
        members: {
          create: {
            userId,
            role: 'AGENCY_ADMIN',
            joinedAt: new Date(),
          },
        },
      },
      include: {
        members: true,
      },
    });

    return workspace;
  }

  /**
   * Get workspace by ID with full details.
   */
  static async getById(workspaceId: string, agencyId: string) {
    return prisma.workspace.findFirst({
      where: { id: workspaceId, agencyId, deletedAt: null },
      include: {
        config: true,
        exampleEmails: { where: { isActive: true }, orderBy: { createdAt: 'desc' } },
        guardrails: true,
        members: {
          include: { user: { select: { id: true, email: true, name: true, image: true } } },
        },
        _count: {
          select: { emails: true, prospects: true, campaigns: true },
        },
      },
    });
  }

  /**
   * List all workspaces for an agency.
   */
  static async listByAgency(agencyId: string) {
    return prisma.workspace.findMany({
      where: { agencyId, deletedAt: null },
      include: {
        _count: {
          select: { emails: true, prospects: true, members: true, campaigns: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Update workspace settings.
   */
  static async update(workspaceId: string, agencyId: string, input: WorkspaceUpdateInput) {
    return prisma.workspace.update({
      where: { id: workspaceId, agencyId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.clientName !== undefined && { clientName: input.clientName }),
        ...(input.industry !== undefined && { industry: input.industry }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.branding !== undefined && { branding: input.branding }),
      },
    });
  }

  /**
   * Save or update workspace config (Client DNA).
   */
  static async saveConfig(workspaceId: string, agencyId: string, input: WorkspaceConfigInput) {
    // Verify workspace belongs to agency
    const workspace = await prisma.workspace.findFirst({
      where: { id: workspaceId, agencyId, deletedAt: null },
    });
    if (!workspace) throw new Error('Workspace not found');

    const config = await prisma.workspaceConfig.upsert({
      where: { workspaceId },
      create: {
        workspaceId,
        toneVoiceDescription: input.toneVoiceDescription,
        toneVoiceStyle: input.toneVoiceStyle,
        valueProp: input.valueProp as object,
        icp: input.icp as object,
        preferences: (input.preferences ?? {}) as object,
      },
      update: {
        toneVoiceDescription: input.toneVoiceDescription,
        toneVoiceStyle: input.toneVoiceStyle,
        valueProp: input.valueProp as object,
        icp: input.icp as object,
        preferences: (input.preferences ?? {}) as object,
      },
    });

    // Recalculate completeness
    await this.updateCompletenessScore(workspaceId);

    return config;
  }

  /**
   * Calculate & update the config completeness score for a workspace.
   */
  static async updateCompletenessScore(workspaceId: string): Promise<CompletenessBreakdown> {
    const [config, exampleEmailCount, guardrails] = await Promise.all([
      prisma.workspaceConfig.findUnique({ where: { workspaceId } }),
      prisma.exampleEmail.count({ where: { workspaceId, isActive: true } }),
      prisma.guardrails.findUnique({ where: { workspaceId } }),
    ]);

    let toneVoice = 0;
    let valueProp = 0;
    let icp = 0;
    let exampleEmails = 0;
    let guardrailsScore = 0;

    if (config) {
      // Tone voice: 20 points
      if (config.toneVoiceDescription && config.toneVoiceDescription.length >= 100) toneVoice = 15;
      if (config.toneVoiceStyle) toneVoice += 5;

      // Value prop: 25 points
      const vp = config.valueProp as Record<string, string>;
      if (vp?.primaryOffer) valueProp += 7;
      if (vp?.painPointSolved) valueProp += 6;
      if (vp?.differentiator) valueProp += 6;
      if (vp?.socialProof) valueProp += 6;

      // ICP: 25 points
      const icpData = config.icp as Record<string, string[]>;
      if (icpData?.industries?.length > 0) icp += 7;
      if (icpData?.roleTitles?.length > 0) icp += 7;
      if (icpData?.keyChallenges?.length > 0) icp += 6;
      if (icpData?.companySizes?.length > 0) icp += 3;
      if (icpData?.buyingTriggers?.length > 0) icp += 2;
    }

    // Example emails: 20 points (5 min required)
    exampleEmails = Math.min(20, Math.floor((exampleEmailCount / 5) * 20));

    // Guardrails: 10 points (optional but good to have)
    if (guardrails) {
      if (guardrails.prohibitedTopics.length > 0) guardrailsScore += 5;
      if (guardrails.competitorRestrictions.length > 0) guardrailsScore += 5;
    }

    const total = toneVoice + valueProp + icp + exampleEmails + guardrailsScore;

    // Update workspace
    await prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        configCompletenessScore: total,
        status: total >= 60 ? 'active' : 'draft',
      },
    });

    return { toneVoice, valueProp, icp, exampleEmails, guardrails: guardrailsScore, total };
  }

  /**
   * Add example emails to a workspace.
   */
  static async addExampleEmails(
    workspaceId: string,
    agencyId: string,
    emails: Array<{ subject: string; body: string; tags?: string[] }>,
    userId: string
  ) {
    // Verify workspace
    const workspace = await prisma.workspace.findFirst({
      where: { id: workspaceId, agencyId, deletedAt: null },
    });
    if (!workspace) throw new Error('Workspace not found');

    const created = await prisma.exampleEmail.createMany({
      data: emails.map((e) => ({
        workspaceId,
        subject: e.subject,
        body: e.body,
        tags: e.tags || [],
        createdBy: userId,
      })),
    });

    await this.updateCompletenessScore(workspaceId);

    return created;
  }

  /**
   * Save guardrails for a workspace.
   */
  static async saveGuardrails(
    workspaceId: string,
    agencyId: string,
    input: { prohibitedTopics: string[]; competitorRestrictions: string[]; phraseRestrictions: string[] }
  ) {
    const workspace = await prisma.workspace.findFirst({
      where: { id: workspaceId, agencyId, deletedAt: null },
    });
    if (!workspace) throw new Error('Workspace not found');

    const guardrails = await prisma.guardrails.upsert({
      where: { workspaceId },
      create: {
        workspaceId,
        prohibitedTopics: input.prohibitedTopics,
        competitorRestrictions: input.competitorRestrictions,
        phraseRestrictions: input.phraseRestrictions,
      },
      update: {
        prohibitedTopics: input.prohibitedTopics,
        competitorRestrictions: input.competitorRestrictions,
        phraseRestrictions: input.phraseRestrictions,
      },
    });

    await this.updateCompletenessScore(workspaceId);

    return guardrails;
  }

  /**
   * Soft delete a workspace.
   */
  static async archive(workspaceId: string, agencyId: string) {
    return prisma.workspace.update({
      where: { id: workspaceId, agencyId },
      data: { deletedAt: new Date(), status: 'archived' },
    });
  }

  /**
   * Check if user has access to a workspace.
   */
  static async checkAccess(workspaceId: string, userId: string): Promise<boolean> {
    const member = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    return !!member;
  }
}
