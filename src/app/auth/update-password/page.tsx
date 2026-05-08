import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { updatePassword } from '../actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const dynamic = 'force-dynamic';

type UpdatePasswordPageProps = {
  searchParams: Promise<{
    message?: string;
  }>;
};

export default async function UpdatePasswordPage({ searchParams }: UpdatePasswordPageProps) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  let hasSession = false;

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    hasSession = Boolean(user);
  }

  if (configured && !hasSession) {
    redirect('/auth/sign-in?message=Open%20the%20password%20reset%20link%20from%20your%20email%20before%20setting%20a%20new%20password.');
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Set new password</CardTitle>
            <CardDescription>Choose a new password for your InvestView account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!configured && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to your environment before updating a password.
              </div>
            )}

            {params.message && (
              <div className="rounded-md border bg-muted p-3 text-sm text-muted-foreground">
                {params.message}
              </div>
            )}

            <form action={updatePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">New password</Label>
                <Input id="password" name="password" type="password" autoComplete="new-password" minLength={6} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={!configured}>
                Update password
              </Button>
            </form>

            <Button asChild variant="ghost" className="w-full">
              <Link href="/auth/sign-in">Back to sign in</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
