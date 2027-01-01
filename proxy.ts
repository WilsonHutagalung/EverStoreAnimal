import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const AUTH_SESSION_COOKIE = "everstoreanimal_uid";
const DEMO_SESSION_COOKIE = "everstoreanimal_demo_uid";

/**
 * Next.js 16 proxy.ts (pengganti middleware.ts).
 */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const { pathname } = request.nextUrl;
  const isProtected = pathname.startsWith("/akun") || pathname.startsWith("/admin");

  if (!isProtected) {
    return response;
  }

  // Cek custom auth cookie
  const authCookie = isSupabaseConfigured()
    ? request.cookies.get(AUTH_SESSION_COOKIE)?.value
    : request.cookies.get(DEMO_SESSION_COOKIE)?.value;

  if (!authCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
