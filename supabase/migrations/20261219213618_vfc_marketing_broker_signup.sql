create function public.vfc_marketing_broker_signup(p_broker_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('name', r.full_name, 'phone', r.phone)
  from vfc_broker_onboarding.requests r
  join public.profiles p on p.id = r.user_id
  where r.user_id = p_broker_id and r.status = 'approved'
    and p.role = 'broker' and p.active and p.archived_at is null
$$;
revoke all on function public.vfc_marketing_broker_signup(uuid) from public, anon, authenticated;
grant execute on function public.vfc_marketing_broker_signup(uuid) to service_role;
