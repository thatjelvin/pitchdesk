import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AgencyService } from '@/services/agency.service';
import { successResponse, unauthorizedResponse, serverErrorResponse } from '@/lib/api-response';

/**
 * GET /api/agency/dashboard — Get agency dashboard stats
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const stats = await AgencyService.getDashboardStats(session.agencyId);
    return successResponse(stats);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
