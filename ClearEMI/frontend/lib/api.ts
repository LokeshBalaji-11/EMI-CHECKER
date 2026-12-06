
import type {
  AttachmentPrepareResponse,
  AuthorisationLetterResponse,
  ComplaintDraftResponse,
  DebitDetectRequest,
  DebitGroupResult,
  DocumentRequestEmailResponse,
  EmailComposeResponse,
  FraudCheckResult,
  GeneratorRequest,
  MandateGuidanceRequest,
  MandateGuidanceResponse,
  ReplyClassifyResponse,
  ScoreBreakdown,
  SmsAlert,
  Statement,
  VerifyResponse,
} from "./openapi.types";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const USE_MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_MODE === "true" || typeof window !== "undefined" && localStorage.getItem("clear_emi_mock_mode") === "true";

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

export class ApiError extends Error {
  code: string;
  status: number;
  details?: any;

  constructor(code: string, message: string, status: number, details?: any) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function handleApiError(err: any): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "INVALID_FILE":
        return "The uploaded file is invalid or missing a valid filename.";
      case "PAYLOAD_TOO_LARGE":
        return "The uploaded file exceeds the maximum size limit (10MB).";
      case "UNSUPPORTED_FORMAT":
        return "Only PDF statement files and CSV exports are supported.";
      case "RATE_LIMIT_EXCEEDED":
        return "Too many requests. Please wait a moment before trying again.";
      default:
        return err.message || "An unexpected error occurred.";
    }
  }
  if (err.name === "AbortError") {
    return "The request timed out. Please check your network connection.";
  }
  return err.message || "Network error or server unavailable. Try enabling mock mode.";
}

type SlowListener = (isSlow: boolean) => void;
const slowListeners = new Set<SlowListener>();
let activeSlowRequests = 0;

function notifySlowListeners() {
  const isSlow = activeSlowRequests > 0;
  slowListeners.forEach((cb) => cb(isSlow));
}

export function subscribeSlowNetwork(cb: SlowListener): () => void {
  slowListeners.add(cb);
  cb(activeSlowRequests > 0);
  return () => {
    slowListeners.delete(cb);
  };
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  let markedSlow = false;
  const slowTimer = setTimeout(() => {
    markedSlow = true;
    activeSlowRequests += 1;
    notifySlowListeners();
  }, 2500);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(id);
    clearTimeout(slowTimer);
    if (markedSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      notifySlowListeners();
    }
    return response;
  } catch (error) {
    clearTimeout(id);
    clearTimeout(slowTimer);
    if (markedSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      notifySlowListeners();
    }
    throw error;
  }
}

// Mock Scenarios for offline/demo mode
const MOCK_SCENARIOS = {
  scenarios: [
    {
      id: "wrongful_bounce",
      title: "Wrongful EMI Bounce Charge",
      description: "Debit succeeded on due date but lender charged a bounce fee.",
      statement: {
        account_number_masked: "******1234",
        bank_name: "Test Bank",
        loans: [{ emi_amount: 5000.0, due_day: 5, fee_cap: 500.0, mandate_status: "ACTIVE", source_ref: { raw_snippet: "loan" } }],
        transactions: [
          { date: "2023-01-05", amount: -5000.0, description: "EMI Paid", balance: 10000.0, type: "DEBIT", source_ref: { raw_snippet: "tx1" } },
          { date: "2023-01-06", amount: -800.0, description: "Bounce Fee", balance: 9200.0, type: "DEBIT", source_ref: { raw_snippet: "tx2" } }
        ],
        source_ref: { raw_snippet: "stmt.csv" }
      }
    },
    {
      id: "excess_charge",
      title: "Excess Fee Charge",
      description: "Late fee charged exceeds agreement fee cap of 500.",
      statement: {
        account_number_masked: "******5678",
        bank_name: "Test Bank",
        loans: [{ emi_amount: 5000.0, due_day: 5, fee_cap: 500.0, mandate_status: "ACTIVE", source_ref: { raw_snippet: "loan" } }],
        transactions: [
          { date: "2023-01-10", amount: -1200.0, description: "Penalty Fee", balance: 8800.0, type: "DEBIT", source_ref: { raw_snippet: "tx" } }
        ],
        source_ref: { raw_snippet: "stmt.csv" }
      }
    },
    {
      id: "legitimate_bounce",
      title: "Legitimate Bounce",
      description: "Insufficient balance on due date resulting in lawful bounce charge.",
      statement: {
        account_number_masked: "******9012",
        bank_name: "Test Bank",
        loans: [{ emi_amount: 5000.0, due_day: 5, fee_cap: 500.0, mandate_status: "ACTIVE", source_ref: { raw_snippet: "loan" } }],
        transactions: [
          { date: "2023-01-05", amount: -500.0, description: "Bounce Fee", balance: 100.0, type: "DEBIT", source_ref: { raw_snippet: "tx" } }
        ],
        source_ref: { raw_snippet: "stmt.csv" }
      }
    }
  ]
};

export async function apiClient<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  // Handle mock mode for demo scenarios or when server is unreachable
  if (USE_MOCK_MODE || endpoint === "/v1/demo/scenarios") {
    if (endpoint.startsWith("/v1/documents/") || endpoint.startsWith("/v1/escalation/")) {
      return {
        title: "Generated Official Document / Escalation Rules",
        text: "Dear Bank Official,\n\nPlease provide the formal loan closure certificate and No Dues Certificate (NOC) for loan account ending 1234 within 7 working days.\n\nSincerely,\nCustomer",
        rules: ["RBI Circular on Loan Closure (2023)", "Mandatory 3-day NOC timeline"]
      } as unknown as T;
    }
    if (endpoint === "/v1/demo/scenarios") {
      return MOCK_SCENARIOS as unknown as T;
    }
    if (endpoint === "/health" || endpoint === "/v1/version") {
      return { status: "ok", version: "0.1.0", name: "ClearEMI (Mock Mode)" } as unknown as T;
    }
    if (endpoint === "/v1/verify") {
      return {
        verdict: "WRONGFUL",
        reason: "Mock verdict: Debit succeeded on due date but bounce fee charged.",
        recoverable_amount: 5000.0,
        fee_excess: 354.0,
        rules_triggered: ["RULE_SUCCESSFUL_DEBIT_BOUNCE", "RULE_FEE_CAP_EXCEEDED"]
      } as unknown as T;
    }
    if (endpoint === "/v1/evidence/score") {
      return {
        total_score: 85,
        breakdown: { statement_clarity: 30, timeline_match: 30, mandate_proof: 25 },
        rating: "Strong Evidence"
      } as unknown as T;
    }
  }

  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const res = await fetchWithTimeout(url, options);
    if (!res.ok) {
      let errBody: any;
      try {
        errBody = await res.json();
      } catch {
        errBody = { error: { code: "HTTP_ERROR", message: res.statusText } };
      }
      const errCode = errBody?.error?.code || "HTTP_ERROR";
      const errMsg = errBody?.error?.message || res.statusText;
      throw new ApiError(errCode, errMsg, res.status, errBody?.error?.details);
    }
    if (res.headers.get("content-type")?.includes("application/pdf") || res.headers.get("content-type")?.includes("text/calendar")) {
      return (await res.blob()) as unknown as T;
    }
    return await res.json();
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Fallback to mock scenarios if network is down
    if (endpoint === "/v1/demo/scenarios") {
      return MOCK_SCENARIOS as unknown as T;
    }
    throw new ApiError("NETWORK_ERROR", error.message || "Failed to connect to backend", 500);
  }
}

// Typed Endpoint Wrappers
export const api = {
  health: () => apiClient<{ status: string }>("/health"),
  version: () => apiClient<{ version: string; name: string }>("/v1/version"),
  extractStatement: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient<Statement>("/v1/extract/statement", { method: "POST", body: formData });
  },
  extractSms: (sender: string, message: string, timestamp: string) =>
    apiClient<SmsAlert>("/v1/extract/sms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sender, message, timestamp }),
    }),
  verifyTransaction: (req: any) =>
    apiClient<VerifyResponse>("/v1/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  scoreEvidence: (req: any) =>
    apiClient<ScoreBreakdown>("/v1/evidence/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  fraudPaymentProof: (req: any) =>
    apiClient<FraudCheckResult>("/v1/fraud/payment-proof", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  fraudMessage: (req: any) =>
    apiClient<FraudCheckResult>("/v1/fraud/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  fraudTimeline: (req: { transaction_date: string; report_date: string; bank: string; product: string }) =>
    apiClient<any>("/v1/fraud/timeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  explainStatement: (req: any) =>
    apiClient<any>("/v1/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  draftComplaint: (req: any) =>
    apiClient<ComplaintDraftResponse>("/v1/complaint/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  classifyReply: (req: any) =>
    apiClient<ReplyClassifyResponse>("/v1/reply/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  ticketGuidanceSnapshot: (ticket: any) =>
    apiClient<any>("/v1/tickets/guidance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket }),
    }),
  resolveContact: (lender_name: string) =>
    apiClient<any>("/v1/contact/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lender_name }),
    }),
  escalationDetails: (req: any) =>
    apiClient<any>("/v1/escalation/compose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  shieldAnalyze: (req: any) =>
    apiClient<any>("/v1/shield/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  evidencePack: (req: any) =>
    apiClient<Blob>("/v1/evidence/pack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  attachmentPrepare: (file: File, docTypeId: string, caseType: string, ageGroup = "adult") => {
    const form = new FormData();
    form.append("file", file, file.name);
    form.append("doc_type_id", docTypeId);
    form.append("case_type", caseType);
    form.append("age_group", ageGroup);
    return apiClient<AttachmentPrepareResponse>("/v1/attachments/prepare", { method: "POST", body: form });
  },
  emailCompose: (req: any) =>
    apiClient<EmailComposeResponse>("/v1/email/compose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  remindersIcs: (req: any) =>
    apiClient<Blob>("/v1/reminders/ics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  auditClosedLoan: (req: any) =>
    apiClient<any>("/v1/audit/closed-loan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  demoScenarios: () => apiClient<any>("/v1/demo/scenarios"),
  generateDocumentRequest: (req: GeneratorRequest) =>
    apiClient<DocumentRequestEmailResponse>("/v1/generators/document-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  generateAuthorisationLetter: (req: GeneratorRequest) =>
    apiClient<AuthorisationLetterResponse>("/v1/generators/authorisation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  getEscalationRules: (lender: string, caseType: string) =>
    apiClient<Record<string, unknown>>(`/v1/escalation?entity_type=${encodeURIComponent(lender)}&category=${encodeURIComponent(caseType)}`),
  detectDebits: (req: DebitDetectRequest) =>
    apiClient<DebitGroupResult[]>("/v1/debits/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  mandateGuidance: (req: MandateGuidanceRequest) =>
    apiClient<MandateGuidanceResponse>("/v1/mandates/guidance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
};
