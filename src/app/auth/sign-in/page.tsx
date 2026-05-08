import { redirect } from 'next/navigation';
import Link from 'next/link';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { signInWithPassword, signUpWithPassword } from '../actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const dynamic = 'force-dynamic';

type SignInPageProps = {
  searchParams: Promise<{
    message?: string;
    setup?: string;
  }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect('/dashboard');
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-5xl items-center justify-center">
        <div className="grid w-full gap-6 md:grid-cols-[1fr_420px]">
          <section className="flex flex-col justify-center space-y-5">
            <div>
              <p className="text-sm font-medium text-primary">InvestView</p>
              <h1 className="mt-3 text-4xl font-bold tracking-tight">Bring your portfolio into a workspace.</h1>
            </div>
            <p className="max-w-2xl text-muted-foreground">
              Sign in to keep imports, mappings, holdings, and transaction history available across sessions.
            </p>
            <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
              <div className="rounded-md border p-3">One private workspace</div>
              <div className="rounded-md border p-3">Reusable import mappings</div>
              <div className="rounded-md border p-3">Source-row traceability</div>
            </div>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Sign in</CardTitle>
              <CardDescription>Use email and password authentication from Supabase.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {!configured && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                  Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to your environment before signing in.
                </div>
              )}

              {params.message && (
                <div className="rounded-md border bg-muted p-3 text-sm text-muted-foreground">
                  {params.message}
                </div>
              )}

              {params.setup === 'missing-env' && !params.message && (
                <div className="rounded-md border bg-muted p-3 text-sm text-muted-foreground">
                  Supabase environment variables are required before the app can open a workspace.
                </div>
              )}

              <form action={signInWithPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="password">Password</Label>
                    <Link href="/auth/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <Input id="password" name="password" type="password" autoComplete="current-password" required />
                </div>
                <Button type="submit" className="w-full" disabled={!configured}>
                  Sign in
                </Button>
              </form>

              <form action={signUpWithPassword} className="space-y-4 border-t pt-6">
                <div className="space-y-2">
                  <Label htmlFor="signup-email">New account email</Label>
                  <Input id="signup-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">New account password</Label>
                  <Input id="signup-password" name="password" type="password" autoComplete="new-password" required />
                </div>
                <Button type="submit" variant="secondary" className="w-full" disabled={!configured}>
                  Create account
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
