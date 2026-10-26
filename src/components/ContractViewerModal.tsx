import React, { useState, useEffect } from 'react';
import {
  X,
  FileCheck2,
  ExternalLink,
  Building2,
  Calendar,
  Clock,
  Shield,
  Layers,
  MapPin,
  IndianRupee,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { ContractStatus } from '../types.ts';
import { formatINR, formatDateTime } from '../utils/formatters.ts';
import {
  fetchContractRecord,
  updateContractStatusInSimulator,
  getContractStatusBadge,
} from '../services/contractIntegrationService.ts';

interface ContractViewerModalProps {
  contractId: string;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated?: (contractId: string, newStatus: ContractStatus) => void;
}

const ALL_STATUSES: ContractStatus[] = [
  'Not Sent to Contract',
  'Contract Draft Created',
  'Contract in Preparation',
  'Contract Sent to Client',
  'Client Changes Requested',
  'Revised Contract Sent',
  'Accepted',
  'Signed',
];

export const ContractViewerModal: React.FC<ContractViewerModalProps> = ({
  contractId,
  isOpen,
  onClose,
  onStatusUpdated,
}) => {
  const [contract, setContract] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const loadContract = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchContractRecord(contractId);
      setContract(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load contract details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && contractId) {
      loadContract();
    }
  }, [isOpen, contractId]);

  if (!isOpen) return null;

  const handleStatusChange = async (newStatus: ContractStatus) => {
    setIsUpdatingStatus(true);
    try {
      await updateContractStatusInSimulator(contractId, newStatus);
      setContract((prev: any) => (prev ? { ...prev, status: newStatus } : prev));
      if (onStatusUpdated) {
        onStatusUpdated(contractId, newStatus);
      }
    } catch (err: any) {
      alert(`Could not update status: ${err.message}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const badge = contract ? getContractStatusBadge(contract.status) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 my-auto text-left">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm font-black">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                  INGRAIN Contract & Proposal Management System
                </span>
                <span className="text-gray-400">•</span>
                <span className="text-[11px] text-gray-300">Linked Contract Record</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold font-mono text-white flex items-center gap-2">
                <span>{contractId}</span>
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-[#34383B]">
          {isLoading ? (
            <div className="py-16 text-center text-gray-500">
              <RefreshCw className="w-8 h-8 mx-auto animate-spin text-[#FF7900] mb-3" />
              <p className="font-semibold text-sm">Loading Contract Record...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Error Loading Contract</p>
                <p className="text-xs mt-1">{error}</p>
                <button
                  type="button"
                  onClick={loadContract}
                  className="mt-3 px-3 py-1 bg-red-600 text-white rounded text-xs font-semibold hover:bg-red-700"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : contract ? (
            <>
              {/* Contract Status Banner & Workflow Simulator */}
              <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-gray-50 to-orange-50/50 border border-gray-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
                    Current Contract Status
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                        badge?.bg || 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${badge?.dot || 'bg-gray-400'}`} />
                      {contract.status}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500 font-mono">
                      Ref: {contract.project_registration_id}
                    </span>
                  </div>
                </div>

                {/* Simulator State Controller */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                  <span className="text-xs font-semibold text-gray-600">Simulate Status Transition:</span>
                  <select
                    disabled={isUpdatingStatus}
                    value={contract.status}
                    onChange={(e) => handleStatusChange(e.target.value as ContractStatus)}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold bg-white text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] cursor-pointer"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Identification Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F5F5F4] border border-gray-200 text-xs">
                <div>
                  <span className="text-gray-500 font-medium block">Project Registration ID</span>
                  <span className="font-mono font-bold text-[#FF7900] text-sm block">
                    {contract.project_registration_id}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 font-medium block">Project Code</span>
                  <span className="font-mono font-bold text-gray-800 text-sm block">
                    {contract.project_code || 'Not Assigned'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 font-medium block">Project Name</span>
                  <span className="font-semibold text-gray-800 text-sm block truncate" title={contract.project_name}>
                    {contract.project_name || 'Not Assigned'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 font-medium block">Transferred At</span>
                  <span className="text-gray-600 block">
                    {contract.transfer_timestamp ? formatDateTime(contract.transfer_timestamp) : '—'}
                  </span>
                </div>
              </div>

              {/* Transferred Client & Project Details */}
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-[#34383B] flex items-center gap-2 pb-2 border-b border-gray-200">
                  <Building2 className="w-4 h-4 text-[#FF7900]" />
                  <span>Transferred Registration Parameters</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Client Name</span>
                    <span className="font-bold text-[#34383B] text-sm block mt-0.5">
                      {contract.client_name}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Client Representative</span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      {contract.client_representative || 'Not Specified'}
                    </span>
                    <span className="text-gray-500 font-mono text-[11px] block truncate">
                      {contract.client_representative_email || ''}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Location / City</span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      {contract.project_location ? `${contract.project_location}, ` : ''}
                      {contract.city || 'India'}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Type / Subtype / Sector</span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      {contract.project_type} • {contract.project_subtype || 'Standard'} • {contract.sector || 'General'}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Plot Area & FSI</span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      {contract.plot_area ? `${contract.plot_area} ${contract.plot_area_unit}` : 'Plot: N/A'}
                      {' • '}
                      {contract.fsi_far ? `FSI: ${contract.fsi_far}` : 'FSI: N/A'}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Partner In Charge</span>
                    <span className="font-bold text-[#FF7900] block mt-0.5">
                      {contract.partner_in_charge || 'Unassigned'}
                    </span>
                  </div>

                  <div className="p-3 bg-orange-50/70 rounded-lg border border-orange-200">
                    <span className="text-gray-500 font-medium block">Total Proposed Fees</span>
                    <span className="font-mono font-bold text-[#FF7900] text-sm block mt-0.5">
                      {contract.total_proposed_fees !== null ? formatINR(contract.total_proposed_fees) : 'Not Specified'}
                    </span>
                    <span className="text-[11px] text-gray-500 font-medium">Fee Type: {contract.fee_type || 'Standard'}</span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">BD Team & Assigned Team</span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      BD Team {contract.assigned_bd_team || '—'} • {contract.assigned_employee || 'Unassigned'}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-gray-500 font-medium block">Project Scale</span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      {contract.project_scale || 'Large'}
                    </span>
                  </div>
                </div>

                {/* Contracted Services */}
                <div className="space-y-1.5 pt-2">
                  <span className="text-xs font-semibold text-gray-600 block">Services Contracted</span>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(contract.services) && contract.services.length > 0 ? (
                      contract.services.map((svc: string, i: number) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-md bg-orange-100 text-[#FF7900] font-semibold text-xs"
                        >
                          {svc}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400 text-xs italic">No specific services contracted</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Standard Legal Clauses & Proposal Terms (Protected against overwrite) */}
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Contract Clauses & Scope Agreement (Protected from Overwrite)</span>
                  </h4>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                    Legal Protection Active
                  </span>
                </div>
                <div className="space-y-2 text-xs text-gray-600">
                  {contract.legal_clauses?.map((c: any) => (
                    <div key={c.id} className="p-2.5 bg-white rounded border border-gray-200">
                      <span className="font-bold text-[#34383B] block mb-0.5">{c.title}</span>
                      <p>{c.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sync History if any */}
              {contract.sync_history && contract.sync_history.length > 0 && (
                <div className="pt-2 border-t border-gray-200">
                  <span className="text-xs font-semibold text-gray-600 block mb-2">
                    Synchronization Audit History
                  </span>
                  <div className="space-y-1.5 text-xs text-gray-600">
                    {contract.sync_history.map((h: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-2 rounded bg-gray-50 border border-gray-200 flex items-center justify-between"
                      >
                        <span className="font-mono text-[11px] text-gray-500">
                          {formatDateTime(h.synced_at)}
                        </span>
                        <span className="font-medium text-gray-700">
                          Updated fields: {h.changed_fields?.join(', ') || 'General project details'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex items-center justify-between shrink-0">
          <div className="text-xs text-gray-400">
            INGRAIN Contract & Proposal Management Integration • Server-to-Server Gateway
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
