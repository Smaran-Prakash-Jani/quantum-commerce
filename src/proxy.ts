import { NextResponse, type NextRequest } from 'next/server';

// Cheap first gate for the admin: no session cookie, straight to sign-in. The pages still verify the signature.
export function proxy(request: NextRequest) {
  if (!request.cookies.has('qc_admin')) {
    return NextResponse.redirect(new URL('/admin/sign-in', request.url));
  }
}

export const config = { matcher: ['/admin', '/admin/((?!sign-in).*)'] };
