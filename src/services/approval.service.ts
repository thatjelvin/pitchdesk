import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import type { ApprovalAction } from '@/types/email';

export class ApprovalService {
  /**
   * Submit an email for client approval.
   */
  static async submitForApproval(
    emailId: string,
    workspaceId: string,
    input: {
      reviewerEmail: string;
      reviewerName?: string;
      contextNote?: string;
      urgency?: 'normal' | 'urgent';
    },
    requestedBy: string
  ) {
    const email = await prisma.email.findFirst({
      where: { id: emailId, workspaceId },
    });
    if (!email) throw new Error('Email not found');
    if (email.status !== 'draft') {
      throw new Error('Only draft emails can be submitted for approval');
    }

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const approval = await prisma.$transaction(async (tx) => {
      // Create approval record
      const approval = await tx.approval.create({
        data: {
          emailId,
          reviewerEmail: input.reviewerEmail,
          reviewerName: input.reviewerName || null,
          token,
          requestedBy,
          contextNote: input.contextNote || null,
          urgency: input.urgency || 'normal',
          status: 'pending',
          expiresAt,
        },
      });

      // Update email status
      await tx.email.update({
        where: { id: emailId },
        data: {
          status: 'in_review',
          submittedForApprovalAt: new Date(),
        },
      });

      return approval;
    });

    // In production, send email notification via SendGrid here
    console.log(`[Approval] Magic link for ${input.reviewerEmail}: /review/${token}`);

    return { approval, reviewUrl: `/review/${token}` };
  }

  /**
   * Get approval details by magic link token (for the review portal).
   */
  static async getByToken(token: string) {
    const approval = await prisma.approval.findUnique({
      where: { token },
      include: {
        email: {
          include: {
            prospect: {
              select: { fullName: true, title: true, company: true, companyName: true },
              },
            workspace: {
              select: { name: true, clientName: true, branding: true },
            },
          },
        },
      },
    });

    if (!approval) throw new Error('Approval not found');
    if (approval.expiresAt < new Date()) throw new Error('This approval link has expired');

    return approval;
  }

  /**
   * Process approval action from reviewer.
   */
  static async processAction(token: string, action: ApprovalAction) {
    const approval = await prisma.approval.findUnique({
      where: { token },
      include: { email: true },
    });

    if (!approval) throw new Error('Approval not found');
    if (approval.status !== 'pending') throw new Error('This approval has already been processed');
    if (approval.expiresAt < new Date()) throw new Error('This approval link has expired');

    let emailStatus: string;
    switch (action.action) {
      case 'approve':
        emailStatus = 'approved';
        break;
      case 'approve_with_edits':
        emailStatus = 'approved_with_edits';
        break;
      case 'reject':
        emailStatus = 'rejected';
        break;
      default:
        throw new Error('Invalid action');
    }

    const result = await prisma.$transaction(async (tx) => {
      // Update approval
      const updatedApproval = await tx.approval.update({
        where: { id: approval.id },
        data: {
          status: action.action === 'approve' ? 'approved' : action.action === 'approve_with_edits' ? 'approved_with_edits' : 'rejected',
          editedSubject: action.editedSubject || null,
          editedContent: action.editedContent || null,
          rejectionReason: action.rejectionReason || null,
          decidedAt: new Date(),
        },
      });

      // Update email status
      await tx.email.update({
        where: { id: approval.emailId },
        data: {
          status: emailStatus,
          ...(emailStatus === 'approved' && { approvedAt: new Date() }),
        },
      });

      // If approved with edits, create a version
      if (action.action === 'approve_with_edits' && action.editedContent) {
        await tx.emailVersion.create({
          data: {
            emailId: approval.emailId,
            subject: action.editedSubject || approval.email.subject,
            body: action.editedContent,
            editedBy: approval.reviewerEmail,
            editReason: 'Client edits during approval',
          },
        });

        // Update email with client edits
        await tx.email.update({
          where: { id: approval.emailId },
          data: {
            subject: action.editedSubject || approval.email.subject,
            body: action.editedContent,
            approvedAt: new Date(),
          },
        });
      }

      return updatedApproval;
    });

    return result;
  }

  /**
   * List approvals for a workspace.
   */
  static async listByWorkspace(workspaceId: string, status?: string) {
    return prisma.approval.findMany({
      where: {
        email: { workspaceId },
        ...(status && { status }),
      },
      include: {
        email: {
          select: {
            id: true,
            subject: true,
            personalizationScore: true,
            prospect: { select: { fullName: true, company: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Bulk approve/reject emails.
   */
  static async bulkAction(
    approvalIds: string[],
    action: 'approve' | 'reject',
    rejectionReason?: string
  ) {
    const results = [];
    for (const id of approvalIds) {
      try {
        const approval = await prisma.approval.findUnique({ where: { id } });
        if (approval) {
          await this.processAction(approval.token, {
            action,
            rejectionReason,
          });
          results.push({ id, success: true });
        }
      } catch (error) {
        results.push({ id, success: false, error: error instanceof Error ? error.message : 'Failed' });
      }
    }
    return results;
  }
}
