import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CampaignService } from '@/services/campaign.service';
import { campaignUpdateSchema, campaignEmailsSchema } from '@/lib/validations';
import { successResponse, notFoundResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string; campaignId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/campaigns/[campaignId] — Get campaign details
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const campaign = await CampaignService.getById(params.campaignId, params.workspaceId);
    if (!campaign) return notFoundResponse('Campaign');

    return successResponse(campaign);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * PATCH /api/workspaces/[workspaceId]/campaigns/[campaignId] — Update campaign
 */
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = campaignUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const campaign = await CampaignService.update(params.campaignId, params.workspaceId, parsed.data);
    return successResponse(campaign);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * PUT /api/workspaces/[workspaceId]/campaigns/[campaignId] — Add emails to campaign
 */
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = campaignEmailsSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const result = await CampaignService.addEmails(params.campaignId, params.workspaceId, parsed.data.emailIds);
    return successResponse(result);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
