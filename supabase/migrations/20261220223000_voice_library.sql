alter table public.vfc_voice_lessons
 add column id uuid not null default gen_random_uuid(),
 drop constraint vfc_voice_lessons_pkey,
 drop constraint vfc_voice_lessons_topic_check,
 add constraint vfc_voice_lessons_topic_check check (topic in ('Opening','Business History','Revenue','Credit','Funding Needs','Objections','Next Steps','Random Dialogue'));
alter table public.vfc_voice_lessons add primary key (id);
create unique index vfc_voice_lessons_dedupe on public.vfc_voice_lessons(topic, lower(regexp_replace(trim(example),'[[:space:]]+',' ','g')));
