import React, { useState } from 'react';
import {
  ProjectRecord,
  ProjectPayment,
  ProjectProgressLog,
  ProjectManHourLog,
  ProjectExpense,
  ExpenseCategory,
  UserSession,
  AssociateFeeEntry,
} from '../types.ts';
import {
  formatINR,
  formatDateTime,
  calculateProjectCommercialAndJourneyAnalysis,
  calculateProjectFinancials,
} from '../utils/formatters.ts';
import {
  X,
  Building2,
  Calendar,
  Edit3,
  Trash2,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  TrendingUp,
  Compass,
  Hourglass,
  Receipt,
  FileText,
  AlertCircle,
  Briefcase,
  Layers,
  ChevronRight,
  Shield,
  Users,
  FileCheck2,
  ExternalLink,
  Send,
  RefreshCw,
  Settings,
} from 'lucide-react';
import {
  sendProjectToContractPortal,
  getContractStatusBadge,
} from '../services/contractIntegrationService.ts';

interface ProjectDetailsModalProps {
  project: ProjectRecord | null;
  currentUser?: UserSession;
  onClose: () => void;
  onEdit: (project: ProjectRecord) => void;
  onDelete: (project: ProjectRecord) => void;
  onUpdateProject?: (project: ProjectRecord) => Promise<void>;
  onOpenContract?: (contractId: string) => void;
  onSyncContract?: (project: ProjectRecord) => void;
  onOpenIntegrationSettings?: () => void;
}

type DossierTab = 'financials' | 'journey' | 'manhours' | 'expenses' | 'parameters' | 'contract';

export const ProjectDetailsModal: React.FC<ProjectDetailsModalProps> = ({
  project,
  currentUser,
  onClose,
  onEdit,
  onDelete,
  onUpdateProject,
  onOpenContract,
  onSyncContract,
  onOpenIntegrationSettings,
}) => {
  const currentRole = currentUser?.role || 'Admin';
  const isAdmin = currentRole === 'Admin';
  const isDirector = currentRole === 'Director';
  const isEditor = currentRole === 'Editor';
  const canEdit = !isDirector;
  const canDelete = isAdmin;

  const [activeTab, setActiveTab] = useState<DossierTab>('financials');

  // Payment Tracking State
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payAmount, setPayAmount] = useState<number | ''>('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRemarks, setPayRemarks] = useState('');
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  // Project Journey & Timeline State
  const [editStartDate, setEditStartDate] = useState(project?.startDate || '');
  const [editWorkCompletion, setEditWorkCompletion] = useState<number>(
    project?.workCompletionPercentage !== undefined ? project.workCompletionPercentage : 0
  );
  const [progressRemarks, setProgressRemarks] = useState('');
  const [isSavingJourney, setIsSavingJourney] = useState(false);
  const [showJourneyUpdateSuccess, setShowJourneyUpdateSuccess] = useState(false);

  // Man-Hour Logging State
  const [showAddManHours, setShowAddManHours] = useState(false);
  const [mhHours, setMhHours] = useState<number | ''>('');
  const [mhDate, setMhDate] = useState(new Date().toISOString().slice(0, 10));
  const [mhPhase, setMhPhase] = useState('');
  const [mhRemarks, setMhRemarks] = useState('');
  const [isSavingManHours, setIsSavingManHours] = useState(false);

  // Expenses State
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Direct Project Costs');
  const [expAmount, setExpAmount] = useState<number | ''>('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expDescription, setExpDescription] = useState('');
  const [expVendor, setExpVendor] = useState('');
  const [expStatus, setExpStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [isSavingExpense, setIsSavingExpense] = useState(false);

  // Associate Fees State
  const [showAddAssociate, setShowAddAssociate] = useState(false);
  const [assocName, setAssocName] = useState('');
  const [assocAmount, setAssocAmount] = useState<number | ''>('');
  const [editingAssocId, setEditingAssocId] = useState<string | null>(null);
  const [editAssocName, setEditAssocName] = useState('');
  const [editAssocAmount, setEditAssocAmount] = useState<number | ''>('');
  const [isSavingAssociate, setIsSavingAssociate] = useState(false);

  // Contract Integration State
  const [isSendingToContractModal, setIsSendingToContractModal] = useState(false);
  const [contractTransferError, setContractTransferError] = useState<string | null>(null);
  const [transferRequirements, setTransferRequirements] = useState<string[]>([]);

  if (!project) return null;

  const analysis = calculateProjectCommercialAndJourneyAnalysis(project);

  const handleSendToContractFromModal = async () => {
    if (!project || !onUpdateProject) return;
    setIsSendingToContractModal(true);
    setContractTransferError(null);
    setTransferRequirements([]);
    try {
      const res = await sendProjectToContractPortal(project);
      if (res.success && res.contract_id) {
        const updatedProject: ProjectRecord = {
          ...project,
          contractId: res.contract_id,
          contractUrl: res.contract_url || `https://contracts.ingrain.in/proposals/${res.contract_id}`,
          contractStatus: res.status || 'Contract Draft Created',
          contractSentAt: new Date().toISOString(),
          contractSnapshot: res.transfer_snapshot || {},
          updatedAt: new Date().toISOString(),
        };
        await onUpdateProject(updatedProject);
      } else {
        setContractTransferError(res.message || 'Failed to connect to Contract Portal.');
        if (res.requirements && res.requirements.length > 0) {
          setTransferRequirements(res.requirements);
        }
      }
    } catch (err: any) {
      setContractTransferError(err.message || 'Error sending to Contract Portal.');
    } finally {
      setIsSendingToContractModal(false);
    }
  };

  // -------------------------------------------------------------
  // Payment Handlers
  // -------------------------------------------------------------
  const handleAddPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (payAmount === '' || Number(payAmount) <= 0 || !onUpdateProject) return;

    setIsSavingPayment(true);
    try {
      const newPayment: ProjectPayment = {
        id: `pay-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        amount: Number(payAmount),
        date: payDate,
        remarks: payRemarks.trim(),
        recordedBy: 'Admin',
        createdAt: new Date().toISOString(),
      };

      const updatedPayments = [...(project.payments || []), newPayment];
      const updatedTotalReceived = analysis.feesReceivedTillDate + Number(payAmount);
      const totalFeesVal = typeof project.totalFees === 'number' ? project.totalFees : null;
      const updatedBalance = totalFeesVal !== null ? totalFeesVal - updatedTotalReceived : null;

      const fin = calculateProjectFinancials({
        ...project,
        payments: updatedPayments,
        totalFees: project.totalFees,
      });

      const updatedProject: ProjectRecord = {
        ...project,
        payments: updatedPayments,
        feesReceivedTillDate: updatedTotalReceived,
        balanceRemaining: updatedBalance !== null ? updatedBalance : '',
        paymentStatus: fin.paymentStatus,
        updatedAt: new Date().toISOString(),
      };

      await onUpdateProject(updatedProject);
      setPayAmount('');
      setPayRemarks('');
      setShowAddPayment(false);
    } catch (err) {
      console.error('Failed to add payment:', err);
    } finally {
      setIsSavingPayment(false);
    }
  };

  // -------------------------------------------------------------
  // Associate Fees Handlers
  // -------------------------------------------------------------
  const handleAddAssociate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assocName.trim() || assocAmount === '' || Number(assocAmount) < 0 || !onUpdateProject) return;

    setIsSavingAssociate(true);
    try {
      const newEntry: AssociateFeeEntry = {
        id: `assoc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        name: assocName.trim(),
        amount: Number(assocAmount),
        createdAt: new Date().toISOString(),
      };

      const currentList = Array.isArray(project.associateFees) ? project.associateFees : [];
      const updatedList = [...currentList, newEntry];

      await onUpdateProject({
        ...project,
        paymentStatus: project.paymentStatus || analysis.paymentStatus || 'Not Invoiced',
        associateFees: updatedList,
        updatedAt: new Date().toISOString(),
      });

      setAssocName('');
      setAssocAmount('');
      setShowAddAssociate(false);
    } catch (err) {
      console.error('Failed to add associate fee:', err);
    } finally {
      setIsSavingAssociate(false);
    }
  };

  const handleStartEditAssociate = (item: AssociateFeeEntry) => {
    setEditingAssocId(item.id);
    setEditAssocName(item.name);
    setEditAssocAmount(item.amount);
  };

  const handleSaveEditAssociate = async (id: string) => {
    if (!editAssocName.trim() || editAssocAmount === '' || Number(editAssocAmount) < 0 || !onUpdateProject) return;

    setIsSavingAssociate(true);
    try {
      const currentList = Array.isArray(project.associateFees) ? project.associateFees : [];
      const updatedList = currentList.map((item) =>
        item.id === id
          ? { ...item, name: editAssocName.trim(), amount: Number(editAssocAmount) }
          : item
      );

      await onUpdateProject({
        ...project,
        paymentStatus: project.paymentStatus || analysis.paymentStatus || 'Not Invoiced',
        associateFees: updatedList,
        updatedAt: new Date().toISOString(),
      });

      setEditingAssocId(null);
      setEditAssocName('');
      setEditAssocAmount('');
    } catch (err) {
      console.error('Failed to edit associate fee:', err);
    } finally {
      setIsSavingAssociate(false);
    }
  };

  const handleRemoveAssociate = async (id: string) => {
    if (!onUpdateProject) return;
    if (!window.confirm('Are you sure you want to remove this associate fee entry?')) return;

    setIsSavingAssociate(true);
    try {
      const currentList = Array.isArray(project.associateFees) ? project.associateFees : [];
      const updatedList = currentList.filter((item) => item.id !== id);

      await onUpdateProject({
        ...project,
        paymentStatus: project.paymentStatus || analysis.paymentStatus || 'Not Invoiced',
        associateFees: updatedList,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Failed to remove associate fee:', err);
    } finally {
      setIsSavingAssociate(false);
    }
  };

  // -------------------------------------------------------------
  // Journey & Progress Handlers
  // -------------------------------------------------------------
  const handleSaveJourneyProgress = async () => {
    if (!onUpdateProject) return;
    setIsSavingJourney(true);
    try {
      const newHistoryItem: ProjectProgressLog = {
        id: `prog-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        percentage: Number(editWorkCompletion),
        remarks: progressRemarks.trim() || `Progress updated to ${editWorkCompletion}%`,
        updatedBy: 'Admin',
        createdAt: new Date().toISOString(),
      };

      const updatedHistory = [newHistoryItem, ...(project.progressHistory || [])];

      const updatedProject: ProjectRecord = {
        ...project,
        startDate: editStartDate ? editStartDate.trim() : '',
        workCompletionPercentage: Number(editWorkCompletion),
        progressHistory: updatedHistory,
        paymentStatus: project.paymentStatus || analysis.paymentStatus || 'Not Invoiced',
        updatedAt: new Date().toISOString(),
      };

      await onUpdateProject(updatedProject);
      setProgressRemarks('');
      setShowJourneyUpdateSuccess(true);
      setTimeout(() => setShowJourneyUpdateSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update project progress:', err);
    } finally {
      setIsSavingJourney(false);
    }
  };

  // -------------------------------------------------------------
  // Man-Hour Logging Handlers
  // -------------------------------------------------------------
  const handleAddManHoursSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mhHours === '' || Number(mhHours) <= 0 || !onUpdateProject) return;

    setIsSavingManHours(true);
    try {
      const newLog: ProjectManHourLog = {
        id: `mh-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        date: mhDate,
        hours: Number(mhHours),
        phaseOrRole: mhPhase.trim() || 'General Drafting/Design',
        remarks: mhRemarks.trim(),
        loggedBy: 'Admin',
        createdAt: new Date().toISOString(),
      };

      const updatedLogs = [newLog, ...(project.manHoursLogs || [])];
      const newTotalConsumed = updatedLogs.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

      const updatedProject: ProjectRecord = {
        ...project,
        manHoursLogs: updatedLogs,
        manHoursConsumed: newTotalConsumed,
        paymentStatus: project.paymentStatus || analysis.paymentStatus || 'Not Invoiced',
        updatedAt: new Date().toISOString(),
      };

      await onUpdateProject(updatedProject);
      setMhHours('');
      setMhPhase('');
      setMhRemarks('');
      setShowAddManHours(false);
    } catch (err) {
      console.error('Failed to add man-hour log:', err);
    } finally {
      setIsSavingManHours(false);
    }
  };

  // -------------------------------------------------------------
  // Expense Logging Handlers
  // -------------------------------------------------------------
  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (expAmount === '' || Number(expAmount) <= 0 || !onUpdateProject) return;

    setIsSavingExpense(true);
    try {
      const newExp: ProjectExpense = {
        id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        date: expDate,
        category: expCategory,
        amount: Number(expAmount),
        description: expDescription.trim() || expCategory,
        vendorOrPayee: expVendor.trim(),
        status: expStatus,
        recordedBy: 'Admin',
        createdAt: new Date().toISOString(),
      };

      const updatedExpenses = [newExp, ...(project.expenses || [])];

      const updatedProject: ProjectRecord = {
        ...project,
        expenses: updatedExpenses,
        paymentStatus: project.paymentStatus || analysis.paymentStatus || 'Not Invoiced',
        updatedAt: new Date().toISOString(),
      };

      await onUpdateProject(updatedProject);
      setExpAmount('');
      setExpDescription('');
      setExpVendor('');
      setShowAddExpense(false);
    } catch (err) {
      console.error('Failed to add project expense:', err);
    } finally {
      setIsSavingExpense(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 my-auto">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm font-black">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
                  Project Dossier & Intelligence
                </span>
                <span className="text-gray-400">•</span>
                <span className="text-xs text-gray-300 font-medium">Team {project.team || 'Unassigned'}</span>
                {isDirector && (
                  <>
                    <span className="text-gray-400">•</span>
                    <span className="text-[10px] bg-blue-500/30 text-blue-200 px-2 py-0.5 rounded font-bold border border-blue-400/30">
                      Director (Read-Only)
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold font-mono text-white flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{project.projectId}</span>
                <span className="text-sm font-normal text-gray-300 truncate max-w-[280px]">
                  {project.clientName}
                </span>
                {project.projectCode && project.projectCode.trim() ? (
                  <span className="text-xs font-mono bg-white/10 px-2 py-0.5 rounded text-orange-200">
                    Code: {project.projectCode}
                  </span>
                ) : (
                  <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-gray-400 italic">
                    Code: Not Assigned
                  </span>
                )}
                {project.projectName && project.projectName.trim() && (
                  <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-gray-200 font-sans">
                    {project.projectName}
                  </span>
                )}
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

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-1 px-4 sm:px-6 bg-gray-100 border-b border-gray-200 overflow-x-auto text-xs shrink-0 select-none">
          <button
            type="button"
            onClick={() => setActiveTab('financials')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'financials'
                ? 'border-[#FF7900] text-[#FF7900] bg-white'
                : 'border-transparent text-gray-600 hover:text-[#34383B]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Fees & Payment Tracking</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('journey')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'journey'
                ? 'border-[#FF7900] text-[#FF7900] bg-white'
                : 'border-transparent text-gray-600 hover:text-[#34383B]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Project Journey & Progress</span>
            {analysis.burnRateAlert && (
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('manhours')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'manhours'
                ? 'border-[#FF7900] text-[#FF7900] bg-white'
                : 'border-transparent text-gray-600 hover:text-[#34383B]'
            }`}
          >
            <Hourglass className="w-3.5 h-3.5" />
            <span>Man-Hours Tracking</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'expenses'
                ? 'border-[#FF7900] text-[#FF7900] bg-white'
                : 'border-transparent text-gray-600 hover:text-[#34383B]'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Costs & Expenses</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('parameters')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'parameters'
                ? 'border-[#FF7900] text-[#FF7900] bg-white'
                : 'border-transparent text-gray-600 hover:text-[#34383B]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Full 23 Parameters</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contract')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'contract'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-gray-600 hover:text-[#34383B]'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Contract & Proposals</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getContractStatusBadge(
                project.contractStatus || 'Not Sent to Contract'
              )}`}
            >
              {project.contractStatus || 'Not Sent to Contract'}
            </span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm text-[#34383B]">
          {/* Quick Context Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 p-3.5 rounded-xl bg-[#F5F5F4] border border-gray-200 text-xs">
            <div>
              <span className="text-gray-500 font-medium block">Client Name</span>
              <span className="font-bold text-[#34383B] text-sm truncate block">{project.clientName}</span>
            </div>
            <div>
              <span className="text-gray-500 font-medium block">Project Code</span>
              <span className="font-bold font-mono text-sm block">
                {project.projectCode && project.projectCode.trim() ? (
                  <span className="text-[#34383B]">{project.projectCode}</span>
                ) : (
                  <span className="text-gray-400 italic font-sans text-xs">Not Assigned</span>
                )}
              </span>
            </div>
            <div>
              <span className="text-gray-500 font-medium block">Project Name</span>
              <span className="font-semibold text-sm truncate block" title={project.projectName}>
                {project.projectName && project.projectName.trim() ? (
                  <span className="text-[#34383B]">{project.projectName}</span>
                ) : (
                  <span className="text-gray-400 italic text-xs">Not Assigned</span>
                )}
              </span>
            </div>
            <div>
              <span className="text-gray-500 font-medium block">Project Type / Sector</span>
              <span className="font-semibold text-gray-800 truncate block">
                {project.projectType} • {project.sector || 'General'}
              </span>
            </div>
            <div>
              <span className="text-gray-500 font-medium block">Location / City</span>
              <span className="font-semibold text-gray-800 truncate block">
                {project.location ? `${project.location}, ` : ''}{project.city || 'India'}
              </span>
            </div>
            <div>
              <span className="text-gray-500 font-medium block">Partner In Charge</span>
              <span className="font-bold text-[#FF7900] block">{project.partnerInCharge || 'Unassigned'}</span>
            </div>
            <div>
              <span className="text-gray-500 font-medium block">Contract Portal</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${getContractStatusBadge(
                    project.contractStatus || 'Not Sent to Contract'
                  )}`}
                >
                  {project.contractStatus || 'Not Sent to Contract'}
                </span>
                {project.contractId && onOpenContract && (
                  <button
                    type="button"
                    onClick={() => onOpenContract(project.contractId!)}
                    className="p-1 rounded hover:bg-indigo-100 text-indigo-700 transition-colors"
                    title="Open Contract Record"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* TAB 1: FEES & PAYMENT TRACKING (Requirement 3) */}
          {/* ========================================================= */}
          {activeTab === 'financials' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-orange-50/40 border-2 border-orange-200/80 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 pb-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#FF7900]" />
                    <h4 className="font-bold text-base text-[#34383B]">
                      Fees & Payment Tracking
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        analysis.paymentStatus === 'Fully Paid'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : analysis.paymentStatus === 'Partially Paid'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : analysis.paymentStatus === 'Overpaid'
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : 'bg-gray-100 text-gray-700 border border-gray-200'
                      }`}
                    >
                      {analysis.paymentStatus}
                    </span>
                  </div>
                </div>

                {/* Overpayment Alert */}
                {analysis.isOverpaid && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>
                      <strong>Overpayment Notice:</strong> Total fees received exceed total contracted fees by{' '}
                      <strong>{formatINR(Math.abs(analysis.balanceRemaining || 0))}</strong>.
                    </span>
                  </div>
                )}

                {/* 10 Core Financial Calculations Display (Requirement 3) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {/* 1. Total Fees */}
                  <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                      1. Total Fees
                    </span>
                    <span className="text-xl font-black text-[#34383B] mt-1 block">
                      {analysis.totalFees !== null ? formatINR(analysis.totalFees) : 'Not Specified'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-0.5 block">From Field 17 (Total Fees)</span>
                  </div>

                  {/* 9. Fees Received Till Date */}
                  <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                      9. Fees Received Till Date
                    </span>
                    <span className="text-xl font-black text-emerald-600 mt-1 block">
                      {formatINR(analysis.feesReceivedTillDate)}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-0.5 block">
                      {analysis.totalPaymentsCount > 0
                        ? `From ${analysis.totalPaymentsCount} recorded payment(s)`
                        : 'Direct payment record'}
                    </span>
                  </div>

                  {/* 10. Balance Remaining */}
                  <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                      10. Balance Remaining
                    </span>
                    <span
                      className={`text-xl font-black mt-1 block ${
                        analysis.isOverpaid
                          ? 'text-red-600'
                          : (analysis.balanceRemaining || 0) === 0 && analysis.totalFees !== null
                          ? 'text-emerald-600'
                          : 'text-[#FF7900]'
                      }`}
                    >
                      {analysis.balanceRemaining !== null
                        ? formatINR(analysis.balanceRemaining)
                        : '—'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-0.5 block">
                      Total Fees − Fees Received Till Date
                    </span>
                  </div>
                </div>

                {/* BD & Source Commercial Allocations (Fields 2 through 8) */}
                <div className="bg-white p-4 rounded-xl border border-orange-200/80 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      BD & Source Allocation Breakdown
                    </span>
                    <span className="text-[11px] text-gray-400">Calculated independently on original Total Fees</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {/* 2 & 3 & 4. BD Team, BD %, BD Amount */}
                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <span className="text-gray-500 block text-[11px]">2. BD Team</span>
                      <span className="font-bold text-gray-800 text-sm block">Team {analysis.bdTeam}</span>
                      <div className="mt-2 pt-2 border-t border-gray-200/80">
                        <span className="text-gray-500 block text-[11px]">3. BD Percentage</span>
                        <span className="font-bold text-[#FF7900] block">
                          {analysis.bdPercentage !== null ? `${analysis.bdPercentage}%` : 'Not Specified'}
                        </span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-gray-200/80">
                        <span className="text-gray-500 block text-[11px]">4. Calculated BD Amount</span>
                        <span className="font-black text-gray-900 text-sm block">
                          {analysis.bdAmount !== null ? formatINR(analysis.bdAmount) : 'Not Available'}
                        </span>
                      </div>
                    </div>

                    {/* 5 & 6 & 7. Source Name, Source %, Source Amount */}
                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <span className="text-gray-500 block text-[11px]">5. Source Name</span>
                      <span className="font-bold text-gray-800 text-sm block truncate">{analysis.sourceName}</span>
                      <div className="mt-2 pt-2 border-t border-gray-200/80">
                        <span className="text-gray-500 block text-[11px]">6. Source Percentage</span>
                        <span className="font-bold text-[#FF7900] block">
                          {analysis.sourcePercentage !== null ? `${analysis.sourcePercentage}%` : 'Not Specified'}
                        </span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-gray-200/80">
                        <span className="text-gray-500 block text-[11px]">7. Calculated Source Amount</span>
                        <span className="font-black text-gray-900 text-sm block">
                          {analysis.sourceAmount !== null ? formatINR(analysis.sourceAmount) : 'Not Available'}
                        </span>
                      </div>
                    </div>

                    {/* Total Allocations */}
                    <div className="p-3 bg-orange-50/60 rounded-lg border border-orange-200">
                      <span className="text-gray-600 block text-[11px] font-semibold">Total Allocations</span>
                      <span className="font-black text-xl text-[#FF7900] mt-1 block">
                        {analysis.totalAllocations !== null
                          ? formatINR(analysis.totalAllocations)
                          : 'Not Available'}
                      </span>
                      <span className="text-[10px] text-gray-500 mt-1.5 block">
                        Formula: BD Amount + Source Amount + Total Associate Fees
                      </span>
                      {analysis.totalAssociateFees > 0 && (
                        <span className="inline-block mt-1 text-[10px] bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded font-semibold">
                          Incl. {formatINR(analysis.totalAssociateFees)} Assoc. Fees
                        </span>
                      )}
                    </div>

                    {/* Fees After Allocations */}
                    <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200">
                      <span className="text-gray-600 block text-[11px] font-semibold">
                        Fees After Allocations
                      </span>
                      <span className="font-black text-xl text-blue-900 mt-1 block">
                        {analysis.feesAfterAllocations !== null
                          ? formatINR(analysis.feesAfterAllocations)
                          : 'Not Available'}
                      </span>
                      <span className="text-[10px] text-gray-500 mt-1.5 block">
                        Formula: Total Project Fees − Total Allocations
                      </span>
                    </div>
                  </div>
                </div>

                {/* ========================================================= */}
                {/* ASSOCIATE FEES SECTION (Below BD & Source Allocation)     */}
                {/* ========================================================= */}
                <div className="bg-white p-4 rounded-xl border border-orange-200/80 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#FF7900]" />
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-800">
                        Associate Fees
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gray-700 bg-orange-50 px-2.5 py-1 rounded-md border border-orange-200">
                        Total Associate Fees:{' '}
                        <span className="text-[#FF7900]">
                          {formatINR(analysis.totalAssociateFees)}
                        </span>
                      </span>
                      {onUpdateProject && canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddAssociate(!showAddAssociate);
                            setAssocName('');
                            setAssocAmount('');
                          }}
                          className="text-xs font-semibold text-[#FF7900] hover:text-[#E06A00] flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1 rounded-md border border-orange-300 hover:border-[#FF7900] shadow-2xs transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{showAddAssociate ? 'Cancel' : '+ Add Another Associate'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Add Associate Form */}
                  {showAddAssociate && (
                    <form
                      onSubmit={handleAddAssociate}
                      className="p-3 bg-orange-50/50 rounded-lg border border-orange-300 shadow-2xs space-y-3"
                    >
                      <div className="text-xs font-semibold text-gray-800 flex items-center justify-between">
                        <span>New Associate Fee Entry</span>
                        <span className="text-[10px] text-gray-500 font-normal">Allocates fee to external associate partner</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-medium text-gray-600 block mb-1">
                            Associate Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Structure Consultant / Design Associate"
                            value={assocName}
                            onChange={(e) => setAssocName(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-xs bg-white text-gray-900 outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-medium text-gray-600 block mb-1">
                            Associate Fees (₹) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            required
                            placeholder="e.g. 650000"
                            value={assocAmount}
                            onChange={(e) => setAssocAmount(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-xs bg-white text-gray-900 outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddAssociate(false);
                            setAssocName('');
                            setAssocAmount('');
                          }}
                          className="px-3 py-1 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingAssociate}
                          className="px-3.5 py-1 rounded-lg text-xs font-semibold bg-[#FF7900] hover:bg-[#E06A00] text-white cursor-pointer shadow-2xs disabled:opacity-50"
                        >
                          {isSavingAssociate ? 'Saving...' : 'Save Associate'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Associates List */}
                  {analysis.associateFeesList && analysis.associateFeesList.length > 0 ? (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden bg-white">
                      <div className="grid grid-cols-12 bg-gray-50 px-3 py-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                        <div className="col-span-6">Associate Name</div>
                        <div className="col-span-4 text-right">Associate Fees (₹)</div>
                        <div className="col-span-2 text-right">Actions</div>
                      </div>
                      {analysis.associateFeesList.map((assoc) => (
                        <div key={assoc.id} className="p-3 hover:bg-gray-50/70 transition-colors">
                          {editingAssocId === assoc.id ? (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <div className="sm:col-span-6">
                                <input
                                  type="text"
                                  value={editAssocName}
                                  onChange={(e) => setEditAssocName(e.target.value)}
                                  className="w-full px-2.5 py-1 text-xs border border-[#FF7900] rounded bg-white text-gray-900 outline-none"
                                  placeholder="Associate Name"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={editAssocAmount}
                                  onChange={(e) => setEditAssocAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                  className="w-full px-2.5 py-1 text-xs border border-[#FF7900] rounded bg-white text-gray-900 text-right outline-none"
                                  placeholder="Fee Amount (₹)"
                                />
                              </div>
                              <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isSavingAssociate}
                                  onClick={() => handleSaveEditAssociate(assoc.id)}
                                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                                  title="Save Changes"
                                >
                                  Save
                                </button>
                                <span className="text-gray-300">|</span>
                                <button
                                  type="button"
                                  onClick={() => setEditingAssocId(null)}
                                  className="text-xs text-gray-500 hover:text-gray-700 cursor-pointer"
                                  title="Cancel"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-12 items-center text-xs">
                              <div className="col-span-6 font-semibold text-gray-800 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#FF7900]"></span>
                                <span className="truncate">{assoc.name}</span>
                              </div>
                              <div className="col-span-4 text-right font-black text-gray-900">
                                {formatINR(assoc.amount)}
                              </div>
                              <div className="col-span-2 flex items-center justify-end gap-1">
                                {canEdit ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditAssociate(assoc)}
                                      className="p-1 text-gray-400 hover:text-[#FF7900] rounded hover:bg-orange-50 cursor-pointer transition-colors"
                                      title="Edit Associate"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveAssociate(assoc.id)}
                                      className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer transition-colors"
                                      title="Remove Associate"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-[10px] text-gray-400">View Only</span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 px-3 text-center rounded-lg border border-dashed border-gray-300 bg-gray-50/50 text-xs text-gray-500">
                      <span>No associate fees added yet. Click </span>
                      <strong className="text-[#FF7900] font-semibold">+ Add Another Associate</strong>
                      <span> to allocate fees to project associates.</span>
                    </div>
                  )}
                </div>

                {/* Payment History List & Add Form */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#FF7900]" />
                      <span>Payment History & Audit Trail ({project.payments?.length || 0})</span>
                    </span>
                    {onUpdateProject && canEdit && (
                      <button
                        type="button"
                        onClick={() => setShowAddPayment(!showAddPayment)}
                        className="text-xs font-semibold text-[#FF7900] hover:text-[#E06A00] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showAddPayment ? 'Cancel' : 'Record New Payment'}</span>
                      </button>
                    )}
                  </div>

                  {/* Add Payment Form */}
                  {showAddPayment && (
                    <form
                      onSubmit={handleAddPaymentSubmit}
                      className="p-3.5 bg-white rounded-xl border border-orange-300 shadow-sm mb-3 space-y-3 animate-in fade-in"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">
                            Payment Amount (₹) *
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="any"
                            required
                            value={payAmount}
                            onChange={(e) =>
                              setPayAmount(e.target.value === '' ? '' : parseFloat(e.target.value))
                            }
                            placeholder="e.g. 500000"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">
                            Payment Date *
                          </label>
                          <input
                            type="date"
                            required
                            value={payDate}
                            onChange={(e) => setPayDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">
                            Remarks / Reference
                          </label>
                          <input
                            type="text"
                            value={payRemarks}
                            onChange={(e) => setPayRemarks(e.target.value)}
                            placeholder="e.g. Invoice #04 / RTGS"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddPayment(false)}
                          className="px-3 py-1 rounded text-xs text-gray-600 hover:bg-gray-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingPayment}
                          className="px-3.5 py-1 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-semibold rounded shadow-xs cursor-pointer"
                        >
                          {isSavingPayment ? 'Recording...' : 'Save Payment'}
                        </button>
                      </div>
                    </form>
                  )}

                  {project.payments && project.payments.length > 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[#34383B] text-white">
                          <tr>
                            <th className="p-2.5 font-semibold">Payment Date</th>
                            <th className="p-2.5 font-semibold">Amount (₹)</th>
                            <th className="p-2.5 font-semibold">Remarks</th>
                            <th className="p-2.5 font-semibold">Recorded By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {project.payments.map((pay) => (
                            <tr key={pay.id} className="hover:bg-orange-50/40">
                              <td className="p-2.5 font-mono text-gray-700 font-semibold">{pay.date}</td>
                              <td className="p-2.5 font-bold text-emerald-700 font-mono">
                                {formatINR(pay.amount)}
                              </td>
                              <td className="p-2.5 text-gray-600">{pay.remarks || '—'}</td>
                              <td className="p-2.5 text-gray-400">{pay.recordedBy || 'Admin'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No individual payment entries recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: PROJECT JOURNEY & PROGRESS (Requirement 4) */}
          {/* ========================================================= */}
          {activeTab === 'journey' && (
            <div className="space-y-6">
              {/* Alert diagnostic banners */}
              {analysis.burnRateAlert && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-red-800">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-sm text-red-900">High Man-Hour Burn Rate Warning</h5>
                    <p className="mt-0.5">
                      Man-hours consumed (<strong>{analysis.manHoursConsumptionPercentage}%</strong>) significantly
                      outpace actual work completed (<strong>{analysis.workCompletionPercentage}%</strong>).
                      Project risks exhausting its allocated hours before completion.
                    </p>
                  </div>
                </div>
              )}

              {analysis.scheduleStatus === 'Behind Schedule' && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-800">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-sm text-amber-900">Project Behind Schedule</h5>
                    <p className="mt-0.5">
                      Planned project tenure elapsed (<strong>{analysis.tenureElapsedPercentage}%</strong>) exceeds
                      actual work completed (<strong>{analysis.workCompletionPercentage}%</strong>) by{' '}
                      <strong>{Math.round(analysis.scheduleLag || 0)}%</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Visual Project Journey (Requirement 4C) */}
              <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h4 className="font-bold text-base text-[#34383B] flex items-center gap-2">
                      <Compass className="w-5 h-5 text-[#FF7900]" />
                      <span>Visual Project Journey & Pace Comparison</span>
                    </h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Multi-dimensional comparison across planned duration, deliverable completion, and hour burn
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      analysis.scheduleStatus === 'Ahead of Schedule'
                        ? 'bg-blue-100 text-blue-800'
                        : analysis.scheduleStatus === 'On Track'
                        ? 'bg-emerald-100 text-emerald-800'
                        : analysis.scheduleStatus === 'Behind Schedule'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {analysis.scheduleStatus}
                  </span>
                </div>

                {/* Synchronized 3-Bar Comparison */}
                <div className="space-y-4">
                  {/* Bar 1: Timeline Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-500" />
                        <span>1. Timeline Progress (Tenure Elapsed)</span>
                      </span>
                      <span className="font-mono font-bold text-gray-800">
                        {analysis.tenureElapsedPercentage !== null
                          ? `${analysis.tenureElapsedPercentage}%`
                          : 'Start Date Needed'}
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          analysis.isOverdue ? 'bg-red-600' : 'bg-gray-600'
                        }`}
                        style={{ width: `${Math.min(100, analysis.tenureElapsedPercentage || 0)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Start: {analysis.startDate || 'Not Set'}</span>
                      <span>
                        {analysis.isOverdue
                          ? `Overdue by ${Math.abs(analysis.timeRemainingDays || 0)} days`
                          : `Remaining: ${analysis.timeRemainingDays ?? '—'} days`}
                      </span>
                      <span>Planned End: {analysis.plannedEndDate || '—'}</span>
                    </div>
                  </div>

                  {/* Bar 2: Work Completion Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>2. Work Completion Progress (Actual Deliverables)</span>
                      </span>
                      <span className="font-mono font-black text-emerald-700 text-sm">
                        {analysis.workCompletionPercentage}%
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${analysis.workCompletionPercentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>0% Kickoff</span>
                      <span>Milestones Completed</span>
                      <span>100% Handover</span>
                    </div>
                  </div>

                  {/* Bar 3: Man-Hour Consumption */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                        <Hourglass className="w-3.5 h-3.5 text-[#FF7900]" />
                        <span>3. Man-Hour Consumption</span>
                      </span>
                      <span className="font-mono font-bold text-[#FF7900]">
                        {analysis.manHoursConsumptionPercentage !== null
                          ? `${analysis.manHoursConsumptionPercentage}%`
                          : `${analysis.manHoursConsumed} Hours Used`}
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          analysis.burnRateAlert ? 'bg-red-500' : 'bg-[#FF7900]'
                        }`}
                        style={{
                          width: `${Math.min(100, analysis.manHoursConsumptionPercentage || 0)}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Consumed: {analysis.manHoursConsumed} Hours</span>
                      <span>
                        {analysis.manHoursRemaining !== null
                          ? `Remaining: ${analysis.manHoursRemaining} Hours`
                          : 'Budget not set'}
                      </span>
                      <span>Allowed: {analysis.manHoursAllowed ?? '—'} Hours</span>
                    </div>
                  </div>
                </div>

                {/* Forecasting & Velocity Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                    <span className="text-gray-500 block text-[11px]">Forecasted Finish Date</span>
                    <span className="font-bold text-gray-800 text-sm block mt-0.5">
                      {analysis.projectedCompletionDate || 'Pace Calibrating...'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      Based on current velocity of progress
                    </span>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                    <span className="text-gray-500 block text-[11px]">Projected Total Man-Hours</span>
                    <span className="font-bold text-gray-800 text-sm block mt-0.5">
                      {analysis.projectedTotalManHours
                        ? `${analysis.projectedTotalManHours} Hours`
                        : 'Calibrating...'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      Estimated hours needed at 100% completion
                    </span>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                    <span className="text-gray-500 block text-[11px]">Billing Realization Lag</span>
                    <span
                      className={`font-bold text-sm block mt-0.5 ${
                        analysis.collectionLagAlert ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {analysis.collectionLagAlert ? 'Payment Lagging Behind Work' : 'Billing Synchronized'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      Received: {formatINR(analysis.feesReceivedTillDate)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Admin Timeline & Completion Controls (Requirements 4A & 4B) */}
              <div className="p-5 rounded-2xl bg-[#F5F5F4] border border-gray-300 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <h4 className="font-bold text-sm text-[#34383B] flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-[#FF7900]" />
                    <span>Update Project Timeline & Work Completion</span>
                  </h4>
                  {showJourneyUpdateSuccess && (
                    <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 animate-in fade-in">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Updated successfully!</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* 4A: Project Start Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700 block">
                      Project Start Date
                    </label>
                    <input
                      type="date"
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs bg-white focus:border-[#FF7900] focus:outline-none"
                    />
                    <p className="text-[11px] text-gray-500">
                      Planned End Date will be automatically derived from Tenure ({analysis.tenureYears ?? '—'} Years).
                    </p>
                  </div>

                  {/* 4B: Work Completion Percentage */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Project Work Completed (%): <strong className="text-[#FF7900]">{editWorkCompletion}%</strong>
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={editWorkCompletion}
                        onChange={(e) => setEditWorkCompletion(Number(e.target.value))}
                        className="flex-1 accent-[#FF7900]"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={editWorkCompletion}
                        onChange={(e) =>
                          setEditWorkCompletion(
                            Math.min(100, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                        className="w-16 px-2 py-1 rounded border border-gray-300 text-xs text-center font-bold font-mono bg-white"
                      />
                    </div>
                    {/* Quick Select Buttons */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[0, 10, 25, 50, 75, 90, 100].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setEditWorkCompletion(pct)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                            editWorkCompletion === pct
                              ? 'bg-[#FF7900] text-white'
                              : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">
                    Progress Update Remarks / Milestone Note
                  </label>
                  <input
                    type="text"
                    value={progressRemarks}
                    onChange={(e) => setProgressRemarks(e.target.value)}
                    placeholder="e.g. Schematic drawings submitted and approved by client."
                    className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white focus:border-[#FF7900] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={handleSaveJourneyProgress}
                      disabled={isSavingJourney}
                      className="px-4 py-2 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer transition-colors"
                    >
                      {isSavingJourney ? 'Saving Progress...' : 'Save Journey Update'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg font-medium">
                      Director Access: Timeline and progress editing is disabled.
                    </span>
                  )}
                </div>

                {/* Progress History Table */}
                {project.progressHistory && project.progressHistory.length > 0 && (
                  <div className="pt-3 border-t border-gray-200 space-y-2">
                    <span className="text-xs font-bold text-gray-600 uppercase tracking-wider block">
                      Progress Audit History
                    </span>
                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden max-h-40 overflow-y-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-gray-100 text-gray-600 border-b border-gray-200">
                          <tr>
                            <th className="p-2 font-semibold">Date</th>
                            <th className="p-2 font-semibold">Completion %</th>
                            <th className="p-2 font-semibold">Remarks</th>
                            <th className="p-2 font-semibold">Logged By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {project.progressHistory.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50">
                              <td className="p-2 font-mono text-gray-500">{item.date}</td>
                              <td className="p-2 font-bold text-emerald-700">{item.percentage}%</td>
                              <td className="p-2 text-gray-700">{item.remarks}</td>
                              <td className="p-2 text-gray-400">{item.updatedBy || 'Admin'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: MAN-HOURS TRACKING (Requirement 5) */}
          {/* ========================================================= */}
          {activeTab === 'manhours' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
                    Man-Hours Allowed
                  </span>
                  <span className="text-2xl font-black text-[#34383B] mt-1 block">
                    {analysis.manHoursAllowed !== null ? `${analysis.manHoursAllowed} hrs` : 'Not Specified'}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5 block">From Field (Man-Hours Allowed)</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
                    Man-Hours Consumed
                  </span>
                  <span
                    className={`text-2xl font-black mt-1 block ${
                      analysis.isManHoursExceeded ? 'text-red-600' : 'text-[#FF7900]'
                    }`}
                  >
                    {analysis.manHoursConsumed} hrs
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5 block">
                    {analysis.manHoursConsumptionPercentage !== null
                      ? `${analysis.manHoursConsumptionPercentage}% of budget consumed`
                      : 'Logged working hours'}
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
                    Hours Remaining
                  </span>
                  <span
                    className={`text-2xl font-black mt-1 block ${
                      (analysis.manHoursRemaining || 0) < 0
                        ? 'text-red-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {analysis.manHoursRemaining !== null ? `${analysis.manHoursRemaining} hrs` : '—'}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5 block">
                    Allowed − Consumed
                  </span>
                </div>
              </div>

              {/* Log Man-Hours Action */}
              <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h4 className="font-bold text-sm text-[#34383B] flex items-center gap-2">
                    <Hourglass className="w-4 h-4 text-[#FF7900]" />
                    <span>Man-Hour Time Logs ({project.manHoursLogs?.length || 0})</span>
                  </h4>
                  {onUpdateProject && canEdit && (
                    <button
                      type="button"
                      onClick={() => setShowAddManHours(!showAddManHours)}
                      className="px-3 py-1.5 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddManHours ? 'Cancel' : 'Log Working Hours'}</span>
                    </button>
                  )}
                </div>

                {showAddManHours && (
                  <form
                    onSubmit={handleAddManHoursSubmit}
                    className="p-4 bg-orange-50/50 rounded-xl border border-orange-200 space-y-3 animate-in fade-in"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Date *</label>
                        <input
                          type="date"
                          required
                          value={mhDate}
                          onChange={(e) => setMhDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Hours Logged *</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          required
                          value={mhHours}
                          onChange={(e) =>
                            setMhHours(e.target.value === '' ? '' : parseFloat(e.target.value))
                          }
                          placeholder="e.g. 8.5"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Role / Phase</label>
                        <input
                          type="text"
                          value={mhPhase}
                          onChange={(e) => setMhPhase(e.target.value)}
                          placeholder="e.g. Structural BIM / 3D Render"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Remarks</label>
                        <input
                          type="text"
                          value={mhRemarks}
                          onChange={(e) => setMhRemarks(e.target.value)}
                          placeholder="e.g. Elevation detailing"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddManHours(false)}
                        className="px-3 py-1 rounded text-xs text-gray-600 hover:bg-gray-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingManHours}
                        className="px-3.5 py-1 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded cursor-pointer"
                      >
                        {isSavingManHours ? 'Logging...' : 'Save Log'}
                      </button>
                    </div>
                  </form>
                )}

                {project.manHoursLogs && project.manHoursLogs.length > 0 ? (
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#34383B] text-white">
                        <tr>
                          <th className="p-2.5 font-semibold">Date</th>
                          <th className="p-2.5 font-semibold">Hours</th>
                          <th className="p-2.5 font-semibold">Role / Phase</th>
                          <th className="p-2.5 font-semibold">Remarks</th>
                          <th className="p-2.5 font-semibold">Logged By</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {project.manHoursLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-orange-50/30">
                            <td className="p-2.5 font-mono text-gray-600">{log.date}</td>
                            <td className="p-2.5 font-bold text-[#FF7900] font-mono">{log.hours} hrs</td>
                            <td className="p-2.5 text-gray-800 font-medium">{log.phaseOrRole || '—'}</td>
                            <td className="p-2.5 text-gray-600">{log.remarks || '—'}</td>
                            <td className="p-2.5 text-gray-400">{log.loggedBy || 'Admin'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic">No man-hour logs entered yet.</p>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: EXPENSES & MARGIN TRACKING (Requirement 6) */}
          {/* ========================================================= */}
          {activeTab === 'expenses' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                    Total Expenses Incurred
                  </span>
                  <span className="text-xl font-black text-red-600 mt-1 block">
                    {formatINR(analysis.totalExpensesIncurred)}
                  </span>
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    Paid: {formatINR(analysis.totalExpensesPaid)} | Pending: {formatINR(analysis.totalExpensesPending)}
                  </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                    Net Cash Flow
                  </span>
                  <span
                    className={`text-xl font-black mt-1 block ${
                      analysis.netProjectCashFlow >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {formatINR(analysis.netProjectCashFlow)}
                  </span>
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    Fees Received − Expenses Paid
                  </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                    Projected Net Profit
                  </span>
                  <span
                    className={`text-xl font-black mt-1 block ${
                      (analysis.projectedNetMargin || 0) >= 0 ? 'text-blue-900' : 'text-red-600'
                    }`}
                  >
                    {analysis.projectedNetMargin !== null ? formatINR(analysis.projectedNetMargin) : '—'}
                  </span>
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    Total Fees − BD/Source − Expenses
                  </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                    Projected Margin %
                  </span>
                  <span
                    className={`text-xl font-black mt-1 block ${
                      (analysis.projectedMarginPercentage || 0) >= 20 ? 'text-emerald-600' : 'text-[#FF7900]'
                    }`}
                  >
                    {analysis.projectedMarginPercentage !== null
                      ? `${analysis.projectedMarginPercentage}%`
                      : '—'}
                  </span>
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    Margin over contracted contract
                  </span>
                </div>
              </div>

              {/* Add Expense Action & Table */}
              <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h4 className="font-bold text-sm text-[#34383B] flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-[#FF7900]" />
                    <span>Project Expense Ledger ({project.expenses?.length || 0})</span>
                  </h4>
                  {onUpdateProject && canEdit && (
                    <button
                      type="button"
                      onClick={() => setShowAddExpense(!showAddExpense)}
                      className="px-3 py-1.5 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddExpense ? 'Cancel' : 'Add Direct Expense'}</span>
                    </button>
                  )}
                </div>

                {showAddExpense && (
                  <form
                    onSubmit={handleAddExpenseSubmit}
                    className="p-4 bg-orange-50/50 rounded-xl border border-orange-200 space-y-3 animate-in fade-in"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Expense Category *</label>
                        <select
                          value={expCategory}
                          onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        >
                          <option value="Direct Project Costs">Direct Project Costs</option>
                          <option value="Consultant & Sub-contractor">Consultant & Sub-contractor</option>
                          <option value="Site Visits & Travel">Site Visits & Travel</option>
                          <option value="Printing & Physical Models">Printing & Physical Models</option>
                          <option value="BD & Commission Payouts">BD & Commission Payouts</option>
                          <option value="Municipal & Statutory Fees">Municipal & Statutory Fees</option>
                          <option value="Miscellaneous">Miscellaneous</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Amount (₹) *</label>
                        <input
                          type="number"
                          step="any"
                          min="1"
                          required
                          value={expAmount}
                          onChange={(e) =>
                            setExpAmount(e.target.value === '' ? '' : parseFloat(e.target.value))
                          }
                          placeholder="e.g. 45000"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Date *</label>
                        <input
                          type="date"
                          required
                          value={expDate}
                          onChange={(e) => setExpDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Description</label>
                        <input
                          type="text"
                          value={expDescription}
                          onChange={(e) => setExpDescription(e.target.value)}
                          placeholder="e.g. Topographical survey subconsultant"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Vendor / Payee</label>
                        <input
                          type="text"
                          value={expVendor}
                          onChange={(e) => setExpVendor(e.target.value)}
                          placeholder="e.g. GeoTech Surveys Pvt Ltd"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Payment Status</label>
                        <select
                          value={expStatus}
                          onChange={(e) => setExpStatus(e.target.value as 'Paid' | 'Pending')}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                        >
                          <option value="Paid">Paid</option>
                          <option value="Pending">Pending</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddExpense(false)}
                        className="px-3 py-1 rounded text-xs text-gray-600 hover:bg-gray-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingExpense}
                        className="px-3.5 py-1 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded cursor-pointer"
                      >
                        {isSavingExpense ? 'Saving...' : 'Record Expense'}
                      </button>
                    </div>
                  </form>
                )}

                {project.expenses && project.expenses.length > 0 ? (
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#34383B] text-white">
                        <tr>
                          <th className="p-2.5 font-semibold">Date</th>
                          <th className="p-2.5 font-semibold">Category</th>
                          <th className="p-2.5 font-semibold">Description</th>
                          <th className="p-2.5 font-semibold">Vendor / Payee</th>
                          <th className="p-2.5 font-semibold">Amount (₹)</th>
                          <th className="p-2.5 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {project.expenses.map((exp) => (
                          <tr key={exp.id} className="hover:bg-orange-50/30">
                            <td className="p-2.5 font-mono text-gray-600">{exp.date}</td>
                            <td className="p-2.5 font-semibold text-gray-800">{exp.category}</td>
                            <td className="p-2.5 text-gray-700">{exp.description}</td>
                            <td className="p-2.5 text-gray-600">{exp.vendorOrPayee || '—'}</td>
                            <td className="p-2.5 font-bold font-mono text-red-700">{formatINR(exp.amount)}</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  exp.status === 'Paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {exp.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic">No expenses recorded for this project yet.</p>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: ALL 23 PARAMETERS (Full Dossier) */}
          {/* ========================================================= */}
          {activeTab === 'parameters' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-2xs space-y-4 text-xs">
                {/* 1. Client & Project Identification */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div>
                    <span className="text-gray-500 block">1. Client Name</span>
                    <span className="font-bold text-[#34383B] text-sm block">{project.clientName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Project Code (Optional)</span>
                    <span className="font-mono font-bold text-[#34383B] block">
                      {project.projectCode && project.projectCode.trim() ? project.projectCode : 'Not Assigned'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Project Name (Optional)</span>
                    <span className="font-semibold text-[#34383B] block">
                      {project.projectName && project.projectName.trim() ? project.projectName : 'Not Assigned'}
                    </span>
                  </div>
                </div>

                {/* 2. Client Representatives */}
                <div className="space-y-1.5">
                  <span className="font-bold text-gray-700 uppercase tracking-wider block">
                    2. Client Representatives
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {project.clientRepresentatives?.map((r, i) => (
                      <div key={r.id || i} className="p-2.5 bg-gray-50 rounded-lg border border-gray-200">
                        <span className="font-bold text-[#34383B] block">{r.name}</span>
                        <span className="text-gray-500 font-mono text-[11px] block">{r.email}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Services */}
                <div className="border-t border-gray-100 pt-3 space-y-1.5">
                  <span className="font-bold text-gray-700 uppercase tracking-wider block">
                    10. Services Contracted
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {project.services?.map((svc, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-md bg-orange-100 text-[#FF7900] font-semibold text-xs">
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Plot Area & Scale */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-gray-100 pt-3">
                  <div>
                    <span className="text-gray-500 block">4. Repeat Client</span>
                    <span className="font-semibold block">{project.repeatClient || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">11. Scale</span>
                    <span className="font-semibold block">{project.scale || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">12. Plot Area</span>
                    <span className="font-semibold block">
                      {project.plotAreaValue ? `${project.plotAreaValue} ${project.plotAreaUnit}` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">19. FSI Value</span>
                    <span className="font-semibold block">
                      {project.fsiValue ? `${project.fsiValue} ${project.fsiUnit}` : '—'}
                    </span>
                  </div>
                </div>

                {/* Status, Pitching & Advance */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-gray-100 pt-3 p-3 bg-orange-50/50 rounded-xl">
                  <div>
                    <span className="text-gray-500 block">20. Status</span>
                    <span className="font-bold text-gray-800 block">{project.status || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">21. Free Pitching</span>
                    <span className="font-semibold text-gray-800 block">{project.freePitching || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">22. Partner In Charge</span>
                    <span className="font-semibold text-gray-800 block">{project.partnerInCharge || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">23. Advance Approx.</span>
                    <span className="font-bold text-[#FF7900] text-sm block">
                      {formatINR(project.advanceAmount)}
                    </span>
                  </div>
                </div>

                {/* Registration Timestamps */}
                <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-[11px] text-gray-400">
                  <span>Registered: {formatDateTime(project.createdAt)}</span>
                  {project.updatedAt && <span>Last Updated: {formatDateTime(project.updatedAt)}</span>}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 6: CONTRACT & PROPOSALS INTEGRATION (Requirements 1-5) */}
          {/* ========================================================= */}
          {activeTab === 'contract' && (
            <div className="space-y-6">
              {/* Header Context Banner */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/50 border border-indigo-200 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
                      <FileCheck2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-base text-gray-900 flex items-center gap-2">
                        <span>INGRAIN Contract & Proposal Management System</span>
                        <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-mono font-bold">
                          Server-to-Server
                        </span>
                      </h4>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Integrated handover connecting Project Registration with Contract & Proposal operations.
                      </p>
                    </div>
                  </div>

                  {/* Actions in Header */}
                  <div className="flex items-center gap-2">
                    {project.contractId ? (
                      <>
                        {onOpenContract && (
                          <button
                            type="button"
                            onClick={() => onOpenContract(project.contractId!)}
                            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open Contract Record</span>
                          </button>
                        )}
                        {onSyncContract && (
                          <button
                            type="button"
                            onClick={() => onSyncContract(project)}
                            className="px-3.5 py-2 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                            title="Compare and sync modified registration fields"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Sync Updated Details</span>
                          </button>
                        )}
                      </>
                    ) : (
                      canEdit && (
                        <button
                          type="button"
                          disabled={isSendingToContractModal}
                          onClick={handleSendToContractFromModal}
                          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isSendingToContractModal ? 'Sending...' : 'Send to Contract'}</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Status Lifecycle Stepper */}
                <div className="pt-3 border-t border-indigo-100">
                  <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Contract Lifecycle Status</span>
                    <span className="text-[11px] text-indigo-700 font-semibold lowercase">
                      (read-only status from contract system)
                    </span>
                  </div>

                  {/* Stepper Pipeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {[
                      'Not Sent to Contract',
                      'Contract Draft Created',
                      'Contract in Preparation',
                      'Contract Sent to Client',
                      'Client Changes Requested',
                      'Revised Contract Sent',
                      'Accepted',
                      'Signed',
                    ].map((stepName, stepIdx) => {
                      const currentStatus = project.contractStatus || 'Not Sent to Contract';
                      const isCurrent = currentStatus === stepName;
                      return (
                        <div
                          key={stepName}
                          className={`p-2 rounded-lg border text-center transition-all ${
                            isCurrent
                              ? 'bg-indigo-600 text-white border-indigo-700 font-bold shadow-xs scale-102 ring-2 ring-indigo-300'
                              : 'bg-white/80 border-gray-200 text-gray-600 font-medium'
                          }`}
                        >
                          <div className="text-[10px] opacity-75 font-mono">Step {stepIdx + 1}</div>
                          <div className="text-[11px] leading-tight mt-0.5 truncate" title={stepName}>
                            {stepName}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 p-2.5 rounded-lg bg-amber-50/80 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Terminology Note:</strong> "Sent to Contract Portal" represents the automated internal system handoff. "Sent to Client" is a distinct stage indicating the official commercial proposal has been delivered to the client for signature.
                    </span>
                  </div>
                </div>
              </div>

              {/* Transfer Error Alert if any */}
              {contractTransferError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-2 text-xs text-red-800">
                  <div className="flex items-center gap-2 font-bold text-red-900">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <span>{contractTransferError}</span>
                  </div>
                  {transferRequirements.length > 0 && (
                    <div className="pl-6 space-y-1">
                      <p className="font-semibold text-red-900">Configuration Requirements:</p>
                      <ul className="list-disc list-inside space-y-0.5 text-red-700 font-mono text-[11px]">
                        {transferRequirements.map((req, i) => (
                          <li key={i}>{req}</li>
                        ))}
                      </ul>
                      {onOpenIntegrationSettings && (
                        <button
                          type="button"
                          onClick={onOpenIntegrationSettings}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold text-xs hover:bg-red-700 transition-colors"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Configure Contract Portal Settings</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Linked Contract Details Card */}
              {project.contractId ? (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-4">
                    <h5 className="font-bold text-sm text-[#34383B] flex items-center justify-between border-b border-gray-100 pb-2.5">
                      <span>Contract Reference & Handoff Details</span>
                      <span className="text-xs text-gray-400 font-normal">
                        Internal DB ID: <strong className="font-mono text-gray-700">{project.id}</strong>
                      </span>
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                      <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100">
                        <span className="text-gray-500 font-medium block">Contract ID</span>
                        <span className="font-mono font-bold text-indigo-700 text-sm block mt-0.5">
                          {project.contractId}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                        <span className="text-gray-500 font-medium block">Registration ID (Matching Key)</span>
                        <span className="font-mono font-bold text-[#FF7900] text-sm block mt-0.5">
                          {project.projectId}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                        <span className="text-gray-500 font-medium block">Initial Transfer Date</span>
                        <span className="text-gray-700 font-semibold block mt-0.5">
                          {project.contractSentAt ? formatDateTime(project.contractSentAt) : 'Recorded'}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                        <span className="text-gray-500 font-medium block">Last Synchronised</span>
                        <span className="text-gray-700 font-semibold block mt-0.5">
                          {project.contractLastSyncedAt ? formatDateTime(project.contractLastSyncedAt) : 'Never synced'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Data Transfer Verification Table */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-sm text-[#34383B]">Transferred Registration Parameters</h5>
                      <span className="text-[11px] text-gray-400">Preserved numeric units & original identifiers</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Client Name</span>
                        <span className="font-bold text-gray-800 truncate block">{project.clientName}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Project Code</span>
                        <span className="font-mono font-semibold text-gray-800 block">
                          {project.projectCode && project.projectCode.trim() ? project.projectCode : 'Not Assigned'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Project Name</span>
                        <span className="font-semibold text-gray-800 block truncate">
                          {project.projectName && project.projectName.trim() ? project.projectName : 'Not Assigned'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Client Representative</span>
                        <span className="font-medium text-gray-800 truncate block">
                          {project.clientRepresentatives?.[0]?.name || 'Not Specified'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Representative Email</span>
                        <span className="font-mono text-gray-800 truncate block">
                          {project.clientRepresentatives?.[0]?.email || 'Not Specified'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Project Location / City</span>
                        <span className="font-medium text-gray-800 truncate block">
                          {project.location ? `${project.location}, ` : ''}{project.city || 'India'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Plot Area & Unit</span>
                        <span className="font-mono font-medium text-gray-800 block">
                          {project.plotAreaValue ? `${project.plotAreaValue} ${project.plotAreaUnit}` : 'Not Specified'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">FSI / FAR & Unit</span>
                        <span className="font-mono font-medium text-gray-800 block">
                          {project.fsiValue ? `${project.fsiValue} ${project.fsiUnit}` : 'Not Specified'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Partner-in-Charge</span>
                        <span className="font-semibold text-gray-800 block">{project.partnerInCharge || 'Unassigned'}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Fee Type</span>
                        <span className="font-medium text-gray-800 block">{project.feeType || 'Not Specified'}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">Total Proposed Fees</span>
                        <span className="font-mono font-bold text-gray-800 block">{formatINR(project.totalFees)}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase">BD Team & Assigned</span>
                        <span className="font-semibold text-[#FF7900] block">{project.bdTeam || 'Unassigned'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Sync Logs */}
                  {project.contractSyncHistory && project.contractSyncHistory.length > 0 && (
                    <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-3">
                      <h5 className="font-bold text-sm text-[#34383B]">Field Synchronisation Audit Trail</h5>
                      <div className="border border-gray-200 rounded-xl overflow-hidden">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                            <tr>
                              <th className="p-2.5 font-semibold">Timestamp</th>
                              <th className="p-2.5 font-semibold">Synchronised By</th>
                              <th className="p-2.5 font-semibold">Fields Updated</th>
                              <th className="p-2.5 font-semibold">Status Snapshot</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {project.contractSyncHistory.map((log) => (
                              <tr key={log.id} className="hover:bg-gray-50">
                                <td className="p-2.5 font-mono text-gray-600">{formatDateTime(log.syncedAt)}</td>
                                <td className="p-2.5 font-medium text-gray-800">{log.syncedBy}</td>
                                <td className="p-2.5 text-gray-700">
                                  <div className="flex flex-wrap gap-1">
                                    {log.updatedFields.map((f, i) => (
                                      <span key={i} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px]">
                                        {f}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="p-2.5">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getContractStatusBadge(log.statusSnapshot || 'Contract Draft Created')}`}>
                                    {log.statusSnapshot || 'Contract Draft Created'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Unsent State Card */
                <div className="p-8 rounded-2xl bg-white border-2 border-dashed border-gray-300 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-2xs">
                    <FileCheck2 className="w-7 h-7" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h5 className="font-bold text-base text-gray-900">Not Sent to Contract Portal</h5>
                    <p className="text-xs text-gray-500">
                      This project has been registered in the database, but no linked contract entry has been generated in the INGRAIN Contract & Proposal Management System yet.
                    </p>
                  </div>

                  {canEdit && (
                    <div className="pt-2">
                      <button
                        type="button"
                        disabled={isSendingToContractModal}
                        onClick={handleSendToContractFromModal}
                        className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span>{isSendingToContractModal ? 'Connecting to Contract Portal...' : 'Send to Contract Now'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex items-center justify-between shrink-0">
          <div>
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(project)}
                className="px-3.5 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Project (Admin only)</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit(project)}
                className="px-4 py-2 rounded-lg bg-[#34383B] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Full Parameters</span>
              </button>
            )}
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
    </div>
  );
};
