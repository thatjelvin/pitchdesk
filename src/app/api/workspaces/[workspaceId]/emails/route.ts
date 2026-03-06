import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { EmailGenerationService } from '@/services/email-generation.service';
import { emailGenerateSchema } from '@/lib/validations';
import { successResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse, paginatedResponse } from '@/lib/api-response';
import { parsePaginationParams } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/emails — List emails
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const { page, limit } = parsePaginationParams(req.nextUrl.searchParams);
    const status = req.nextUrl.searchParams.get('status') || undefined;
    const { emails, total } = await EmailGenerationService.listEmails(params.workspaceId, page, limit, status);

    return paginatedResponse(emails, total, page, limit);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/workspaces/[workspaceId]/emails — Generate emails for a prospect
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = emailGenerateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const result = await EmailGenerationService.generate(
      parsed.data.prospectId,
      params.workspaceId,
      parsed.data.numberOfVariants,
      parsed.data.preferredAngles,
      session.userId
    );

    return successResponse(result, 201);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('60% complete')) {
        return serverErrorResponse(error);
      }
    }
    return serverErrorResponse(error);
  }
}
