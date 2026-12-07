# Open Mail AI Agent

An open-source, production-tested AI document ingestion, OCR, classification, operational routing, and monitoring system built on **n8n**, **OpenAI**, and your choice of **Google Sheets** or **Supabase** as the backend.

Fork this repository, hand the URL to **Claude**, answer a few questions about your business, and Claude will automatically generate your tailored n8n workflows, database/spreadsheet backend, and live operational dashboards.

---

## Why This Exists

Companies receive physical mail, scanned PDFs, and email attachments every day—invoices, legal notices, HR forms, tax letters, permits, fines, insurance claims—that end up stuck in shared folders or forwarded manually to the wrong team.

**Open Mail AI Agent** solves this end-to-end:
1. **Ingest** scanned PDFs from Google Drive (with a 3-hour rolling catch-up window and automatic deduplication) or Gmail attachments.
2. **OCR** multi-page scans asynchronously via OpenAI with built-in retry logic, polling timeout protection (~10 min cap), and error alerting.
3. **Classify & Route by Operational Ownership** — not naive keyword matching. A single PDF containing multiple letters is automatically split into distinct actionable items, each routed to the team responsible for taking action.
4. **Resolve Routing Dynamically** via a 5-level multi-country, multi-city fallback matrix (`COUNTRY|KEY|CITY` -> `COUNTRY|KEY|*` -> `*|KEY|*` -> `COUNTRY|Other|*` -> `*|Other|*`).
5. **Notify Safely** with a built-in `TEST_MODE` guard so you can test the entire pipeline before emailing real teams.
6. **Monitor & Act** with a dual-layer dashboard: leadership overview, per-team prioritized work queues, pipeline health checks, and monthly AI token/cost tracking.

---

## Dual Backend Architecture

Choose the backend that fits your team's scale and tooling:

| Capability | Google Sheets Backend | Supabase Backend |
|---|---|---|
| **Best for** | Ops teams, zero-infra setup, < 5,000 docs/year | Growing teams, high volume, SQL analytics, auth/RLS |
| **Database** | Google Sheets (`documents`, `files_log`, `routing_matrix`, `system`, `email_templates`) | PostgreSQL on Supabase (identical schema + SQL views + RLS) |
| **n8n Workflows** | `n8n/google-sheets/` | `n8n/supabase/` |
| **Dashboard** | Google Sheets KPI tab + Apps Script Web App (`dashboards/apps-script/`) | Standalone static Web App (`dashboards/supabase-web/`) hostable free on GitHub Pages / Vercel |
| **Cost** | Free (Google Workspace) + OpenAI API usage | Free tier Supabase + OpenAI API usage |

---

## 5-Minute AI-Guided Setup (Recommended)

You do **not** have to configure anything manually. This repository includes built-in **Claude Skills** (`skills/`) and a root `CLAUDE.md` guide:

1. **Fork** this repository on GitHub.
2. **Share your repo URL** with Claude (Claude Code, Claude Desktop, or Claude Web) and say:
   > *"Set up Open Mail AI Agent for my business using this repo."*
3. **Answer Claude's discovery questions** (your company name, countries/locations, departments, routing emails, backend choice: Google Sheets vs. Supabase, SLA thresholds).
4. **Receive your ready-to-deploy bundle** in `generated/`:
   - Customized `config/project-config.json`
   - Tailored AI extraction prompt & strict JSON schema
   - Ready-to-import n8n workflow JSONs (Google Sheets or Supabase)
   - Backend setup (`setup_sheets.gs` + CSVs **or** `schema.sql` + `seed.sql`)
   - Ready-to-deploy operational dashboard

---

## Manual Setup

### Option A: Google Sheets Backend
1. Create a Google Drive inbox folder for incoming scans and copy its Folder ID.
2. Create a new Google Sheet, open **Extensions -> Apps Script**, paste `backends/google-sheets/setup_sheets.gs`, and run `setupTrackerWorkbook()`.
3. Populate the `routing_matrix` and `system` tabs (keep `TEST_MODE=TRUE` initially).
4. Import the workflows from `n8n/google-sheets/` into n8n and attach your Google Drive, Google Sheets, Gmail, and OpenAI credentials.
5. Deploy the dashboard using `dashboards/apps-script/README.md`.

### Option B: Supabase Backend
1. Create a free Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and execute `backends/supabase/schema.sql`, then `backends/supabase/seed.sql`.
3. Import the workflows from `n8n/supabase/` into n8n and attach your Supabase, Google Drive, Gmail, and OpenAI credentials.
4. Copy `dashboards/supabase-web/config.example.js` to `config.js`, add your Supabase URL and anon key, and open `index.html` (or deploy to GitHub Pages / Vercel).

### Generate Customized Files via CLI
You can also edit `config/project-config.example.json`, save it as `config/project-config.json`, and run:
```bash
python3 scripts/generate_from_config.py --config config/project-config.json --out generated/
```

---

## Repository Structure

```text
open-mail-ai-agent/
├── CLAUDE.md                        # Automatic Claude onboarding entrypoint
├── config/                          # Canonical project configuration schema
├── prompts/                         # Prompt-injection-hardened extraction prompt & JSON schema
├── backends/
│   ├── google-sheets/               # One-click Apps Script provisioner + CSV templates
│   └── supabase/                    # PostgreSQL schema, RLS policies, KPI views, seed data
├── n8n/
│   ├── google-sheets/               # 5 production-hardened n8n workflows (Google Sheets)
│   └── supabase/                    # 5 production-hardened n8n workflows (Supabase)
├── dashboards/
│   ├── apps-script/                 # Native Sheets KPI dashboard + Apps Script Web App
│   └── supabase-web/                # Zero-build static Web Dashboard for Supabase
├── skills/                          # Modular Claude Skills for guided business setup
└── scripts/                         # Deterministic generator script from project-config.json
```

---

## Production Reliability Features Built In

- **Single Schedule Trigger + 3-Hour Rolling Window**: Avoids duplicate triggers and automatically recovers scans missed during transient outages.
- **Idempotent Deduplication**: Checks `files_log` by `file_id` before OCR so no PDF is billed twice.
- **Retry Policies**: Automatic retries (5 attempts, 5s backoff) on Google Drive, Sheets/Supabase, and OpenAI nodes.
- **Dedicated OAuth Recommendation**: Avoids shared n8n Cloud Google Drive 403 quota errors by documenting dedicated Google Cloud OAuth credentials.
- **Capped Async OCR Polling**: Polls OpenAI Responses API up to ~10 minutes, then logs `status = error` and alerts admins via email instead of hanging indefinitely.
- **Prompt Injection Hardening**: Treats all OCR text strictly as untrusted data inside `<ocr_text>` delimiters.
- **Audit & Replay Workflows**: Dedicated `03_audit_missing_files` and `04_replay_missing_files` workflows to find and safely reprocess any missed scans.

---

## License

MIT License — free for personal and commercial use.
