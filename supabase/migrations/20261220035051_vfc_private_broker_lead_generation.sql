-- Owner enrolment is a separate, one-time operation against the verified
-- production identity. A fresh environment grants nobody access by default.
create table private.vfc_growth_account (
  singleton boolean primary key default true check (singleton),
  broker_id uuid not null unique references auth.users(id) on delete cascade,
  verified_email text not null check (lower(verified_email)=verified_email)
);
alter table private.vfc_growth_account enable row level security;
revoke all on private.vfc_growth_account from public, anon, authenticated, service_role;

-- Only return a boolean about the caller. The definer needs to check the
-- original enrolment against live Auth users and sessions in private schemas.
create function private.vfc_growth_allowed()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.vfc_growth_account g
    join auth.users u on u.id = g.broker_id
    join public.profiles p on p.id = u.id
    join auth.sessions s on s.user_id = u.id
    where g.broker_id = (select auth.uid())
      and s.id = nullif((select auth.jwt()) ->> 'session_id','')::uuid
      and (s.not_after is null or s.not_after > now())
      and lower(u.email) = g.verified_email
      and lower((select auth.jwt()) ->> 'email') = g.verified_email
      and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and p.role = 'broker' and p.active and p.archived_at is null
  );
$$;
revoke all on function private.vfc_growth_allowed() from public, anon, authenticated, service_role;
grant execute on function private.vfc_growth_allowed() to authenticated;

create function public.vfc_growth_access()
returns boolean language sql stable security invoker set search_path = '' as $$
  select private.vfc_growth_allowed();
$$;
revoke all on function public.vfc_growth_access() from public, anon, authenticated, service_role;
grant execute on function public.vfc_growth_access() to authenticated;

-- Public business research is independent of borrowers, applicant data,
-- consent records, subscriber lists, and all outbound delivery functions.
create table public.vfc_growth_prospects (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  business text not null check (length(btrim(business)) between 1 and 150),
  city text not null check (length(btrim(city)) between 2 and 72),
  province text not null check (province in ('AB','BC','MB','NB','NL','NS','NT','NU','ON','PE','QC','SK','YT')),
  industry text not null check (length(btrim(industry)) between 2 and 72),
  signal text not null check (signal in ('opening','expansion','operating')),
  event_date text not null default '' check (event_date = '' or event_date ~ '^[0-9]{4}-[0-9]{2}(-[0-9]{2})?$'),
  evidence text not null check (length(evidence) between 1 and 340),
  source text not null check (source like 'https://%' and length(source) <= 1200),
  website text not null default '' check (website = '' or (website like 'https://%' and length(website) <= 1200)),
  stage text not null default 'saved' check (stage in ('saved','reviewed','contacted','interested','archived')),
  note text not null default '' check (length(note) <= 500),
  revision integer not null default 1 check (revision > 0)
);
create unique index vfc_growth_prospect_unique on public.vfc_growth_prospects
  (broker_id,province,lower(btrim(city)),regexp_replace(lower(business),'[^[:alnum:]]','','g'));

create table public.vfc_growth_campaigns (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  city text not null check (length(btrim(city)) between 2 and 72),
  province text not null check (province in ('AB','BC','MB','NB','NL','NS','NT','NU','ON','PE','QC','SK','YT')),
  industry text not null check (length(btrim(industry)) between 2 and 72),
  product text not null check (length(product) between 1 and 64),
  content jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 16000)
);
create index vfc_growth_campaign_history on public.vfc_growth_campaigns (broker_id,created_at desc);
alter table public.vfc_growth_prospects enable row level security;
alter table public.vfc_growth_campaigns enable row level security;
revoke all on public.vfc_growth_prospects, public.vfc_growth_campaigns from public, anon, authenticated, service_role;
grant select on public.vfc_growth_prospects, public.vfc_growth_campaigns to authenticated;
grant insert (business,city,province,industry,signal,event_date,evidence,source,website)
  on public.vfc_growth_prospects to authenticated;
grant update (stage,note,revision) on public.vfc_growth_prospects to authenticated;
grant insert (city,province,industry,product,content) on public.vfc_growth_campaigns to authenticated;

create policy vfc_growth_prospect_owner on public.vfc_growth_prospects
  for all to authenticated
  using (broker_id = (select auth.uid()) and (select private.vfc_growth_allowed()))
  with check (broker_id = (select auth.uid()) and (select private.vfc_growth_allowed()));
create policy vfc_growth_campaign_owner on public.vfc_growth_campaigns
  for all to authenticated
  using (broker_id = (select auth.uid()) and (select private.vfc_growth_allowed()))
  with check (broker_id = (select auth.uid()) and (select private.vfc_growth_allowed()));
