import { NextResponse } from 'next/server';

/* Supabase auth callback. OTP verification happens client-side
   (lib/supabase.verifyOtp), so this endpoint simply returns the user home. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL('/', url.origin));
}

export async function POST() {
  return NextResponse.json({ ok: true }, { status: 200 });
}
