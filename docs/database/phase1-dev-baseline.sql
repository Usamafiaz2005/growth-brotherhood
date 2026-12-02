create table public.leads (id uuid primary key,name text not null,business text not null,website text not null default '',needs text[] not null,budget text not null,timeline text not null,message text not null default '',email text not null,source text not null default 'website',created_at timestamptz not null default now());
create table public.lead_rate_limits(bucket text primary key,expires_at timestamptz not null,hits integer not null check(hits between 1 and 5));
alter table public.leads enable row level security;
alter table public.lead_rate_limits enable row level security;
revoke all on public.leads,public.lead_rate_limits from public,anon,authenticated;
grant all on public.leads,public.lead_rate_limits to service_role;
create function public.consume_lead_quota(p_bucket text) returns boolean language plpgsql set search_path='' as $function$
declare allowed boolean;
begin
if p_bucket is null or p_bucket !~ '^[a-f0-9]{64}$' then raise exception 'invalid bucket'; end if;
delete from public.lead_rate_limits where expires_at <= now() and bucket in (select bucket from public.lead_rate_limits where expires_at <= now() order by expires_at limit 100 for update skip locked);
insert into public.lead_rate_limits as r(bucket,expires_at,hits) values(p_bucket,now()+interval '1 minute',1)
on conflict(bucket) do update set hits=case when r.expires_at <= now() then 1 else r.hits+1 end,expires_at=case when r.expires_at <= now() then now()+interval '1 minute' else r.expires_at end
where r.expires_at <= now() or r.hits<5 returning true into allowed;
return coalesce(allowed,false);
end;$function$;
revoke all on function public.consume_lead_quota(text) from public,anon,authenticated;
grant execute on function public.consume_lead_quota(text) to service_role;