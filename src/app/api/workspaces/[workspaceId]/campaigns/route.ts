import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CampaignService } from '@/services/campaign.service';
import { campaignCreateSchema } from '@/lib/validations';
import { successResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/campaigns — List campaigns
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const campaigns = await CampaignService.listByWorkspace(params.workspaceId);
    return successResponse(campaigns);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/workspaces/[workspaceId]/campaigns — Create a campaign
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = campaignCreateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const campaign = await CampaignService.create(params.workspaceId, parsed.data, session.userId);
    return successResponse(campaign, 201);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
