create table public.vfc_voice_lessons (
 topic text primary key check (topic in ('Opening','Business History','Revenue','Credit','Funding Needs','Objections','Next Steps')),
 example text not null check (char_length(trim(example)) between 3 and 320),
 updated_at timestamptz not null default now()
);
alter table public.vfc_voice_lessons enable row level security;
revoke all on public.vfc_voice_lessons from public, anon, authenticated;
grant select, insert, update, delete on public.vfc_voice_lessons to service_role;
