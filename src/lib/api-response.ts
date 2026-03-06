import { NextResponse } from 'next/server';
import type { ApiResponse, ApiError, PaginatedResponse } from '@/types/api';

export function successResponse<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(
  error: string,
  status = 400,
  code?: string,
  details?: Record<string, string[]>
): NextResponse<ApiError> {
  return NextResponse.json(
    { success: false, error, code, details },
    { status }
  );
}

export function paginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): NextResponse<PaginatedResponse<T>> {
  const totalPages = Math.ceil(total / limit);
  return NextResponse.json({
    success: true,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  });
}

export function notFoundResponse(entity = 'Resource'): NextResponse<ApiError> {
  return errorResponse(`${entity} not found`, 404, 'NOT_FOUND');
}

export function unauthorizedResponse(): NextResponse<ApiError> {
  return errorResponse('Unauthorized', 401, 'UNAUTHORIZED');
}

export function forbiddenResponse(): NextResponse<ApiError> {
  return errorResponse('Forbidden', 403, 'FORBIDDEN');
}

export function validationErrorResponse(
  errors: Record<string, string[]>
): NextResponse<ApiError> {
  return errorResponse('Validation failed', 422, 'VALIDATION_ERROR', errors);
}

export function serverErrorResponse(error?: unknown): NextResponse<ApiError> {
  const message = error instanceof Error ? error.message : 'Internal server error';
  console.error('[API Error]', error);
  return errorResponse(message, 500, 'INTERNAL_ERROR');
}

export function parsePaginationParams(searchParams: URLSearchParams): {
  page: number;
  limit: number;
  skip: number;
} {
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10)));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
