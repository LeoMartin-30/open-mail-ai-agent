/**
 * Open Mail AI Agent — Apps Script Web App Backend
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(CONFIG.COMPANY_NAME + ' — Mail AI Dashboard')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getDashboardData() {
  const src = SpreadsheetApp.openById(CONFIG.SOURCE_SPREADSHEET_ID);
  const docs = readSheetObjects_(src, 'documents').map(d => ({
    doc_id: d.doc_id || '',
    file_id: d.file_id || '',
    received_at: d.received_at ? String(d.received_at).slice(0, 10) : '',
    deadline: d.deadline ? String(d.deadline).slice(0, 10) : '',
    urgency: d.urgency || 'Normal',
    category: d.category || 'Other',
    owner_route_key: d.owner_route_key || 'Unrouted',
    sender_name: d.sender_name || '',
    subject: d.subject || '',
    action_required: d.action_required || '',
    amount: d.amount || '',
    currency: d.currency || '',
    needs_human_review: String(d.needs_human_review).toLowerCase() === 'true' || d.needs_human_review === true,
    processed: String(d.processed).toLowerCase() === 'true' || d.processed === true,
    drive_link: d.drive_link || '',
    row: d._row
  }));

  const logs = readSheetObjects_(src, 'files_log').map(l => ({
    file_id: l.file_id || '',
    file_name: l.file_name || '',
    received_at: l.received_at ? String(l.received_at).slice(0, 10) : '',
    status: l.status || 'legacy',
    documents_extracted: Number(l.documents_extracted || 0),
    ocr_tokens_total: Number(l.ocr_tokens_total || 0),
    reasoning_tokens_total: Number(l.reasoning_tokens_total || 0),
    total_cost_usd: Number(l.total_cost_usd || 0),
    error_message: l.error_message || ''
  }));

  return {
    companyName: CONFIG.COMPANY_NAME,
    currency: CONFIG.CURRENCY,
    dueSoonDays: CONFIG.DUE_SOON_DAYS,
    trackerUrl: 'https://docs.google.com/spreadsheets/d/' + CONFIG.SOURCE_SPREADSHEET_ID,
    updatedAt: new Date().toISOString(),
    documents: docs,
    filesLog: logs
  };
}
