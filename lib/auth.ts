import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { ensureDbInitialized } from './db';

export interface SessionPayload {
  employeeId: number;
  employeeNo: string;
  name: string;
  role: 'employee' | 'admin';
}

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'default-secret-change-this-in-production'
);

const COOKIE_NAME = 'session';
const COOKIE_MAX_AGE = 12 * 60 * 60; // 12 hours

export async function createSession(payload: SessionPayload): Promise<string> {
  const token = await new SignJWT(payload as Record<string, any>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(secret);

  return token;
}

export async function verifySession(
  token: string
): Promise<SessionPayload | null> {
  try {
    const verified = await jwtVerify(token, secret);
    return verified.payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSessionFromCookie(): Promise<SessionPayload | null> {
  await ensureDbInitialized();
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySession(token);
}

export function getCookieSetOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  };
}

export const COOKIE_CONFIG = {
  name: COOKIE_NAME,
  options: getCookieSetOptions(),
};
