create table public.vfc_newsletter_drafts (
 id uuid primary key default gen_random_uuid(),
 scope text not null,
 content jsonb not null check (jsonb_typeof(content)='object'),
 updated_at timestamptz not null default now()
);
create index on public.vfc_newsletter_drafts (scope,updated_at desc);
create table public.vfc_newsletter_audience (
 id uuid primary key default gen_random_uuid(),
 scope text not null,
 name text not null,
 email text not null check (email=lower(email)),
 consent_date date not null,
 consent_note text not null,
 recorded_by uuid not null,
 removed_at timestamptz,
 unique (scope,email)
);
alter table public.vfc_newsletter_drafts enable row level security;
alter table public.vfc_newsletter_audience enable row level security;
revoke all on public.vfc_newsletter_drafts,public.vfc_newsletter_audience from public,anon,authenticated;
grant select,insert,update on public.vfc_newsletter_drafts,public.vfc_newsletter_audience to service_role;
