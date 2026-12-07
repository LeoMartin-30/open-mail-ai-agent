-- =============================================================================
-- Open Mail AI Agent — Starter Seed Data (Anonymized)
-- =============================================================================

insert into public.system_config (key, value, description) values
  ('COMPANY_NAME', 'Acme Corp', 'Display name used in emails and dashboards'),
  ('DEFAULT_COUNTRY', 'US', 'Fallback ISO country code'),
  ('DEFAULT_LANGUAGE', 'en', 'Fallback email template language'),
  ('TEST_MODE', 'TRUE', 'When TRUE, all notifications go to TEST_EMAIL'),
  ('TEST_EMAIL', 'ops-test@example.com', 'Test recipient email'),
  ('ALERT_EMAIL', 'ops-admin@example.com', 'Admin alert email for errors'),
  ('CURRENCY', 'USD', 'Default cost tracking currency')
on conflict (key) do nothing;

insert into public.routing_matrix (lookup_key, country, owner_route_key, city, to_emails, cc_emails, language, drive_folder_id, enabled, notes) values
  ('US|Invoices|*', 'US', 'Invoices', '*', 'ap@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Vendor invoices and credit notes'),
  ('US|Finance_Banking|*', 'US', 'Finance_Banking', '*', 'treasury@example.com', 'finance-ops@example.com', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Banking correspondence'),
  ('US|Tax|*', 'US', 'Tax', '*', 'tax@example.com', 'finance-ops@example.com', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Tax and fiscal matters'),
  ('US|HR|*', 'US', 'HR', '*', 'hr-ops@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'HR and payroll notices'),
  ('US|Legal|*', 'US', 'Legal', '*', 'legal@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Legal claims and litigation'),
  ('US|Insurance|*', 'US', 'Insurance', '*', 'risk-insurance@example.com', 'legal@example.com', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Insurance policies and claims'),
  ('US|Compliance_Permits|*', 'US', 'Compliance_Permits', '*', 'local-ops@example.com', 'gov-relations@example.com', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Permits and compliance'),
  ('US|Fines_NYC|new york', 'US', 'Fines_NYC', 'New York', 'nyc-ops@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'NYC municipal fines'),
  ('US|Fines_Unknown|*', 'US', 'Fines_Unknown', '*', 'ops-triage@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Fines needing city triage'),
  ('US|Customer_Support|*', 'US', 'Customer_Support', '*', 'support-escalations@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Customer escalations'),
  ('*|Other|*', '*', 'Other', '*', 'ops-triage@example.com', '', 'en', 'REPLACE_WITH_FOLDER_ID', true, 'Default fallback queue')
on conflict (lookup_key) do nothing;

insert into public.email_templates (language, template_key, subject_template, body_template) values
  (
    'en',
    'mail_notification',
    '[{{urgency}}] {{owner_route_key}} — {{subject}} ({{sender_name}})',
    E'Hello,

A new incoming document has been routed to your team.

- Queue: {{owner_route_key}} ({{category}})
- Sender: {{sender_name}}
- Urgency: {{urgency}}
- Deadline: {{deadline}}
- Amount: {{amount}} {{currency}}
- Reference: {{reference_number}}
- Human Review Needed: {{needs_human_review}}

Summary:
{{summary_for_email}}

Action Required:
{{action_required}}

PDF Link: {{drive_link}}
Document ID: {{doc_id}}'
  )
on conflict (language, template_key) do nothing;
