import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const AUTH_SESSION_COOKIE = "everstoreanimal_uid";
const REFRESH_TOKEN_COOKIE = "everstoreanimal_rt";
const DEMO_SESSION_COOKIE = "everstoreanimal_demo_uid";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "everstoreanimal_fallback_secret_change_in_prod"
);

async function verifyJWT(token: string) {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request: { headers: request.headers } });
  const { pathname } = request.nextUrl;
  const isProtected = pathname.startsWith("/akun") || pathname.startsWith("/admin");

  if (!isProtected) return response;

  if (!isSupabaseConfigured()) {
    const demoCookie = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
    if (!demoCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const accessToken = request.cookies.get(AUTH_SESSION_COOKIE)?.value;
  if (accessToken) {
    const payload = await verifyJWT(accessToken);
    if (payload) return response;
  }

  // Access token expired — cek refresh token
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken) {
    const payload = await verifyJWT(refreshToken);
    if (payload) return response;
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
