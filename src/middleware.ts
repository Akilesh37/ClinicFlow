import { NextRequest, NextResponse } from 'next/server';

const COOKIE_NAME = 'clinicflow_session';

// Decode JWT payload in edge middleware without node crypto dependencies
function decodeJwtPayload(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1]));
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only protect portal pages
  const isPatientRoute = pathname.startsWith('/patient');
  const isDoctorRoute = pathname.startsWith('/doctor');
  const isAdminRoute = pathname.startsWith('/admin');

  if (!isPatientRoute && !isDoctorRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const user = token ? decodeJwtPayload(token) : null;

  if (!user) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // RBAC checks
  if (isPatientRoute && user.role !== 'PATIENT' && user.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/doctor', req.url));
  }

  if (isDoctorRoute && user.role !== 'DOCTOR' && user.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/patient', req.url));
  }

  if (isAdminRoute && user.role !== 'ADMIN') {
    return NextResponse.redirect(new URL(user.role === 'DOCTOR' ? '/doctor' : '/patient', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/patient/:path*', '/doctor/:path*', '/admin/:path*'],
};
