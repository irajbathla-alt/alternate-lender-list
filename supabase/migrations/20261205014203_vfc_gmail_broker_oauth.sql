create table public.vfc_gmail_oauth_states (
  state_hash text primary key,
  broker_id uuid not null references auth.users(id) on delete cascade,
  verifier text not null,
  browser_hash text,
  expires_at timestamptz not null
);
create index on public.vfc_gmail_oauth_states (expires_at);

create table public.vfc_gmail_connections (
  broker_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  encrypted_refresh_token text not null
);

create table public.vfc_gmail_invitation_attempts (
  signing_id uuid primary key references public.vfc_signing_links(id) on delete cascade,
  status text not null check (status in ('sending', 'sent'))
);

alter table public.vfc_gmail_oauth_states enable row level security;
alter table public.vfc_gmail_connections enable row level security;
alter table public.vfc_gmail_invitation_attempts enable row level security;

revoke all on public.vfc_gmail_oauth_states, public.vfc_gmail_connections,
  public.vfc_gmail_invitation_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.vfc_gmail_oauth_states,
  public.vfc_gmail_connections, public.vfc_gmail_invitation_attempts to service_role;
