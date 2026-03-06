import { NextRequest } from 'next/server';
import { ApprovalService } from '@/services/approval.service';
import { approvalActionSchema } from '@/lib/validations';
import { successResponse, errorResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { token: string };
}

/**
 * GET /api/public/review/[token] — Get approval details (public, no auth required)
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const approval = await ApprovalService.getByToken(params.token);
    return successResponse(approval);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('expired')) {
        return errorResponse('This approval link has expired', 410, 'EXPIRED');
      }
      if (error.message.includes('not found')) {
        return errorResponse('Approval not found', 404, 'NOT_FOUND');
      }
    }
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/public/review/[token] — Process approval action (public, magic link auth)
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const body = await req.json();
    const parsed = approvalActionSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const result = await ApprovalService.processAction(params.token, parsed.data);
    return successResponse(result);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('expired')) {
        return errorResponse('This approval link has expired', 410, 'EXPIRED');
      }
      if (error.message.includes('already been processed')) {
        return errorResponse(error.message, 409, 'ALREADY_PROCESSED');
      }
    }
    return serverErrorResponse(error);
  }
}
