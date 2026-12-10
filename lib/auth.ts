import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { User, type UserRole, type IUser } from "@/models/User";
import {
  AUTH_COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  type AuthTokenPayload,
} from "@/lib/jwt";

export {
  AUTH_COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  type AuthTokenPayload,
};

function shouldUseSecureCookie(): boolean {
  return (process.env.NEXT_PUBLIC_APP_URL || "").startsWith("https://");
}

export function setAuthCookie(res: NextResponse, token: string): void {
  res.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(res: NextResponse): void {
  res.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromCookies(): Promise<AuthTokenPayload | null> {
  const headerList = headers();
  const authHeader = headerList.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) {
      const verified = await verifyAuthToken(bearerToken);
      if (verified) return verified;
    }
  }

  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export const getSessionFromRequest = getSessionFromCookies;

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<
  | { user: IUser; session: AuthTokenPayload; errorResponse: null }
  | { user: null; session: null; errorResponse: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      user: null,
      session: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      user: null,
      session: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: insufficient permissions." },
        { status: 403 }
      ),
    };
  }

  await connectDB();
  const user = await User.findById(session.sub).select("-passwordHash");
  if (!user || !user.isActive) {
    return {
      user: null,
      session: null,
      errorResponse: NextResponse.json(
        { error: "Account is inactive or no longer exists." },
        { status: 401 }
      ),
    };
  }

  if (user.role !== session.role) {
    return {
      user: null,
      session: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: role mismatch." },
        { status: 403 }
      ),
    };
  }

  return { user, session, errorResponse: null };
}

export function generateTempPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const special = "@#$%&*!";
  const all = upper + lower + digits + special;

  const chars = [
    upper[crypto.randomInt(0, upper.length)],
    lower[crypto.randomInt(0, lower.length)],
    digits[crypto.randomInt(0, digits.length)],
    special[crypto.randomInt(0, special.length)],
  ];

  for (let i = chars.length; i < length; i++) {
    chars.push(all[crypto.randomInt(0, all.length)]);
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
