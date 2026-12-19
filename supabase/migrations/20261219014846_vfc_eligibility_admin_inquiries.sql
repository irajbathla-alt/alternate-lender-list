create table public.vfc_eligibility_inquiries (
 id uuid primary key,
 created_at timestamptz not null default now(),
 business_name text not null,
 client_name text not null,
 email text not null,
 phone text not null,
 assessment jsonb not null,
 reviewed_at timestamptz
);
create index vfc_eligibility_newest on public.vfc_eligibility_inquiries (created_at desc, id desc);
create index vfc_eligibility_email_recent on public.vfc_eligibility_inquiries (email, created_at desc);
alter table public.vfc_eligibility_inquiries enable row level security;
revoke all on public.vfc_eligibility_inquiries from public, anon, authenticated;
grant select on public.vfc_eligibility_inquiries to authenticated;
create policy eligibility_admin_read on public.vfc_eligibility_inquiries for select to authenticated
 using ((select private."current_role"())='admin');

create function public.vfc_submit_eligibility(p_id uuid, p_data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 business text := trim(coalesce(p_data->>'business',''));
 contact text := trim(coalesce(p_data->>'name',''));
 email_addr text := lower(trim(coalesce(p_data->>'email','')));
 phone_no text := trim(coalesce(p_data->>'phone',''));
 revenue_text text := coalesce(p_data->>'monthly_revenue','');
 detail jsonb;
begin
 if p_id is null or p_data is null or pg_column_size(p_data)>5000 or length(business) not between 2 and 150
    or length(contact) not between 2 and 120 or length(email_addr)>254
    or email_addr !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or phone_no !~ '^[+()0-9 .-]{7,32}$' or length(regexp_replace(phone_no,'[^0-9]','','g')) not between 7 and 15
    or revenue_text !~ '^[0-9]{1,9}([.][0-9]{1,2})?$' then
  raise exception 'Check your business name, contact details and monthly revenue before submitting.';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(email_addr,0));
 if exists(select 1 from public.vfc_eligibility_inquiries i where i.id=p_id and i.email=email_addr) then return true; end if;
 if (select count(*) from public.vfc_eligibility_inquiries i where i.email=email_addr and i.created_at>now()-interval '1 hour')>=5 then
  raise exception 'Too many recent inquiries for this email. Please try again later.';
 end if;
 select coalesce(jsonb_object_agg(k,left(p_data->>k,160)),'{}'::jsonb) into detail
 from unnest(array['industry','time_in_business','monthly_revenue_band','credit_score','nsf_last_3_months','overdrawn_balances','active_financing','sales_trend']) k
 where p_data ? k;
 insert into public.vfc_eligibility_inquiries(id,business_name,client_name,email,phone,assessment)
 values(p_id,business,contact,email_addr,phone_no,detail||jsonb_build_object('monthly_revenue',revenue_text::numeric,'prequalified_amount',round(revenue_text::numeric)));
 return true;
end $$;
revoke all on function public.vfc_submit_eligibility(uuid,jsonb) from public;
grant execute on function public.vfc_submit_eligibility(uuid,jsonb) to anon, authenticated;

create function public.vfc_review_eligibility(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if private."current_role"() is distinct from 'admin'::public.user_role then
  raise exception 'Active Admin access required.' using errcode='42501';
 end if;
 update public.vfc_eligibility_inquiries set reviewed_at=now() where id=p_id and reviewed_at is null;
 return found;
end $$;
revoke all on function public.vfc_review_eligibility(uuid) from public, anon;
grant execute on function public.vfc_review_eligibility(uuid) to authenticated;