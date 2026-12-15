import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Public routes that do not require authentication
const PUBLIC_ROUTES = [
  "/",
  "/api/auth/otp/send",
  "/api/auth/otp/verify",
  "/api/notices",
];

// API routes that require rate limiting but not auth (public generation)
const PUBLIC_API_ROUTES = ["/api/compile"];

// Routes that are fully public (no auth, no rate limit)
const FULLY_PUBLIC = ["/api/notices"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static assets and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/compile") ||
    pathname.startsWith("/api/notices") ||
    pathname.startsWith("/api/ai")
  ) {
    return NextResponse.next();
  }

  // Allow public pages
  if (PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  // For all other routes, allow the request but let route handlers enforce auth
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*$).*)"],
};