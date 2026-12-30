-- SmartToolz AI schema. Run in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  plan text not null default 'free' check (plan in ('free','pro','business')),
  ai_credits int not null default 200,
  status text not null default 'active' check (status in ('active','suspended','blocked')),
  created_at timestamptz not null default now()
);
create table if not exists public.favorites (
  user_id uuid references public.profiles(id) on delete cascade,
  tool_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, tool_slug)
);
create table if not exists public.activity (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  tool_slug text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.ai_library (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  tool_slug text not null,
  input text, output text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan text not null, status text not null default 'pending',
  provider text, provider_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  amount numeric not null, currency text not null default 'USD',
  method text not null, -- paddle | bank | jazzcash | easypaisa | cash
  status text not null default 'pending', -- pending | verified | rejected
  note text,
  created_at timestamptz not null default now()
);
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_email text not null, action text not null, detail text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.activity enable row level security;
alter table public.ai_library enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.audit_logs enable row level security;

-- Users can read/update only their own rows. Admin/service-role bypasses RLS.
create policy "own profile" on public.profiles for select using (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id);
create policy "own favorites" on public.favorites for all using (auth.uid() = user_id);
create policy "own activity" on public.activity for select using (auth.uid() = user_id);
create policy "own ai library" on public.ai_library for all using (auth.uid() = user_id);
create policy "own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);
create policy "own payments" on public.payments for select using (auth.uid() = user_id);
-- audit_logs: no public policies (service role only)

-- Auto-create profile with 200 free credits on signup
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
