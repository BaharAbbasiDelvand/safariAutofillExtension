create table if not exists public.user_data (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  profiles jsonb not null default '[]'::jsonb,
  active_profile_id text,
  settings jsonb not null default '{}'::jsonb,
  applications jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;

drop policy if exists "Read own data" on public.user_data;
create policy "Read own data" on public.user_data
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Add own data" on public.user_data;
create policy "Add own data" on public.user_data
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Change own data" on public.user_data;
create policy "Change own data" on public.user_data
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Remove own data" on public.user_data;
create policy "Remove own data" on public.user_data
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.touch_user_data()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists touch_user_data on public.user_data;
create trigger touch_user_data
  before insert or update on public.user_data
  for each row execute function public.touch_user_data();
