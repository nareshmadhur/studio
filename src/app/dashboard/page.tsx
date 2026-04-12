import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import DashboardClient from './dashboard-client';
import { getDashboardBootstrap } from './actions';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    redirect('/auth/sign-in?setup=missing-env');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/sign-in');
  }

  const bootstrap = await getDashboardBootstrap();

  return (
    <DashboardClient
      initialPortfolio={bootstrap.portfolio}
      initialFileName={bootstrap.fileName}
      workspaceName={bootstrap.workspace.name}
      userEmail={user.email ?? 'Signed-in user'}
    />
  );
}
