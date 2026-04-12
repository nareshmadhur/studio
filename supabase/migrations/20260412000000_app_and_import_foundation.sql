create extension if not exists pgcrypto;

do $$
begin
  create type public.import_kind as enum ('holdings_snapshot', 'transaction_history');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.import_source_type as enum ('csv', 'xlsx');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.import_job_status as enum ('pending', 'processing', 'imported', 'failed');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.validation_status as enum ('valid', 'warning', 'error', 'skipped');
exception
  when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  base_currency text not null default 'INR' check (base_currency in ('USD', 'INR')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id)
);

create table if not exists public.mapping_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  import_kind public.import_kind not null,
  source_type public.import_source_type not null default 'csv',
  broker_key text,
  template_key text not null,
  currency text not null check (currency in ('USD', 'INR')),
  field_map jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists mapping_templates_workspace_template_idx
  on public.mapping_templates (workspace_id, template_key, import_kind, source_type);

create table if not exists public.import_files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  file_name text not null,
  source_type public.import_source_type not null default 'csv',
  mime_type text,
  file_size_bytes bigint,
  checksum text,
  row_count integer,
  created_at timestamptz not null default now()
);

create table if not exists public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_file_id uuid not null references public.import_files(id) on delete cascade,
  mapping_template_id uuid references public.mapping_templates(id) on delete set null,
  import_kind public.import_kind not null,
  status public.import_job_status not null default 'pending',
  template_key text,
  currency text not null check (currency in ('USD', 'INR')),
  total_rows integer not null default 0,
  valid_rows integer not null default 0,
  error_rows integer not null default 0,
  summary jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.import_rows (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_job_id uuid not null references public.import_jobs(id) on delete cascade,
  import_file_id uuid not null references public.import_files(id) on delete cascade,
  source_row_number integer not null,
  import_kind public.import_kind not null,
  original_row jsonb not null default '{}'::jsonb,
  normalized_payload jsonb,
  validation_status public.validation_status not null,
  errors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (import_job_id, source_row_number)
);

create table if not exists public.securities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  symbol text not null,
  exchange text,
  query_symbol text not null,
  display_name text not null,
  asset_class text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, query_symbol)
);

create table if not exists public.portfolio_holdings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_job_id uuid not null references public.import_jobs(id) on delete cascade,
  import_file_id uuid not null references public.import_files(id) on delete cascade,
  security_id uuid not null references public.securities(id) on delete cascade,
  quantity numeric not null,
  average_cost numeric not null,
  current_price numeric not null,
  currency text not null check (currency in ('USD', 'INR')),
  source_row_numbers integer[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, security_id)
);

create table if not exists public.portfolio_transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_job_id uuid not null references public.import_jobs(id) on delete cascade,
  import_file_id uuid not null references public.import_files(id) on delete cascade,
  import_row_id uuid references public.import_rows(id) on delete set null,
  security_id uuid not null references public.securities(id) on delete cascade,
  side text not null check (side in ('BUY', 'SELL')),
  quantity numeric not null,
  unit_price numeric not null,
  currency text not null check (currency in ('USD', 'INR')),
  executed_at timestamptz not null,
  source_row_number integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists import_files_workspace_created_idx
  on public.import_files (workspace_id, created_at desc);

create index if not exists import_jobs_workspace_created_idx
  on public.import_jobs (workspace_id, created_at desc);

create index if not exists import_rows_job_status_idx
  on public.import_rows (import_job_id, validation_status);

create index if not exists portfolio_transactions_workspace_date_idx
  on public.portfolio_transactions (workspace_id, executed_at desc);

drop trigger if exists set_workspaces_updated_at on public.workspaces;
create trigger set_workspaces_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

drop trigger if exists set_mapping_templates_updated_at on public.mapping_templates;
create trigger set_mapping_templates_updated_at
before update on public.mapping_templates
for each row execute function public.set_updated_at();

drop trigger if exists set_import_jobs_updated_at on public.import_jobs;
create trigger set_import_jobs_updated_at
before update on public.import_jobs
for each row execute function public.set_updated_at();

drop trigger if exists set_securities_updated_at on public.securities;
create trigger set_securities_updated_at
before update on public.securities
for each row execute function public.set_updated_at();

drop trigger if exists set_portfolio_holdings_updated_at on public.portfolio_holdings;
create trigger set_portfolio_holdings_updated_at
before update on public.portfolio_holdings
for each row execute function public.set_updated_at();

drop trigger if exists set_portfolio_transactions_updated_at on public.portfolio_transactions;
create trigger set_portfolio_transactions_updated_at
before update on public.portfolio_transactions
for each row execute function public.set_updated_at();

alter table public.workspaces enable row level security;
alter table public.mapping_templates enable row level security;
alter table public.import_files enable row level security;
alter table public.import_jobs enable row level security;
alter table public.import_rows enable row level security;
alter table public.securities enable row level security;
alter table public.portfolio_holdings enable row level security;
alter table public.portfolio_transactions enable row level security;

drop policy if exists "Users can read own workspaces" on public.workspaces;
create policy "Users can read own workspaces"
on public.workspaces for select
using (owner_id = auth.uid());

drop policy if exists "Users can create own workspaces" on public.workspaces;
create policy "Users can create own workspaces"
on public.workspaces for insert
with check (owner_id = auth.uid());

drop policy if exists "Users can update own workspaces" on public.workspaces;
create policy "Users can update own workspaces"
on public.workspaces for update
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "Users can delete own workspaces" on public.workspaces;
create policy "Users can delete own workspaces"
on public.workspaces for delete
using (owner_id = auth.uid());

drop policy if exists "Workspace owners can read mapping templates" on public.mapping_templates;
create policy "Workspace owners can read mapping templates"
on public.mapping_templates for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = mapping_templates.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write mapping templates" on public.mapping_templates;
create policy "Workspace owners can write mapping templates"
on public.mapping_templates for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = mapping_templates.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = mapping_templates.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can read import files" on public.import_files;
create policy "Workspace owners can read import files"
on public.import_files for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = import_files.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write import files" on public.import_files;
create policy "Workspace owners can write import files"
on public.import_files for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = import_files.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = import_files.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can read import jobs" on public.import_jobs;
create policy "Workspace owners can read import jobs"
on public.import_jobs for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = import_jobs.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write import jobs" on public.import_jobs;
create policy "Workspace owners can write import jobs"
on public.import_jobs for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = import_jobs.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = import_jobs.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can read import rows" on public.import_rows;
create policy "Workspace owners can read import rows"
on public.import_rows for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = import_rows.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write import rows" on public.import_rows;
create policy "Workspace owners can write import rows"
on public.import_rows for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = import_rows.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = import_rows.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can read securities" on public.securities;
create policy "Workspace owners can read securities"
on public.securities for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = securities.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write securities" on public.securities;
create policy "Workspace owners can write securities"
on public.securities for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = securities.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = securities.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can read portfolio holdings" on public.portfolio_holdings;
create policy "Workspace owners can read portfolio holdings"
on public.portfolio_holdings for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = portfolio_holdings.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write portfolio holdings" on public.portfolio_holdings;
create policy "Workspace owners can write portfolio holdings"
on public.portfolio_holdings for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = portfolio_holdings.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = portfolio_holdings.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can read portfolio transactions" on public.portfolio_transactions;
create policy "Workspace owners can read portfolio transactions"
on public.portfolio_transactions for select
using (exists (
  select 1 from public.workspaces
  where workspaces.id = portfolio_transactions.workspace_id
    and workspaces.owner_id = auth.uid()
));

drop policy if exists "Workspace owners can write portfolio transactions" on public.portfolio_transactions;
create policy "Workspace owners can write portfolio transactions"
on public.portfolio_transactions for all
using (exists (
  select 1 from public.workspaces
  where workspaces.id = portfolio_transactions.workspace_id
    and workspaces.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.workspaces
  where workspaces.id = portfolio_transactions.workspace_id
    and workspaces.owner_id = auth.uid()
));
