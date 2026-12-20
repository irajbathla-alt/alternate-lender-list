-- VFC Admin only. The single row holds counts, never borrower or lender details.
create table private.vfc_operations_brief (
  singleton boolean primary key default true check (singleton),
  checked_at timestamptz not null,
  followups integer not null,
  next_due date,
  offers integer not null,
  documents integer not null,
  funding integer not null
);
alter table private.vfc_operations_brief enable row level security;
revoke all on table private.vfc_operations_brief from public, anon, authenticated, service_role;
grant select on table private.vfc_operations_brief to authenticated;
create policy vfc_operations_active_admin on private.vfc_operations_brief
  for select to authenticated using (
    (select auth.uid()) is not null and (select private.current_role()) = 'admin'::public.user_role
  );

-- Only the scheduler role runs this computation. No messaging or application writes.
create function private.vfc_refresh_operations_brief()
returns void language sql security invoker set search_path = '' as $$
  with calendar as (
    select (statement_timestamp() at time zone 'America/Vancouver')::date as today
  ), active as materialized (
    select a.id
    from public.applications a
    where a.submitted_at is not null and a.archived_at is null and a.qa_test is not true
      and a.status not in ('funded', 'declined', 'withdrawn', 'closed', 'draft')
  ), latest as (
    -- Pick the latest event first, so later decisions cancel older pending work.
    select distinct on (e.application_id, e.lender_key)
      e.application_id, e.lender_key, e.status, e.decision_date
    from public.vfc_lender_events e join active a on a.id = e.application_id
    order by e.application_id, e.lender_key, e.decision_date desc, e.created_at desc, e.id desc
  ), pending as (
    -- Third weekday after the latest status date, excluding the starting day.
    select application_id, decision_date + case extract(isodow from decision_date)::int
      when 3 then 5 when 4 then 5 when 5 then 5 when 6 then 4 else 3 end as due_on
    from latest
    where status in ('submitted', 'underwriting')
  ), actions as (
    select application_id, 'followup' as kind from pending cross join calendar where due_on <= today
    union all
    select application_id, 'offers' from latest where status in ('conditional_approval','approved','revised')
    union all
    select application_id, 'documents' from latest where status = 'documents_requested'
    union all
    select c.application_id, 'documents' from public.checklist_items c
    join active a on a.id = c.application_id cross join calendar
    where c.required and c.status = 'pending'
      and (c.due_at is null or (c.due_at at time zone 'America/Vancouver')::date <= today)
    union all
    select application_id, 'funding' from latest where status = 'contracts_issued'
  )
  insert into private.vfc_operations_brief (checked_at, followups, next_due, offers, documents, funding)
  select statement_timestamp(),
    count(distinct application_id) filter (where kind = 'followup'),
    (select min(due_on) from pending cross join calendar where due_on > today),
    count(distinct application_id) filter (where kind = 'offers'),
    count(distinct application_id) filter (where kind = 'documents'),
    count(distinct application_id) filter (where kind = 'funding')
  from actions
  on conflict (singleton) do update set
    checked_at = excluded.checked_at, followups = excluded.followups,
    next_due = excluded.next_due, offers = excluded.offers,
    documents = excluded.documents, funding = excluded.funding
  where excluded.checked_at >= private.vfc_operations_brief.checked_at;
$$;
revoke all on function private.vfc_refresh_operations_brief() from public, anon, authenticated, service_role;

-- RLS also applies through this invoker function. The portal can only read the totals.
create function public.vfc_admin_operations_brief()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('checked_at', checked_at, 'followups', followups,
                            'next_due', next_due, 'offers', offers,
                            'documents', documents, 'funding', funding)
  from private.vfc_operations_brief where singleton;
$$;
revoke all on function public.vfc_admin_operations_brief() from public, anon, authenticated, service_role;
grant execute on function public.vfc_admin_operations_brief() to authenticated;

select private.vfc_refresh_operations_brief();
select cron.schedule('vfc-operations-brief', '*/15 * * * *', 'select private.vfc_refresh_operations_brief()');
