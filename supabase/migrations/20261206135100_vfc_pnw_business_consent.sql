create function public.vfc_pnw_submit_with_consent(p_token text,p_values jsonb,p_signature text,p_accept boolean,p_consent_version text) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare result timestamptz;
begin
 if p_consent_version is distinct from 'vfc-pnw-consent-v2' or p_accept is distinct from true or not coalesce(public.vfc_pnw_valid(p_values),false)
 or nullif(btrim(p_values->>0),'') is null or nullif(btrim(p_signature),'') is null or length(p_signature)>180
 then raise exception 'Provide your name and confirm your signature';end if;
 update public.vfc_pnw_requests set signed_at=now(),signature_name=btrim(p_signature),signed_values=p_values,
 consent_text=$pnw$I certify that this statement is true, correct, and complete. I agree to sign it electronically.

Each person signing below declares that all information provided in this Business Financing Application is true, accurate, and complete.
I/We authorize Vancouver Finance Company Inc., its affiliated companies, partner lenders, funding providers, Authorized Agents, and designated representatives — including, but not limited to, Merchant Growth, Sheaves Capital, KM Capital, Canacap Funding, Journey Capital, iCapital, Vancity, and Xuper Funding — to obtain, verify, exchange, and disclose personal, business, financial, banking, and credit information as reasonably required to assess, arrange, obtain, or service financing or other financial products on my/our behalf.
I/We authorize Vancouver Finance Company Inc. and its designated representatives to obtain credit bureau reports and, where reasonably required in connection with my/our financing request, additional credit reports or credit-monitoring information for up to 12 months from the date of this consent. I/We also consent to being contacted by Vancouver Finance Company Inc. by email, telephone, text message, or other electronic means regarding my/our application, financing opportunities, products, services, renewals, updates, and related financial information. Marketing consent may be withdrawn at any time, subject to communications otherwise permitted or required by law. I/We agree that an electronic or photocopied version of this consent shall have the same validity as the original.
I/We acknowledge and authorize Vancouver Finance Company Inc. to use the information and documents provided for AI-assisted financial assessment and the development, testing, and improvement of its artificial intelligence models using appropriately anonymized information, subject to applicable privacy laws and data protection safeguards.
I/We consent to the collection, use, and disclosure of my/our personal and business information in accordance with Vancouver Finance Company Inc.’s Privacy & Consent Policy, available at https://vancouverfinancecompany.com/privacy-and-consent$pnw$
 where length(p_token)=64 and token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
 and expires_at>now() and revoked_at is null and signed_at is null and send_state in ('sending','sent')
 returning signed_at into result;
 if result is null then raise exception 'This link is expired or has already been used';end if;
 return result;
end $$;
revoke all on function public.vfc_pnw_submit_with_consent(text,jsonb,text,boolean,text) from public;
grant execute on function public.vfc_pnw_submit_with_consent(text,jsonb,text,boolean,text) to anon,authenticated;
create or replace function public.vfc_pnw_latest_signed(p_application uuid) returns jsonb
language sql security definer set search_path='' as $$
 select jsonb_build_object('values',r.signed_values,'signature',r.signature_name,'signed_at',r.signed_at,'consent',r.consent_text)
 from public.vfc_pnw_requests r join public.applications a on a.id=r.application_id
 where r.application_id=p_application and a.broker_id=auth.uid() and r.signed_at is not null
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='broker' and p.active)
 order by r.signed_at desc limit 1
$$;