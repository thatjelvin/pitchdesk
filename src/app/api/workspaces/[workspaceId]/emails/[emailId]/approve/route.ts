import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ApprovalService } from '@/services/approval.service';
import { submitApprovalSchema } from '@/lib/validations';
import { successResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string; emailId: string };
}

/**
 * POST /api/workspaces/[workspaceId]/emails/[emailId]/approve — Submit for approval
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = submitApprovalSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const result = await ApprovalService.submitForApproval(
      params.emailId,
      params.workspaceId,
      parsed.data,
      session.userId
    );

    return successResponse(result, 201);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
