create table public.vfc_voice_test_settings (
 singleton boolean primary key default true check(singleton),
 recipient text not null check(recipient ~ '^\+1[0-9]{10}$')
);
create table public.vfc_voice_test_requests (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '2 minutes',
 source text not null check(source in ('portal','chat')),
 status text not null default 'issued' check(status in ('issued','claimed','queued','failed')),
 stream_id uuid references public.vfc_voice_streams(id),
 sid text unique
);
alter table public.vfc_voice_test_settings enable row level security;
alter table public.vfc_voice_test_requests enable row level security;
revoke all on public.vfc_voice_test_settings,public.vfc_voice_test_requests from public,anon,authenticated;
grant select on public.vfc_voice_test_settings to service_role;
grant select,insert,update on public.vfc_voice_test_requests to service_role;
create function public.vfc_voice_reserve_test(p_source text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 if p_source not in ('portal','chat') then return null; end if;
 perform pg_catalog.pg_advisory_xact_lock(197641);
 if exists(select 1 from public.vfc_voice_test_requests where created_at>now()-interval '140 seconds')
 or (select count(*) from public.vfc_voice_test_requests where created_at>now()-interval '24 hours')>=10 then return null; end if;
 insert into public.vfc_voice_test_requests(source) values(p_source) returning id into v_id;
 return v_id;
end;
$$;
revoke all on function public.vfc_voice_reserve_test(text) from public,anon,authenticated;
grant execute on function public.vfc_voice_reserve_test(text) to service_role;