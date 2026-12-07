---
name: backend-provisioner
description: Generates a ready-to-deploy Google Sheets workbook setup (setup_sheets.gs + CSV templates) OR a Supabase PostgreSQL schema and seed script from config/project-config.json.
---

# Backend Provisioner Skill

## Input
- `config/project-config.json`

## Branch A: `backend == "google_sheets"`
1. Use `backends/google-sheets/setup_sheets.gs` and `backends/google-sheets/templates/*.csv` as the base.
2. Customize:
   - `routing_matrix.csv` & the `routing_matrix` array in `setup_sheets.gs` with every rule from `config.routing_rules`, using exact `COUNTRY|OWNER_ROUTE_KEY|CITY` lookup keys (lowercased city, `*` for wildcard).
   - `system.csv` & the `system` array with `COMPANY_NAME`, `DEFAULT_COUNTRY`, `DEFAULT_LANGUAGE`, `TEST_MODE=TRUE`, `TEST_EMAIL`, `ALERT_EMAIL`, `CURRENCY`.
   - `email_templates.csv` localized to `config.language`.
3. Keep the exact 44-column `documents` schema and 20-column `files_log` schema intact so n8n and Apps Script dashboards work out of the box.

## Branch B: `backend == "supabase"`
1. Use `backends/supabase/schema.sql` and `backends/supabase/seed.sql` as the base.
2. Customize `seed.sql` with:
   - All `system_config` rows from `config`.
   - All `routing_matrix` rows from `config.routing_rules` using `ON CONFLICT (lookup_key) DO UPDATE`.
   - Localized `email_templates`.
3. Update the `due_within_7d` interval in `v_dashboard_kpis` and `v_team_backlog` if `config.sla.due_soon_days != 7`.
4. Remind the user to tighten RLS policies before exposing the dashboard publicly.
