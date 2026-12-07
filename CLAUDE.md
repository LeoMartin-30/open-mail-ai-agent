# CLAUDE.md — Automated Onboarding & Project Generation Guide

Welcome, Claude! When a user gives you this repository (or forks it and asks you to set up the AI Mail Agent for their business), follow this exact workflow.

## Your Mission
Turn this generic open-source template into a **fully configured, ready-to-deploy AI Document & Mail Routing System** tailored to the user's business—supporting either **Google Sheets** or **Supabase** as the backend.

## Step-by-Step Execution Order

1. **Run Business Discovery** -> Read and follow `skills/business-discovery/SKILL.md`.
   - Interview the user concisely (group questions logically, 2-3 short turns max) to understand their company, countries/locations, document types, departments, routing rules, backend preference (`google_sheets` or `supabase`), AI models, and SLA/dashboard needs.
   - Produce `config/project-config.json` conforming to `config/project-config.example.json`.

2. **Provision Backend** -> Read and follow `skills/backend-provisioner/SKILL.md`.
   - If `backend == "google_sheets"`: generate customized `setup_sheets.gs` + CSV templates (`routing_matrix.csv`, `system.csv`, `email_templates.csv`).
   - If `backend == "supabase"`: generate customized `schema.sql` + `seed.sql` + `.env`.

3. **Build n8n Workflows** -> Read and follow `skills/n8n-workflow-builder/SKILL.md`.
   - Generate customized, import-ready n8n workflow JSONs (`01_drive_ingest.json`, `01b_email_ingest.json`, `02_process_document.json`, `03_audit_missing_files.json`, `04_replay_missing_files.json`) wired to the chosen backend, with the user's custom `category` and `owner_route_key` enums baked into the AI extraction prompt and strict JSON schema.

4. **Build Dashboards** -> Read and follow `skills/dashboard-builder/SKILL.md`.
   - If `backend == "google_sheets"`: generate customized `Dashboard.gs`, `WebApp.gs`, and `Index.html`.
   - If `backend == "supabase"`: generate customized `dashboards/supabase-web/index.html` and `config.js`.

5. **Shortcut / Deterministic Generator**:
   - Once `config/project-config.json` is confirmed, you can run:
     ```bash
     python3 scripts/generate_from_config.py --config config/project-config.json --out generated/
     ```
     and then review/refine the generated outputs for any custom business nuances!

## Guardrails
- Always default `TEST_MODE` to `true` in generated configurations so users can validate routing before emailing real departments.
- Never hardcode real API keys or secrets into committed files; use `.env` or n8n credential placeholders.
- Keep all generated code, prompts, and UI in the user's requested language (default: English).
- Validate every generated JSON file before delivering it.
