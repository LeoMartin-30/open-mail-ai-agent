/**
 * Open Mail AI Agent — Google Sheets KPI Dashboard
 * Reads from the Tracker Spreadsheet without modifying it.
 */
const CONFIG = {
  COMPANY_NAME: 'Acme Corp',
  SOURCE_SPREADSHEET_ID: 'REPLACE_TRACKER_SPREADSHEET_ID',
  DASHBOARD_TAB: 'Dashboard',
  DUE_SOON_DAYS: 7,
  CURRENCY: 'USD'
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Mail Agent')
    .addItem('Refresh Dashboard Now', 'refreshDashboard')
    .addItem('Install Hourly Trigger', 'installDashboard')
    .addToUi();
}

function installDashboard() {
  refreshDashboard();
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'refreshDashboard') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('refreshDashboard').timeBased().everyHours(1).create();
}

function readSheetObjects_(ss, tabName) {
  const sh = ss.getSheetByName(tabName);
  if (!sh) return [];
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  const headers = vals[0].map(h => String(h).trim());
  return vals.slice(1).map((row, idx) => {
    const obj = { _row: idx + 2 };
    headers.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });
}

function parseIsoDate_(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val)) return val;
  const s = String(val).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function refreshDashboard() {
  const src = SpreadsheetApp.openById(CONFIG.SOURCE_SPREADSHEET_ID);
  const docs = readSheetObjects_(src, 'documents');
  const logs = readSheetObjects_(src, 'files_log');

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d7 = new Date(today.getTime() + CONFIG.DUE_SOON_DAYS * 86400000);
  const weekAgo = new Date(today.getTime() - 7 * 86400000);

  let openCount = 0, overdue = 0, dueSoon = 0, highOpen = 0, reviewOpen = 0, rec7d = 0, unparsedDeadlines = 0;
  const byTeam = {};
  const byCat = {};
  const priority = [];

  docs.forEach(d => {
    const processed = String(d.processed).toLowerCase() === 'true' || d.processed === true;
    const rec = parseIsoDate_(d.received_at);
    const dl = parseIsoDate_(d.deadline);
    if (d.deadline && !dl) unparsedDeadlines++;
    if (rec && rec >= weekAgo) rec7d++;

    const team = d.owner_route_key || 'Unrouted';
    const cat = d.category || 'Unclassified';
    if (!byTeam[team]) byTeam[team] = { total: 0, open: 0, overdue: 0, due7: 0, high: 0, review: 0 };
    if (!byCat[cat]) byCat[cat] = { total: 0, high: 0 };
    byTeam[team].total++;
    byCat[cat].total++;
    if (d.urgency === 'High') byCat[cat].high++;

    if (!processed) {
      openCount++;
      byTeam[team].open++;
      const isOverdue = dl && dl < today;
      const isDue7 = dl && dl >= today && dl <= d7;
      if (isOverdue) { overdue++; byTeam[team].overdue++; }
      if (isDue7) { dueSoon++; byTeam[team].due7++; }
      if (d.urgency === 'High') { highOpen++; byTeam[team].high++; }
      if (String(d.needs_human_review).toLowerCase() === 'true' || d.needs_human_review === true) {
        reviewOpen++; byTeam[team].review++;
      }
      priority.push({
        received: rec ? Utilities.formatDate(rec, Session.getScriptTimeZone(), 'yyyy-MM-dd') : '',
        deadline: dl ? Utilities.formatDate(dl, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(d.deadline || ''),
        alert: isOverdue ? 'OVERDUE' : (isDue7 ? 'DUE <= 7D' : ''),
        urgency: d.urgency || 'Normal',
        team,
        sender: d.sender_name || '',
        subject: d.subject || '',
        link: d.drive_link || '',
        row: d._row,
        score: (isOverdue ? 100 : isDue7 ? 50 : 0) + (d.urgency === 'High' ? 20 : 0)
      });
    }
  });

  priority.sort((a, b) => b.score - a.score);

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.DASHBOARD_TAB);
  if (!sh) sh = ss.insertSheet(CONFIG.DASHBOARD_TAB);
  sh.clear();

  const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  sh.getRange('A1').setValue(`${CONFIG.COMPANY_NAME} — Mail AI Agent Dashboard`).setFontSize(16).setFontWeight('bold');
  sh.getRange('A2').setValue(`Last updated: ${nowStr}`).setFontColor('#6b7280');

  const kpis = [
    ['Key Metric', 'Value'],
    ['Total Documents', docs.length],
    ['Received (Last 7 Days)', rec7d],
    ['Open (Unprocessed)', openCount],
    ['% Processed', docs.length ? Math.round(((docs.length - openCount) / docs.length) * 100) + '%' : '0%'],
    ['Overdue (Past Deadline)', overdue],
    [`Due Within ${CONFIG.DUE_SOON_DAYS} Days`, dueSoon],
    ['High Urgency Open', highOpen],
    ['Needs Human Review', reviewOpen],
    ['Files Ingested (files_log)', logs.length],
    ['Pipeline Errors', logs.filter(l => l.status === 'error').length],
    ['Unparsed Free-Text Deadlines', unparsedDeadlines]
  ];
  sh.getRange(4, 1, kpis.length, 2).setValues(kpis);
  sh.getRange('A4:B4').setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');

  const teamRows = [['Team Queue', 'Total', 'Open', 'Overdue', 'Due <=7d', 'High Open', 'Review', '% Processed']];
  Object.keys(byTeam).sort((a, b) => byTeam[b].open - byTeam[a].open).forEach(k => {
    const t = byTeam[k];
    const pct = t.total ? Math.round(((t.total - t.open) / t.total) * 100) + '%' : '0%';
    teamRows.push([k, t.total, t.open, t.overdue, t.due7, t.high, t.review, pct]);
  });
  sh.getRange(4, 4, teamRows.length, 8).setValues(teamRows);
  sh.getRange(4, 4, 1, 8).setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');

  const prioStart = Math.max(4 + kpis.length, 4 + teamRows.length) + 2;
  sh.getRange(prioStart, 1).setValue('Priority Queue (Open: Overdue > Due Soon > High Urgency)').setFontWeight('bold').setFontSize(12);
  const prioRows = [['Received', 'Deadline', 'Alert', 'Urgency', 'Team', 'Sender', 'Subject', 'PDF Link', 'Tracker Row']];
  priority.slice(0, 50).forEach(p => {
    prioRows.push([p.received, p.deadline, p.alert, p.urgency, p.team, p.sender, p.subject, p.link, 'Row ' + p.row]);
  });
  sh.getRange(prioStart + 1, 1, prioRows.length, 9).setValues(prioRows);
  sh.getRange(prioStart + 1, 1, 1, 9).setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');
  sh.autoResizeColumns(1, 11);
}
