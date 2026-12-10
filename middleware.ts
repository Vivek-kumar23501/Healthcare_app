import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken, type UserRole } from "@/lib/jwt";

const ROLE_LOGIN_PATH: Record<UserRole, string> = {
  user: "/login",
  doctor: "/login/doctor",
  hospital: "/login/hospital",
  admin: "/login/admin",
};

function isAllowedApiOrigin(origin: string): boolean {
  if (
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:") ||
    origin === "capacitor://localhost" ||
    origin === "ionic://localhost" ||
    origin === "http://localhost" ||
    origin === "https://localhost"
  ) {
    return true;
  }

  const configured = [
    process.env.NEXT_PUBLIC_APP_URL || "",
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ]
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (configured.includes(origin.replace(/\/+$/, ""))) {
    return true;
  }

  return /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(origin);
}

function applyCorsHeaders(res: NextResponse, origin: string | null) {
  if (!origin || !isAllowedApiOrigin(origin)) return res;
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Credentials", "true");
  res.headers.set(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  );
  res.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With"
  );
  res.headers.set("Vary", "Origin");
  return res;
}

function extractToken(req: NextRequest): string {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return req.cookies.get(AUTH_COOKIE_NAME)?.value || "";
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Support both Website (same-origin) and Mobile App / WebView (CORS + Bearer token)
  if (pathname.startsWith("/api")) {
    const origin = req.headers.get("origin");
    if (req.method === "OPTIONS") {
      const preflight = new NextResponse(null, { status: 204 });
      return applyCorsHeaders(preflight, origin);
    }
    const res = NextResponse.next();
    return applyCorsHeaders(res, origin);
  }

  if (pathname.startsWith("/consultation")) {
    const token = extractToken(req);
    if (!token) {
      return NextResponse.redirect(new URL("/login/select", req.url));
    }
    const session = await verifyAuthToken(token);
    if (!session || (session.role !== "user" && session.role !== "doctor")) {
      return NextResponse.redirect(new URL("/login/select", req.url));
    }
    return NextResponse.next();
  }

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean); // ["dashboard", "<role>", ...]
  const targetRole = segments[1] as UserRole | undefined;

  const token = extractToken(req);
  if (!token) {
    const loginPath =
      targetRole && ROLE_LOGIN_PATH[targetRole]
        ? ROLE_LOGIN_PATH[targetRole]
        : "/login/select";
    return NextResponse.redirect(new URL(loginPath, req.url));
  }

  const session = await verifyAuthToken(token);
  if (!session) {
    const loginPath =
      targetRole && ROLE_LOGIN_PATH[targetRole]
        ? ROLE_LOGIN_PATH[targetRole]
        : "/login/select";
    const res = NextResponse.redirect(new URL(loginPath, req.url));
    res.cookies.delete(AUTH_COOKIE_NAME);
    return res;
  }

  if (!targetRole || !ROLE_LOGIN_PATH[targetRole]) {
    return NextResponse.redirect(
      new URL(`/dashboard/${session.role}`, req.url)
    );
  }

  if (session.role !== targetRole) {
    return NextResponse.redirect(
      new URL(`/dashboard/${session.role}`, req.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/dashboard/:path*", "/consultation/:path*"],
};
