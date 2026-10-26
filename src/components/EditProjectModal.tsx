import React, { useState } from 'react';
import {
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
import { X, Plus, Trash2, Save, FileCheck2, RefreshCw } from 'lucide-react';
import { formatINR } from '../utils/formatters.ts';
import { getContractStatusBadge } from '../services/contractIntegrationService.ts';

interface EditProjectModalProps {
  project: ProjectRecord | null;
  salesCategoryOptions: string[];
  existingProjects?: ProjectRecord[];
  onClose: () => void;
  onSave: (updatedProject: ProjectRecord) => Promise<void>;
  onSyncContract?: (project: ProjectRecord) => void;
}

export const EditProjectModal: React.FC<EditProjectModalProps> = ({
  project,
  salesCategoryOptions,
  existingProjects = [],
  onClose,
  onSave,
  onSyncContract,
}) => {
  const [clientName, setClientName] = useState(project?.clientName || '');
  const [projectCode, setProjectCode] = useState(project?.projectCode || '');
  const [projectName, setProjectName] = useState(project?.projectName || '');
  const [clientRepresentatives, setClientRepresentatives] = useState<ClientRepresentative[]>(
    project?.clientRepresentatives && project.clientRepresentatives.length > 0
      ? project.clientRepresentatives
      : [{ id: 'rep-1', name: '', email: '' }]
  );
  const [repeatClient, setRepeatClient] = useState<'Yes' | 'No' | ''>(project?.repeatClient || '');
  const [location, setLocation] = useState(project?.location || '');
  const [city, setCity] = useState(project?.city || '');
  const [projectType, setProjectType] = useState(project?.projectType || '');
  const [subType, setSubType] = useState(project?.subType || '');
  const [sector, setSector] = useState(project?.sector || '');
  const [services, setServices] = useState<string[]>(
    project?.services && project.services.length > 0 ? project.services : ['']
  );
  const [scale, setScale] = useState(project?.scale || 'Large');
  const [plotAreaValue, setPlotAreaValue] = useState<number | ''>(
    project?.plotAreaValue !== undefined ? project.plotAreaValue : ''
  );
  const [plotAreaUnit, setPlotAreaUnit] = useState<PlotAreaUnit>(project?.plotAreaUnit || 'Sq. Ft.');
  const [source, setSource] = useState(project?.source || '');
  const [sourcePercentage, setSourcePercentage] = useState<number | ''>(
    project?.sourcePercentage !== undefined ? project.sourcePercentage : ''
  );
  const [bdTeam, setBdTeam] = useState<BdTeamOption | ''>(project?.bdTeam || '');
  const [bdPercentage, setBdPercentage] = useState<number | ''>(
    project?.bdPercentage !== undefined ? project.bdPercentage : ''
  );
  const [salesCategory, setSalesCategory] = useState(project?.salesCategory || '');
  const [feeType, setFeeType] = useState<FeeTypeOption | ''>(project?.feeType || '');
  const [tenureYears, setTenureYears] = useState<number | ''>(
    project?.tenureYears !== undefined ? project.tenureYears : ''
  );
  const [manHoursAllowed, setManHoursAllowed] = useState<number | ''>(
    project?.manHoursAllowed !== undefined ? project.manHoursAllowed : ''
  );
  const [startDate, setStartDate] = useState(project?.startDate || '');
  const [workCompletionPercentage, setWorkCompletionPercentage] = useState<number | ''>(
    project?.workCompletionPercentage !== undefined ? project.workCompletionPercentage : ''
  );
  const [totalFees, setTotalFees] = useState<number | ''>(
    project?.totalFees !== undefined ? project.totalFees : ''
  );
  const [team, setTeam] = useState(project?.team || '');
  const [fsiValue, setFsiValue] = useState<number | ''>(
    project?.fsiValue !== undefined ? project.fsiValue : ''
  );
  const [fsiUnit, setFsiUnit] = useState<FsiUnit>(project?.fsiUnit || 'Sq. Ft.');
  const [status, setStatus] = useState<StatusOption | ''>(project?.status || '');
  const [freePitching, setFreePitching] = useState<FreePitchingOption | ''>(project?.freePitching || '');
  const [partnerInCharge, setPartnerInCharge] = useState<PartnerInChargeOption | ''>(
    project?.partnerInCharge || ''
  );
  const [advanceAmount, setAdvanceAmount] = useState<number | ''>(
    project?.advanceAmount !== undefined ? project.advanceAmount : ''
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  if (!project) return null;

  const handleAddRepresentative = () => {
    setClientRepresentatives((prev) => [
      ...prev,
      { id: `rep-${Date.now()}-${Math.random()}`, name: '', email: '' },
    ]);
  };

  const handleUpdateRepresentative = (index: number, field: 'name' | 'email', val: string) => {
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

  const performSave = async (syncAfterSave: boolean = false) => {
    if (!clientName.trim()) {
      setError('Client Name is required.');
      return;
    }

    const trimmedCode = projectCode.trim();
    if (trimmedCode) {
      if (!/^\d+$/.test(trimmedCode)) {
        setError('Project Code must be a numeric value.');
        return;
      }
      const isDuplicate = existingProjects.some(
        (p) => p.id !== project.id && p.projectCode && p.projectCode.trim() === trimmedCode
      );
      if (isDuplicate) {
        setError(`Project Code "${trimmedCode}" is already in use by another project.`);
        return;
      }
    }

    if (!projectType) {
      setError('Project Type is required.');
      return;
    }

    if (bdPercentage !== '' && (Number(bdPercentage) < 0 || Number(bdPercentage) > 100)) {
      setError('BD Percentage (%) must be between 0 and 100.');
      return;
    }

    if (tenureYears !== '' && Number(tenureYears) < 0) {
      setError('Tenure (Years) cannot be negative.');
      return;
    }

    if (manHoursAllowed !== '' && Number(manHoursAllowed) < 0) {
      setError('Man-Hours Allowed cannot be negative.');
      return;
    }

    if (totalFees !== '' && Number(totalFees) < 0) {
      setError('Total Fees cannot be negative.');
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      const updatedRecord: ProjectRecord = {
        ...project,
        clientName: clientName.trim(),
        projectCode: trimmedCode,
        projectName: projectName.trim(),
        clientRepresentatives: clientRepresentatives.filter(
          (r) => r.name.trim().length > 0 || r.email.trim().length > 0
        ),
        repeatClient,
        location: location.trim(),
        city: city.trim(),
        projectType,
        subType,
        sector,
        services: services.filter((s) => s.trim().length > 0),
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
        startDate: startDate ? startDate.trim() : '',
        workCompletionPercentage:
          workCompletionPercentage !== '' ? Number(workCompletionPercentage) : project.workCompletionPercentage,
        totalFees: totalFees === '' ? '' : Number(totalFees),
        paymentStatus: project.paymentStatus || 'Not Invoiced',
        team,
        fsiValue: fsiValue === '' ? '' : Number(fsiValue),
        fsiUnit,
        status,
        freePitching,
        partnerInCharge,
        advanceAmount: advanceAmount === '' ? '' : Number(advanceAmount),
        updatedAt: new Date().toISOString(),
      };

      await onSave(updatedRecord);
      onClose();
      if (syncAfterSave && onSyncContract) {
        onSyncContract(updatedRecord);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update project.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performSave(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-200 my-8">
        {/* Modal Header */}
        <div className="p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
              Edit Project Registration
            </div>
            <h3 className="text-xl font-bold font-mono">{project.projectId}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1 text-left">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Contract Connection Banner */}
          {project.contractId && (
            <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-bold text-indigo-950 flex items-center gap-2">
                    <span>Linked to Contract Portal: {project.contractId}</span>
                    {project.contractStatus && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getContractStatusBadge(project.contractStatus)}`}>
                        {project.contractStatus}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-indigo-700 mt-0.5">
                    Modifications will update the project registry. You can sync updated details to Contract Portal with preview comparison.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Client Name */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#34383B]">Client Name *</label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
            />
          </div>

          {/* Project Code (Optional) */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#34383B]">
                Project Code <span className="font-normal text-gray-400">(Optional)</span>
              </label>
              <span className="text-[10px] text-gray-400">Numeric only</span>
            </div>
            <input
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
              placeholder="e.g. 1042 (leave blank if not assigned)"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-mono focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
            />
          </div>

          {/* Project Name (Optional) */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">
              Project Name <span className="font-normal text-gray-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Prestige Tech Cloud / Godrej Origins (leave blank if not assigned)"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
            />
          </div>

          {/* Client Representative(s) */}
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">Client Representative(s)</label>
            <div className="space-y-2">
              {clientRepresentatives.map((rep, idx) => (
                <div key={rep.id} className="p-3 rounded-lg bg-gray-50 border border-gray-200 flex items-center gap-2">
                  <input
                    type="text"
                    value={rep.name}
                    onChange={(e) => handleUpdateRepresentative(idx, 'name', e.target.value)}
                    placeholder="Name"
                    className="flex-1 px-2.5 py-1.5 rounded border border-gray-300 text-xs bg-white"
                  />
                  <input
                    type="email"
                    value={rep.email}
                    onChange={(e) => handleUpdateRepresentative(idx, 'email', e.target.value)}
                    placeholder="Email"
                    className="flex-1 px-2.5 py-1.5 rounded border border-gray-300 text-xs bg-white"
                  />
                  {clientRepresentatives.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRepresentative(idx)}
                      className="p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddRepresentative}
              className="text-xs font-semibold text-[#FF7900] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> + Add Representative
            </button>
          </div>

          {/* 3. Repeat Client */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">3. Repeat Client *</label>
            <select
              value={repeatClient}
              onChange={(e) => setRepeatClient(e.target.value as 'Yes' | 'No')}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          {/* 4 & 5. Location & City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#34383B]">4. Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#34383B]">5. City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
          </div>

          {/* 6. Project Type */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">6. Project Type *</label>
            <SearchableSelect
              options={PROJECT_TYPES}
              value={projectType}
              onChange={setProjectType}
            />
          </div>

          {/* 7. Sub Type */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">7. Sub Type</label>
            <SearchableSelect
              options={SUB_TYPES}
              value={subType}
              onChange={setSubType}
            />
          </div>

          {/* 8. Sector */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">8. Sector</label>
            <SearchableSelect
              options={SECTORS}
              value={sector}
              onChange={setSector}
            />
          </div>

          {/* 9. Service */}
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">9. Services</label>
            <div className="space-y-2">
              {services.map((srv, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="flex-1">
                    <SearchableSelect
                      options={SERVICES}
                      value={srv}
                      onChange={(val) => handleUpdateService(idx, val)}
                    />
                  </div>
                  {services.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveService(idx)}
                      className="p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddService}
              className="text-xs font-semibold text-[#FF7900] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> + Add Another Service
            </button>
          </div>

          {/* 10. Scale */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">10. Scale</label>
            <select
              value={scale}
              onChange={(e) => setScale(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              {SCALE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* 11. Plot Area */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">11. Plot Area</label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="any"
                min="0"
                value={plotAreaValue}
                onChange={(e) =>
                  setPlotAreaValue(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                className="col-span-2 px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
              <select
                value={plotAreaUnit}
                onChange={(e) => setPlotAreaUnit(e.target.value as PlotAreaUnit)}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
              >
                {PLOT_AREA_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 12. Source */}
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">12. Source (Optional)</label>
            <input
              type="text"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                if (!e.target.value.trim()) setSourcePercentage('');
              }}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
            {source.trim().length > 0 && (
              <div className="p-3 bg-orange-50/50 rounded-lg border border-orange-200">
                <label className="text-xs font-semibold text-[#34383B] block mb-1">
                  Source Percentage
                </label>
                <select
                  value={sourcePercentage}
                  onChange={(e) =>
                    setSourcePercentage(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-orange-200 text-sm bg-white"
                >
                  <option value="">Select %</option>
                  {SOURCE_PERCENTAGES.map((pct) => (
                    <option key={pct} value={pct}>
                      {pct}%
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* 13. BD Team */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">13. BD Team *</label>
            <select
              value={bdTeam}
              onChange={(e) => setBdTeam(e.target.value as BdTeamOption)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              {BD_TEAMS.map((t) => (
                <option key={t} value={t}>
                  Team {t}
                </option>
              ))}
            </select>
          </div>

          {/* BD Percentage (%) */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">BD Percentage (%)</label>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="0"
                max="100"
                value={bdPercentage}
                onChange={(e) =>
                  setBdPercentage(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                placeholder="e.g. 5"
                className="w-full pl-3 pr-8 py-2 rounded-lg border border-gray-300 text-sm"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-xs">%</span>
            </div>
            {bdPercentage !== '' && totalFees !== '' && !isNaN(Number(totalFees)) && (
              <p className="text-xs text-[#FF7900]">
                Calculated BD Amount: <strong>{formatINR((Number(totalFees) * Number(bdPercentage)) / 100)}</strong>
              </p>
            )}
          </div>

          {/* 14. Sales Category */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">14. Sales Category</label>
            <SearchableSelect
              options={salesCategoryOptions}
              value={salesCategory}
              onChange={setSalesCategory}
              allowCustom={true}
            />
          </div>

          {/* 15. Fee Type */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">15. Fee Type</label>
            <select
              value={feeType}
              onChange={(e) => setFeeType(e.target.value as FeeTypeOption)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              <option value="">Select Fee Type...</option>
              {FEE_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>

          {/* 16. Tenure (Years) */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">16. Tenure (Years)</label>
            <input
              type="number"
              step="any"
              min="0"
              value={tenureYears}
              onChange={(e) =>
                setTenureYears(e.target.value === '' ? '' : parseFloat(e.target.value))
              }
              placeholder="e.g. 1.5, 2, 3"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          {/* Man-Hours Allowed */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">Man-Hours Allowed</label>
            <input
              type="number"
              step="any"
              min="0"
              value={manHoursAllowed}
              onChange={(e) =>
                setManHoursAllowed(e.target.value === '' ? '' : parseFloat(e.target.value))
              }
              placeholder="e.g. 1500"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          {/* Project Journey Fields: Start Date & Work Completion % */}
          <div className="p-3 bg-orange-50/50 rounded-xl border border-orange-200/60 space-y-2 pt-2">
            <span className="text-xs font-bold text-[#FF7900] uppercase tracking-wide block">
              Project Journey & Timeline Controls
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                  Project Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                  Project Work Completed (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={workCompletionPercentage}
                  onChange={(e) =>
                    setWorkCompletionPercentage(e.target.value === '' ? '' : parseFloat(e.target.value))
                  }
                  placeholder="0 - 100%"
                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white"
                />
              </div>
            </div>
          </div>

          {/* 17. Total Fees (₹) */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">17. Total Fees (₹)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">₹</span>
              <input
                type="number"
                step="any"
                min="0"
                value={totalFees}
                onChange={(e) =>
                  setTotalFees(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                placeholder="2500000"
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            {totalFees !== '' && !isNaN(Number(totalFees)) && (
              <p className="text-xs text-[#FF7900] font-semibold">{formatINR(totalFees)}</p>
            )}
          </div>

          {/* 18. Team */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">18. Team</label>
            <SearchableSelect
              options={TEAMS}
              value={team}
              onChange={setTeam}
            />
          </div>

          {/* 19. FSI */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">19. FSI</label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="any"
                min="0"
                value={fsiValue}
                onChange={(e) =>
                  setFsiValue(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                className="col-span-2 px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
              <select
                value={fsiUnit}
                onChange={(e) => setFsiUnit(e.target.value as FsiUnit)}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
              >
                {FSI_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 20. Status */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">20. Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusOption)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* 21. Free Pitching */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">21. Free Pitching</label>
            <select
              value={freePitching}
              onChange={(e) => setFreePitching(e.target.value as FreePitchingOption)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              {FREE_PITCHING_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* 22. Partner In Charge */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">22. Partner In Charge</label>
            <select
              value={partnerInCharge}
              onChange={(e) => setPartnerInCharge(e.target.value as PartnerInChargeOption)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
            >
              <option value="">Select Partner...</option>
              {PARTNER_IN_CHARGE_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* 23. Advance Amount */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <label className="text-xs font-semibold text-[#34383B]">23. Advance Amount (Approx.)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">₹</span>
              <input
                type="number"
                step="any"
                min="0"
                value={advanceAmount}
                onChange={(e) =>
                  setAdvanceAmount(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            {advanceAmount !== '' && !isNaN(Number(advanceAmount)) && (
              <p className="text-xs text-[#FF7900] font-semibold">{formatINR(advanceAmount)}</p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-gray-200 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-lg bg-[#34383B] hover:bg-black text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
            {project.contractId && onSyncContract && (
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  await performSave(true);
                }}
                className="px-5 py-2 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Save updates and preview differences before syncing to Contract Portal"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Save & Sync to Contract</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
