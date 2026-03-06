import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WorkspaceService } from '@/services/workspace.service';
import { workspaceCreateSchema } from '@/lib/validations';
import { successResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

/**
 * GET /api/workspaces — List all workspaces for current agency
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const workspaces = await WorkspaceService.listByAgency(session.agencyId);
    return successResponse(workspaces);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * POST /api/workspaces — Create a new workspace
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = workspaceCreateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const workspace = await WorkspaceService.create(session.agencyId, session.userId, parsed.data);
    return successResponse(workspace, 201);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
