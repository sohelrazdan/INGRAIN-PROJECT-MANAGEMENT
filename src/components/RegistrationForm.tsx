import React, { useState } from 'react';
import {
  ProjectRegistrationFormData,
  ProjectRecord,
  ClientRepresentative,
  PlotAreaUnit,
  BdTeamOption,
  FeeTypeOption,
  FsiUnit,
  StatusOption,
  FreePitchingOption,
  PartnerInChargeOption,
} from '../types.ts';
import {
  PROJECT_TYPES,
  SUB_TYPES,
  SECTORS,
  SERVICES,
  SCALE_OPTIONS,
  PLOT_AREA_UNITS,
  SOURCE_PERCENTAGES,
  BD_TEAMS,
  FEE_TYPES,
  TEAMS,
  FSI_UNITS,
  STATUS_OPTIONS,
  FREE_PITCHING_OPTIONS,
  PARTNER_IN_CHARGE_OPTIONS,
} from '../constants.ts';
import { SearchableSelect } from './SearchableSelect.tsx';
import { formatINR, formatIndianNumber } from '../utils/formatters.ts';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Copy,
  Check,
  Send,
  Building2,
  AlertCircle,
  RotateCcw,
  Save,
  FileCheck2,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
  Settings,
} from 'lucide-react';
import {
  sendProjectToContractPortal,
  getContractStatusBadge,
} from '../services/contractIntegrationService.ts';
import { ContractStatus } from '../types.ts';

interface RegistrationFormProps {
  salesCategoryOptions: string[];
  existingProjects?: ProjectRecord[];
  onSubmit: (
    formData: ProjectRegistrationFormData,
    actionType: 'save' | 'send_to_contract'
  ) => Promise<{ projectId: string; id: string; projectRecord?: ProjectRecord }>;
  onOpenContract?: (contractId: string) => void;
  onOpenIntegrationSettings?: () => void;
  onUpdateProject?: (project: ProjectRecord) => Promise<void>;
}

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  salesCategoryOptions,
  existingProjects = [],
  onSubmit,
  onOpenContract,
  onOpenIntegrationSettings,
  onUpdateProject,
}) => {
  // Form State
  const [clientName, setClientName] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [projectName, setProjectName] = useState('');
  const [clientRepresentatives, setClientRepresentatives] = useState<ClientRepresentative[]>([
    { id: 'rep-1', name: '', email: '' },
  ]);
  const [repeatClient, setRepeatClient] = useState<'Yes' | 'No' | ''>('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [projectType, setProjectType] = useState('');
  const [subType, setSubType] = useState('');
  const [sector, setSector] = useState('');
  const [services, setServices] = useState<string[]>(['']);
  const [scale, setScale] = useState<string>('Large');
  const [plotAreaValue, setPlotAreaValue] = useState<number | ''>('');
  const [plotAreaUnit, setPlotAreaUnit] = useState<PlotAreaUnit>('Sq. Ft.');
  const [source, setSource] = useState('');
  const [sourcePercentage, setSourcePercentage] = useState<number | ''>('');
  const [bdTeam, setBdTeam] = useState<BdTeamOption | ''>('');
  const [bdPercentage, setBdPercentage] = useState<number | ''>('');
  const [salesCategory, setSalesCategory] = useState('');
  const [feeType, setFeeType] = useState<FeeTypeOption | ''>('');
  const [tenureYears, setTenureYears] = useState<number | ''>('');
  const [manHoursAllowed, setManHoursAllowed] = useState<number | ''>('');
  const [totalFees, setTotalFees] = useState<number | ''>('');
  const [team, setTeam] = useState('');
  const [fsiValue, setFsiValue] = useState<number | ''>('');
  const [fsiUnit, setFsiUnit] = useState<FsiUnit>('Sq. Ft.');
  const [status, setStatus] = useState<StatusOption | ''>('');
  const [freePitching, setFreePitching] = useState<FreePitchingOption | ''>('');
  const [partnerInCharge, setPartnerInCharge] = useState<PartnerInChargeOption | ''>('');
  const [advanceAmount, setAdvanceAmount] = useState<number | ''>('');

  // UI / Status states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingToContract, setIsSendingToContract] = useState(false);
  const [activeAction, setActiveAction] = useState<'save' | 'send_to_contract' | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [transferError, setTransferError] = useState<{
    status?: string;
    message: string;
    requirements?: string[];
  } | null>(null);
  const [submittedProject, setSubmittedProject] = useState<{
    id: string;
    internalId?: string;
    clientName: string;
    projectCode?: string;
    projectName?: string;
    projectType: string;
    actionType: 'save' | 'send_to_contract';
    contractStatus?: ContractStatus;
    contractId?: string;
    contractUrl?: string;
    isDuplicate?: boolean;
    rawPayload?: ProjectRegistrationFormData;
  } | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // -------------------------------------------------------------
  // Repeatable Client Representatives Handlers (FIELD 2)
  // -------------------------------------------------------------
  const handleAddRepresentative = () => {
    setClientRepresentatives((prev) => [
      ...prev,
      { id: `rep-${Date.now()}-${Math.random()}`, name: '', email: '' },
    ]);
  };

  const handleUpdateRepresentative = (
    index: number,
    field: 'name' | 'email',
    val: string
  ) => {
    setClientRepresentatives((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: val };
      return updated;
    });
  };

  const handleRemoveRepresentative = (index: number) => {
    if (clientRepresentatives.length <= 1) return;
    setClientRepresentatives((prev) => prev.filter((_, i) => i !== index));
  };

  // -------------------------------------------------------------
  // Repeatable Services Handlers (FIELD 9)
  // -------------------------------------------------------------
  const handleAddService = () => {
    setServices((prev) => [...prev, '']);
  };

  const handleUpdateService = (index: number, val: string) => {
    setServices((prev) => {
      const updated = [...prev];
      updated[index] = val;
      return updated;
    });
  };

  const handleRemoveService = (index: number) => {
    if (services.length <= 1) return;
    setServices((prev) => prev.filter((_, i) => i !== index));
  };

  // -------------------------------------------------------------
  // Reset Form
  // -------------------------------------------------------------
  const handleResetForm = () => {
    setClientName('');
    setProjectCode('');
    setProjectName('');
    setClientRepresentatives([{ id: 'rep-1', name: '', email: '' }]);
    setRepeatClient('');
    setLocation('');
    setCity('');
    setProjectType('');
    setSubType('');
    setSector('');
    setServices(['']);
    setScale('Large');
    setPlotAreaValue('');
    setPlotAreaUnit('Sq. Ft.');
    setSource('');
    setSourcePercentage('');
    setBdTeam('');
    setBdPercentage('');
    setSalesCategory('');
    setFeeType('');
    setTenureYears('');
    setManHoursAllowed('');
    setTotalFees('');
    setTeam('');
    setFsiValue('');
    setFsiUnit('Sq. Ft.');
    setStatus('');
    setFreePitching('');
    setPartnerInCharge('');
    setAdvanceAmount('');
    setValidationErrors([]);
    setTransferError(null);
    setSubmittedProject(null);
    setActiveAction(null);
    setIsSubmitting(false);
    setIsSendingToContract(false);
  };

  // -------------------------------------------------------------
  // Form Submission Validation & Execution (SAVE vs SEND TO CONTRACT)
  // -------------------------------------------------------------
  const handleFormAction = async (action: 'save' | 'send_to_contract') => {
    if (isSubmitting || isSendingToContract) return;

    const errors: string[] = [];

    // Client Name is required
    if (!clientName.trim()) {
      errors.push('Client Name is required.');
    }

    // Project Code is optional, but if entered it must be numeric and not duplicate
    const trimmedCode = projectCode.trim();
    if (trimmedCode) {
      if (!/^\d+$/.test(trimmedCode)) {
        errors.push('Project Code must be a numeric value.');
      } else {
        const isDuplicate = existingProjects.some(
          (p) => p.projectCode && p.projectCode.trim() === trimmedCode
        );
        if (isDuplicate) {
          errors.push(`Project Code "${trimmedCode}" is already in use by another project.`);
        }
      }
    }

    // Project Name is optional, allow blank

    if (!repeatClient) {
      errors.push('Repeat Client selection is required.');
    }

    if (!projectType) {
      errors.push('Project Type is required.');
    }

    if (!bdTeam) {
      errors.push('BD Team selection is required.');
    }

    if (!status) {
      errors.push('Status is required.');
    }

    if (bdPercentage !== '' && (Number(bdPercentage) < 0 || Number(bdPercentage) > 100)) {
      errors.push('BD Percentage (%) must be between 0 and 100.');
    }

    if (tenureYears !== '' && Number(tenureYears) < 0) {
      errors.push('Tenure (Years) cannot be negative.');
    }

    if (manHoursAllowed !== '' && Number(manHoursAllowed) < 0) {
      errors.push('Man-Hours Allowed cannot be negative.');
    }

    if (totalFees !== '' && Number(totalFees) < 0) {
      errors.push('Total Fees cannot be negative.');
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setValidationErrors([]);
    setTransferError(null);
    setActiveAction(action);
    setIsSubmitting(true);

    try {
      // Filter out blank services
      const cleanedServices = services.filter((s) => s.trim().length > 0);
      // Filter out blank client reps
      const cleanedReps = clientRepresentatives.filter(
        (r) => r.name.trim().length > 0 || r.email.trim().length > 0
      );

      const payload: ProjectRegistrationFormData = {
        clientName: clientName.trim(),
        projectCode: trimmedCode,
        projectName: projectName.trim(),
        clientRepresentatives: cleanedReps,
        repeatClient,
        location: location.trim(),
        city: city.trim(),
        projectType,
        subType,
        sector,
        services: cleanedServices,
        scale,
        plotAreaValue: plotAreaValue === '' ? '' : Number(plotAreaValue),
        plotAreaUnit,
        source: source.trim(),
        sourcePercentage: source.trim() ? (sourcePercentage === '' ? '' : Number(sourcePercentage)) : '',
        bdTeam,
        bdPercentage: bdPercentage === '' ? '' : Number(bdPercentage),
        salesCategory: salesCategory.trim(),
        feeType,
        tenureYears: tenureYears === '' ? '' : Number(tenureYears),
        manHoursAllowed: manHoursAllowed === '' ? '' : Number(manHoursAllowed),
        totalFees: totalFees === '' ? '' : Number(totalFees),
        team,
        fsiValue: fsiValue === '' ? '' : Number(fsiValue),
        fsiUnit,
        status,
        freePitching,
        partnerInCharge,
        advanceAmount: advanceAmount === '' ? '' : Number(advanceAmount),
      };

      // 1. Always save the latest project data first into the existing registration database
      const result = await onSubmit(payload, action);
      const registrationId = result.projectId;
      const internalId = result.id;
      const savedRecord = result.projectRecord;

      // If action is SAVE: keep registration intact without creating a contract
      if (action === 'save') {
        setSubmittedProject({
          id: registrationId,
          internalId,
          clientName: payload.clientName,
          projectCode: payload.projectCode,
          projectName: payload.projectName,
          projectType: payload.projectType,
          actionType: 'save',
          contractStatus: 'Not Sent to Contract',
          rawPayload: payload,
        });
        setIsSubmitting(false);
        setActiveAction(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // If action is SEND TO CONTRACT:
      setIsSubmitting(false);
      setIsSendingToContract(true);

      const transferResult = await sendProjectToContractPortal({
        ...payload,
        projectId: registrationId,
        id: internalId,
      });

      if (transferResult.success) {
        if (onUpdateProject && savedRecord) {
          await onUpdateProject({
            ...savedRecord,
            contractId: transferResult.contract_id,
            contractUrl: transferResult.contract_url,
            contractStatus: transferResult.status || 'Contract Draft Created',
            contractSentAt: new Date().toISOString(),
            contractSnapshot: transferResult.transfer_snapshot || (payload as any),
          });
        }

        setSubmittedProject({
          id: registrationId,
          internalId,
          clientName: payload.clientName,
          projectCode: payload.projectCode,
          projectName: payload.projectName,
          projectType: payload.projectType,
          actionType: 'send_to_contract',
          contractId: transferResult.contract_id,
          contractUrl: transferResult.contract_url,
          contractStatus: transferResult.status || 'Contract Draft Created',
          isDuplicate: transferResult.isDuplicate,
          rawPayload: payload,
        });
      } else {
        // If Contract Portal is unavailable, show error and allow retry without losing registration
        setSubmittedProject({
          id: registrationId,
          internalId,
          clientName: payload.clientName,
          projectCode: payload.projectCode,
          projectName: payload.projectName,
          projectType: payload.projectType,
          actionType: 'send_to_contract',
          contractStatus: 'Not Sent to Contract',
          rawPayload: payload,
        });

        setTransferError({
          status: transferResult.status || 'Contract Integration Not Connected',
          message: transferResult.message || 'Could not transfer project to Contract Management Portal.',
          requirements: transferResult.requirements,
        });
      }

      setIsSendingToContract(false);
      setActiveAction(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      console.error('Submission failed:', err);
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to register project. Please try again.';
      setValidationErrors([errorMessage]);
      setIsSubmitting(false);
      setIsSendingToContract(false);
      setActiveAction(null);
    }
  };

  // Retry sending an already-saved registration to Contract Portal
  const handleRetryTransfer = async () => {
    if (!submittedProject || isSendingToContract) return;

    setIsSendingToContract(true);
    setTransferError(null);

    try {
      const transferResult = await sendProjectToContractPortal({
        ...(submittedProject.rawPayload || {
          clientName: submittedProject.clientName,
          projectCode: submittedProject.projectCode,
          projectName: submittedProject.projectName,
          projectType: submittedProject.projectType,
          clientRepresentatives: [],
          repeatClient: 'No',
          location: '',
          city: '',
          subType: '',
          sector: '',
          services: [],
          scale: 'Large',
          plotAreaValue: '',
          plotAreaUnit: 'Sq. Ft.',
          source: '',
          sourcePercentage: '',
          bdTeam: 'A',
          bdPercentage: '',
          salesCategory: '',
          feeType: '',
          tenureYears: '',
          manHoursAllowed: '',
          totalFees: '',
          team: '',
          fsiValue: '',
          fsiUnit: 'Sq. Ft.',
          status: 'Confirmed Appointment (CA)',
          freePitching: 'No',
          partnerInCharge: 'Kiran Kale',
          advanceAmount: '',
        }),
        projectId: submittedProject.id,
        id: submittedProject.internalId,
      });

      if (transferResult.success) {
        if (onUpdateProject && submittedProject.internalId) {
          const match = existingProjects.find((p) => p.projectId === submittedProject.id);
          if (match) {
            await onUpdateProject({
              ...match,
              contractId: transferResult.contract_id,
              contractUrl: transferResult.contract_url,
              contractStatus: transferResult.status || 'Contract Draft Created',
              contractSentAt: new Date().toISOString(),
              contractSnapshot: transferResult.transfer_snapshot || (submittedProject.rawPayload as any),
            });
          }
        }

        setSubmittedProject((prev) =>
          prev
            ? {
                ...prev,
                contractId: transferResult.contract_id,
                contractUrl: transferResult.contract_url,
                contractStatus: transferResult.status || 'Contract Draft Created',
                isDuplicate: transferResult.isDuplicate,
              }
            : null
        );
      } else {
        setTransferError({
          status: transferResult.status || 'Contract Integration Not Connected',
          message: transferResult.message,
          requirements: transferResult.requirements,
        });
      }
    } catch (err: any) {
      setTransferError({
        status: 'Transfer Error',
        message: err.message || 'Retry transfer failed.',
      });
    } finally {
      setIsSendingToContract(false);
    }
  };

  const handleCopyId = () => {
    if (submittedProject?.id) {
      navigator.clipboard.writeText(submittedProject.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // -------------------------------------------------------------
  // SUCCESS CONFIRMATION SCREEN
  // -------------------------------------------------------------
  if (submittedProject) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden text-center p-8 sm:p-12">
          {/* Success Icon */}
          <div
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ${
              transferError
                ? 'bg-amber-50 text-amber-600'
                : submittedProject.contractId
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-green-50 text-green-600'
            }`}
          >
            {submittedProject.contractId ? (
              <FileCheck2 className="w-10 h-10 sm:w-12 sm:h-12" />
            ) : transferError ? (
              <AlertTriangle className="w-10 h-10 sm:w-12 sm:h-12" />
            ) : (
              <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" />
            )}
          </div>

          {/* Heading */}
          <h2 className="text-2xl sm:text-3xl font-bold text-[#34383B] mb-2">
            {submittedProject.contractId
              ? 'Project Registered & Transferred to Contract Portal'
              : transferError
              ? 'Project Registered (Contract Handoff Incomplete)'
              : 'Project Registered Successfully'}
          </h2>
          <p className="text-gray-600 text-sm sm:text-base max-w-xl mx-auto mb-6">
            {submittedProject.contractId
              ? 'Your project details have been registered in INGRAIN and a linked contract entry has been created.'
              : transferError
              ? 'Your project details are safely saved in the registration database. Review the contract connection status below.'
              : 'Your project details have been saved in the registration database without creating a contract.'}
          </p>

          {/* Registration ID Banner */}
          <div className="bg-[#F5F5F4] border border-gray-300 rounded-xl p-5 max-w-md mx-auto mb-5 text-left">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 block mb-1">
              Project Registration ID
            </span>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xl sm:text-2xl font-mono font-bold text-[#FF7900] tracking-wide">
                {submittedProject.id}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-gray-100 border border-gray-200 text-xs font-medium text-[#34383B] transition-colors shadow-2xs cursor-pointer"
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span className="text-green-600 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-200 flex flex-col gap-1 text-xs text-gray-600">
              <div>
                <span className="font-semibold text-[#34383B]">Client:</span>{' '}
                {submittedProject.clientName}
              </div>
              <div>
                <span className="font-semibold text-[#34383B]">Project Code:</span>{' '}
                <span className="font-mono font-semibold text-gray-800">
                  {submittedProject.projectCode || 'Not Assigned'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[#34383B]">Project Name:</span>{' '}
                <span className="font-semibold text-gray-800">
                  {submittedProject.projectName || 'Not Assigned'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[#34383B]">Project Type:</span>{' '}
                {submittedProject.projectType}
              </div>
            </div>
          </div>

          {/* Linked Contract Card (If Transferred) */}
          {submittedProject.contractId && (
            <div className="bg-emerald-50/80 border border-emerald-300 rounded-xl p-5 max-w-md mx-auto mb-6 text-left shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-700" />
                  <span>Linked Contract Entry Created</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  {submittedProject.contractStatus || 'Contract Draft Created'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-lg font-mono font-bold text-emerald-950">
                  {submittedProject.contractId}
                </span>
                {onOpenContract && (
                  <button
                    type="button"
                    onClick={() => onOpenContract(submittedProject.contractId!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Contract</span>
                  </button>
                )}
              </div>
              {submittedProject.isDuplicate && (
                <p className="text-[11px] text-amber-800 mt-2 font-medium bg-amber-50 p-2 rounded border border-amber-200">
                  Notice: An existing contract entry was already linked to this project registration. Duplicate creation prevented.
                </p>
              )}
            </div>
          )}

          {/* Transfer Error / Not Connected Banner */}
          {transferError && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 max-w-md mx-auto mb-6 text-left shadow-2xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <h4 className="font-bold text-xs text-amber-950 uppercase tracking-wide">
                    {transferError.status || 'Contract Integration Not Connected'}
                  </h4>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {transferError.message}
                  </p>
                  {transferError.requirements && transferError.requirements.length > 0 && (
                    <div className="pt-2 border-t border-amber-200 text-[11px] text-amber-900 space-y-1">
                      <span className="font-bold block">Integration Requirements:</span>
                      <ul className="list-disc list-inside space-y-0.5">
                        {transferError.requirements.map((req, i) => (
                          <li key={i}>{req}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isSendingToContract}
                      onClick={handleRetryTransfer}
                      className="px-3.5 py-2 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                    >
                      {isSendingToContract ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>Retry Send to Contract</span>
                    </button>
                    {onOpenIntegrationSettings && (
                      <button
                        type="button"
                        onClick={onOpenIntegrationSettings}
                        className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-semibold text-xs hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Settings className="w-3.5 h-3.5 text-gray-500" />
                        <span>Configure Integration</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Saved Project (Not Sent to Contract) Notice */}
          {submittedProject.actionType === 'save' && !submittedProject.contractId && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 max-w-md mx-auto mb-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                  Contract Status
                </span>
                <span className="text-xs font-bold text-gray-700">
                  Not Sent to Contract
                </span>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Saved in Registration Database. You can edit or transfer it to Contract Management later.
                </p>
              </div>
              <button
                type="button"
                disabled={isSendingToContract}
                onClick={handleRetryTransfer}
                className="px-3.5 py-2 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white font-bold text-xs shrink-0 flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
              >
                {isSendingToContract ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileCheck2 className="w-3.5 h-3.5" />
                )}
                <span>Send to Contract</span>
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#34383B] hover:bg-black text-white font-semibold text-sm shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Register Another Project
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // REGISTRATION FORM
  // -------------------------------------------------------------
  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      {/* Google-Forms style top accent bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Brand Top Header Stripe */}
        <div className="h-3 bg-[#FF7900] w-full" />

        {/* Title & Introduction Section */}
        <div className="p-6 sm:p-8 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-[#FF7900] uppercase tracking-wider mb-2">
            <Building2 className="w-4 h-4" />
            <span>Business Development Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#34383B] tracking-tight">
            New Project Registration
          </h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600 leading-relaxed">
            Register new clients, projects, and business opportunities with INGRAIN.
          </p>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>* Required fields</span>
            <span>All 23 project commercial parameters</span>
          </div>
        </div>

        {/* Validation Errors Notice */}
        {validationErrors.length > 0 && (
          <div className="mx-6 sm:mx-8 mt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
            <div className="flex items-center gap-2 font-semibold mb-1 text-red-900">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>Please resolve the following required fields:</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-xs text-red-700 ml-1">
              {validationErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* The Scrollable Single-Page Form with all 21 fields in exact order */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleFormAction('save');
          }}
          className="p-6 sm:p-8 space-y-7"
        >
          {/* 1. Client Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="field-client-name"
              className="block text-sm font-semibold text-[#34383B]"
            >
              1. Client Name <span className="text-[#FF7900]">*</span>
            </label>
            <p className="text-xs text-gray-500">
              Enter the client or developer company name.
            </p>
            <input
              id="field-client-name"
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Prestige Estates Projects Ltd / Godrej Properties"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* Project Code (Optional) */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <label
                htmlFor="field-project-code"
                className="block text-sm font-semibold text-[#34383B]"
              >
                Project Code <span className="text-xs font-normal text-gray-500">(Optional)</span>
              </label>
              <span className="text-[11px] text-gray-400">Numeric only</span>
            </div>
            <p className="text-xs text-gray-500">
              Enter numeric project code manually, or leave blank to assign later.
            </p>
            <input
              id="field-project-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={projectCode}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d*$/.test(val)) {
                  setProjectCode(val);
                }
              }}
              placeholder="e.g. 1042 (leave blank if not yet assigned)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400 font-mono"
            />
          </div>

          {/* Project Name (Optional) */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-project-name"
              className="block text-sm font-semibold text-[#34383B]"
            >
              Project Name <span className="text-xs font-normal text-gray-500">(Optional)</span>
            </label>
            <p className="text-xs text-gray-500">
              Enter project title/name manually, or leave blank to assign later.
            </p>
            <input
              id="field-project-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Prestige Tech Cloud / Godrej Origins"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* Client Representative(s) */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-sm font-semibold text-[#34383B]">
                Client Representative(s)
              </label>
              <p className="text-xs text-gray-500">
                Enter contact person(s) and their email address.
              </p>
            </div>

            <div className="space-y-3">
              {clientRepresentatives.map((rep, idx) => (
                <div
                  key={rep.id}
                  className="p-3.5 rounded-xl bg-[#F5F5F4]/60 border border-gray-200/80 space-y-2.5 relative group"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-gray-500">
                    <span>Representative #{idx + 1}</span>
                    {clientRepresentatives.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRepresentative(idx)}
                        className="text-gray-400 hover:text-red-600 transition-colors flex items-center gap-1 text-xs"
                        title="Remove representative"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        value={rep.name}
                        onChange={(e) =>
                          handleUpdateRepresentative(idx, 'name', e.target.value)
                        }
                        placeholder="Representative Name"
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <input
                        type="email"
                        value={rep.email}
                        onChange={(e) =>
                          handleUpdateRepresentative(idx, 'email', e.target.value)
                        }
                        placeholder="Email ID (e.g. name@client.com)"
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddRepresentative}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-gray-300 hover:border-[#FF7900] hover:text-[#FF7900] text-xs font-semibold text-[#34383B] bg-white transition-colors shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Another Client Representative</span>
            </button>
          </div>

          {/* FIELD 3 – Repeat Client */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-repeat-client"
              className="block text-sm font-semibold text-[#34383B]"
            >
              3. Repeat Client <span className="text-[#FF7900]">*</span>
            </label>
            <div className="relative">
              <select
                id="field-repeat-client"
                required
                value={repeatClient}
                onChange={(e) => setRepeatClient(e.target.value as 'Yes' | 'No')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
              >
                <option value="">Select option...</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>

          {/* FIELD 4 – Location */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-location"
              className="block text-sm font-semibold text-[#34383B]"
            >
              4. Location
            </label>
            <p className="text-xs text-gray-500">
              Enter the project location or locality.
            </p>
            <input
              id="field-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bandra Kurla Complex (BKC) / Whitefield"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* FIELD 5 – City */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-city"
              className="block text-sm font-semibold text-[#34383B]"
            >
              5. City
            </label>
            <p className="text-xs text-gray-500">Enter the project city.</p>
            <input
              id="field-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Mumbai / Pune / Bengaluru"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* FIELD 6 – Project Type */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              6. Project Type <span className="text-[#FF7900]">*</span>
            </label>
            <SearchableSelect
              options={PROJECT_TYPES}
              value={projectType}
              onChange={setProjectType}
              placeholder="Select project type..."
              required
            />
          </div>

          {/* FIELD 7 – Sub Type */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              7. Sub Type
            </label>
            <SearchableSelect
              options={SUB_TYPES}
              value={subType}
              onChange={setSubType}
              placeholder="Select sub type..."
            />
          </div>

          {/* FIELD 8 – Sector */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              8. Sector
            </label>
            <SearchableSelect
              options={SECTORS}
              value={sector}
              onChange={setSector}
              placeholder="Select client sector..."
            />
          </div>

          {/* FIELD 9 – Service (Repeatable) */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-sm font-semibold text-[#34383B]">
                9. Service
              </label>
              <p className="text-xs text-gray-500">
                Select one or more services required for this project.
              </p>
            </div>

            <div className="space-y-2.5">
              {services.map((srv, idx) => {
                // Filter out already selected services in other rows to prevent accidental duplicate selections
                const availableServices = SERVICES.filter(
                  (opt) => opt === srv || !services.includes(opt)
                );

                return (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="flex-1">
                      <SearchableSelect
                        options={availableServices}
                        value={srv}
                        onChange={(val) => handleUpdateService(idx, val)}
                        placeholder={`Select service #${idx + 1}...`}
                      />
                    </div>
                    {services.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveService(idx)}
                        className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100 transition-colors"
                        title="Remove service"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {services.length < SERVICES.length && (
              <button
                type="button"
                onClick={handleAddService}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-gray-300 hover:border-[#FF7900] hover:text-[#FF7900] text-xs font-semibold text-[#34383B] bg-white transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Another Service</span>
              </button>
            )}
          </div>

          {/* FIELD 10 – Scale */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-scale"
              className="block text-sm font-semibold text-[#34383B]"
            >
              10. Scale
            </label>
            <select
              id="field-scale"
              value={scale}
              onChange={(e) => setScale(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
            >
              {SCALE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* FIELD 11 – Plot Area (Numeric value + Unit dropdown on one row) */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              11. Plot Area
            </label>
            <p className="text-xs text-gray-500">
              Enter numeric plot area and select the measurement unit.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={plotAreaValue}
                  onChange={(e) =>
                    setPlotAreaValue(e.target.value === '' ? '' : parseFloat(e.target.value))
                  }
                  placeholder="e.g. 25000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
                />
              </div>
              <div>
                <select
                  value={plotAreaUnit}
                  onChange={(e) => setPlotAreaUnit(e.target.value as PlotAreaUnit)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
                >
                  {PLOT_AREA_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* FIELD 12 – Source (Optional) & Conditional Source Percentage */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div className="space-y-1.5">
              <label
                htmlFor="field-source"
                className="block text-sm font-semibold text-[#34383B]"
              >
                12. Source <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <input
                id="field-source"
                type="text"
                value={source}
                onChange={(e) => {
                  const val = e.target.value;
                  setSource(val);
                  if (!val.trim()) {
                    setSourcePercentage('');
                  }
                }}
                placeholder="Enter source / referral name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
              />
            </div>

            {/* Automatically display Source Percentage only if Source is filled */}
            {source.trim().length > 0 && (
              <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200/80 space-y-1.5 animate-in fade-in duration-200">
                <label
                  htmlFor="field-source-percentage"
                  className="block text-xs font-semibold text-[#34383B]"
                >
                  Source Percentage
                </label>
                <select
                  id="field-source-percentage"
                  value={sourcePercentage}
                  onChange={(e) =>
                    setSourcePercentage(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-orange-200 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
                >
                  <option value="">Select percentage...</option>
                  {SOURCE_PERCENTAGES.map((pct) => (
                    <option key={pct} value={pct}>
                      {pct}%
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500">
                  Select the commission or referral percentage (0% to 100%).
                </p>
                {sourcePercentage !== '' && totalFees !== '' && !isNaN(Number(totalFees)) && (
                  <div className="mt-2 p-2.5 rounded-lg bg-orange-50/70 border border-orange-200 text-xs text-[#34383B] flex items-center justify-between">
                    <span className="font-medium text-gray-600">Calculated Source Amount:</span>
                    <span className="font-bold text-[#FF7900] text-sm">
                      {formatINR((Number(totalFees) * Number(sourcePercentage)) / 100)}
                    </span>
                  </div>
                )}
                {sourcePercentage === '' && (
                  <div className="mt-1 text-[11px] text-gray-400 italic">
                    Source commission: Not Specified
                  </div>
                )}
              </div>
            )}
          </div>

          {/* FIELD 13 – BD Team */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-bd-team"
              className="block text-sm font-semibold text-[#34383B]"
            >
              13. BD Team <span className="text-[#FF7900]">*</span>
            </label>
            <select
              id="field-bd-team"
              required
              value={bdTeam}
              onChange={(e) => setBdTeam(e.target.value as BdTeamOption)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
            >
              <option value="">Select BD Team...</option>
              {BD_TEAMS.map((t) => (
                <option key={t} value={t}>
                  Team {t}
                </option>
              ))}
            </select>
          </div>

          {/* BD Percentage (%) – Placed immediately below BD Team */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-bd-percentage"
              className="block text-sm font-semibold text-[#34383B]"
            >
              BD Percentage (%)
            </label>
            <p className="text-xs text-gray-500">
              Contracted business development percentage (e.g., 5%, 7.5%, 10%). Can remain blank if not finalized.
            </p>
            <div className="relative">
              <input
                id="field-bd-percentage"
                type="number"
                step="any"
                min="0"
                max="100"
                value={bdPercentage}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setBdPercentage('');
                  } else {
                    const num = parseFloat(val);
                    setBdPercentage(num >= 0 && num <= 100 ? num : '');
                  }
                }}
                placeholder="e.g. 5"
                className="w-full pl-3.5 pr-8 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-sm">
                %
              </span>
            </div>
            {bdPercentage !== '' && totalFees !== '' && !isNaN(Number(totalFees)) && (
              <div className="p-2.5 rounded-lg bg-orange-50/70 border border-orange-200 text-xs text-[#34383B] flex items-center justify-between">
                <span className="font-medium text-gray-600">Calculated BD Amount:</span>
                <span className="font-bold text-[#FF7900] text-sm">
                  {formatINR((Number(totalFees) * Number(bdPercentage)) / 100)}
                </span>
              </div>
            )}
          </div>

          {/* FIELD 14 – Sales Category */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              14. Sales Category
            </label>
            <p className="text-xs text-gray-500">
              Select an administrator-configured category or type a custom one.
            </p>
            <SearchableSelect
              options={salesCategoryOptions}
              value={salesCategory}
              onChange={setSalesCategory}
              placeholder="Select or enter sales category..."
              allowCustom={true}
              customPlaceholder="Type custom category name & press enter..."
            />
          </div>

          {/* FIELD 15 – Fee Type */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-fee-type"
              className="block text-sm font-semibold text-[#34383B]"
            >
              15. Fee Type
            </label>
            <select
              id="field-fee-type"
              value={feeType}
              onChange={(e) => setFeeType(e.target.value as FeeTypeOption)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
            >
              <option value="">Select Fee Type...</option>
              {FEE_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>

          {/* FIELD 16 – Tenure (In Years) */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-tenure-years"
              className="block text-sm font-semibold text-[#34383B]"
            >
              16. Tenure (Years)
            </label>
            <p className="text-xs text-gray-500">
              Project tenure in years (decimals allowed, e.g. 1, 1.5, 2, 3, 5).
            </p>
            <input
              id="field-tenure-years"
              type="number"
              step="any"
              min="0"
              value={tenureYears}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') {
                  setTenureYears('');
                } else {
                  const num = parseFloat(val);
                  setTenureYears(num >= 0 ? num : '');
                }
              }}
              placeholder="e.g. 2.5"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* Man-Hours Allowed – Placed immediately after Tenure (Years) */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-man-hours-allowed"
              className="block text-sm font-semibold text-[#34383B]"
            >
              Man-Hours Allowed
            </label>
            <p className="text-xs text-gray-500">
              Total number of working hours allocated to complete the project (e.g. 500, 1,000, 2,500, 5,000 Hours).
            </p>
            <div className="relative">
              <input
                id="field-man-hours-allowed"
                type="number"
                step="any"
                min="0"
                value={manHoursAllowed}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setManHoursAllowed('');
                  } else {
                    const num = parseFloat(val);
                    setManHoursAllowed(num >= 0 ? num : '');
                  }
                }}
                placeholder="e.g. 1500"
                className="w-full pl-3.5 pr-14 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-medium">
                Hours
              </span>
            </div>
          </div>

          {/* FIELD 17 – Total Fees */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-total-fees"
              className="block text-sm font-semibold text-[#34383B]"
            >
              17. Total Fees (₹)
            </label>
            <p className="text-xs text-gray-500">
              Total professional fee / contract value in Indian Rupees (INR).
            </p>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">
                ₹
              </span>
              <input
                id="field-total-fees"
                type="number"
                step="any"
                min="0"
                value={totalFees}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setTotalFees('');
                  } else {
                    const num = parseFloat(val);
                    setTotalFees(num >= 0 ? num : '');
                  }
                }}
                placeholder="2500000"
                className="w-full pl-8 pr-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
              />
            </div>
            {totalFees !== '' && !isNaN(Number(totalFees)) && (
              <p className="text-xs text-[#FF7900] font-semibold tracking-wide">
                Indian Format Display: {formatINR(totalFees)}
              </p>
            )}
          </div>

          {/* FIELD 18 – Team (Team 1 through Team 30) */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              18. Team
            </label>
            <SearchableSelect
              options={TEAMS}
              value={team}
              onChange={setTeam}
              placeholder="Select assigned team (Team 1 to Team 30)..."
            />
          </div>

          {/* FIELD 19 – FSI */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-sm font-semibold text-[#34383B]">
              19. FSI
            </label>
            <p className="text-xs text-gray-500">
              Enter numeric FSI value and unit.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={fsiValue}
                  onChange={(e) =>
                    setFsiValue(e.target.value === '' ? '' : parseFloat(e.target.value))
                  }
                  placeholder="e.g. 2.5 or 45000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
                />
              </div>
              <div>
                <select
                  value={fsiUnit}
                  onChange={(e) => setFsiUnit(e.target.value as FsiUnit)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
                >
                  {FSI_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* FIELD 20 – Status */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-status"
              className="block text-sm font-semibold text-[#34383B]"
            >
              20. Status <span className="text-[#FF7900]">*</span>
            </label>
            <select
              id="field-status"
              required
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusOption)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
            >
              <option value="">Select Immediate Status / Action...</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* FIELD 21 – Free Pitching */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-free-pitching"
              className="block text-sm font-semibold text-[#34383B]"
            >
              21. Free Pitching
            </label>
            <select
              id="field-free-pitching"
              value={freePitching}
              onChange={(e) => setFreePitching(e.target.value as FreePitchingOption)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
            >
              <option value="">Select option...</option>
              {FREE_PITCHING_OPTIONS.map((fp) => (
                <option key={fp} value={fp}>
                  {fp}
                </option>
              ))}
            </select>
          </div>

          {/* FIELD 22 – Partner In Charge */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-partner-in-charge"
              className="block text-sm font-semibold text-[#34383B]"
            >
              22. Partner In Charge
            </label>
            <select
              id="field-partner-in-charge"
              value={partnerInCharge}
              onChange={(e) => setPartnerInCharge(e.target.value as PartnerInChargeOption)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all"
            >
              <option value="">Select Partner In Charge...</option>
              {PARTNER_IN_CHARGE_OPTIONS.map((pic) => (
                <option key={pic} value={pic}>
                  {pic}
                </option>
              ))}
            </select>
          </div>

          {/* FIELD 23 – Advance Amount Approx. */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label
              htmlFor="field-advance-amount"
              className="block text-sm font-semibold text-[#34383B]"
            >
              23. Advance Amount (Approx.)
            </label>
            <p className="text-xs text-gray-500">
              Numeric approximate advance amount in INR (₹).
            </p>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">
                ₹
              </span>
              <input
                id="field-advance-amount"
                type="number"
                step="any"
                min="0"
                value={advanceAmount}
                onChange={(e) =>
                  setAdvanceAmount(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                placeholder="500000"
                className="w-full pl-8 pr-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-2 focus:ring-[#FF7900]/20 focus:outline-none transition-all placeholder:text-gray-400"
              />
            </div>
            {advanceAmount !== '' && !isNaN(Number(advanceAmount)) && (
              <p className="text-xs text-[#FF7900] font-semibold tracking-wide">
                Indian Format Display: {formatINR(advanceAmount)}
              </p>
            )}
          </div>

          {/* ACTION BUTTONS: SAVE vs SEND TO CONTRACT */}
          <div className="pt-6 border-t border-gray-200 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#34383B]" />
                <span><strong>SAVE</strong> stores project in database without creating a contract.</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#FF7900]" />
                <span><strong>SEND TO CONTRACT</strong> registers project and transfers to Contract Portal.</span>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
              {/* BUTTON 1: SAVE */}
              <button
                type="button"
                disabled={isSubmitting || isSendingToContract}
                onClick={() => handleFormAction('save')}
                className={`flex-1 sm:flex-initial min-w-[170px] flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm tracking-wide border-2 border-[#34383B] text-[#34383B] hover:bg-[#34383B] hover:text-white uppercase transition-all shadow-sm ${
                  isSubmitting && activeAction === 'save'
                    ? 'bg-gray-200 border-gray-300 text-gray-500 cursor-not-allowed'
                    : 'cursor-pointer active:scale-[0.99] bg-white'
                }`}
              >
                {isSubmitting && activeAction === 'save' ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#34383B] border-t-transparent rounded-full animate-spin" />
                    <span>Saving Project...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>SAVE</span>
                  </>
                )}
              </button>

              {/* BUTTON 2: SEND TO CONTRACT */}
              <button
                type="button"
                disabled={isSubmitting || isSendingToContract}
                onClick={() => handleFormAction('send_to_contract')}
                className={`flex-1 sm:flex-initial min-w-[220px] flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm tracking-wide text-white uppercase shadow-md transition-all ${
                  (isSubmitting || isSendingToContract) && activeAction === 'send_to_contract'
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-[#FF7900] hover:bg-[#E06A00] active:scale-[0.99] cursor-pointer'
                }`}
              >
                {activeAction === 'send_to_contract' && (isSubmitting || isSendingToContract) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>
                      {isSubmitting ? 'Saving Project...' : 'Sending to Contract...'}
                    </span>
                  </>
                ) : (
                  <>
                    <FileCheck2 className="w-4 h-4" />
                    <span>SEND TO CONTRACT</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
