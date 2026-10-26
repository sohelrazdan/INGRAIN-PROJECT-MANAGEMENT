import {
  ContractIntegrationConfig,
  ContractStatus,
  ProjectRecord,
  ProjectRegistrationFormData,
} from '../types.ts';

export interface SendToContractResult {
  success: boolean;
  contract_id?: string;
  contract_url?: string;
  status?: ContractStatus;
  message: string;
  isDuplicate?: boolean;
  duplicatePrevented?: boolean;
  connected?: boolean;
  error?: string;
  requirements?: string[];
  transfer_snapshot?: Record<string, any>;
}

export interface SyncContractResult {
  success: boolean;
  message: string;
  contract_id?: string;
  contract_url?: string;
  status?: ContractStatus;
  synced_at?: string;
  updated_fields?: string[];
  error?: string;
}

export interface FieldDiff {
  fieldName: string;
  fieldLabel: string;
  oldValue: string;
  newValue: string;
  hasChanged: boolean;
}

/**
 * Fetch current integration status and configuration from backend
 */
export async function fetchIntegrationConfig(): Promise<ContractIntegrationConfig> {
  try {
    const res = await fetch('/api/contract-integration/config');
    if (!res.ok) {
      throw new Error(`Config API returned status ${res.status}`);
    }
    return await res.json();
  } catch (err: any) {
    return {
      configured: false,
      apiUrl: '',
      isSandbox: false,
      status: 'Contract Integration Not Connected',
      message: err.message || 'Failed to check Contract Portal connection.',
      requirements: [
        '1. Destination Contract Portal API Base URL',
        '2. Secure Bearer Secret / API Key for server authentication',
        '3. Target Endpoint: POST /contracts/receive',
        '4. Return contract_id (e.g. ING-CTR-2026-XXXX) and direct contract_url',
      ],
    };
  }
}

/**
 * Configure integration settings from the UI (Admin only)
 */
export async function updateIntegrationConfig(payload: {
  apiUrl?: string;
  apiKey?: string;
  sandboxEnabled?: boolean;
}): Promise<{ success: boolean; message: string; config: ContractIntegrationConfig }> {
  const res = await fetch('/api/contract-integration/configure', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to update integration configuration.');
  }
  return await res.json();
}

/**
 * Ping / test the connection to Contract Management Portal
 */
export async function testContractPortalConnection(): Promise<{
  success: boolean;
  connected: boolean;
  latencyMs?: number;
  message: string;
  target?: string;
  requirements?: string[];
}> {
  const res = await fetch('/api/contract-integration/test-connection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      success: false,
      connected: false,
      message: data.message || `Connection failed with status ${res.status}`,
      requirements: data.requirements,
    };
  }
  return data;
}

/**
 * Securely send registered project details to Contract Portal through backend API
 */
export async function sendProjectToContractPortal(
  project: (ProjectRegistrationFormData | ProjectRecord) & {
    projectId: string;
    id?: string;
  }
): Promise<SendToContractResult> {
  try {
    const res = await fetch('/api/contract-integration/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(project),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        connected: data.connected !== undefined ? data.connected : false,
        error: data.error || 'Contract Transfer Failed',
        message: data.message || `Server returned error (${res.status}).`,
        requirements: data.requirements,
      };
    }

    return data;
  } catch (err: any) {
    return {
      success: false,
      connected: false,
      error: 'Network / Server Error',
      message: err.message || 'Failed to communicate with integration backend service.',
    };
  }
}

/**
 * Sync updated project details to an existing contract record
 */
export async function syncProjectToContractPortal(
  projectRegistrationId: string,
  contractId: string,
  updatedFields: string[],
  projectData: Partial<ProjectRecord>
): Promise<SyncContractResult> {
  try {
    const res = await fetch('/api/contract-integration/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_registration_id: projectRegistrationId,
        contract_id: contractId,
        updated_fields: updatedFields,
        project_data: projectData,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        error: data.error || 'Sync Failed',
        message: data.message || `Server returned error (${res.status}).`,
      };
    }

    return data;
  } catch (err: any) {
    return {
      success: false,
      error: 'Network Error',
      message: err.message || 'Failed to synchronize with Contract Portal.',
    };
  }
}

/**
 * Fetch a contract record by its ID
 */
export async function fetchContractRecord(contractId: string): Promise<any> {
  const res = await fetch(`/api/contract-integration/contracts/${encodeURIComponent(contractId)}`);
  if (!res.ok) {
    throw new Error(`Failed to load contract ${contractId}`);
  }
  const data = await res.json();
  return data.contract;
}

/**
 * Update simulator contract status for testing
 */
export async function updateContractStatusInSimulator(
  contractId: string,
  status: ContractStatus
): Promise<any> {
  const res = await fetch(`/api/contract-integration/contracts/${encodeURIComponent(contractId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update status: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Helper to compute diff between previously transferred snapshot and current edited project
 */
export function computeProjectDiff(
  snapshot: Record<string, any> | undefined,
  current: Partial<ProjectRecord>
): FieldDiff[] {
  const fieldsToCheck: Array<{ key: keyof ProjectRecord | string; label: string }> = [
    { key: 'clientName', label: 'Client Name' },
    { key: 'projectCode', label: 'Project Code' },
    { key: 'projectName', label: 'Project Name' },
    { key: 'projectType', label: 'Project Type' },
    { key: 'subType', label: 'Sub Type' },
    { key: 'sector', label: 'Sector' },
    { key: 'location', label: 'Location' },
    { key: 'city', label: 'City' },
    { key: 'scale', label: 'Scale' },
    { key: 'plotAreaValue', label: 'Plot Area' },
    { key: 'fsiValue', label: 'FSI / FAR' },
    { key: 'partnerInCharge', label: 'Partner in Charge' },
    { key: 'feeType', label: 'Fee Type' },
    { key: 'totalFees', label: 'Total Proposed Fees' },
    { key: 'bdTeam', label: 'Assigned BD Team' },
    { key: 'team', label: 'Assigned Team' },
  ];

  const diffs: FieldDiff[] = [];
  const snap = snapshot || {};

  for (const { key, label } of fieldsToCheck) {
    // Map snapshot keys if snake_case
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    const oldValRaw = snap[key] !== undefined ? snap[key] : snap[snakeKey];
    const newValRaw = (current as any)[key];

    const formatVal = (v: any) => {
      if (v === undefined || v === null || v === '') return '—';
      if (typeof v === 'object') return JSON.stringify(v);
      return String(v).trim();
    };

    const oldStr = formatVal(oldValRaw);
    const newStr = formatVal(newValRaw);

    if (oldStr !== newStr) {
      diffs.push({
        fieldName: String(key),
        fieldLabel: label,
        oldValue: oldStr,
        newValue: newStr,
        hasChanged: true,
      });
    }
  }

  return diffs;
}

/**
 * Return badge style classes for contract statuses
 */
export function getContractStatusBadge(status?: ContractStatus) {
  switch (status) {
    case 'Signed':
      return {
        bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        dot: 'bg-emerald-500',
        label: 'Signed',
      };
    case 'Accepted':
      return {
        bg: 'bg-teal-100 text-teal-800 border-teal-300',
        dot: 'bg-teal-500',
        label: 'Accepted',
      };
    case 'Revised Contract Sent':
      return {
        bg: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        dot: 'bg-indigo-500',
        label: 'Revised Contract Sent',
      };
    case 'Client Changes Requested':
      return {
        bg: 'bg-rose-100 text-rose-800 border-rose-300',
        dot: 'bg-rose-500',
        label: 'Client Changes Requested',
      };
    case 'Contract Sent to Client':
      return {
        bg: 'bg-purple-100 text-purple-800 border-purple-300',
        dot: 'bg-purple-500',
        label: 'Contract Sent to Client',
      };
    case 'Contract in Preparation':
      return {
        bg: 'bg-blue-100 text-blue-800 border-blue-300',
        dot: 'bg-blue-500',
        label: 'Contract in Preparation',
      };
    case 'Contract Draft Created':
      return {
        bg: 'bg-amber-100 text-amber-800 border-amber-300',
        dot: 'bg-amber-500',
        label: 'Contract Draft Created',
      };
    case 'Not Sent to Contract':
    default:
      return {
        bg: 'bg-gray-100 text-gray-700 border-gray-300',
        dot: 'bg-gray-400',
        label: 'Not Sent to Contract',
      };
  }
}
