/**
 * API Service Layer
 * Replace VITE_API_BASE_URL with your actual API endpoint.
 * All functions return mock data for now.
 */

import { Invoice, InvoiceSubmission, ThresholdConfig, ModelVersion, Rule } from './types';
import { mockInvoices, mockThresholds, mockModelVersions, mockRules } from './mock-data';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.placeholder.com/v1';

async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
  return response.json();
}

// ──────────────────────────────────────────────
// Client APIs — NEVER return fraud-related data
// ──────────────────────────────────────────────

/** POST /api/invoices/submit — Client submits an invoice */
export async function submitInvoice(data: InvoiceSubmission): Promise<{ id: string; status: string }> {
  // Production: return apiRequest('/api/invoices/submit', { method: 'POST', body: JSON.stringify(data) });
  console.log('[API] POST /api/invoices/submit', data);
  return Promise.resolve({ id: `inv-${Date.now()}`, status: 'submitted' });
}

/** GET /api/invoices — Client views own invoices (sanitized, no fraud fields) */
export async function fetchClientInvoices(): Promise<Pick<Invoice, 'id' | 'invoice_number' | 'vendor_name' | 'invoice_amount' | 'invoice_date' | 'currency' | 'status' | 'submitted_at'>[]> {
  // Production: return apiRequest('/api/invoices');
  console.log('[API] GET /api/invoices');
  return Promise.resolve(
    mockInvoices.map(inv => ({
      id: inv.id,
      invoice_number: inv.invoice_number,
      vendor_name: inv.vendor_name,
      invoice_amount: inv.invoice_amount,
      invoice_date: inv.invoice_date,
      currency: inv.currency,
      status: inv.status,
      submitted_at: inv.submitted_at,
    }))
  );
}

// ──────────────────────────────────────────────
// Reviewer APIs — Full fraud analysis access
// ──────────────────────────────────────────────

/** GET /api/reviewer/cases — Reviewer fetches all cases with fraud data */
export async function fetchReviewerCases(): Promise<Invoice[]> {
  // Production: return apiRequest('/api/reviewer/cases');
  console.log('[API] GET /api/reviewer/cases');
  return Promise.resolve([...mockInvoices]);
}

/** GET /api/reviewer/cases/:id — Reviewer fetches single case */
export async function fetchReviewerCaseById(id: string): Promise<Invoice | undefined> {
  // Production: return apiRequest(`/api/reviewer/cases/${id}`);
  console.log(`[API] GET /api/reviewer/cases/${id}`);
  return Promise.resolve(mockInvoices.find(inv => inv.id === id));
}

/** POST /api/reviewer/cases/:id/action — Reviewer takes action on a case */
export async function submitReviewerAction(id: string, action: string, note?: string): Promise<void> {
  // Production: return apiRequest(`/api/reviewer/cases/${id}/action`, { method: 'POST', body: JSON.stringify({ action, note }) });
  console.log(`[API] POST /api/reviewer/cases/${id}/action`, { action, note });
  return Promise.resolve();
}

// ──────────────────────────────────────────────
// Admin APIs
// ──────────────────────────────────────────────

export async function fetchThresholds(): Promise<ThresholdConfig[]> {
  return Promise.resolve([...mockThresholds]);
}

export async function updateThreshold(id: string, value: number): Promise<void> {
  console.log(`[API] Update threshold ${id}: ${value}`);
  return Promise.resolve();
}

export async function fetchModelVersions(): Promise<ModelVersion[]> {
  return Promise.resolve([...mockModelVersions]);
}

export async function fetchRules(): Promise<Rule[]> {
  return Promise.resolve([...mockRules]);
}

export async function toggleRule(id: string, enabled: boolean): Promise<void> {
  console.log(`[API] Toggle rule ${id}: ${enabled}`);
  return Promise.resolve();
}
