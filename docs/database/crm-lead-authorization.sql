create table public.lead_crm_details (
 lead_id uuid primary key references public.leads(id),
 workspace_id uuid not null references public.workspaces(id),
 assigned_user_id uuid,
 status text not null default 'new' check(status in ('new','contacted','qualified','proposal_sent','negotiation','won','lost')),
 priority text not null default 'normal' check(priority in ('low','normal','high')),
 estimated_value numeric(14,2) check(estimated_value >= 0),
 follow_up_at timestamptz,
 foreign key(workspace_id,assigned_user_id) references public.workspace_members(workspace_id,user_id)
);
create index lead_crm_workspace_idx on public.lead_crm_details(workspace_id,assigned_user_id);
alter table public.lead_crm_details enable row level security;
revoke all on public.lead_crm_details from public,anon,authenticated;
grant select on public.lead_crm_details to authenticated;
grant update(status,priority,estimated_value,follow_up_at,assigned_user_id) on public.lead_crm_details to authenticated;
grant select,insert,update on public.lead_crm_details to service_role;
create policy crm_read on public.lead_crm_details for select to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.workspace_members m where m.workspace_id=lead_crm_details.workspace_id and m.user_id=(select auth.uid()) and (m.role in ('owner','manager') or (m.role='sales' and assigned_user_id=m.user_id)))
);
create policy crm_manager_update on public.lead_crm_details for update to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.workspace_members m where m.workspace_id=lead_crm_details.workspace_id and m.user_id=(select auth.uid()) and m.role in ('owner','manager'))
) with check (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.workspace_members m where m.workspace_id=lead_crm_details.workspace_id and m.user_id=(select auth.uid()) and m.role in ('owner','manager'))
);
grant select on public.leads to authenticated;
create policy crm_lead_read on public.leads for select to authenticated using (
 (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.lead_crm_details d where d.lead_id=leads.id)
);
