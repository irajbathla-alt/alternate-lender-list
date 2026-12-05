create function vfc_broker_onboarding.gmail_pending_signup(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from vfc_broker_onboarding.requests r
    join public.profiles p on p.id = r.user_id
    join auth.users u on u.id = r.user_id
    join auth.identities i on i.user_id = r.user_id and i.provider = 'google'
    where r.user_id = p_user and r.status = 'pending'
      and p.role = 'client' and u.deleted_at is null and u.email_confirmed_at is not null
  );
$$;
revoke all on function vfc_broker_onboarding.gmail_pending_signup(uuid) from public, anon, authenticated;
grant usage on schema vfc_broker_onboarding to service_role;
grant execute on function vfc_broker_onboarding.gmail_pending_signup(uuid) to service_role;

create function public.vfc_gmail_pending_signup(p_user uuid)
returns boolean language sql stable security invoker set search_path = '' as $$
  select vfc_broker_onboarding.gmail_pending_signup(p_user);
$$;
revoke all on function public.vfc_gmail_pending_signup(uuid) from public, anon, authenticated;
grant execute on function public.vfc_gmail_pending_signup(uuid) to service_role;
