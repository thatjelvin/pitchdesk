import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CampaignService } from '@/services/campaign.service';
import { successResponse, notFoundResponse, unauthorizedResponse, serverErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string; campaignId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/campaigns/[campaignId]/export — Export campaign emails
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const data = await CampaignService.exportEmails(params.campaignId, params.workspaceId);
    return successResponse(data);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
