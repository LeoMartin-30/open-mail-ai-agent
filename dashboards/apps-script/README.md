# Google Sheets Dashboard & Apps Script Web App

Provides two complementary views over the same Google Sheets tracker (read-only on the tracker sheet, zero risk of corrupting data):
1. **Native Google Sheets KPI Dashboard (`Dashboard.gs`)**: Auto-refreshes every hour via time-driven trigger, with a custom **Mail Agent -> Refresh Dashboard** menu.
2. **Interactive Web Dashboard (`WebApp.gs` + `Index.html`)**: Fast, responsive dark/light web app with 3 tabs (**Overview**, **Team Queue**, **Pipeline Health & AI Costs**) and live period, team, category, and search filters.

## Deployment Steps

1. Create a new Google Sheet (e.g., `Mail AI Agent - Dashboard`), or attach directly to your Tracker Sheet.
2. Open **Extensions -> Apps Script**.
3. Create three files in the Apps Script editor:
   - `Dashboard.gs` (paste from `dashboards/apps-script/Dashboard.gs`)
   - `WebApp.gs` (paste from `dashboards/apps-script/WebApp.gs`)
   - `Index.html` (paste from `dashboards/apps-script/Index.html`)
4. In `Dashboard.gs`, set `SOURCE_SPREADSHEET_ID` to your Tracker Sheet ID and update `COMPANY_NAME`.
5. Run `installDashboard()` once to build the Dashboard tab and install the hourly `refreshDashboard` trigger.
6. To publish the interactive Web App: click **Deploy -> New deployment -> Web app**, set **Execute as: Me** and **Who has access: Anyone within your organization**, and share the resulting URL with authorized team members.
