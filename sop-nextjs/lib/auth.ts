import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { AuthPayload } from '@/types';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'kaartech-sop-super-secret-jwt-key-change-in-production'
);

const COOKIE_NAME = 'sop_token';

export async function signToken(payload: AuthPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(SECRET);
}

export async function verifyToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as AuthPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<AuthPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export { COOKIE_NAME };
