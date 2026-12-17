import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

function homeForRole(role: 'manager' | 'employee'): string {
  return role === 'manager' ? '/manager' : '/employee';
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname === '/') {
    const target = session ? homeForRole(session.role) : '/login';
    return NextResponse.redirect(new URL(target, request.url));
  }

  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(new URL(homeForRole(session.role), request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/manager')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role !== 'manager') {
      return NextResponse.redirect(new URL('/employee', request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/employee')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role !== 'employee') {
      return NextResponse.redirect(new URL('/manager', request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/manager/:path*', '/employee/:path*'],
};
