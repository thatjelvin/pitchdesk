import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/utils';
import type { AgencyOnboardingInput, AgencyUpdateInput } from '@/lib/validations';
import { UserRole } from '@/types/auth';

export class AgencyService {
  /**
   * Create a new agency and assign the user as owner.
   */
  static async create(userId: string, input: AgencyOnboardingInput) {
    const slug = slugify(input.name);

    // Check slug uniqueness
    const existing = await prisma.agency.findUnique({ where: { slug } });
    if (existing) {
      throw new Error('An agency with a similar name already exists');
    }

    const agency = await prisma.$transaction(async (tx) => {
      // Create agency
      const agency = await tx.agency.create({
        data: {
          name: input.name,
          slug,
          ownerId: userId,
          logo: input.logo || null,
          brandColor: input.brandColor || '#6366f1',
          teamSize: input.teamSize || null,
          billingStatus: 'trial',
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14-day trial
        },
      });

      // Update user with agency association and admin role
      await tx.user.update({
        where: { id: userId },
        data: {
          agencyId: agency.id,
          role: UserRole.AGENCY_ADMIN,
        },
      });

      // Create first workspace if provided
      if (input.firstWorkspaceName && input.firstWorkspaceClientName) {
        const wsSlug = slugify(input.firstWorkspaceName);
        await tx.workspace.create({
          data: {
            agencyId: agency.id,
            name: input.firstWorkspaceName,
            clientName: input.firstWorkspaceClientName,
            slug: wsSlug,
            status: 'draft',
            createdBy: userId,
            members: {
              create: {
                userId,
                role: UserRole.AGENCY_ADMIN,
                joinedAt: new Date(),
              },
            },
          },
        });
      }

      return agency;
    });

    return agency;
  }

  /**
   * Get agency by ID with summary stats.
   */
  static async getById(agencyId: string) {
    const agency = await prisma.agency.findUnique({
      where: { id: agencyId, deletedAt: null },
      include: {
        workspaces: {
          where: { deletedAt: null },
          select: {
            id: true,
            name: true,
            clientName: true,
            slug: true,
            status: true,
            configCompletenessScore: true,
            createdAt: true,
            _count: {
              select: {
                emails: true,
                prospects: true,
                members: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        users: {
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            role: true,
            lastLoginAt: true,
          },
        },
      },
    });

    return agency;
  }

  /**
   * Update agency settings.
   */
  static async update(agencyId: string, input: AgencyUpdateInput) {
    return prisma.agency.update({
      where: { id: agencyId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.logo !== undefined && { logo: input.logo || null }),
        ...(input.brandColor !== undefined && { brandColor: input.brandColor }),
        ...(input.teamSize !== undefined && { teamSize: input.teamSize }),
        ...(input.billingEmail !== undefined && { billingEmail: input.billingEmail }),
        ...(input.settings !== undefined && { settings: input.settings }),
      },
    });
  }

  /**
   * Invite a team member to the agency.
   */
  static async inviteMember(agencyId: string, email: string, role: string, invitedBy: string) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      if (existingUser.agencyId && existingUser.agencyId !== agencyId) {
        throw new Error('User is already associated with another agency');
      }

      // Update user to join this agency
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { agencyId, role },
      });

      return { userId: existingUser.id, isNew: false };
    }

    // Create new user with pending status
    const newUser = await prisma.user.create({
      data: {
        email,
        agencyId,
        role,
      },
    });

    return { userId: newUser.id, isNew: true };
  }

  /**
   * Get agency dashboard stats.
   */
  static async getDashboardStats(agencyId: string) {
    const [workspaces, totalEmails, pendingApprovals, recentActivity] = await Promise.all([
      prisma.workspace.count({ where: { agencyId, deletedAt: null } }),
      prisma.email.count({
        where: { workspace: { agencyId } },
      }),
      prisma.approval.count({
        where: {
          email: { workspace: { agencyId } },
          status: 'pending',
        },
      }),
      prisma.email.findMany({
        where: { workspace: { agencyId } },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          subject: true,
          status: true,
          personalizationScore: true,
          createdAt: true,
          workspace: { select: { name: true, clientName: true } },
          prospect: { select: { fullName: true, company: true } },
        },
      }),
    ]);

    return {
      workspaces,
      totalEmails,
      pendingApprovals,
      recentActivity,
    };
  }
}
