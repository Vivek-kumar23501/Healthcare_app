import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken, type UserRole } from "@/lib/jwt";

const ROLE_LOGIN_PATH: Record<UserRole, string> = {
  user: "/login",
  doctor: "/login/doctor",
  hospital: "/login/hospital",
  admin: "/login/admin",
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/consultation")) {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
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

  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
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
  matcher: ["/dashboard/:path*", "/consultation/:path*"],
};
