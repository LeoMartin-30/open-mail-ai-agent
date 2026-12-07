#!/usr/bin/env python3
"""
Open Mail AI Agent — Deterministic Config-to-Deployment Generator

Reads config/project-config.json and generates a complete, ready-to-deploy
bundle for either Google Sheets or Supabase in the target output directory.
"""
import argparse
import csv
import json
import os
import shutil
from pathlib import Path


def sql_escape(val: str) -> str:
    return str(val or "").replace("'", "''")


def build_lookup_key(rule: dict) -> str:
    country = (rule.get("country") or "*").upper()
    key = rule.get("owner_route_key") or "Other"
    city = (rule.get("city") or "*").strip().lower()
    return f"{country}|{key}|{city}"


def main():
    parser = argparse.ArgumentParser(description="Generate customized Open Mail AI Agent files from project-config.json")
    parser.add_argument("--config", required=True, help="Path to project-config.json")
    parser.add_argument("--out", default="generated", help="Output directory")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    cfg = json.loads(Path(args.config).read_text(encoding="utf-8"))
    out_dir = Path(args.out).resolve()
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    backend = cfg.get("backend", "google_sheets")
    if backend not in ("google_sheets", "supabase"):
        raise ValueError(f"Unsupported backend: {backend}. Use 'google_sheets' or 'supabase'.")

    company = cfg.get("company_name", "Acme Corp")
    currency = cfg.get("currency", "USD")
    default_country = cfg.get("default_country", "US")
    default_lang = cfg.get("language", "en")
    test_mode = "TRUE" if cfg.get("test_mode", True) else "FALSE"
    test_email = cfg.get("test_email", "ops-test@example.com")
    alert_email = cfg.get("alert_email", "ops-admin@example.com")
    due_soon_days = int(cfg.get("sla", {}).get("due_soon_days", 7))
    drive_folder_id = cfg.get("ingestion", {}).get("drive_inbox_folder_id", "REPLACE_DRIVE_INBOX_FOLDER_ID")
    catchup_hours = int(cfg.get("ingestion", {}).get("catchup_window_hours", 3))
    categories = cfg.get("categories", ["Other"])
    rules = cfg.get("routing_rules", [])
    route_keys = sorted(set([r["owner_route_key"] for r in rules] + ["Other"]))

    # 1. Customized Prompt & JSON Schema
    prompts_out = out_dir / "prompts"
    prompts_out.mkdir(parents=True, exist_ok=True)
    prompt_txt = (repo_root / "prompts" / "extraction_system_prompt.md").read_text(encoding="utf-8")
    prompt_txt = prompt_txt.replace("{{COMPANY_NAME}}", company)
    (prompts_out / "extraction_system_prompt.md").write_text(prompt_txt, encoding="utf-8")

    schema = json.loads((repo_root / "prompts" / "extraction_output_schema.json").read_text(encoding="utf-8"))
    doc_props = schema["schema"]["properties"]["documents"]["items"]["properties"]
    doc_props["category"]["enum"] = categories
    doc_props["owner_route_key"]["enum"] = route_keys
    (prompts_out / "extraction_output_schema.json").write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8")

    # 2. Backend Provisioning Files
    backend_out = out_dir / "backend"
    backend_out.mkdir(parents=True, exist_ok=True)
    if backend == "google_sheets":
        shutil.copytree(repo_root / "backends" / "google-sheets", backend_out, dirs_exist_ok=True)
        # Overwrite routing_matrix.csv
        rm_path = backend_out / "templates" / "routing_matrix.csv"
        with rm_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["lookup_key", "country", "owner_route_key", "city", "to_emails", "cc_emails", "language", "drive_folder_id", "enabled", "notes", "filter_view_url"])
            for r in rules:
                writer.writerow([
                    build_lookup_key(r), r.get("country", "*"), r.get("owner_route_key", "Other"),
                    r.get("city", "*"), ", ".join(r.get("to_emails", [])), ", ".join(r.get("cc_emails", [])),
                    r.get("language", default_lang), r.get("drive_folder_id", ""), "TRUE", r.get("notes", ""), ""
                ])
        # Overwrite system.csv
        sys_path = backend_out / "templates" / "system.csv"
        with sys_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["key", "value", "description"])
            writer.writerow(["COMPANY_NAME", company, "Company display name"])
            writer.writerow(["DEFAULT_COUNTRY", default_country, "Default ISO country code"])
            writer.writerow(["DEFAULT_LANGUAGE", default_lang, "Default notification language"])
            writer.writerow(["TEST_MODE", test_mode, "Route all emails to TEST_EMAIL when TRUE"])
            writer.writerow(["TEST_EMAIL", test_email, "Test recipient email"])
            writer.writerow(["ALERT_EMAIL", alert_email, "Admin error alert email"])
            writer.writerow(["CURRENCY", currency, "Default currency"])
    else:
        shutil.copytree(repo_root / "backends" / "supabase", backend_out, dirs_exist_ok=True)
        seed_lines = [
            f"-- Generated seed.sql for {company}",
            "insert into public.system_config (key, value, description) values",
            f"  ('COMPANY_NAME', '{sql_escape(company)}', 'Company display name'),",
            f"  ('DEFAULT_COUNTRY', '{sql_escape(default_country)}', 'Default country'),",
            f"  ('DEFAULT_LANGUAGE', '{sql_escape(default_lang)}', 'Default language'),",
            f"  ('TEST_MODE', '{sql_escape(test_mode)}', 'Test mode flag'),",
            f"  ('TEST_EMAIL', '{sql_escape(test_email)}', 'Test email'),",
            f"  ('ALERT_EMAIL', '{sql_escape(alert_email)}', 'Admin alert email'),",
            f"  ('CURRENCY', '{sql_escape(currency)}', 'Default currency')",
            "on conflict (key) do update set value = excluded.value;",
            "",
            "insert into public.routing_matrix (lookup_key, country, owner_route_key, city, to_emails, cc_emails, language, drive_folder_id, enabled, notes) values"
        ]
        rm_vals = []
        for r in rules:
            lk = build_lookup_key(r)
            to_e = ", ".join(r.get("to_emails", []))
            cc_e = ", ".join(r.get("cc_emails", []))
            rm_vals.append(
                f"  ('{sql_escape(lk)}', '{sql_escape(r.get('country','*'))}', '{sql_escape(r.get('owner_route_key','Other'))}', "
                f"'{sql_escape(r.get('city','*'))}', '{sql_escape(to_e)}', '{sql_escape(cc_e)}', "
                f"'{sql_escape(r.get('language', default_lang))}', '{sql_escape(r.get('drive_folder_id',''))}', true, '{sql_escape(r.get('notes',''))}')"
            )
        seed_lines.append(",\n".join(rm_vals))
        seed_lines.append("on conflict (lookup_key) do update set to_emails = excluded.to_emails, cc_emails = excluded.cc_emails, enabled = excluded.enabled;")
        (backend_out / "seed.sql").write_text("\n".join(seed_lines) + "\n", encoding="utf-8")

    # 3. n8n Workflows
    n8n_src = repo_root / "n8n" / ("supabase" if backend == "supabase" else "google-sheets")
    n8n_out = out_dir / "n8n"
    n8n_out.mkdir(parents=True, exist_ok=True)
    for wf_file in sorted(n8n_src.glob("*.json")):
        txt = wf_file.read_text(encoding="utf-8")
        txt = txt.replace("REPLACE_DRIVE_INBOX_FOLDER_ID", drive_folder_id)
        txt = txt.replace("ops-admin@example.com", alert_email)
        txt = txt.replace("ops-test@example.com", test_email)
        txt = txt.replace("hours: 3", f"hours: {catchup_hours}")
        # Validate JSON
        json.loads(txt)
        (n8n_out / wf_file.name).write_text(txt, encoding="utf-8")

    # 4. Dashboard
    dash_src = repo_root / "dashboards" / ("supabase-web" if backend == "supabase" else "apps-script")
    dash_out = out_dir / "dashboard"
    shutil.copytree(dash_src, dash_out, dirs_exist_ok=True)
    if backend == "google_sheets":
        dg = dash_out / "Dashboard.gs"
        txt = dg.read_text(encoding="utf-8")
        txt = txt.replace("COMPANY_NAME: 'Acme Corp'", f"COMPANY_NAME: '{company}'")
        txt = txt.replace("DUE_SOON_DAYS: 7", f"DUE_SOON_DAYS: {due_soon_days}")
        txt = txt.replace("CURRENCY: 'USD'", f"CURRENCY: '{currency}'")
        dg.write_text(txt, encoding="utf-8")
    else:
        cfg_js = dash_out / "config.js"
        cfg_js.write_text(
            f'window.MAIL_AGENT_CONFIG = {{\n'
            f'  COMPANY_NAME: "{company}",\n'
            f'  SUPABASE_URL: "https://your-project-ref.supabase.co",\n'
            f'  SUPABASE_ANON_KEY: "your-supabase-anon-key",\n'
            f'  DUE_SOON_DAYS: {due_soon_days},\n'
            f'  CURRENCY: "{currency}"\n'
            f'}};\n',
            encoding="utf-8"
        )

    print(f"Generated tailored '{backend}' bundle for '{company}' in: {out_dir}")


if __name__ == "__main__":
    main()
