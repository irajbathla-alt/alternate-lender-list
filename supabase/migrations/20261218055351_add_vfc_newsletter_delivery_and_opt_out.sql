create table public.vfc_newsletter_deliveries (
  request_id uuid not null,
  actor_id uuid not null,
  recipient text not null,
  subject text not null,
  consent_note text not null,
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  status text not null default 'sending' check (status in ('sending','accepted','failed')),
  created_at timestamptz not null default now(),
  primary key (actor_id, request_id, recipient)
);
create table public.vfc_newsletter_suppressions (
  email text primary key,
  unsubscribed_at timestamptz not null default now()
);
alter table public.vfc_newsletter_deliveries enable row level security;
alter table public.vfc_newsletter_suppressions enable row level security;
revoke all on public.vfc_newsletter_deliveries, public.vfc_newsletter_suppressions from public, anon, authenticated;
grant select, insert, update on public.vfc_newsletter_deliveries, public.vfc_newsletter_suppressions to service_role;
