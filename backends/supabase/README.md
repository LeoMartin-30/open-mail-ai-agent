# Supabase Backend Setup

Use this backend for **scalable PostgreSQL storage**, SQL KPI views, Row Level Security (RLS), and a fast standalone web dashboard with inline status updates.

## Quick Setup (3 Minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Paste and run `schema.sql` — this creates:
   - Tables: `files_log`, `documents`, `routing_matrix`, `system_config`, `email_templates`
   - Indexes for fast deduplication, team queue filtering, and deadline sorting
   - Automatic `updated_at` triggers
   - Row Level Security (RLS) policies
   - Pre-built KPI views (`v_dashboard_kpis`, `v_team_backlog`, `v_weekly_volume`, `v_pipeline_health`, `v_monthly_ai_cost`)
4. Paste and run `seed.sql` to load starter routing rules, system config (`TEST_MODE = TRUE`), and email templates.
5. In **Project Settings -> API**, copy:
   - `Project URL` and `service_role` key -> paste into your **n8n Supabase credential**
   - `Project URL` and `anon` public key -> paste into `dashboards/supabase-web/config.js`
