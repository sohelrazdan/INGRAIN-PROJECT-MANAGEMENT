import React, { useState } from 'react';
import {
  ProjectRegistrationFormData,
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
} from 'lucide-react';

interface RegistrationFormProps {
  salesCategoryOptions: string[];
  onSubmit: (formData: ProjectRegistrationFormData) => Promise<{ projectId: string }>;
}

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  salesCategoryOptions,
  onSubmit,
}) => {
  // Form State initialized strictly according to the 21 fields
  const [clientName, setClientName] = useState('');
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
  const [salesCategory, setSalesCategory] = useState('');
  const [feeType, setFeeType] = useState<FeeTypeOption | ''>('');
  const [tenureYears, setTenureYears] = useState<number | ''>('');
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
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [submittedProject, setSubmittedProject] = useState<{
    id: string;
    clientName: string;
    projectType: string;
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
    setSalesCategory('');
    setFeeType('');
    setTenureYears('');
    setTotalFees('');
    setTeam('');
    setFsiValue('');
    setFsiUnit('Sq. Ft.');
    setStatus('');
    setFreePitching('');
    setPartnerInCharge('');
    setAdvanceAmount('');
    setValidationErrors([]);
    setSubmittedProject(null);
  };

  // -------------------------------------------------------------
  // Form Submission Validation & Execution
  // -------------------------------------------------------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors: string[] = [];

    if (!clientName.trim()) {
      errors.push('FIELD 1: Client Name is required.');
    }

    if (!repeatClient) {
      errors.push('FIELD 3: Repeat Client selection is required.');
    }

    if (!projectType) {
      errors.push('FIELD 6: Project Type is required.');
    }

    if (!bdTeam) {
      errors.push('FIELD 13: BD Team selection is required.');
    }

    if (!status) {
      errors.push('FIELD 20: Status is required.');
    }

    if (tenureYears !== '' && Number(tenureYears) < 0) {
      errors.push('FIELD 16: Tenure (Years) cannot be negative.');
    }

    if (totalFees !== '' && Number(totalFees) < 0) {
      errors.push('FIELD 17: Total Fees cannot be negative.');
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setValidationErrors([]);
    setIsSubmitting(true);

    try {
      // Filter out blank services
      const cleanedServices = services.filter((s) => s.trim().length > 0);
      // Filter out blank client reps (unless only 1 exists, keep cleaned)
      const cleanedReps = clientRepresentatives.filter(
        (r) => r.name.trim().length > 0 || r.email.trim().length > 0
      );

      const payload: ProjectRegistrationFormData = {
        clientName: clientName.trim(),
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
        salesCategory: salesCategory.trim(),
        feeType,
        tenureYears: tenureYears === '' ? '' : Number(tenureYears),
        totalFees: totalFees === '' ? '' : Number(totalFees),
        team,
        fsiValue: fsiValue === '' ? '' : Number(fsiValue),
        fsiUnit,
        status,
        freePitching,
        partnerInCharge,
        advanceAmount: advanceAmount === '' ? '' : Number(advanceAmount),
      };

      const result = await onSubmit(payload);
      setSubmittedProject({
        id: result.projectId,
        clientName: payload.clientName,
        projectType: payload.projectType,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      console.error('Submission failed:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to register project. Please try again.';
      setValidationErrors([errorMessage]);
    } finally {
      setIsSubmitting(false);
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
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>

          {/* Heading */}
          <h2 className="text-2xl sm:text-3xl font-bold text-[#34383B] mb-2">
            Project Registered Successfully
          </h2>
          <p className="text-gray-600 text-sm sm:text-base max-w-xl mx-auto mb-8">
            Your project has been successfully registered with INGRAIN.
          </p>

          {/* Registration ID Banner */}
          <div className="bg-[#F5F5F4] border border-gray-300 rounded-xl p-6 max-w-md mx-auto mb-8 text-left">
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
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-gray-100 border border-gray-200 text-xs font-medium text-[#34383B] transition-colors shadow-2xs"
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
                <span className="font-semibold text-[#34383B]">Project Type:</span>{' '}
                {submittedProject.projectType}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white font-semibold text-sm shadow-sm transition-all"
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
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-7">
          {/* FIELD 1 – Client Name */}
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

          {/* FIELD 2 – Client Representative (Repeatable) */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-sm font-semibold text-[#34383B]">
                2. Client Representative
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

          {/* SUBMIT BUTTON SECTION */}
          <div className="pt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-gray-500 order-2 sm:order-1">
              By submitting, this project will be recorded with timestamp and assigned an official Project Registration ID.
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`order-1 sm:order-2 w-full sm:w-auto min-w-[200px] flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm tracking-wide text-white uppercase shadow-md transition-all ${
                isSubmitting
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-[#FF7900] hover:bg-[#E06A00] active:scale-[0.99] cursor-pointer'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>SUBMIT PROJECT</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
