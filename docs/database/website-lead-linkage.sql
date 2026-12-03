-- Provision the environment-specific workspace mapping in the same transaction before enabling the trigger.
create schema if not exists private;
create table private.website_workspace (
 singleton boolean primary key default true check(singleton),
 workspace_id uuid not null references public.workspaces(id)
);
revoke all on private.website_workspace from public,anon,authenticated;
grant usage on schema private to service_role;
grant select on private.website_workspace to service_role;
create function private.link_website_lead() returns trigger language plpgsql security invoker set search_path='' as $$
declare target uuid;
begin
 if new.source='website' then
 select workspace_id into strict target from private.website_workspace where singleton;
 insert into public.lead_crm_details(lead_id,workspace_id) values(new.id,target);
 end if;
 return new;
end;
$$;
revoke all on function private.link_website_lead() from public,anon,authenticated;
grant execute on function private.link_website_lead() to service_role;
create trigger link_website_lead after insert on public.leads for each row execute function private.link_website_lead();
