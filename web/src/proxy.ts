import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const protectedPaths = [
  '/dashboard',
  '/destinations',
  '/image-manager',
  '/users',
  '/moderation',
];

const backendBaseUrl = () =>
  (process.env.VISTA_BACKEND_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:8080/api/v1').replace(/\/+$/, '');

function loginRedirect(request: NextRequest, clearToken = false) {
  const loginUrl = new URL('/login', request.url);
  // Keep the return path, but never propagate query parameters that could contain credentials.
  loginUrl.searchParams.set('redirect', request.nextUrl.pathname);
  const response = NextResponse.redirect(loginUrl);
  if (clearToken) response.cookies.delete('vista_token');
  return response;
}

function isUserResponse(value: unknown): value is { id: string; email: string; roles: string[] } {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    user.id.length > 0 &&
    typeof user.email === 'string' &&
    user.email.length > 0 &&
    Array.isArray(user.roles) &&
    user.roles.every((role): role is string => typeof role === 'string')
  );
}

/**
 * Proxy performs an optimistic route check using the Backend's verified session response.
 * API authorization remains enforced by Spring Security on every API request.
 */
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtected = protectedPaths.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!isProtected || /\.[a-zA-Z0-9]+$/.test(pathname)) {
    return NextResponse.next();
  }

  const cookieToken = request.cookies.get('vista_token')?.value;
  const authorization = request.headers.get('authorization');
  const bearerToken = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;
  const token = cookieToken || bearerToken;

  if (!token) return loginRedirect(request);

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${backendBaseUrl()}/auth/me`, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Do not log request details: they contain the bearer token.
    return new NextResponse('Authentication service unavailable', { status: 503 });
  }

  if (backendResponse.status === 401) return loginRedirect(request, true);
  if (backendResponse.status === 403) {
    return new NextResponse('Forbidden', { status: 403 });
  }
  if (!backendResponse.ok) {
    return new NextResponse('Authentication service unavailable', { status: 503 });
  }

  let user: unknown;
  try {
    user = await backendResponse.json();
  } catch {
    return new NextResponse('Authentication service unavailable', { status: 503 });
  }

  if (!isUserResponse(user)) {
    return new NextResponse('Authentication service unavailable', { status: 503 });
  }

  const hasAdminOrModerator = user.roles.some(
    (role) => role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR',
  );
  if (!hasAdminOrModerator) return new NextResponse('Forbidden', { status: 403 });

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/destinations/:path*',
    '/image-manager/:path*',
    '/users/:path*',
    '/moderation/:path*',
  ],
};
