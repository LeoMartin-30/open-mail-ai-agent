# Google Sheets Backend Setup

Use this backend if you want a **zero-infrastructure, spreadsheet-native** database that ops teams can view, filter, and check off directly in Google Sheets.

## Quick Setup (2 Minutes)

1. Create a new blank Google Sheet (e.g., `Mail AI Agent - Tracker`).
2. Open **Extensions -> Apps Script**.
3. Paste the contents of `setup_sheets.gs` into `Code.gs` and save.
4. Run the function `setupTrackerWorkbook()`.
5. Grant permissions when prompted. The script will automatically create all 5 tabs with headers, formatting, and starter configuration:
   - `documents` (44 columns — one row per extracted actionable document)
   - `files_log` (20 columns — one row per ingested file, OCR text, tokens, status, error log)
   - `routing_matrix` (11 columns — multi-country, multi-city routing rules)
   - `system` (key/value configuration including `TEST_MODE`, `TEST_EMAIL`, `DEFAULT_COUNTRY`)
   - `email_templates` (localized email subject/body templates)
6. Update `routing_matrix` with your real department emails and Google Drive archive folder IDs.
7. Keep `TEST_MODE = TRUE` in the `system` tab until you have verified 2-3 sample documents end-to-end.
