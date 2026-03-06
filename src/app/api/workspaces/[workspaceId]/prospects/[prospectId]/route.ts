import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ResearchService } from '@/services/research.service';
import { successResponse, notFoundResponse, unauthorizedResponse, serverErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string; prospectId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/prospects/[prospectId] — Get prospect brief
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const prospect = await ResearchService.getProspectBrief(params.prospectId, params.workspaceId);
    if (!prospect) return notFoundResponse('Prospect');

    return successResponse(prospect);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/workspaces/[workspaceId]/prospects/[prospectId] — Re-run research
 */
export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    // Trigger re-research
    ResearchService.runResearch(params.prospectId).catch((err) => {
      console.error(`[Research] Re-research failed for ${params.prospectId}:`, err);
    });

    return successResponse({ message: 'Research started', prospectId: params.prospectId });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
