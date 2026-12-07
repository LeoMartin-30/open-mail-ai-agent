---
name: business-discovery
description: Conducts a structured, fast business discovery interview to capture company context, departments, routing rules, backend preference (Google Sheets vs. Supabase), and SLAs, outputting config/project-config.json.
---

# Business Discovery Skill

## Goal
Gather everything needed to customize **Open Mail AI Agent** without overwhelming the user. Keep the interview conversational and grouped into at most **2 short rounds**.

## Round 1 — Core Context & Backend Choice
Ask the user:
1. **Company & Scope**: What is your company name, which countries/cities do you operate in, and what language(s) are your incoming documents in?
2. **Backend Preference**: Would you like to run on:
   - **Google Sheets** (zero-infra, easy for ops teams to edit directly, ideal for < 5,000 docs/year), or
   - **Supabase** (PostgreSQL database, fast SQL analytics, Row Level Security, standalone web app with one-click Mark Done)?
3. **Ingestion Channels**: Will documents arrive via a **Google Drive** scan folder, **Gmail** attachments, or both?
4. **Departments & Document Types**: Which teams handle incoming mail (e.g., Accounts Payable/Invoices, Finance/Banking, Tax, HR, Legal, Insurance, Local Ops/Permits, Fines, Customer Support)?

## Round 2 — Routing Details & Guardrails
Ask the user:
1. **Routing Emails & City Splits**: For each team, what `to_emails` and optional `cc_emails` should receive notifications? Do any queues split by city (e.g., `Fines_NYC`, `Fines_LA`)?
2. **Testing & Alerts**: What `test_email` (for `TEST_MODE = true`) and `alert_email` (for OCR/pipeline failure alerts) should we configure?
3. **SLAs & Currency**: What deadline warning window (default: 7 days) and currency (default: `USD`) should the dashboard use?

## Output Contract
Generate a valid JSON file at `config/project-config.json` conforming strictly to `config/project-config.example.json`:
- Always include `"Other"` in `categories` and a wildcard `*|Other|*` fallback rule in `routing_rules`.
- Always set `"test_mode": true` by default.
- Summarize the resulting routing table for user confirmation before generating workflows.
