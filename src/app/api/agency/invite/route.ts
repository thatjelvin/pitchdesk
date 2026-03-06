import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AgencyService } from '@/services/agency.service';
import { successResponse, errorResponse, unauthorizedResponse, forbiddenResponse, serverErrorResponse } from '@/lib/api-response';
import { UserRole } from '@/types/auth';

/**
 * POST /api/agency/invite — Invite a team member
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();
    if (session.role !== UserRole.AGENCY_ADMIN) return forbiddenResponse();

    const { email, role } = await req.json();
    if (!email) return errorResponse('Email is required', 400);

    const validRoles = [UserRole.ACCOUNT_MANAGER, UserRole.VIEWER];
    if (!validRoles.includes(role)) {
      return errorResponse('Invalid role', 400);
    }

    const result = await AgencyService.inviteMember(session.agencyId, email, role, session.userId);
    return successResponse(result, 201);
  } catch (error) {
    if (error instanceof Error && error.message.includes('another agency')) {
      return errorResponse(error.message, 409);
    }
    return serverErrorResponse(error);
  }
}
