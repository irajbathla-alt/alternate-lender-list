alter table public.vfc_growth_prospects add column contact jsonb not null default '{}' check(jsonb_typeof(contact)='object' and octet_length(contact::text)<5000);
grant insert(contact),update(contact) on public.vfc_growth_prospects to authenticated;
grant update(content) on public.vfc_growth_campaigns to authenticated;
create table public.vfc_growth_daily(
 broker_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 city text not null check(length(city) between 2 and 72),
 province text not null check(province ~ '^[A-Z]{2}$'),
 industry text not null check(length(industry) between 2 and 72),
 signal text not null check(signal in ('opening','expansion','operating')),
 cap int not null check(cap in(10,25,50)),
 last_day date, progress text default 'Scheduled', added int default 0,
 last_run timestamptz, search_id uuid, attempts int default 0,
 request_id bigint, requested_at timestamptz, snapshot jsonb
);
alter table public.vfc_growth_daily enable row level security;
revoke all on public.vfc_growth_daily from public,anon,authenticated,service_role;
grant select,insert(enabled,city,province,industry,signal,cap),update(enabled,city,province,industry,signal,cap) on public.vfc_growth_daily to authenticated;
create policy growth_daily_owner on public.vfc_growth_daily for all to authenticated
using(broker_id=(select auth.uid()) and (select private.vfc_growth_allowed()))
with check(broker_id=(select auth.uid()) and (select private.vfc_growth_allowed()));

-- One-use work items contain only public search terms and recent business names.
create table public.vfc_growth_tickets(
 id uuid primary key default gen_random_uuid(), expires_at timestamptz default now()+interval '3 minutes', payload jsonb not null
);
alter table public.vfc_growth_tickets enable row level security;
revoke all on public.vfc_growth_tickets from public,anon,authenticated,service_role;
grant select,delete on public.vfc_growth_tickets to service_role;
create policy growth_internal_only on public.vfc_growth_tickets as restrictive for all to public using(false) with check(false);

create function private.vfc_growth_tick() returns void language plpgsql security invoker set search_path='' as $$
declare
 localtime_now timestamp:=now() at time zone 'America/Vancouver';
 d public.vfc_growth_daily%rowtype;
 req bigint; ticket uuid; reply record; item jsonb; inserted uuid; names jsonb; market jsonb; batch jsonb:='[]'; n integer:=0;
begin
 if not pg_try_advisory_xact_lock(6543378921) then return;end if;
 delete from public.vfc_growth_tickets where expires_at<now();
 select j.* into d from public.vfc_growth_daily j join private.vfc_growth_account a on a.broker_id=j.broker_id
 join auth.users u on u.id=j.broker_id join public.profiles p on p.id=u.id
 where j.enabled and p.active and p.archived_at is null and p.role='broker' and u.email_confirmed_at is not null
 and lower(u.email)=a.verified_email and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now()) for update of j;
 if not found then return; end if;
 market:=jsonb_build_object('city',d.city,'industry',d.industry,'province',d.province);
 if d.last_day is distinct from localtime_now::date then
   if extract(hour from localtime_now)<>8 then return;end if;
   d.last_day:=localtime_now::date;d.added:=0;d.attempts:=0;d.search_id:=null;d.request_id:=null;
   d.snapshot:=market||jsonb_build_object('signal',d.signal,'cap',d.cap);
 elsif d.request_id is null then return;
 elsif d.snapshot is distinct from market||jsonb_build_object('signal',d.signal,'cap',d.cap) then
   update public.vfc_growth_daily set progress='Settings changed',request_id=null where broker_id=d.broker_id;return;
 end if;
 if d.request_id is not null then
   select status_code,content into reply from net._http_response where id=d.request_id;
   if not found and now()-d.requested_at<interval '4 minutes' then return; end if;
   if reply.status_code is distinct from 200 then
     update public.vfc_growth_daily set progress='Search failed',request_id=null where broker_id=d.broker_id;return;
   end if;
   for item in select value from jsonb_array_elements(reply.content::jsonb->'leads') loop
     exit when d.added+n>=d.cap;
     insert into public.vfc_growth_prospects(broker_id,business,city,province,industry,signal,event_date,evidence,source,website,contact)
       values(d.broker_id,item->>'business',d.city,d.province,d.industry,d.signal,item->>'event_date',item->>'evidence',item->>'source',item->>'website',coalesce(item->'contact','{}'))
       on conflict do nothing returning id into inserted;
     if inserted is not null then batch:=batch||jsonb_build_array(item);n:=n+1;end if;
   end loop;
   d.added:=d.added+n;
   if d.search_id is null then
     insert into public.vfc_growth_searches(broker_id,market,signal,matches) values(d.broker_id,market,d.signal,batch) returning id into d.search_id;
   else update public.vfc_growth_searches set matches=matches||batch where id=d.search_id and broker_id=d.broker_id;
   end if;
   if n=0 or d.added>=d.cap or d.attempts>=ceil(d.cap/10.0) then
     update public.vfc_growth_daily set progress='Complete',request_id=null,added=d.added,search_id=d.search_id where broker_id=d.broker_id;return;
   end if;
 end if;
 select coalesce(jsonb_agg(business),'[]') into names from (select business from public.vfc_growth_prospects where broker_id=d.broker_id
 and lower(city)=lower(d.city) and province=d.province and lower(industry)=lower(d.industry) order by created_at desc limit 50) recent;
 insert into public.vfc_growth_tickets(payload) values(market||jsonb_build_object('action','research','signal',d.signal,'exclude',names)) returning id into ticket;
 select net.http_post(url:='https://wyejyzxecvvspdruryzh.supabase.co/functions/v1/vfc-growth',body:='{}'::jsonb,
 headers:=jsonb_build_object('x-vfc-work',ticket),timeout_milliseconds:=99000) into req;
 update public.vfc_growth_daily set last_day=d.last_day,progress='Searching',attempts=d.attempts+1,requested_at=now(),request_id=req,
 last_run=now(),snapshot=d.snapshot,added=d.added,search_id=d.search_id where broker_id=d.broker_id;
end $$;
revoke all on function private.vfc_growth_tick() from public,authenticated,anon,service_role;
select cron.schedule('vfc-owner-daily-prospects','* * * * *','select private.vfc_growth_tick()');
