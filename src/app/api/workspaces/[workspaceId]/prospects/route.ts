import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ResearchService } from '@/services/research.service';
import { prospectCreateSchema } from '@/lib/validations';
import { successResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse, paginatedResponse } from '@/lib/api-response';
import { parsePaginationParams } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/prospects — List prospects
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const { page, limit } = parsePaginationParams(req.nextUrl.searchParams);
    const { prospects, total } = await ResearchService.listProspects(params.workspaceId, page, limit);

    return paginatedResponse(prospects, total, page, limit);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/workspaces/[workspaceId]/prospects — Create & research a prospect
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = prospectCreateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const prospect = await ResearchService.createProspect(
      params.workspaceId,
      parsed.data,
      session.userId
    );

    // Start research asynchronously
    ResearchService.runResearch(prospect.id).catch((err) => {
      console.error(`[Research] Failed for prospect ${prospect.id}:`, err);
    });

    return successResponse(prospect, 201);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
