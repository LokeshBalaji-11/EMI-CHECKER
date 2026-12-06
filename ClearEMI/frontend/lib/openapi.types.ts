// Generated from backend/openapi.json

export interface AbuseReportRequest {
  ticket_id?: string | null;
  lender_name?: string | null;
  reason: string;
  details?: string | null;
}

export interface AppEntity {
  id: string;
  app: string;
  aliases?: Array<string>;
  legal_entity: string;
  role: string;
  issuing_bank: string;
  ombudsman_covered: boolean;
  ladder?: Array<AppLadderItem>;
  notes?: string | null;
}

export interface AppLadderItem {
  level: string;
  label: string;
  channel: string;
  value: string;
  source_url: string;
  last_verified: string;
  needs_manual_copy?: boolean;
}

export interface AttachmentPrepareResponse {
  filename: string;
  content_type: string;
  size_bytes: number;
  masked_items: Array<string>;
  preview_summary: string;
  policy_warnings?: Array<string>;
}

export interface AuthorisationLetterResponse {
  language: string;
  title: string;
  content: string;
  id_copy_checklist: Array<string>;
}

export interface BankChannel {
  type: "phone" | "app" | "web" | "sms" | "email" | "branch";
  product: string;
  value: string;
  source_url: string;
  last_verified: string;
}

export interface BlockPlanRequest {
  app_id: string;
  case_type: string;
  age_group?: string;
}

export interface BlockPlanResponse {
  app_id: string;
  app_name: string;
  case_type: string;
  role: string;
  ombudsman_covered: boolean;
  is_minor: boolean;
  details_to_collect?: Array<string>;
  questions_to_ask?: Array<string>;
  police_freeze_note?: string | null;
  minors_policy?: string | null;
  steps?: Array<BlockPlanStep>;
  email_templates?: Record<string, unknown>;
}

export interface BlockPlanStep {
  step_number: number;
  title: string;
  channel: string;
  target_value: string;
  source_url: string;
  escalation_days: number;
  notes?: string | null;
}

export interface Body_extract_statement_v1_extract_statement_post {
  file: string;
}

export interface Body_prepare_attachment_v1_attachments_prepare_post {
  file: string;
  doc_type_id: string;
  case_type: string;
  age_group?: string;
  confirm_no_intimate?: boolean;
}

export interface Body_voice_transcribe_v1_voice_transcribe_post {
  file: string;
}

export interface ChargeFinding {
  charge_id: string;
  date: string;
  description: string;
  amount_charged: number;
  disputable_amount_min: number;
  disputable_amount_max: number;
  confidence: string;
  evidence_tier: number;
  reason_code_category: string;
  reason_code?: string | null;
  is_legitimate: boolean;
  findings_details?: Array<string>;
  cbic_circular_cited?: string | null;
  regime?: string | null;
  limitation_flag?: string | null;
  charged_by?: string;
  evidence_source?: string;
  complaint_target?: string;
  requires_two_complaints?: boolean;
  repeated_presentation_count?: number;
  no_visit_alternatives?: Array<Record<string, unknown>>;
  visit_required?: boolean;
  printable_letter_available?: boolean;
}

export interface ClassifyRequest {
  description: string;
}

export interface ClassifyResponse {
  case_type: string;
  confidence: number;
  follow_up_questions?: Array<string>;
}

export interface ClosedLoanAuditRequest {
  loan: LoanMetadata;
  statement_lines?: Array<Record<string, unknown>>;
  bank_statement_lines?: Array<Record<string, unknown>>;
  limitation_cutoff_days?: number;
  date_regimes?: Array<Record<string, unknown>> | null;
}

export interface ClosedLoanAuditResponse {
  lender: string;
  product: string;
  total_charges_audited: number;
  total_disputable_min: number;
  total_disputable_max: number;
  total_legitimate_amount: number;
  findings?: Array<ChargeFinding>;
  limitation_warning?: string | null;
  arithmetic_used_llm?: boolean;
  two_complaint_cases?: Array<Record<string, unknown>>;
}

export interface ClosureChecklistResponse {
  language: string;
  lender_name: string;
  loan_account_number_masked: string;
  checklist: Array<ClosureItem>;
  reminder_note: string;
}

export interface ClosureItem {
  item: string;
  verified: boolean;
  status_note: string;
}

export interface ComplaintDraftRequest {
  verdict: string;
  bank_name: string;
  account_masked: string;
  disputed_amount: number;
  reasons: Array<string>;
}

export interface ComplaintDraftResponse {
  subject: string;
  body: string;
  recipient: string;
}

export interface ContactResolveRequest {
  lender_name: string;
}

export interface DebitDetectRequest {
  lines: Array<app__models__debits__StatementLine>;
}

export interface DebitGroupResult {
  entity_id: string;
  entity_name: string;
  entity_type: string;
  rail: string;
  amount_pattern?: Array<string>;
  frequency?: string;
  last_debit_date: string;
  masked_mandate_reference?: string | null;
  flags?: Record<string, unknown>;
  lender_profile_linked?: boolean;
  profile_details?: Record<string, unknown> | null;
}

export interface DocumentRequestEmailResponse {
  language: string;
  recipient: string;
  subject: string;
  body: string;
  requested_items: Array<string>;
}

export interface EmailComposeRequest {
  to_email: string;
  lender_name?: string;
  contact_source_url?: string | null;
  contact_source_checked?: boolean;
  manual_contact?: boolean;
  recipient_name: string;
  subject: string;
  body: string;
  pdf_attachment_bytes?: string | null;
  evidence_grade?: string;
  attestation_true?: boolean;
  ticket_id?: string | null;
  in_reply_to?: string | null;
  references?: string | null;
}

export interface EmailComposeResponse {
  to: string;
  subject: string;
  body: string;
  raw_mime_base64url: string;
  gmail_compose_url: string;
  mailto_link: string;
}

export interface EscalationPrefillRequest {
  lender_name: string;
  ticket_id?: string | null;
  disputed_amount?: number | string;
  issue_description?: string;
}

export interface EscalationPrefillResponse {
  ombudsman_portal_url?: string;
  ombudsman_email?: string;
  prefilled_subject: string;
  prefilled_body: string;
  wait_period_days?: number;
  filing_window_days?: number;
  note?: string;
  source_url?: string;
  last_verified?: string;
}

export interface EvidencePackRequest {
  statement: Statement;
  verification: VerifyResponse;
  score: ScoreBreakdown;
  scheduled_emi?: number;
  account_balance?: number;
  disputed_charge?: number;
  institution_type?: string;
}

export interface EvidenceScoreRequest {
  statement?: Statement | null;
  sms_alerts?: Array<SmsAlert>;
  has_payment_proof?: boolean;
  has_lender_acknowledgment?: boolean;
  has_agreement?: boolean;
  has_kfs?: boolean;
  has_schedule_of_charges?: boolean;
}

export interface ExplainRequest {
  statement: Statement;
  language?: string;
}

export interface ExplainResponse {
  summary: string;
  explanation: string;
  language: string;
}

export interface FieldCheckRequest {
  fields?: Array<FieldItem>;
  statement_lines?: Array<app__models__verification__StatementLine>;
  statement?: Array<app__models__verification__StatementLine>;
}

export interface FieldCheckResponse {
  confirmed?: Array<Record<string, unknown>>;
  mismatch?: Array<Record<string, unknown>>;
  low_confidence?: Array<Record<string, unknown>>;
  requires_confirmation?: boolean;
}

export interface FieldItem {
  field_name: string;
  value: unknown;
  source?: string;
  confidence?: number;
}

export interface Finding {
  code: string;
  message: string;
  rule_id: string;
  amount_involved?: number;
  confidence?: string;
  tier_required?: number;
  charged_by?: string;
  evidence_source?: string;
  complaint_target?: string;
  requires_two_complaints?: boolean;
  no_visit_alternatives?: Array<Record<string, unknown>>;
  visit_required?: boolean;
  printable_letter_available?: boolean;
}

export interface FraudCheckResult {
  risk_score: number;
  risk_level: string;
  reasons?: Array<string>;
  reason_codes?: Array<string>;
}

export interface FraudPlaybookResult {
  bank: string;
  product?: string | null;
  found: boolean;
  verification_status?: string;
  official_domains?: Array<string>;
  channels?: Array<BankChannel>;
  phishing_report_email?: string | null;
  dispute_form_url?: string | null;
  grievance_escalation?: Array<string>;
  conflicts?: Array<string>;
  generic_steps?: Array<string>;
  official_fraud_page_url?: string | null;
  source_url?: string | null;
  last_verified?: string | null;
  message: string;
}

export interface FraudTimelineRequest {
  transaction_date: string;
  report_date: string;
  bank: string;
  product: string;
}

export interface GeneratorRequest {
  borrower_name: string;
  borrower_phone_masked: string;
  borrower_email_masked: string;
  representative_name?: string | null;
  representative_relation?: string | null;
  lender_name: string;
  loan_account_number_masked: string;
  language?: string;
  additional_notes?: string | null;
}

export interface GrievanceContactResult {
  lender: string;
  grievance_email?: string | null;
  form_url?: string | null;
  source_url?: string | null;
  verified?: boolean;
  status?: string;
  last_verified?: string | null;
  snippet?: string | null;
  manual_entry_required?: boolean;
  fallback_source_url?: string | null;
  allowed_domains?: Array<string>;
  entity_type?: string | null;
  known_sender_ids?: Array<string>;
  official_domains?: Array<string>;
  schedule_of_charges_url?: string | null;
}

export interface HTTPValidationError {
  detail?: Array<ValidationError>;
}

export interface IcsReminderRequest {
  next_emi_date: string;
  escalation_days?: number;
}

export interface ImprovementSuggestion {
  action: string;
  point_gain: number;
}

export interface LoanDetails {
  emi_amount: number;
  due_day: number;
  fee_cap: number;
  mandate_status?: string;
  source_ref: SourceRef;
}

export interface LoanMetadata {
  lender: string;
  product: string;
  start_date: string;
  close_date: string;
  agreed_charge_schedule?: Record<string, unknown> | null;
}

export interface MandateGuidanceRequest {
  app_id: string;
  rail: string;
  loan_status: string;
  language?: string;
  borrower_name: string;
  borrower_phone_masked: string;
  borrower_email_masked: string;
  lender_name: string;
  loan_account_number_masked: string;
}

export interface MandateGuidanceResponse {
  rail: string;
  loan_status: string;
  warning_message: string;
  recommended_next_steps?: Array<string>;
  cancellation_instructions: string;
  mandate_cancellation_letter?: Record<string, unknown>;
  bank_return_complaint_letter?: Record<string, unknown>;
  printable_available?: boolean;
  share_option_available?: boolean;
}

export interface MessageFraudRequest {
  message?: string;
  sender?: string;
  urls?: Array<string>;
}

export interface PaymentProofRequest {
  statement: Statement;
  proof_text: string;
  proof_reference_number?: string | null;
  proof_amount?: number | null;
  proof_date?: string | null;
  proof_sender?: string | null;
}

export interface ReplyClassifyRequest {
  bank_reply_text: string;
}

export interface ReplyClassifyResponse {
  category: string;
  confidence: number;
  reasoning: string;
  required_documents?: Array<RequestedDocument>;
}

export interface RequestedDocument {
  type: string;
  reason: string;
  deadline?: string | null;
}

export interface RoutePlanResponse {
  case_type: string;
  lender: string;
  app?: string | null;
  paid?: boolean;
  steps?: Array<RouteStep>;
}

export interface RouteStep {
  title: string;
  destination: Record<string, unknown>;
  what_to_send: string;
  what_is_required: string;
  source?: string;
  verified_date?: string;
  compose_template?: string | null;
  copy_ready_fields?: Record<string, unknown> | null;
  instructions?: string | null;
  no_visit_alternatives?: Array<Record<string, unknown>>;
  visit_required?: boolean;
  printable_letter_available?: boolean;
  share_option_available?: boolean;
}

export interface SafetyResource {
  name: string;
  contact: string;
  last_verified: string;
}

export interface ScoreBreakdown {
  source_reliability: number;
  corroboration: number;
  completeness: number;
  integrity: number;
  total: number;
  grade: string;
  allowed_next_action: string;
  improvements?: Array<ImprovementSuggestion>;
}

export interface ShieldAnalyzeRequest {
  text: string;
  age_group?: string;
  has_paid?: boolean;
}

export interface ShieldAnalyzeResponse {
  risk_level: string;
  coercion_signals?: Array<string>;
  action_plan?: Array<string>;
  resources?: Array<SafetyResource>;
  support_priority?: boolean;
}

export interface SmsAlert {
  sender: string;
  timestamp: string;
  message: string;
  extracted_amount?: number | null;
  extracted_account_masked?: string | null;
  source_ref: SourceRef;
  reason_code?: string | null;
  reason_narration?: string | null;
  cause_category?: string | null;
  plain_language_meaning?: string | null;
  effect_on_verdict?: string | null;
  recommended_claim?: string | null;
  is_reject?: boolean;
  supports_refund?: boolean;
}

export interface SmsRequest {
  sender: string;
  message: string;
  timestamp: string;
}

export interface SourceRef {
  page?: number | null;
  line?: number | null;
  raw_snippet?: string | null;
}

export interface SpeakRequest {
  text: string;
  language_code?: string;
}

export interface SpeakResponse {
  audio_base64: string;
  content_type?: string;
}

export interface StatelessGuidanceRequest {
  ticket: TicketSnapshot;
}

export interface StatelessGuidanceResponse {
  next_best_action: string;
  rationale: string;
  ombudsman_prefill: Record<string, unknown>;
}

export interface StatelessReplyIngestRequest {
  ticket: TicketSnapshot;
  lender_message: string;
}

export interface StatelessReplyIngestResponse {
  event_type?: string;
  extracted_reference?: string | null;
  extracted_refund_amount?: number | null;
  suggested_response: string;
  updated_ticket_status: string;
}

export interface Statement {
  account_number_masked: string;
  bank_name: string;
  statement_period_start?: string | null;
  statement_period_end?: string | null;
  transactions?: Array<Transaction>;
  loans?: Array<LoanDetails>;
  source_ref: SourceRef;
}

export interface TicketSnapshot {
  ticket_id?: string;
  case_type?: string;
  status?: string;
  age_days?: number;
  evidence_grade?: string;
  attestation_true?: boolean;
  last_event_type?: string | null;
  masked_data?: Record<string, unknown>;
}

export interface Transaction {
  date: string;
  amount: number;
  description: string;
  balance?: number | null;
  type?: string;
  source_ref: SourceRef;
  reason_code?: string | null;
  reason_narration?: string | null;
  cause_category?: string | null;
  plain_language_meaning?: string | null;
  effect_on_verdict?: string | null;
  recommended_claim?: string | null;
  is_reject?: boolean;
  supports_refund?: boolean;
  gst_amount?: number;
}

export interface TranscribeResponse {
  transcript: string;
  detected_language: string;
  confidence: number;
  parsed_numbers?: Record<string, unknown>;
  number_confidence?: number;
  fallback_suggestion?: string | null;
}

export interface ValidationError {
  loc: Array<string | number>;
  msg: string;
  type: string;
  input?: unknown;
  ctx?: Record<string, unknown>;
}

export interface VerificationTrace {
  masked_field_counts?: Record<string, unknown>;
  rule_ids_matched?: Array<string>;
  llm_steps_used?: Array<string>;
  arithmetic_used_llm?: boolean;
}

export interface VerifyRequest {
  institution_type?: string;
  statement_lines?: Array<app__models__verification__StatementLine>;
  statement?: unknown | null;
  agreement_has_penal_terms?: boolean | null;
  gst_rate?: number | string | null;
  has_agreement?: boolean;
  has_kfs?: boolean;
  has_schedule_of_charges?: boolean;
}

export interface VerifyResponse {
  verdict?: string;
  reasons?: Array<string>;
  findings?: Array<Finding>;
  total_refund_due?: number;
  refund_amount?: number | null;
  missing_agreement_data?: boolean;
  missing_data?: Array<string> | null;
  evidence_tier?: number;
  trace?: VerificationTrace;
  two_complaint_cases?: Array<Record<string, unknown>>;
}

export interface VoiceTurnRequest {
  session_id?: string;
  user_utterance?: string;
  language?: string;
  current_slots?: Record<string, unknown>;
  awaiting_confirmation?: boolean;
  ui_confirmed?: boolean;
}

export interface VoiceTurnResponse {
  next_prompt_text: string;
  slots: Record<string, unknown>;
  awaiting_confirmation: boolean;
  ui_action?: string | null;
  warning?: string | null;
}

export interface app__models__debits__StatementLine {
  date: string;
  narration: string;
  amount: number | string;
  mandate_reference?: string | null;
  is_closed_loan?: boolean | null;
}

export interface app__models__verification__StatementLine {
  date: string;
  description: string;
  amount: number;
  is_penal?: boolean;
  gst_amount?: number;
  statement_source?: string | null;
}
