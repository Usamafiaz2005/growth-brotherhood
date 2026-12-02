create table public.workspaces(id uuid primary key default gen_random_uuid(),name text not null,created_at timestamptz not null default now());
create table public.workspace_members(workspace_id uuid not null references public.workspaces(id),user_id uuid not null references auth.users(id),role text not null check(role in ('owner','manager','sales')),primary key(workspace_id,user_id));
create index workspace_members_user_idx on public.workspace_members(user_id);
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
revoke all on public.workspaces,public.workspace_members from public,anon,authenticated;
grant select on public.workspaces,public.workspace_members to authenticated;
grant all on public.workspaces,public.workspace_members to service_role;
create policy member_self_read on public.workspace_members for select to authenticated using(user_id=(select auth.uid()));
create policy workspace_member_read on public.workspaces for select to authenticated using(exists(select 1 from public.workspace_members m where m.workspace_id=workspaces.id and m.user_id=(select auth.uid())));
-- Membership provisioning is privileged only. Lead access remains server-only until CRM policies are tested.
