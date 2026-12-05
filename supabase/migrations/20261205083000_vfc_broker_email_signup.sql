CREATE OR REPLACE FUNCTION vfc_broker_onboarding.manage(p_action text, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor uuid := auth.uid();
  target uuid;
  applicant_name text;
  applicant_phone text;
  requested text;
  current_status text;
  selected_role text;
  selected_active boolean;
  requested_status text;
  has_google boolean;
  can_request boolean;
begin
  if actor is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;

  if p_action in ('mine','request') then
    select coalesce(bool_or(i.provider='google'),false),
      coalesce(bool_or(i.provider='google' or
        (i.provider='email' and u.raw_user_meta_data->'vfc_broker_signup'='true'::jsonb)),false)
      into has_google, can_request
    from auth.users u join auth.identities i on i.user_id=u.id
    where u.id=actor and u.deleted_at is null and u.email_confirmed_at is not null;
  end if;

  if p_action = 'mine' then
    select status into requested_status from vfc_broker_onboarding.requests where user_id = actor;
    return jsonb_build_object('status',requested_status,'eligible',can_request or requested_status is not null,'google',has_google);
  end if;

  if p_action = 'request' then
    if not can_request then
      raise exception 'Verified broker sign-in required' using errcode = '42501';
    end if;
    select role::text,active into selected_role,selected_active from public.profiles where id=actor for update;
    if not found or selected_role = 'admin' or (selected_role = 'broker' and selected_active) then
      raise exception 'This account is not eligible for a broker request' using errcode = '42501';
    end if;
    applicant_name := trim(coalesce(p_data->>'name',''));
    applicant_phone := trim(coalesce(p_data->>'phone',''));
    if length(applicant_name) not between 2 and 120 or applicant_phone !~ '^[+()0-9 .-]{7,32}$'
       or length(regexp_replace(applicant_phone,'[^0-9]','','g')) not between 7 and 15 then
      raise exception 'Enter a valid name and phone number';
    end if;
    insert into vfc_broker_onboarding.requests(user_id,full_name,phone)
      values(actor,applicant_name,applicant_phone) on conflict(user_id) do nothing;
    if found then
      insert into public.notifications(recipient_id,event_type,title,body)
        select id,'broker_signup_requested','New broker signup',applicant_name || ' requested broker access.'
        from public.profiles where role='admin' and active;
      insert into public.audit_logs(actor_id,action,entity_type,entity_id)
        values(actor,'broker_signup_requested','broker_profile',actor);
    end if;
    select status into requested_status from vfc_broker_onboarding.requests where user_id=actor;
    return jsonb_build_object('status',requested_status,'eligible',true,'google',has_google);
  end if;

  if not exists(select 1 from public.profiles where id=actor and role='admin' and active) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_action = 'directory' then
    return coalesce((
      select jsonb_agg(row_data order by case when row_data->>'status'='pending' then 0 else 1 end,
        lower(row_data->>'name'),row_data->>'email')
      from (
        select jsonb_build_object('id',p.id,'name',coalesce(nullif(r.full_name,''),nullif(p.full_name,''),u.email),
          'email',u.email,'phone',coalesce(nullif(r.phone,''),nullif(u.phone,'')),
          'status',case when p.role='broker' and p.active then 'approved'
            when r.status in ('pending','rejected') then r.status else 'inactive' end) as row_data
        from public.profiles p join auth.users u on u.id=p.id
        left join vfc_broker_onboarding.requests r on r.user_id=p.id
        where (p.role='broker' or (p.role='client' and r.user_id is not null)) and u.deleted_at is null
      ) listed
    ),'[]'::jsonb);
  end if;

  if p_action = 'pending_count' then
    return to_jsonb((select count(*) from vfc_broker_onboarding.requests where status='pending'));
  end if;

  if p_action = 'review' then
    target := (p_data->>'id')::uuid;
    requested := p_data->>'status';
    if target is null or target=actor or requested is null or requested not in ('approved','rejected','inactive') then
      raise exception 'Invalid broker decision';
    end if;
    select role::text, active into selected_role, selected_active
      from public.profiles where id=target for update;
    if not found or selected_role='admin' then
      raise exception 'Broker profile not found';
    end if;
    select status,full_name into current_status,applicant_name
      from vfc_broker_onboarding.requests where user_id=target;
    if not found and selected_role<>'broker' then
      raise exception 'Broker request not found';
    end if;
    current_status := case when selected_role='broker' and selected_active then 'approved'
      when current_status in ('pending','rejected') then current_status else 'inactive' end;
    if current_status is distinct from p_data->>'expected' then
      raise exception 'This broker status changed. Refresh and try again.' using errcode='40001';
    end if;
    if (requested='rejected' and current_status<>'pending')
       or (requested='inactive' and current_status<>'approved')
       or (requested='approved' and current_status='approved') then
      raise exception 'Invalid broker status transition';
    end if;
    if requested='approved' then
      update public.profiles set role='broker',active=true,
        full_name=coalesce(nullif(full_name,''),applicant_name,full_name) where id=target;
    elsif selected_role='broker' then
      update public.profiles set active=false where id=target;
    end if;
    update vfc_broker_onboarding.requests set status=requested,reviewed_by=actor,reviewed_at=now()
      where user_id=target;
    insert into public.audit_logs(actor_id,action,entity_type,entity_id,metadata)
      values(actor,'broker_access_reviewed','broker_profile',target,
        jsonb_build_object('previous',current_status,'status',requested));
    return jsonb_build_object('status',requested);
  end if;
  raise exception 'Unknown broker action';
end;
$function$;
