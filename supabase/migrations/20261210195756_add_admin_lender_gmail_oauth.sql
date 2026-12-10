alter table public.vfc_intelligence_states add column purpose text not null default 'inbox' check (purpose in ('inbox','lender_send'));
create table public.vfc_lender_gmail_connections (
 admin_id uuid primary key references public.profiles(id) on delete cascade,
 encrypted_refresh_token text not null
);
alter table public.vfc_lender_gmail_connections enable row level security;
revoke all on public.vfc_lender_gmail_connections from public,anon,authenticated;
grant select,insert,update,delete on public.vfc_lender_gmail_connections to service_role;