import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { EmailGenerationService } from '@/services/email-generation.service';
import { successResponse, notFoundResponse, unauthorizedResponse, serverErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string; emailId: string };
}

/**
 * GET /api/workspaces/[workspaceId]/emails/[emailId] — Get email details
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const email = await EmailGenerationService.getEmail(params.emailId, params.workspaceId);
    if (!email) return notFoundResponse('Email');

    return successResponse(email);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * PATCH /api/workspaces/[workspaceId]/emails/[emailId] — Edit email
 */
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const { subject, body } = await req.json();
    if (!subject && !body) {
      return serverErrorResponse(new Error('Subject or body is required'));
    }

    const email = await EmailGenerationService.getEmail(params.emailId, params.workspaceId);
    if (!email) return notFoundResponse('Email');

    const updated = await EmailGenerationService.updateEmail(
      params.emailId,
      params.workspaceId,
      subject || email.subject,
      body || email.body,
      session.userId
    );

    return successResponse(updated);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
