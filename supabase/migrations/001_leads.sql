create table if not exists public.leads (
  id uuid primary key,
  name text not null,
  business text not null,
  website text not null default '',
  needs text[] not null,
  budget text not null,
  timeline text not null,
  message text not null default '',
  email text not null,
  source text not null default 'website',
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant insert, select on public.leads to service_role;
-- No public access policies. Server-only service role performs inserts.
