import { prisma } from '@/lib/prisma';
import type { CampaignCreateInput, CampaignUpdateInput } from '@/lib/validations';

export class CampaignService {
  /**
   * Create a new campaign.
   */
  static async create(workspaceId: string, input: CampaignCreateInput, userId: string) {
    return prisma.campaign.create({
      data: {
        workspaceId,
        name: input.name,
        description: input.description || null,
        goal: input.goal || null,
        targetDateRange: input.targetDateRange as object ?? null,
        status: 'draft',
        createdBy: userId,
      },
    });
  }

  /**
   * Get campaign with emails and stats.
   */
  static async getById(campaignId: string, workspaceId: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, workspaceId },
      include: {
        emails: {
          include: {
            email: {
              include: {
                prospect: { select: { fullName: true, company: true, companyName: true } },
              },
            },
          },
          orderBy: { sequenceOrder: 'asc' },
        },
      },
    });

    if (!campaign) return null;

    // Calculate stats
    const emailRecords = campaign.emails.map((ce) => ce.email);
    const stats = {
      totalEmails: emailRecords.length,
      approved: emailRecords.filter((e) => e.status === 'approved' || e.status === 'approved_with_edits').length,
      rejected: emailRecords.filter((e) => e.status === 'rejected').length,
      pending: emailRecords.filter((e) => e.status === 'in_review').length,
      draft: emailRecords.filter((e) => e.status === 'draft').length,
      avgScore: emailRecords.length > 0
        ? Math.round(emailRecords.reduce((sum, e) => sum + e.personalizationScore, 0) / emailRecords.length)
        : 0,
    };

    return { ...campaign, stats };
  }

  /**
   * List campaigns for a workspace.
   */
  static async listByWorkspace(workspaceId: string) {
    return prisma.campaign.findMany({
      where: { workspaceId },
      include: {
        _count: { select: { emails: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Update a campaign.
   */
  static async update(campaignId: string, workspaceId: string, input: CampaignUpdateInput) {
    return prisma.campaign.update({
      where: { id: campaignId, workspaceId },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.goal !== undefined && { goal: input.goal }),
        ...(input.status && { status: input.status }),
        ...(input.status === 'completed' && { completedAt: new Date() }),
      },
    });
  }

  /**
   * Add emails to a campaign.
   */
  static async addEmails(campaignId: string, workspaceId: string, emailIds: string[]) {
    // Verify campaign exists
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, workspaceId },
    });
    if (!campaign) throw new Error('Campaign not found');

    // Get current max sequence order
    const lastEmail = await prisma.campaignEmail.findFirst({
      where: { campaignId },
      orderBy: { sequenceOrder: 'desc' },
    });
    let nextOrder = (lastEmail?.sequenceOrder ?? 0) + 1;

    const created = await prisma.campaignEmail.createMany({
      data: emailIds.map((emailId) => ({
        campaignId,
        emailId,
        sequenceOrder: nextOrder++,
      })),
      skipDuplicates: true,
    });

    return created;
  }

  /**
   * Export campaign emails as CSV-ready data.
   */
  static async exportEmails(campaignId: string, workspaceId: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, workspaceId },
      include: {
        emails: {
          include: {
            email: {
              include: {
                prospect: {
                  select: { fullName: true, email: true, company: true, companyName: true, title: true },
                },
              },
            },
          },
          orderBy: { sequenceOrder: 'asc' },
        },
      },
    });

    if (!campaign) throw new Error('Campaign not found');

    return campaign.emails
      .filter((ce) => ['approved', 'approved_with_edits'].includes(ce.email.status))
      .map((ce) => ({
        prospectName: ce.email.prospect.fullName || '',
        prospectEmail: ce.email.prospect.email || '',
        prospectCompany: ce.email.prospect.company || ce.email.prospect.companyName || '',
        prospectTitle: ce.email.prospect.title || '',
        subject: ce.email.subject,
        body: ce.email.body,
        angle: ce.email.angle,
        score: ce.email.personalizationScore,
        status: ce.email.status,
      }));
  }
}
