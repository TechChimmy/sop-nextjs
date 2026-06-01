import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'kaartech-sop-super-secret-jwt-key-change-in-production'
);

const PUBLIC_PATHS = ['/login', '/api/auth/login'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Allow static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/uploads') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get('sop_token')?.value;

  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    const { payload } = await jwtVerify(token, SECRET);
    const role = payload.role as string;

    // Role-based route protection
    if (pathname.startsWith('/admin') && role !== 'admin') {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }
    if (pathname.startsWith('/sme') && role !== 'sme' && role !== 'admin') {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }
    if (pathname.startsWith('/reviewer') && role !== 'reviewer' && role !== 'admin') {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }
    if (pathname.startsWith('/publisher') && role !== 'publisher' && role !== 'admin') {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }
    if (pathname.startsWith('/consumer') && role !== 'consumer' && role !== 'admin') {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL('/login', req.url));
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
