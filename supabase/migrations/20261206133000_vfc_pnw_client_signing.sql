create table public.vfc_pnw_requests (
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null references public.applications(id) on delete cascade,
 broker_id uuid not null,
 token_hash text not null unique,
 signer_email text not null,
 values_json jsonb not null,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '72 hours'),
 revoked_at timestamptz,
 send_state text,
 signed_at timestamptz,
 signature_name text,
 signed_values jsonb,
 consent_text text
);
alter table public.vfc_pnw_requests enable row level security;
revoke all on public.vfc_pnw_requests from anon, authenticated;
grant select,update on public.vfc_pnw_requests to service_role;
create index on public.vfc_pnw_requests(application_id, created_at desc);
create function public.vfc_pnw_valid(p_values jsonb) returns boolean
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(p_values)='array' then
 jsonb_array_length(p_values)=46 and not exists(
 select 1 from jsonb_array_elements(p_values) as v(item) where jsonb_typeof(item)<>'string' or length(item#>>'{}')>180)
 else false end
$$;
revoke all on function public.vfc_pnw_valid(jsonb) from public;
create function public.vfc_pnw_create(p_application uuid,p_values jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); client_email text; link_token text; request_id uuid;
begin
 if not coalesce(public.vfc_pnw_valid(p_values),false) then raise exception 'Invalid statement fields';end if;
 select lower(c.email) into client_email from public.applications a join public.clients c on c.id=a.client_id
 where a.id=p_application and a.broker_id=uid and a.source='broker' and exists(select 1 from public.profiles p where p.id=uid and p.role='broker' and p.active)
 and coalesce((select product from public.vfc_broker_financing_notes n where n.application_id=a.id),a.financing_product) ilike '%equipment%'
 for update of a;
 if client_email is null or client_email not like '%@%.%' or client_email like '%@example.invalid' then raise exception 'An equipment deal with a valid client email is required';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,4343));
 if (select count(*) from public.vfc_pnw_requests where broker_id=uid and created_at>now()-interval '1 hour')>=10 then raise exception 'Please try again later';end if;
 link_token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 insert into public.vfc_pnw_requests(application_id,broker_id,token_hash,signer_email,values_json)
 values(p_application,uid,encode(sha256(convert_to(link_token,'UTF8')),'hex'),client_email,p_values) returning id into request_id;
 return jsonb_build_object('id',request_id,'token',link_token);
end $$;
revoke all on function public.vfc_pnw_create(uuid,jsonb) from public;
grant execute on function public.vfc_pnw_create(uuid,jsonb) to authenticated;
create function public.vfc_pnw_open(p_token text) returns jsonb
language sql security definer set search_path='' as $$
 select values_json from public.vfc_pnw_requests where length(p_token)=64 and token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
 and expires_at>now() and revoked_at is null and signed_at is null and send_state in ('sending','sent')
$$;
revoke all on function public.vfc_pnw_open(text) from public;
grant execute on function public.vfc_pnw_open(text) to anon,authenticated;
create function public.vfc_pnw_submit(p_token text,p_values jsonb,p_signature text,p_accept boolean) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare result timestamptz;
begin
 if p_accept is distinct from true or not coalesce(public.vfc_pnw_valid(p_values),false)
 or nullif(btrim(p_values->>0),'') is null or nullif(btrim(p_signature),'') is null or length(p_signature)>180
 then raise exception 'Provide your name and confirm your signature';end if;
 update public.vfc_pnw_requests set signed_at=now(),signature_name=btrim(p_signature),signed_values=p_values,
 consent_text='I certify that this statement is true, correct, and complete. I agree to sign it electronically.'
 where length(p_token)=64 and token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
 and expires_at>now() and revoked_at is null and signed_at is null and send_state in ('sending','sent')
 returning signed_at into result;
 if result is null then raise exception 'This link is expired or has already been used';end if;
 return result;
end $$;
revoke all on function public.vfc_pnw_submit(text,jsonb,text,boolean) from public;
grant execute on function public.vfc_pnw_submit(text,jsonb,text,boolean) to anon,authenticated;
create function public.vfc_pnw_latest_signed(p_application uuid) returns jsonb
language sql security definer set search_path='' as $$
 select jsonb_build_object('values',r.signed_values,'signature',r.signature_name,'signed_at',r.signed_at)
 from public.vfc_pnw_requests r join public.applications a on a.id=r.application_id
 where r.application_id=p_application and a.broker_id=auth.uid() and r.signed_at is not null
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='broker' and p.active)
 order by r.signed_at desc limit 1
$$;
revoke all on function public.vfc_pnw_latest_signed(uuid) from public;
grant execute on function public.vfc_pnw_latest_signed(uuid) to authenticated;