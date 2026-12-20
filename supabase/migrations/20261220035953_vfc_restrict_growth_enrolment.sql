-- Enrolment is managed solely by the database owner. Restrict all API roles
-- even if future schema-wide table grants change.
create policy vfc_growth_enrolment_private on private.vfc_growth_account
  as restrictive for all to public using (false) with check (false);
