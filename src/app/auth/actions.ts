'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

function authRedirect(message: string): never {
  redirect(`/auth/sign-in?message=${encodeURIComponent(message)}`);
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

export async function signOut() {
  if (!isSupabaseConfigured()) {
    redirect('/auth/sign-in?setup=missing-env');
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/auth/sign-in');
}
