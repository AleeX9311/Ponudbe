-- Gradnja: tabele, pravice in zasebni prostor za datoteke.
-- Zaženi celotno datoteko v Supabase: SQL Editor, New query, Run.

create table if not exists public.projects (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.phases (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.invoices (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.offers (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.documents (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.contacts (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.diary (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.plans (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.files (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

do $$
declare
  t text;
begin
  foreach t in array array['projects','phases','invoices','offers','documents','contacts','diary','files','plans']
  loop
    execute format('create index if not exists %I on public.%I (user_id, updated_at)', t || '_updated_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner_all on public.%I', t);
    execute format(
      'create policy owner_all on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t
    );
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
  end loop;
end $$;

insert into storage.buckets (id, name, public)
values ('gradnja-files', 'gradnja-files', false)
on conflict (id) do update set public = false;

drop policy if exists gradnja_files_read on storage.objects;
drop policy if exists gradnja_files_insert on storage.objects;
drop policy if exists gradnja_files_update on storage.objects;
drop policy if exists gradnja_files_delete on storage.objects;

create policy gradnja_files_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'gradnja-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy gradnja_files_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'gradnja-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy gradnja_files_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'gradnja-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'gradnja-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy gradnja_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'gradnja-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
