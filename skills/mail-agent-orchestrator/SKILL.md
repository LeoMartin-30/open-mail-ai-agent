---
name: mail-agent-orchestrator
description: End-to-end onboarding orchestrator for Open Mail AI Agent. Interviews the user about their business, generates config/project-config.json, provisions either a Google Sheets or Supabase backend, builds tailored n8n workflows, and creates the matching operational dashboard.
---

# Mail Agent Orchestrator

Use this skill whenever a user hands you the **Open Mail AI Agent** GitHub repository and asks you to set up, customize, or deploy the AI mail/document routing system for their business.

## Execution Sequence

1. **Discover Business Requirements**
   - Follow `skills/business-discovery/SKILL.md`.
   - Ask concise, grouped questions (2–3 turns max) covering: company, countries/cities, document types, departments & routing emails, backend choice (`google_sheets` vs. `supabase`), ingestion sources (Google Drive / Gmail), and SLA thresholds.
   - Save the confirmed answers as `config/project-config.json` matching `config/project-config.example.json`.

2. **Generate Tailored Artifacts**
   - Run the deterministic generator first:
     ```bash
     python3 scripts/generate_from_config.py --config config/project-config.json --out generated/
     ```
   - Then inspect and refine each component using the specialized skills:
     - `skills/backend-provisioner/SKILL.md` (Google Sheets `setup_sheets.gs` + CSVs **or** Supabase `schema.sql` + `seed.sql`)
     - `skills/n8n-workflow-builder/SKILL.md` (tailored n8n workflow JSONs + operational ownership prompt + strict JSON schema)
     - `skills/dashboard-builder/SKILL.md` (Apps Script Dashboard + Web App **or** Supabase Standalone Web Dashboard)

3. **Deliver Clear Deployment Checklist**
   - Provide a step-by-step go-live checklist:
     1. Provision backend (Sheets script or Supabase SQL)
     2. Import n8n workflows and bind credentials (recommend dedicated Google Cloud OAuth project to avoid shared Drive quota 403s)
     3. Verify 2–3 test PDFs with `TEST_MODE = TRUE`
     4. Deploy the dashboard
     5. Flip `TEST_MODE` to `FALSE` for production
