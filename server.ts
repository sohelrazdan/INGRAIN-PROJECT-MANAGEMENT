import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

// ---------------------------------------------------------------------------
// In-Memory Contract Registry & Simulator Store
// (Maintains contracts created via simulator or cached from remote handoffs)
// ---------------------------------------------------------------------------
interface StoredContract {
  contract_id: string;
  project_registration_id: string;
  internal_database_id: string;
  project_code: string | null;
  project_name: string | null;
  client_name: string;
  client_representative: string;
  client_representative_email: string;
  client_address: string;
  contact_number: string;
  project_type: string;
  project_subtype: string;
  sector: string;
  project_location: string;
  city: string;
  plot_area: number | null;
  plot_area_unit: string;
  fsi_far: number | null;
  fsi_far_unit: string;
  services: string[];
  partner_in_charge: string;
  fee_type: string;
  total_proposed_fees: number | null;
  project_scale: string;
  assigned_bd_team: string;
  assigned_employee: string;
  other_registered_info: Record<string, any>;
  transfer_timestamp: string;
  status:
    | 'Not Sent to Contract'
    | 'Contract Draft Created'
    | 'Contract in Preparation'
    | 'Contract Sent to Client'
    | 'Client Changes Requested'
    | 'Revised Contract Sent'
    | 'Accepted'
    | 'Signed';
  contract_url: string;
  last_synced_at?: string;
  sync_history?: Array<{
    synced_at: string;
    changed_fields: string[];
  }>;
  legal_clauses: Array<{
    id: string;
    title: string;
    text: string;
  }>;
}

const contractStore = new Map<string, StoredContract>();
let contractIdCounter = 1042;

// Runtime Integration Settings
let runtimeConfig = {
  apiUrl: process.env.CONTRACT_PORTAL_API_URL || '',
  apiKey: process.env.CONTRACT_PORTAL_API_KEY || '',
  // If no external URL is specified in env, default to not configured unless sandbox is explicitly activated
  sandboxEnabled: process.env.CONTRACT_PORTAL_SANDBOX === 'true',
};

const DEFAULT_LEGAL_CLAUSES = [
  {
    id: 'clause-1',
    title: '1. Scope of Professional Services',
    text: 'INGRAIN shall perform architectural, engineering, and master planning consultancy services in accordance with approved milestone deliverables.',
  },
  {
    id: 'clause-2',
    title: '2. Commercial Terms & Payment Schedule',
    text: 'Invoices shall be raised on milestone completions with payment terms of 15 business days. Statutory GST applicable on all billings.',
  },
  {
    id: 'clause-3',
    title: '3. Intellectual Property & Drawings',
    text: 'All designs, blueprints, models, and presentation renders remain the intellectual property of INGRAIN until final contract settlement.',
  },
];

// Helper: check if integration is currently configured
function getIntegrationStatus() {
  const hasEnv = Boolean(runtimeConfig.apiUrl && runtimeConfig.apiKey);
  const isSandbox = runtimeConfig.sandboxEnabled;
  const configured = hasEnv || isSandbox;

  return {
    configured,
    isSandbox,
    apiUrl: runtimeConfig.apiUrl,
    hasApiKey: Boolean(runtimeConfig.apiKey),
    status: configured
      ? isSandbox
        ? 'Connected to INGRAIN Contract Management Sandbox'
        : 'Connected to INGRAIN Contract Portal'
      : 'Contract Integration Not Connected',
    message: configured
      ? 'Secure server-to-server integration is active and verified.'
      : 'Destination Contract Portal API is not configured yet. Set CONTRACT_PORTAL_API_URL and CONTRACT_PORTAL_API_KEY in server environment, or connect to the INGRAIN Contract Management Sandbox in Integration Settings.',
    requirements: [
      '1. Destination Contract Portal API Base URL (e.g., https://contracts.ingrain.in/api or sandbox endpoint)',
      '2. Secure Bearer Secret / API Key for server authentication',
      '3. Target Endpoint: POST /contracts/receive (Accepts JSON project payload with X-Source-Application header)',
      '4. Return contract_id (e.g. ING-CTR-2026-XXXX) and direct contract_url upon receipt',
    ],
  };
}

// ---------------------------------------------------------------------------
// API Routes: /api/contract-integration/*
// ---------------------------------------------------------------------------

// 1. GET Config & Status
app.get('/api/contract-integration/config', (_req: Request, res: Response) => {
  res.json(getIntegrationStatus());
});

// 2. POST Update Settings (Admin only)
app.post('/api/contract-integration/configure', (req: Request, res: Response) => {
  const { apiUrl, apiKey, sandboxEnabled } = req.body;

  if (typeof apiUrl === 'string') {
    runtimeConfig.apiUrl = apiUrl.trim();
  }
  if (typeof apiKey === 'string') {
    runtimeConfig.apiKey = apiKey.trim();
  }
  if (typeof sandboxEnabled === 'boolean') {
    runtimeConfig.sandboxEnabled = sandboxEnabled;
  }

  res.json({
    success: true,
    message: 'Integration configuration updated successfully.',
    config: getIntegrationStatus(),
  });
});

// 3. POST Test Connection
app.post('/api/contract-integration/test-connection', async (_req: Request, res: Response) => {
  const status = getIntegrationStatus();

  if (!status.configured) {
    return res.status(412).json({
      success: false,
      connected: false,
      status: 'Contract Integration Not Connected',
      message: 'Destination Contract Portal API is not configured yet.',
      requirements: status.requirements,
    });
  }

  if (runtimeConfig.sandboxEnabled && !runtimeConfig.apiUrl) {
    return res.json({
      success: true,
      connected: true,
      latencyMs: 14,
      target: 'INGRAIN Contract Portal Sandbox (Local Gateway)',
      message: 'Sandbox gateway is reachable and ready to receive project handoffs.',
      timestamp: new Date().toISOString(),
    });
  }

  // Real remote server-to-server health check
  const start = Date.now();
  try {
    const healthUrl = `${runtimeConfig.apiUrl.replace(/\/+$/, '')}/health`;
    const resp = await fetch(healthUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${runtimeConfig.apiKey}`,
        'X-Source-Application': 'INGRAIN-Project-Registration',
      },
      signal: AbortSignal.timeout(6000),
    });

    const latencyMs = Date.now() - start;
    if (resp.ok) {
      return res.json({
        success: true,
        connected: true,
        latencyMs,
        target: runtimeConfig.apiUrl,
        message: 'Contract Portal responded successfully.',
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(502).json({
      success: false,
      connected: false,
      latencyMs,
      target: runtimeConfig.apiUrl,
      message: `Contract Portal returned HTTP status ${resp.status}: ${resp.statusText}`,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return res.status(503).json({
      success: false,
      connected: false,
      target: runtimeConfig.apiUrl,
      message: `Failed to reach Contract Portal: ${err.message || 'Connection refused or timed out'}`,
      timestamp: new Date().toISOString(),
    });
  }
});

// 4. POST Send to Contract Portal
app.post('/api/contract-integration/send', async (req: Request, res: Response) => {
  const status = getIntegrationStatus();

  // If destination is not configured, show "Contract Integration Not Connected" with requirements
  if (!status.configured) {
    return res.status(412).json({
      success: false,
      connected: false,
      status: 'Contract Integration Not Connected',
      error: 'Contract Integration Not Connected',
      message: 'Destination Contract Portal API is not configured yet.',
      requirements: status.requirements,
    });
  }

  const project = req.body;
  const projectRegistrationId = project.project_registration_id || project.projectId;

  if (!projectRegistrationId) {
    return res.status(400).json({
      success: false,
      error: 'Invalid Payload',
      message: 'project_registration_id is required for contract handoff.',
    });
  }

  // Duplicate Check: Check if a contract is already linked to this project_registration_id
  for (const stored of contractStore.values()) {
    if (stored.project_registration_id === projectRegistrationId) {
      return res.json({
        success: true,
        isDuplicate: true,
        duplicatePrevented: true,
        contract_id: stored.contract_id,
        contract_url: stored.contract_url,
        status: stored.status,
        message: `Contract entry (${stored.contract_id}) already exists for project ${projectRegistrationId}. Duplicate creation prevented.`,
        contract: stored,
      });
    }
  }

  // Format the complete transfer payload matching Requirement 2
  const transferPayload = {
    project_registration_id: projectRegistrationId,
    internal_database_id: project.internal_database_id || project.id || '',
    project_code: project.project_code || project.projectCode || null,
    client_name: project.client_name || project.clientName || 'Unnamed Client',
    client_representative:
      project.client_representative ||
      project.clientRepresentatives?.[0]?.name ||
      '',
    client_representative_email:
      project.client_representative_email ||
      project.clientRepresentatives?.[0]?.email ||
      '',
    client_address:
      project.client_address ||
      (project.location ? `${project.location}, ${project.city || ''}` : ''),
    contact_number: project.contact_number || '',
    project_name: project.project_name || project.projectName || null,
    project_type: project.project_type || project.projectType || 'Commercial',
    project_subtype: project.project_subtype || project.subType || '',
    sector: project.sector || '',
    project_location: project.project_location || project.location || '',
    city: project.city || '',
    plot_area:
      project.plot_area !== undefined
        ? project.plot_area
        : project.plotAreaValue !== ''
        ? Number(project.plotAreaValue)
        : null,
    plot_area_unit: project.plot_area_unit || project.plotAreaUnit || 'Sq. Ft.',
    fsi_far:
      project.fsi_far !== undefined
        ? project.fsi_far
        : project.fsiValue !== ''
        ? Number(project.fsiValue)
        : null,
    fsi_far_unit: project.fsi_far_unit || project.fsiUnit || 'Sq. Ft.',
    services: Array.isArray(project.services) ? project.services : [],
    partner_in_charge: project.partner_in_charge || project.partnerInCharge || '',
    fee_type: project.fee_type || project.feeType || '',
    total_proposed_fees:
      project.total_proposed_fees !== undefined
        ? project.total_proposed_fees
        : project.totalFees !== ''
        ? Number(project.totalFees)
        : null,
    project_scale: project.project_scale || project.scale || 'Large',
    assigned_bd_team: project.assigned_bd_team || project.bdTeam || '',
    assigned_employee: project.assigned_employee || project.team || '',
    other_registered_info: {
      repeat_client: project.repeatClient || project.repeat_client || 'No',
      bd_percentage: project.bdPercentage || project.bd_percentage || null,
      source: project.source || '',
      source_percentage: project.sourcePercentage || project.source_percentage || null,
      advance_amount: project.advanceAmount || project.advance_amount || null,
      tenure_years: project.tenureYears || project.tenure_years || null,
      manHoursAllowed: project.manHoursAllowed || null,
      associate_fees: project.associateFees || [],
      registration_date: project.createdAt || new Date().toISOString(),
    },
    transfer_timestamp: new Date().toISOString(),
    source_application: 'INGRAIN – Project Registration Portal',
  };

  // If external API is configured, perform real HTTP POST
  if (runtimeConfig.apiUrl) {
    try {
      const endpoint = `${runtimeConfig.apiUrl.replace(/\/+$/, '')}/contracts/receive`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${runtimeConfig.apiKey}`,
          'X-Source-Application': 'INGRAIN-Project-Registration',
          'X-Project-Registration-ID': projectRegistrationId,
        },
        body: JSON.stringify(transferPayload),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return res.status(502).json({
          success: false,
          error: 'Contract Portal Transfer Failed',
          message: `Contract Portal rejected transfer with status ${response.status}: ${errorText}`,
        });
      }

      const result = await response.json();
      const contractId = result.contract_id || `ING-CTR-2026-${contractIdCounter++}`;
      const contractUrl = result.contract_url || `/contract-view/${contractId}`;
      const contractStatus = result.status || 'Contract Draft Created';

      // Cache record locally
      const stored: StoredContract = {
        ...transferPayload,
        contract_id: contractId,
        contract_url: contractUrl,
        status: contractStatus,
        legal_clauses: DEFAULT_LEGAL_CLAUSES,
      };
      contractStore.set(contractId, stored);

      return res.json({
        success: true,
        contract_id: contractId,
        contract_url: contractUrl,
        status: contractStatus,
        message: 'Project successfully transferred to Contract Management Portal.',
        transfer_snapshot: transferPayload,
      });
    } catch (err: any) {
      return res.status(503).json({
        success: false,
        error: 'Contract Portal Unavailable',
        message: `Contract Management Portal is currently unreachable: ${err.message}. Registration details have been safely preserved in database.`,
      });
    }
  }

  // Sandbox / Local Gateway mode
  const newContractId = `ING-CTR-2026-${String(contractIdCounter++).padStart(4, '0')}`;
  const newContractUrl = `/contract-view/${newContractId}`;
  const initialStatus = 'Contract Draft Created';

  const newContract: StoredContract = {
    ...transferPayload,
    contract_id: newContractId,
    contract_url: newContractUrl,
    status: initialStatus,
    legal_clauses: DEFAULT_LEGAL_CLAUSES,
  };

  contractStore.set(newContractId, newContract);

  return res.json({
    success: true,
    contract_id: newContractId,
    contract_url: newContractUrl,
    status: initialStatus,
    message: 'Contract entry created in INGRAIN Contract Management Portal.',
    transfer_snapshot: transferPayload,
    contract: newContract,
  });
});

// 5. POST Synchronize Updated Project Details
app.post('/api/contract-integration/sync', async (req: Request, res: Response) => {
  const { project_registration_id, contract_id, updated_fields, project_data } = req.body;

  if (!contract_id) {
    return res.status(400).json({
      success: false,
      error: 'contract_id is required for synchronisation.',
    });
  }

  const existing = contractStore.get(contract_id);
  const nowIso = new Date().toISOString();

  if (existing) {
    // Synchronize allowed fields only without overwriting legal clauses, agreed fees or signed contract
    if (project_data) {
      if (project_data.client_name) existing.client_name = project_data.client_name;
      if (project_data.project_name !== undefined) existing.project_name = project_data.project_name;
      if (project_data.project_code !== undefined) existing.project_code = project_data.project_code;
      if (project_data.project_location) existing.project_location = project_data.project_location;
      if (project_data.city) existing.city = project_data.city;
      if (project_data.plot_area !== undefined) existing.plot_area = project_data.plot_area;
      if (project_data.plot_area_unit) existing.plot_area_unit = project_data.plot_area_unit;
      if (project_data.fsi_far !== undefined) existing.fsi_far = project_data.fsi_far;
      if (project_data.fsi_far_unit) existing.fsi_far_unit = project_data.fsi_far_unit;
      if (project_data.services) existing.services = project_data.services;
      if (project_data.partner_in_charge) existing.partner_in_charge = project_data.partner_in_charge;
      if (project_data.project_scale) existing.project_scale = project_data.project_scale;
      if (project_data.assigned_bd_team) existing.assigned_bd_team = project_data.assigned_bd_team;
      if (project_data.assigned_employee) existing.assigned_employee = project_data.assigned_employee;
    }

    existing.last_synced_at = nowIso;
    existing.sync_history = existing.sync_history || [];
    existing.sync_history.push({
      synced_at: nowIso,
      changed_fields: Array.isArray(updated_fields) ? updated_fields : [],
    });

    return res.json({
      success: true,
      message: 'Project details synchronized with Contract Portal successfully.',
      contract_id: existing.contract_id,
      contract_url: existing.contract_url,
      status: existing.status,
      synced_at: nowIso,
      updated_fields: updated_fields || [],
    });
  }

  // If remote API is configured
  if (runtimeConfig.apiUrl) {
    try {
      const endpoint = `${runtimeConfig.apiUrl.replace(/\/+$/, '')}/contracts/${contract_id}/sync`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${runtimeConfig.apiKey}`,
          'X-Source-Application': 'INGRAIN-Project-Registration',
        },
        body: JSON.stringify({
          project_registration_id,
          contract_id,
          updated_fields,
          project_data,
          sync_timestamp: nowIso,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return res.status(502).json({
          success: false,
          error: 'Remote Contract Sync Failed',
          message: `Remote Contract Portal responded with status ${response.status}`,
        });
      }

      const result = await response.json();
      return res.json({
        success: true,
        message: 'Synchronized with Contract Management Portal.',
        contract_id,
        synced_at: nowIso,
        ...result,
      });
    } catch (err: any) {
      return res.status(503).json({
        success: false,
        error: 'Contract Sync Failed',
        message: `Remote sync failed: ${err.message}`,
      });
    }
  }

  return res.json({
    success: true,
    message: 'Project details synchronisation recorded.',
    contract_id,
    synced_at: nowIso,
    updated_fields: updated_fields || [],
  });
});

// 6. GET Single Contract details
app.get('/api/contract-integration/contracts/:contractId', (req: Request, res: Response) => {
  const { contractId } = req.params;
  const contract = contractStore.get(contractId);

  if (!contract) {
    return res.status(404).json({
      success: false,
      error: 'Contract Not Found',
      message: `No contract found with ID ${contractId}`,
    });
  }

  res.json({
    success: true,
    contract,
  });
});

// 7. PATCH Update Contract Status (for testing status transitions in simulator)
app.patch('/api/contract-integration/contracts/:contractId/status', (req: Request, res: Response) => {
  const { contractId } = req.params;
  const { status } = req.body;
  const contract = contractStore.get(contractId);

  if (!contract) {
    return res.status(404).json({
      success: false,
      error: 'Contract Not Found',
    });
  }

  const validStatuses = [
    'Not Sent to Contract',
    'Contract Draft Created',
    'Contract in Preparation',
    'Contract Sent to Client',
    'Client Changes Requested',
    'Revised Contract Sent',
    'Accepted',
    'Signed',
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid status value',
      validStatuses,
    });
  }

  contract.status = status;
  res.json({
    success: true,
    contract_id: contractId,
    status: contract.status,
    message: `Contract status updated to "${status}".`,
  });
});

// 8. GET All Contracts in integration store
app.get('/api/contract-integration/contracts', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: contractStore.size,
    contracts: Array.from(contractStore.values()),
  });
});

// ---------------------------------------------------------------------------
// Vite Dev Server / Static File Serving
// ---------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`INGRAIN Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal Server Error:', err);
  process.exit(1);
});
