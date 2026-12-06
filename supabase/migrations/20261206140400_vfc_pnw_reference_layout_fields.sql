create or replace function public.vfc_pnw_valid(p_values jsonb) returns boolean
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(p_values)='array' then
 jsonb_array_length(p_values) in (46,183) and not exists(
 select 1 from jsonb_array_elements(p_values) as v(item) where jsonb_typeof(item)<>'string' or length(item#>>'{}')>180)
 else false end
$$;