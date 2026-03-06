import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WorkspaceService } from '@/services/workspace.service';
import { workspaceUpdateSchema } from '@/lib/validations';
import { successResponse, notFoundResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string };
}

/**
 * GET /api/workspaces/[workspaceId] — Get workspace details
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const workspace = await WorkspaceService.getById(params.workspaceId, session.agencyId);
    if (!workspace) return notFoundResponse('Workspace');

    return successResponse(workspace);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * PATCH /api/workspaces/[workspaceId] — Update workspace
 */
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();
    const parsed = workspaceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string[]> = {};
      parsed.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = errors[key] || [];
        errors[key].push(e.message);
      });
      return validationErrorResponse(errors);
    }

    const workspace = await WorkspaceService.update(params.workspaceId, session.agencyId, parsed.data);
    return successResponse(workspace);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/**
 * DELETE /api/workspaces/[workspaceId] — Archive workspace
 */
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    await WorkspaceService.archive(params.workspaceId, session.agencyId);
    return successResponse({ message: 'Workspace archived' });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
