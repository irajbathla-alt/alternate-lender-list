alter table public.vfc_growth_prospects add column follow_up_on date;
grant update (follow_up_on) on public.vfc_growth_prospects to authenticated;
create table public.vfc_growth_searches (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  market jsonb not null check (jsonb_typeof(market)='object' and octet_length(market::text)<600),
  signal text not null check(signal in ('opening','expansion','operating')),
  matches jsonb not null check(jsonb_typeof(matches)='array' and jsonb_array_length(matches)<=8 and octet_length(matches::text)<64000)
);
create index vfc_growth_searches_by_broker on public.vfc_growth_searches (broker_id,created_at desc);
alter table public.vfc_growth_searches enable row level security;
revoke all on public.vfc_growth_searches from public,anon,authenticated,service_role;
grant select,insert (market,signal,matches) on public.vfc_growth_searches to authenticated;
create policy growth_search_owner on public.vfc_growth_searches for all to authenticated
using (broker_id=(select auth.uid()) and (select private.vfc_growth_allowed()))
with check (broker_id=(select auth.uid()) and (select private.vfc_growth_allowed()));
