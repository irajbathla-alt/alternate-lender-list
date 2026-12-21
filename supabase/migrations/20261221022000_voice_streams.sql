create table public.vfc_voice_streams (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 kind text not null check(kind in ('trial','live','probe')),
 phase text not null check(phase in ('issued','ready','used','closed')),
 sid text unique,
 nonce uuid unique,
 result text,
 stats jsonb
);
alter table public.vfc_voice_streams enable row level security;
revoke all on public.vfc_voice_streams from anon, authenticated, public;
grant select,insert,update,delete on public.vfc_voice_streams to service_role;
