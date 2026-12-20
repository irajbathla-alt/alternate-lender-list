-- Private company line. Only the authenticated voice service can write.
create table public.vfc_voice_blocks (
 phone text primary key, created_at timestamptz not null default now(), source text not null
);
create table public.vfc_voice_permissions (
 id uuid primary key default gen_random_uuid(), lead uuid not null references public.vfc_growth_prospects(id) on delete cascade,
 phone text not null check(phone ~ '^\+1[0-9]{10}$'), evidence text not null check(length(evidence) between 12 and 400),
 granted date not null, created_at timestamptz not null default now()
);
create table public.vfc_voice_calls (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 sid text unique, phone text not null, inbound boolean not null,
 permission uuid references public.vfc_voice_permissions(id) on delete set null,
 lead uuid references public.vfc_growth_prospects(id) on delete set null,
 status text not null default 'Pending', outcome text not null default '', topic text not null default '',
 lang text not null default 'en', step int not null default 0, phase text not null default 'welcome',
 offer timestamptz, unique(permission)
);
create unique index vfc_voice_daily on public.vfc_voice_calls(phone,((created_at at time zone 'America/Vancouver')::date)) where not inbound;
create table public.vfc_voice_slots (
 starts timestamptz primary key, booked uuid unique references public.vfc_voice_calls(id)
);
do $$
declare t text;
begin
 foreach t in array array['vfc_voice_blocks','vfc_voice_permissions','vfc_voice_calls','vfc_voice_slots'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
 execute format('grant select,insert on public.%I to service_role',t);
 execute format('create policy voice_service on public.%I for all to service_role using(true) with check(true)',t);
 end loop;
end $$;
grant update on public.vfc_voice_calls,public.vfc_voice_slots to service_role;
grant delete on public.vfc_voice_slots to service_role;

-- Never overwrite a broker's advanced stage, private notes or follow-up.
create function private.vfc_voice_sync() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.lead is not null and new.outcome in ('Advisor requested','Appointment booked','Transfer requested','Not interested') then
  update public.vfc_growth_prospects set stage=case when new.outcome='Not interested' then 'contacted' else 'interested' end,
   revision=revision+1 where id=new.lead and stage in ('saved','reviewed','contacted');
 end if;
 return new;
end $$;
revoke all on function private.vfc_voice_sync() from public,anon,authenticated,service_role;
create trigger vfc_voice_followup after update of outcome on public.vfc_voice_calls
 for each row when(old.outcome is distinct from new.outcome) execute function private.vfc_voice_sync();
