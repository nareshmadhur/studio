'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

function authRedirect(message: string): never {
  redirect(`/auth/sign-in?message=${encodeURIComponent(message)}`);
}

function redirectWithMessage(path: string, message: string): never {
  redirect(`${path}?message=${encodeURIComponent(message)}`);
}

async function getRequestOrigin() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get('origin');

  if (origin) {
    return origin;
  }

  const host = requestHeaders.get('host');
  if (!host) {
    return '';
  }

  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

export async function signInWithPassword(formData: FormData) {
  if (!isSupabaseConfigured()) {
    authRedirect('Supabase is not configured yet.');
  }

  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) {
    authRedirect('Enter your email and password.');
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    authRedirect(error.message);
  }

  redirect('/dashboard');
}

export async function signUpWithPassword(formData: FormData) {
  if (!isSupabaseConfigured()) {
    authRedirect('Supabase is not configured yet.');
  }

  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) {
    authRedirect('Enter your email and password.');
  }

  const origin = (await headers()).get('origin') ?? '';
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });

  if (error) {
    authRedirect(error.message);
  }

  if (data.session) {
    redirect('/dashboard');
  }

  authRedirect('Check your email to confirm your account.');
}

export async function requestPasswordReset(formData: FormData) {
  if (!isSupabaseConfigured()) {
    redirectWithMessage('/auth/forgot-password', 'Supabase is not configured yet.');
  }

  const email = String(formData.get('email') ?? '').trim();

  if (!email) {
    redirectWithMessage('/auth/forgot-password', 'Enter your email address.');
  }

  const origin = await getRequestOrigin();
  const redirectTo = origin ? new URL('/auth/callback', origin) : null;
  redirectTo?.searchParams.set('next', '/auth/update-password');

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo?.toString(),
  });

  if (error) {
    console.error('Password reset request failed:', error.message);
  }

  redirectWithMessage(
    '/auth/forgot-password',
    'If an InvestView account exists for that email, a password reset link has been sent.'
  );
}

export async function updatePassword(formData: FormData) {
  if (!isSupabaseConfigured()) {
    redirectWithMessage('/auth/sign-in', 'Supabase is not configured yet.');
  }

  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!password || !confirmPassword) {
    redirectWithMessage('/auth/update-password', 'Enter and confirm your new password.');
  }

  if (password.length < 6) {
    redirectWithMessage('/auth/update-password', 'Password must be at least 6 characters.');
  }

  if (password !== confirmPassword) {
    redirectWithMessage('/auth/update-password', 'Passwords do not match.');
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirectWithMessage('/auth/sign-in', 'Open the password reset link from your email before setting a new password.');
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirectWithMessage('/auth/update-password', error.message);
  }

  redirect('/dashboard');
}

export async function signOut() {
  if (!isSupabaseConfigured()) {
    redirect('/auth/sign-in?setup=missing-env');
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/auth/sign-in');
}
