import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WorkspaceService } from '@/services/workspace.service';
import { exampleEmailBatchSchema, exampleEmailSchema } from '@/lib/validations';
import { successResponse, unauthorizedResponse, serverErrorResponse, validationErrorResponse } from '@/lib/api-response';

interface RouteParams {
  params: { workspaceId: string };
}

/**
 * POST /api/workspaces/[workspaceId]/example-emails — Add example emails
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.userId || !session.agencyId) return unauthorizedResponse();

    const body = await req.json();

    // Support both single and batch
    let emails: Array<{ subject: string; body: string; tags?: string[] }>;
    if (body.emails) {
      const parsed = exampleEmailBatchSchema.safeParse(body);
      if (!parsed.success) {
        const errors: Record<string, string[]> = {};
        parsed.error.errors.forEach((e) => {
          const key = e.path.join('.');
          errors[key] = errors[key] || [];
          errors[key].push(e.message);
        });
        return validationErrorResponse(errors);
      }
      emails = parsed.data.emails;
    } else {
      const parsed = exampleEmailSchema.safeParse(body);
      if (!parsed.success) {
        const errors: Record<string, string[]> = {};
        parsed.error.errors.forEach((e) => {
          const key = e.path.join('.');
          errors[key] = errors[key] || [];
          errors[key].push(e.message);
        });
        return validationErrorResponse(errors);
      }
      emails = [parsed.data];
    }

    const result = await WorkspaceService.addExampleEmails(
      params.workspaceId,
      session.agencyId,
      emails,
      session.userId
    );
    return successResponse(result, 201);
  } catch (error) {
    return serverErrorResponse(error);
  }
}
