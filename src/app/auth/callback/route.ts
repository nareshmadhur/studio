import { type NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

type EmailOtpType = 'signup' | 'invite' | 'magiclink' | 'recovery' | 'email_change' | 'email';

const emailOtpTypes = new Set<string>(['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email']);

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return Boolean(value && emailOtpTypes.has(value));
}

function getSafeNextPath(requestUrl: URL) {
  const next = requestUrl.searchParams.get('next');

  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return '/dashboard';
  }

  return next;
}

function redirectToSignIn(request: NextRequest, message: string) {
  const url = new URL('/auth/sign-in', request.url);
  url.searchParams.set('message', message);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type');
  const authError = requestUrl.searchParams.get('error_description') ?? requestUrl.searchParams.get('error');
  const nextPath = getSafeNextPath(requestUrl);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL('/auth/sign-in?setup=missing-env', request.url));
  }

  if (authError) {
    return redirectToSignIn(request, authError);
  }

  const supabase = await createClient();

  if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (error) {
      return redirectToSignIn(request, error.message);
    }

    return NextResponse.redirect(new URL(nextPath, request.url));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return redirectToSignIn(request, error.message);
    }

    return NextResponse.redirect(new URL(nextPath, request.url));
  }

  return redirectToSignIn(request, 'Invalid or expired authentication link.');
}
