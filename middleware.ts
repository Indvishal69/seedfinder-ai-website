import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Supabase is optional: without it the site still works in demo mode (see
  // app/lib/supabase.ts). Skip the session refresh instead of throwing, which
  // would turn every page view into a 500.
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  // Pass the real request headers through. Spreading a Headers object
  // (`{ ...request.headers }`) produces `{}` and would strip them downstream.
  const response = NextResponse.next({
    request: { headers: request.headers },
  });

  try {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value ?? undefined;
        },
        remove(name: string, options: CookieOptions) {
          response.cookies.set({ name, value: '', ...options });
        },
        set(name: string, value: string, options: CookieOptions) {
          response.cookies.set({ name, value, ...options });
        },
      },
    });

    // Refresh session so expired cookies are rotated across the app.
    await supabase.auth.getUser();
  } catch {
    // A Supabase outage must never block a page view.
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*|sitemap.xml|robots.txt).*)'],
};
