create unique index audit_logs_advisor_email_attempt_key on public.audit_logs ((metadata->>'email_key')) where action='admin_advisor_email_attempted';
