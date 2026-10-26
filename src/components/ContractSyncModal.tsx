import React, { useState } from 'react';
import {
  X,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
} from 'lucide-react';
import { ProjectRecord } from '../types.ts';
import {
  computeProjectDiff,
  syncProjectToContractPortal,
  FieldDiff,
} from '../services/contractIntegrationService.ts';

interface ContractSyncModalProps {
  isOpen: boolean;
  project: ProjectRecord;
  onClose: () => void;
  onSyncSuccess: (updatedProject: ProjectRecord) => void;
}

export const ContractSyncModal: React.FC<ContractSyncModalProps> = ({
  isOpen,
  project,
  onClose,
  onSyncSuccess,
}) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  if (!isOpen) return null;

  const diffs: FieldDiff[] = computeProjectDiff(project.contractSnapshot, project);
  const hasChanges = diffs.length > 0;

  const handleConfirmSync = async () => {
    if (!project.contractId) {
      setSyncError('No linked Contract ID found for this project.');
      return;
    }

    setIsSyncing(true);
    setSyncError(null);

    try {
      const changedFieldNames = diffs.map((d) => d.fieldLabel);
      const res = await syncProjectToContractPortal(
        project.projectId,
        project.contractId,
        changedFieldNames,
        project
      );

      if (!res.success) {
        throw new Error(res.error || res.message || 'Failed to sync with Contract Portal.');
      }

      const nowIso = res.synced_at || new Date().toISOString();
      const updatedRecord: ProjectRecord = {
        ...project,
        contractLastSyncedAt: nowIso,
        contractSyncHistory: [
          ...(project.contractSyncHistory || []),
          {
            id: `sync-${Date.now()}`,
            syncedAt: nowIso,
            syncedBy: 'BD Team Member',
            updatedFields: changedFieldNames,
            statusSnapshot: res.status || project.contractStatus || 'Contract Draft Created',
          },
        ],
        contractSnapshot: {
          clientName: project.clientName,
          projectCode: project.projectCode,
          projectName: project.projectName,
          projectType: project.projectType,
          subType: project.subType,
          sector: project.sector,
          location: project.location,
          city: project.city,
          scale: project.scale,
          plotAreaValue: project.plotAreaValue,
          fsiValue: project.fsiValue,
          partnerInCharge: project.partnerInCharge,
          feeType: project.feeType,
          totalFees: project.totalFees,
          bdTeam: project.bdTeam,
          team: project.team,
        },
      };

      onSyncSuccess(updatedRecord);
      onClose();
    } catch (err: any) {
      setSyncError(err.message || 'Sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-200 my-auto text-left">
        {/* Header */}
        <div className="p-5 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF7900] flex items-center justify-center text-white font-bold">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#FF7900] font-semibold">
                Contract Data Synchronisation
              </span>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Sync Updated Project Details to Contract</span>
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs text-[#34383B]">
          {/* Target Contract Indicator */}
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-gray-500 block text-[11px]">Destination Contract Entry</span>
              <span className="font-mono font-bold text-sm text-[#FF7900]">
                {project.contractId || 'Linked Contract'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-gray-500 block text-[11px]">Current Status</span>
              <span className="font-semibold text-gray-800">
                {project.contractStatus || 'Contract Draft Created'}
              </span>
            </div>
          </div>

          {/* Legal Protection Safeguard Notice */}
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-emerald-900">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-xs">Legal Protection Enforced</p>
              <p className="text-[11px] text-emerald-800">
                Syncing updates basic project parameters only. It will{' '}
                <strong>never overwrite</strong> agreed legal clauses, previously sent proposals, approved
                deliverables, or signed contract terms in the Contract Management Portal.
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {syncError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs">
              {syncError}
            </div>
          )}

          {/* Field Comparison Diff Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-700 uppercase tracking-wider text-[11px]">
                Field Comparison (Detected Changes)
              </span>
              <span className="text-gray-500 text-[11px]">
                {diffs.length} {diffs.length === 1 ? 'change' : 'changes'} detected
              </span>
            </div>

            {hasChanges ? (
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#34383B] text-white">
                    <tr>
                      <th className="p-2.5 font-semibold">Field Name</th>
                      <th className="p-2.5 font-semibold">Current in Contract</th>
                      <th className="p-2.5 font-semibold">New in Registration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {diffs.map((diff, idx) => (
                      <tr key={idx} className="hover:bg-orange-50/30">
                        <td className="p-2.5 font-bold text-gray-800">{diff.fieldLabel}</td>
                        <td className="p-2.5 text-gray-500 font-mono line-through bg-red-50/40">
                          {diff.oldValue}
                        </td>
                        <td className="p-2.5 font-semibold text-[#FF7900] bg-green-50/40">
                          {diff.newValue}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300 text-gray-500">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600 mb-2" />
                <p className="font-semibold text-xs text-gray-700">Contract is already up to date</p>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  No differences were detected between the current registration data and the contract record.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isSyncing}
            onClick={handleConfirmSync}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-bold text-xs shadow-sm transition-all ${
              isSyncing
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-[#FF7900] hover:bg-[#E06A00] cursor-pointer'
            }`}
          >
            {isSyncing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Syncing to Contract...</span>
              </>
            ) : (
              <>
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Confirm & Sync to Contract</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
