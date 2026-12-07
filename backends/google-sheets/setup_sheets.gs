/**
 * Open Mail AI Agent — One-Click Google Sheets Backend Provisioner
 *
 * Run setupTrackerWorkbook() from Extensions -> Apps Script to create all
 * required tabs, headers, freeze panes, and starter configuration.
 */
function setupTrackerWorkbook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const specs = [
    {
      name: 'documents',
      headers: [
        'doc_id','file_id','file_name','drive_link','source_type','source_email_id',
        'source_email_from','received_at','country','city_detected','language',
        'document_index','page_range','page_start','page_end','document_type',
        'mail_date','sender_name','sender_address','category','subject',
        'summary_for_email','action_required','urgency','amount','currency',
        'deadline','reference_number','routing_reason','confidence',
        'needs_human_review','reasoning_short','owner_route_key','assigned_to',
        'assigned_cc','email_sent_at','email_message_id','processed',
        'processed_by','processed_at','comment','reassigned_to',
        'reassigned_reason','last_action_at'
      ],
      rows: []
    },
    {
      name: 'files_log',
      headers: [
        'file_id','file_name','drive_link','source_type','source_email_id',
        'source_email_from','received_at','raw_text','ocr_model',
        'ocr_tokens_input','ocr_tokens_output','ocr_tokens_total',
        'reasoning_model','reasoning_tokens_input','reasoning_tokens_output',
        'reasoning_tokens_total','total_cost_usd','documents_extracted',
        'status','error_message'
      ],
      rows: []
    },
    {
      name: 'routing_matrix',
      headers: [
        'lookup_key','country','owner_route_key','city','to_emails','cc_emails',
        'language','drive_folder_id','enabled','notes','filter_view_url'
      ],
      rows: [
        ['US|Invoices|*','US','Invoices','*','ap@example.com','','en','REPLACE_WITH_FOLDER_ID',true,'Vendor invoices and credit notes',''],
        ['US|Finance_Banking|*','US','Finance_Banking','*','treasury@example.com','finance-ops@example.com','en','REPLACE_WITH_FOLDER_ID',true,'Banking correspondence',''],
        ['US|Tax|*','US','Tax','*','tax@example.com','finance-ops@example.com','en','REPLACE_WITH_FOLDER_ID',true,'Tax and fiscal matters',''],
        ['US|HR|*','US','HR','*','hr-ops@example.com','','en','REPLACE_WITH_FOLDER_ID',true,'HR and payroll notices',''],
        ['US|Legal|*','US','Legal','*','legal@example.com','','en','REPLACE_WITH_FOLDER_ID',true,'Legal claims and litigation',''],
        ['US|Insurance|*','US','Insurance','*','risk-insurance@example.com','legal@example.com','en','REPLACE_WITH_FOLDER_ID',true,'Insurance policies and claims',''],
        ['US|Compliance_Permits|*','US','Compliance_Permits','*','local-ops@example.com','gov-relations@example.com','en','REPLACE_WITH_FOLDER_ID',true,'Permits and compliance',''],
        ['US|Fines_Unknown|*','US','Fines_Unknown','*','ops-triage@example.com','','en','REPLACE_WITH_FOLDER_ID',true,'Fines needing city triage',''],
        ['US|Customer_Support|*','US','Customer_Support','*','support-escalations@example.com','','en','REPLACE_WITH_FOLDER_ID',true,'Customer escalations',''],
        ['*|Other|*','*','Other','*','ops-triage@example.com','','en','REPLACE_WITH_FOLDER_ID',true,'Default fallback queue','']
      ]
    },
    {
      name: 'system',
      headers: ['key','value','description'],
      rows: [
        ['COMPANY_NAME','Acme Corp','Company display name'],
        ['DEFAULT_COUNTRY','US','Default ISO country code'],
        ['DEFAULT_LANGUAGE','en','Default notification language'],
        ['TEST_MODE','TRUE','When TRUE, route all notifications to TEST_EMAIL'],
        ['TEST_EMAIL','ops-test@example.com','Email used during TEST_MODE'],
        ['ALERT_EMAIL','ops-admin@example.com','Admin alert email for OCR/pipeline errors'],
        ['CURRENCY','USD','Default cost tracking currency']
      ]
    },
    {
      name: 'email_templates',
      headers: ['language','template_key','subject_template','body_template'],
      rows: [
        [
          'en',
          'mail_notification',
          '[{{urgency}}] {{owner_route_key}} — {{subject}} ({{sender_name}})',
          'Hello,\n\nA new incoming document has been routed to your team.\n\n- Queue: {{owner_route_key}} ({{category}})\n- Sender: {{sender_name}}\n- Urgency: {{urgency}}\n- Deadline: {{deadline}}\n- Amount: {{amount}} {{currency}}\n- Reference: {{reference_number}}\n- Human Review Needed: {{needs_human_review}}\n\nSummary:\n{{summary_for_email}}\n\nAction Required:\n{{action_required}}\n\nPDF Link: {{drive_link}}\nDocument ID: {{doc_id}}'
        ]
      ]
    }
  ];

  specs.forEach(spec => {
    let sh = ss.getSheetByName(spec.name);
    if (!sh) sh = ss.insertSheet(spec.name);
    sh.clear();
    sh.getRange(1, 1, 1, spec.headers.length).setValues([spec.headers])
      .setFontWeight('bold')
      .setBackground('#1f2937')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
    if (spec.rows.length > 0) {
      sh.getRange(2, 1, spec.rows.length, spec.headers.length).setValues(spec.rows);
    }
    sh.autoResizeColumns(1, Math.min(spec.headers.length, 12));
  });

  // Add checkbox data validation for documents.processed column (col 38)
  const docSheet = ss.getSheetByName('documents');
  const rule = SpreadsheetApp.newDataValidation().requireCheckbox().build();
  docSheet.getRange(2, 38, 1000, 1).setDataValidation(rule);

  SpreadsheetApp.getUi().alert('Open Mail AI Agent workbook initialized! Update routing_matrix and system tabs before enabling n8n.');
}
