import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AgencyService } from '@/services/agency.service';
import { agencyOnboardingSchema } from '@/lib/validations';
import { successResponse, errorResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

/**
 * GET /api/agency — Get current user's agency
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId) return unauthorizedResponse();
    if (!session.agencyId) {
      return errorResponse('No agency found. Complete onboarding first.', 404, 'NO_AGENCY');
    }

    const agency = await AgencyService.getById(session.agencyId);
    if (!agency) return errorResponse('Agency not found', 404);

    return successResponse(agency);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/agency — Create a new agency (onboarding)
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId) return unauthorizedResponse();
    if (session.agencyId) {
      return errorResponse('You already belong to an agency', 409, 'ALREADY_EXISTS');
    }

    const body = await req.json();
    const parsed = agencyOnboardingSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const agency = await AgencyService.create(session.userId, parsed.data);
    return successResponse(agency, 201);
  } catch (error) {
    if (error instanceof Error && error.message.includes('already exists')) {
      return errorResponse(error.message, 409);
    }
    return serverErrorResponse(error);
  }
}
