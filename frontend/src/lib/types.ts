export type UserRole = 'client_user' | 'reviewer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export type InvoiceStatus = 'submitted' | 'under_review' | 'processed';
export type RiskLevel = 'safe' | 'needs_review' | 'suspected_fraud';
export type FinalStatus = 'pending' | 'approved' | 'rejected' | 'under_review';

export interface Invoice {
  id: string;
  company_name: string;
  invoice_number: string;
  vendor_name: string;
  vendor_id: string;
  invoice_date: string;
  due_date: string;
  invoice_amount: number;
  currency: string;
  payment_terms: string;
  po_number: string;
  cost_center: string;
  approver_name: string;
  bank_account_number: string;
  ifsc_or_swift: string;
  country: string;
  invoice_description: string;
  attachment_url?: string;
  status: InvoiceStatus;
  submitted_at: string;
  submitted_by: string;
  // Fraud analysis (reviewer only)
  ml_score: number;
  rules_score: number;
  anomaly_score: number;
  risk_level: RiskLevel;
  final_status: FinalStatus;
  triggered_rules: string[];
  explanations: string[];
  reviewer_notes: ReviewerNote[];
  audit_trail: AuditEntry[];
}

export interface ReviewerNote {
  id: string;
  author: string;
  text: string;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  performed_by: string;
  timestamp: string;
  details: string;
}

export interface InvoiceSubmission {
  company_name: string;
  invoice_number: string;
  vendor_name: string;
  vendor_id: string;
  invoice_date: string;
  due_date: string;
  invoice_amount: number;
  currency: string;
  payment_terms: string;
  po_number: string;
  cost_center: string;
  approver_name: string;
  bank_account_number: string;
  ifsc_or_swift: string;
  country: string;
  invoice_description: string;
  attachment?: File;
}

export interface ThresholdConfig {
  id: string;
  name: string;
  value: number;
  description: string;
}

export interface ModelVersion {
  id: string;
  version: string;
  deployed_at: string;
  accuracy: number;
  status: 'active' | 'inactive';
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: string;
}
