---
name: dashboard-builder
description: Generates a customized operational dashboard tailored to the user's backend (Google Sheets Apps Script KPI tab + Web App OR Supabase standalone Web App) with company branding, SLA thresholds, and currency.
---

# Dashboard Builder Skill

## Input
- `config/project-config.json`

## Branch A: `backend == "google_sheets"`
1. Customize `dashboards/apps-script/Dashboard.gs`:
   - Set `CONFIG.COMPANY_NAME`, `CONFIG.DUE_SOON_DAYS`, and `CONFIG.CURRENCY`.
   - Leave `SOURCE_SPREADSHEET_ID` as a clear placeholder (`REPLACE_TRACKER_SPREADSHEET_ID`) unless the user provided their Sheet ID.
2. Customize `dashboards/apps-script/WebApp.gs` and `dashboards/apps-script/Index.html`:
   - Set title/branding to `config.company_name`.
   - Ensure all 3 tabs (**Overview**, **Team Queue**, **Pipeline Health & AI Costs**) and all filters (Period, Team Queue, Status, Search) are intact.

## Branch B: `backend == "supabase"`
1. Generate `dashboards/supabase-web/config.js` from `config.example.js` with `COMPANY_NAME`, `DUE_SOON_DAYS`, `CURRENCY`, and Supabase placeholders.
2. Customize `dashboards/supabase-web/index.html` branding and verify the inline `markProcessed()` action works against `public.documents`.
