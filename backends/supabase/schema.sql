-- =============================================================================
-- Open Mail AI Agent — Supabase (PostgreSQL) Schema
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. files_log: One row per ingested PDF/file (idempotent deduplication + costs)
-- -----------------------------------------------------------------------------
create table if not exists public.files_log (
  file_id                 text primary key,
  file_name               text not null,
  drive_link              text,
  source_type             text not null default 'drive',
  source_email_id         text,
  source_email_from       text,
  received_at             timestamptz not null default now(),
  raw_text                text,
  ocr_model               text,
  ocr_tokens_input        integer default 0,
  ocr_tokens_output       integer default 0,
  ocr_tokens_total        integer default 0,
  reasoning_model         text,
  reasoning_tokens_input  integer default 0,
  reasoning_tokens_output integer default 0,
  reasoning_tokens_total  integer default 0,
  total_cost_usd          numeric(10, 6) default 0,
  documents_extracted     integer default 0,
  status                  text not null default 'ingested' check (status in ('ingested', 'done', 'error')),
  error_message           text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index if not exists idx_files_log_status on public.files_log (status);
create index if not exists idx_files_log_received_at on public.files_log (received_at desc);

-- -----------------------------------------------------------------------------
-- 2. documents: One row per distinct actionable item extracted from a file
-- -----------------------------------------------------------------------------
create table if not exists public.documents (
  doc_id                  text primary key,
  file_id                 text not null references public.files_log(file_id) on delete cascade,
  file_name               text,
  drive_link              text,
  source_type             text not null default 'drive',
  source_email_id         text,
  source_email_from       text,
  received_at             timestamptz not null default now(),
  country                 text,
  city_detected           text,
  language                text,
  document_index          integer not null default 1,
  page_range              text,
  page_start              integer,
  page_end                integer,
  document_type           text,
  mail_date               text,
  sender_name             text,
  sender_address          text,
  category                text not null default 'Other',
  subject                 text,
  summary_for_email       text,
  action_required         text,
  urgency                 text not null default 'Normal' check (urgency in ('High', 'Normal', 'Low')),
  amount                  text,
  currency                text,
  deadline                text,
  deadline_date           date generated always as (
    case
      when deadline ~ '^\d{4}-\d{2}-\d{2}$' then deadline::date
      else null
    end
  ) stored,
  reference_number        text,
  routing_reason          text,
  confidence              numeric(4, 3),
  needs_human_review      boolean not null default false,
  reasoning_short         text,
  owner_route_key         text not null default 'Other',
  assigned_to             text,
  assigned_cc             text,
  email_sent_at           timestamptz,
  email_message_id        text,
  processed               boolean not null default false,
  processed_by            text,
  processed_at            timestamptz,
  comment                 text,
  reassigned_to           text,
  reassigned_reason       text,
  last_action_at          timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index if not exists idx_documents_file_id on public.documents (file_id);
create index if not exists idx_documents_owner_route_key on public.documents (owner_route_key);
create index if not exists idx_documents_processed on public.documents (processed);
create index if not exists idx_documents_deadline_date on public.documents (deadline_date);
create index if not exists idx_documents_received_at on public.documents (received_at desc);

-- -----------------------------------------------------------------------------
-- 3. routing_matrix: Multi-country, multi-city dynamic routing rules
-- -----------------------------------------------------------------------------
create table if not exists public.routing_matrix (
  lookup_key              text primary key,
  country                 text not null default '*',
  owner_route_key         text not null,
  city                    text not null default '*',
  to_emails               text not null,
  cc_emails               text default '',
  language                text not null default 'en',
  drive_folder_id         text default '',
  enabled                 boolean not null default true,
  notes                   text default '',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. system_config: Key/value runtime flags (TEST_MODE, ALERT_EMAIL, etc.)
-- -----------------------------------------------------------------------------
create table if not exists public.system_config (
  key                     text primary key,
  value                   text not null,
  description             text default '',
  updated_at              timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. email_templates: Localized notification templates
-- -----------------------------------------------------------------------------
create table if not exists public.email_templates (
  id                      uuid primary key default gen_random_uuid(),
  language                text not null default 'en',
  template_key            text not null,
  subject_template        text not null,
  body_template           text not null,
  unique (language, template_key)
);

-- -----------------------------------------------------------------------------
-- Automatic updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_files_log_updated on public.files_log;
create trigger trg_files_log_updated before update on public.files_log
  for each row execute function public.set_updated_at();

drop trigger if exists trg_documents_updated on public.documents;
create trigger trg_documents_updated before update on public.documents
  for each row execute function public.set_updated_at();

drop trigger if exists trg_routing_matrix_updated on public.routing_matrix;
create trigger trg_routing_matrix_updated before update on public.routing_matrix
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Dashboard KPI Views
-- -----------------------------------------------------------------------------
create or replace view public.v_dashboard_kpis as
select
  count(*) as total_docs,
  count(*) filter (where received_at >= now() - interval '7 days') as received_7d,
  count(*) filter (where date_trunc('month', received_at) = date_trunc('month', now())) as received_this_month,
  count(*) filter (where not processed) as open_docs,
  count(*) filter (where processed) as processed_docs,
  round(100.0 * count(*) filter (where processed) / nullif(count(*), 0), 1) as pct_processed,
  count(*) filter (where not processed and deadline_date < current_date) as overdue_docs,
  count(*) filter (where not processed and deadline_date between current_date and current_date + 7) as due_within_7d,
  count(*) filter (where not processed and urgency = 'High') as high_urgency_open,
  count(*) filter (where not processed and needs_human_review) as needs_review_open
from public.documents;

create or replace view public.v_team_backlog as
select
  coalesce(nullif(owner_route_key, ''), 'Unrouted') as team,
  count(*) as total,
  count(*) filter (where not processed) as open_count,
  count(*) filter (where not processed and deadline_date < current_date) as overdue_count,
  count(*) filter (where not processed and deadline_date between current_date and current_date + 7) as due_7d_count,
  count(*) filter (where not processed and urgency = 'High') as high_open_count,
  count(*) filter (where not processed and needs_human_review) as review_count,
  round(100.0 * count(*) filter (where processed) / nullif(count(*), 0), 1) as pct_processed
from public.documents
group by 1
order by open_count desc, total desc;

create or replace view public.v_weekly_volume as
select
  to_char(date_trunc('week', received_at), 'YYYY-MM-DD') as week_start,
  count(*) as doc_count
from public.documents
where received_at >= now() - interval '12 weeks'
group by 1
order by 1 asc;

create or replace view public.v_pipeline_health as
select
  count(*) as total_files,
  count(*) filter (where status = 'done') as status_done,
  count(*) filter (where status = 'error') as status_error,
  count(*) filter (where status = 'ingested') as status_ingested,
  count(*) filter (where coalesce(documents_extracted, 0) = 0) as files_without_docs,
  (select count(*) from public.documents where deadline is not null and deadline <> '' and deadline_date is null) as unparsed_deadlines
from public.files_log;

create or replace view public.v_monthly_ai_cost as
select
  to_char(date_trunc('month', received_at), 'YYYY-MM') as month,
  count(*) as file_count,
  coalesce(sum(ocr_tokens_total), 0) as ocr_tokens,
  coalesce(sum(reasoning_tokens_total), 0) as reasoning_tokens,
  round(coalesce(sum(total_cost_usd), 0), 4) as total_cost_usd
from public.files_log
group by 1
order by 1 desc;

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- Note: n8n uses the service_role key (bypasses RLS).
-- Tighten the anon/authenticated policies below before exposing publicly!
-- -----------------------------------------------------------------------------
alter table public.files_log enable row level security;
alter table public.documents enable row level security;
alter table public.routing_matrix enable row level security;
alter table public.system_config enable row level security;
alter table public.email_templates enable row level security;

-- Read access for authenticated dashboard users (replace 'authenticated' with 'anon' ONLY for local/private testing)
create policy "Allow authenticated read documents"
  on public.documents for select to authenticated using (true);

create policy "Allow authenticated update processed status"
  on public.documents for update to authenticated using (true) with check (true);

create policy "Allow authenticated read files_log"
  on public.files_log for select to authenticated using (true);

create policy "Allow authenticated read routing_matrix"
  on public.routing_matrix for select to authenticated using (true);
