---
name: n8n-workflow-builder
description: Generates customized, production-hardened n8n workflow JSON files (drive ingest, email ingest, shared processing engine, audit, replay) wired to Google Sheets or Supabase, with custom Operational Ownership AI prompts and strict JSON schemas.
---

# n8n Workflow Builder Skill

## Input
- `config/project-config.json`
- Base workflows in `n8n/google-sheets/` or `n8n/supabase/`
- Base prompt in `prompts/extraction_system_prompt.md` and schema in `prompts/extraction_output_schema.json`

## Customization Rules
1. **Select Backend Workflows**: Start from `n8n/google-sheets/` if `backend == "google_sheets"`, or `n8n/supabase/` if `backend == "supabase"`.
2. **Customize AI Prompt & Strict JSON Schema**:
   - Replace `{{COMPANY_NAME}}` with `config.company_name`.
   - Update `category` enum to match `config.categories`.
   - Update `owner_route_key` enum to match the unique `owner_route_key` values in `config.routing_rules`.
   - Add 2–3 business-specific Operational Ownership disambiguation examples based on the user's industry (e.g., wage garnishments -> `HR`, not `Tax`).
   - Preserve the prompt-injection hardening block (`<ocr_text>` untrusted data rule).
3. **Preserve Production Reliability Settings**:
   - Single Schedule Trigger with `catchup_window_hours` (default: 3h) — never activate a parallel Drive Trigger.
   - `retryOnFail: true`, `maxTries: 5`, `waitBetweenTries: 5000` on Drive nodes and `maxTries: 3` on OpenAI/DB/Gmail nodes.
   - Async OCR polling capped at 20 iterations (~10 min) with error email alert to `config.alert_email` and `files_log.status = 'error'`.
   - Keep `TEST_MODE` guard active inside the routing code node.
4. **Validate**: Parse every generated `.json` file with `json.load()` to confirm valid JSON before delivering.
