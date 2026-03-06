const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS_API = 100;
const MAX_REQUESTS_AUTH = 20;
const MAX_REQUESTS_PUBLIC = 10;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Cleanup old entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt < now) {
        store.delete(key);
      }
    }
  }, 5 * 60_000);
}

export function checkRateLimit(
  key: string,
  type: 'api' | 'auth' | 'public' = 'api'
): { allowed: boolean; remaining: number; resetAt: number } {
  const maxRequests =
    type === 'auth' ? MAX_REQUESTS_AUTH :
    type === 'public' ? MAX_REQUESTS_PUBLIC :
    MAX_REQUESTS_API;

  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: maxRequests - 1, resetAt: now + WINDOW_MS };
  }

  entry.count++;
  const remaining = Math.max(0, maxRequests - entry.count);
  const allowed = entry.count <= maxRequests;

  return { allowed, remaining, resetAt: entry.resetAt };
}

export function getRateLimitKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() ?? 'unknown';
  return ip;
}
