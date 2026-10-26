import React, { useState, useMemo } from 'react';
import { ProjectRecord, DashboardFilterState, SalesCategoryRecord, ProjectPayment, UserSession } from '../types.ts';
import {
  PROJECT_TYPES,
  SUB_TYPES,
  SECTORS,
  SERVICES,
  BD_TEAMS,
  FEE_TYPES,
  TEAMS,
  STATUS_OPTIONS,
  PARTNER_IN_CHARGE_OPTIONS,
} from '../constants.ts';
import {
  formatINR,
  formatDateTime,
  formatDateOnly,
  calculateProjectFinancials,
  calculateProjectCommercialAndJourneyAnalysis,
} from '../utils/formatters.ts';
import { exportProjectsToExcel } from '../utils/excelExport.ts';
import {
  Search,
  Filter,
  FileSpreadsheet,
  Settings,
  LogOut,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Plus,
  ArrowUpDown,
  Building2,
  TrendingUp,
  CreditCard,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  X,
  Upload,
  Calendar,
  Clock,
  Save,
  Compass,
  Hourglass,
  Receipt,
  PieChart,
  Activity,
  Users,
  KeyRound,
  Shield,
  FileCheck2,
  ExternalLink,
} from 'lucide-react';
import { getContractStatusBadge } from '../services/contractIntegrationService.ts';

interface AdminDashboardProps {
  projects: ProjectRecord[];
  salesCategories: SalesCategoryRecord[];
  adminEmail: string;
  currentUser?: UserSession;
  onLogout: () => void;
  onOpenNewRegistration: () => void;
  onViewProject: (project: ProjectRecord) => void;
  onEditProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
  onUpdateProject: (project: ProjectRecord) => Promise<void>;
  onOpenSalesCategorySettings: () => void;
  onOpenExcelImport?: () => void;
  onOpenTeamManagement?: () => void;
  onOpenChangePassword?: () => void;
  onRefreshData: () => void;
  onOpenContract?: (contractId: string) => void;
  onSyncContract?: (project: ProjectRecord) => void;
  onOpenIntegrationSettings?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  projects,
  salesCategories,
  adminEmail,
  currentUser,
  onLogout,
  onOpenNewRegistration,
  onViewProject,
  onEditProject,
  onDeleteProject,
  onUpdateProject,
  onOpenSalesCategorySettings,
  onOpenExcelImport,
  onOpenTeamManagement,
  onOpenChangePassword,
  onRefreshData,
  onOpenContract,
  onSyncContract,
  onOpenIntegrationSettings,
}) => {
  const currentRole = currentUser?.role || 'Admin';
  const isAdmin = currentRole === 'Admin';
  const isDirector = currentRole === 'Director';
  const isEditor = currentRole === 'Editor';
  const canEdit = isAdmin || isEditor;
  const canDelete = isAdmin;
  // Filter States
  const [filters, setFilters] = useState<DashboardFilterState>({
    searchQuery: '',
    projectType: '',
    subType: '',
    sector: '',
    service: '',
    bdTeam: '',
    team: '',
    salesCategory: '',
    feeType: '',
    status: '',
    partnerInCharge: '',
    paymentStatus: '',
  });

  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState<ProjectRecord | null>(null);

  // Sorting
  const [sortField, setSortField] = useState<
    | 'createdAt'
    | 'projectId'
    | 'projectCode'
    | 'projectName'
    | 'clientName'
    | 'totalFees'
    | 'advanceAmount'
    | 'feesReceivedTillDate'
    | 'balanceRemaining'
    | 'tenureYears'
    | 'workCompletionPercentage'
    | 'manHoursConsumed'
  >('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Fees & Payment Tracking Modal for a single project
  const [activePaymentTrackingProject, setActivePaymentTrackingProject] = useState<ProjectRecord | null>(null);

  // Payment Tracking Form in Modal
  const [trackingTotalFees, setTrackingTotalFees] = useState<number | ''>('');
  const [trackingFeesReceived, setTrackingFeesReceived] = useState<number | ''>('');
  const [overpaymentConfirmed, setOverpaymentConfirmed] = useState(false);
  const [isSavingFees, setIsSavingFees] = useState(false);

  // Add Payment Form in Modal
  const [newPayAmount, setNewPayAmount] = useState<number | ''>('');
  const [newPayDate, setNewPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [newPayRemarks, setNewPayRemarks] = useState('');
  const [isAddingPayment, setIsAddingPayment] = useState(false);

  // When opening Payment Tracking modal for a project, initialize states
  const handleOpenPaymentTracking = (project: ProjectRecord) => {
    setActivePaymentTrackingProject(project);
    const fin = calculateProjectFinancials(project);
    setTrackingTotalFees(fin.totalFees !== null ? fin.totalFees : '');
    setTrackingFeesReceived(fin.feesReceivedTillDate);
    setOverpaymentConfirmed(false);
    setNewPayAmount('');
    setNewPayRemarks('');
  };

  // -------------------------------------------------------------
  // Automatic Summary Metrics Calculations (Commercial + Operational)
  // -------------------------------------------------------------
  const summaryMetrics = useMemo(() => {
    const totalProjects = projects.length;
    const repeatClients = projects.filter((p) => p.repeatClient === 'Yes').length;
    const newClients = projects.filter((p) => p.repeatClient === 'No').length;
    const freePitching = projects.filter((p) => p.status === 'Free Pitching (FP)').length;
    const paidPitching = projects.filter((p) => p.status === 'Paid Pitching (PP)').length;
    const confirmedAppointments = projects.filter((p) => p.status === 'Confirmed Appointment (CA)').length;
    const bdTeamA = projects.filter((p) => p.bdTeam === 'A').length;
    const bdTeamB = projects.filter((p) => p.bdTeam === 'B').length;
    const bdTeamC = projects.filter((p) => p.bdTeam === 'C').length;

    let totalBookedFees = 0;
    let totalReceivedFees = 0;
    let totalBalancePending = 0;
    let totalAdvance = 0;
    let totalBdAllocated = 0;
    let totalSourceAllocated = 0;
    let totalManHoursAllowed = 0;
    let totalManHoursConsumed = 0;
    let totalWorkCompletionSum = 0;
    let behindScheduleCount = 0;
    let totalExpenses = 0;

    projects.forEach((p) => {
      const analysis = calculateProjectCommercialAndJourneyAnalysis(p);
      if (analysis.totalFees !== null) {
        totalBookedFees += analysis.totalFees;
      }
      totalReceivedFees += analysis.feesReceivedTillDate;
      if (analysis.balanceRemaining !== null && analysis.balanceRemaining > 0) {
        totalBalancePending += analysis.balanceRemaining;
      }
      if (typeof p.advanceAmount === 'number') {
        totalAdvance += p.advanceAmount;
      }
      if (analysis.bdAmount !== null) {
        totalBdAllocated += analysis.bdAmount;
      }
      if (analysis.sourceAmount !== null) {
        totalSourceAllocated += analysis.sourceAmount;
      }
      if (analysis.manHoursAllowed !== null) {
        totalManHoursAllowed += analysis.manHoursAllowed;
      }
      totalManHoursConsumed += analysis.manHoursConsumed;
      totalWorkCompletionSum += analysis.workCompletionPercentage;
      if (analysis.scheduleStatus === 'Behind Schedule') {
        behindScheduleCount++;
      }
      totalExpenses += analysis.totalExpensesIncurred;
    });

    const avgWorkCompletion = totalProjects > 0 ? Math.round(totalWorkCompletionSum / totalProjects) : 0;

    return {
      totalProjects,
      repeatClients,
      newClients,
      freePitching,
      paidPitching,
      confirmedAppointments,
      bdTeamA,
      bdTeamB,
      bdTeamC,
      totalBookedFees,
      totalReceivedFees,
      totalBalancePending,
      totalAdvance,
      totalBdAllocated,
      totalSourceAllocated,
      totalManHoursAllowed,
      totalManHoursConsumed,
      avgWorkCompletion,
      behindScheduleCount,
      totalExpenses,
    };
  }, [projects]);

  // -------------------------------------------------------------
  // Filtered & Sorted Projects
  // -------------------------------------------------------------
  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        const analysis = calculateProjectCommercialAndJourneyAnalysis(p);

        // 1. Search Query across Client Name, City, Location, Project ID, Project Code, Project Name
        if (filters.searchQuery.trim()) {
          const query = filters.searchQuery.toLowerCase().trim();
          const matchesClient = p.clientName?.toLowerCase().includes(query);
          const matchesCity = p.city?.toLowerCase().includes(query);
          const matchesLocation = p.location?.toLowerCase().includes(query);
          const matchesId = p.projectId?.toLowerCase().includes(query);
          const matchesCode = p.projectCode?.toLowerCase().includes(query);
          const matchesName = p.projectName?.toLowerCase().includes(query);
          if (
            !matchesClient &&
            !matchesCity &&
            !matchesLocation &&
            !matchesId &&
            !matchesCode &&
            !matchesName
          ) {
            return false;
          }
        }

        // 2. Filter by Project Type
        if (filters.projectType && p.projectType !== filters.projectType) {
          return false;
        }

        // 3. Filter by Sub Type
        if (filters.subType && p.subType !== filters.subType) {
          return false;
        }

        // 4. Filter by Sector
        if (filters.sector && p.sector !== filters.sector) {
          return false;
        }

        // 5. Filter by Service
        if (filters.service && (!p.services || !p.services.includes(filters.service))) {
          return false;
        }

        // 6. Filter by BD Team
        if (filters.bdTeam && p.bdTeam !== filters.bdTeam) {
          return false;
        }

        // 7. Filter by Team
        if (filters.team && p.team !== filters.team) {
          return false;
        }

        // 8. Filter by Sales Category
        if (filters.salesCategory && p.salesCategory !== filters.salesCategory) {
          return false;
        }

        // 9. Filter by Fee Type
        if (filters.feeType && p.feeType !== filters.feeType) {
          return false;
        }

        // 10. Filter by Status
        if (filters.status && p.status !== filters.status) {
          return false;
        }

        // 11. Filter by Partner In Charge
        if (filters.partnerInCharge && p.partnerInCharge !== filters.partnerInCharge) {
          return false;
        }

        // 12. Filter by Payment Status
        if (filters.paymentStatus && analysis.paymentStatus !== filters.paymentStatus) {
          return false;
        }

        // 13. Filter by Journey Schedule Status
        if (filters.journeyStatus && analysis.scheduleStatus !== filters.journeyStatus) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        let comparison = 0;
        const analysisA = calculateProjectCommercialAndJourneyAnalysis(a);
        const analysisB = calculateProjectCommercialAndJourneyAnalysis(b);

        if (sortField === 'createdAt') {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          comparison = dateA - dateB;
        } else if (sortField === 'projectId') {
          comparison = (a.projectId || '').localeCompare(b.projectId || '');
        } else if (sortField === 'projectCode') {
          comparison = (a.projectCode || '').localeCompare(b.projectCode || '');
        } else if (sortField === 'projectName') {
          comparison = (a.projectName || '').localeCompare(b.projectName || '');
        } else if (sortField === 'clientName') {
          comparison = (a.clientName || '').localeCompare(b.clientName || '');
        } else if (sortField === 'totalFees') {
          const amtA = analysisA.totalFees || 0;
          const amtB = analysisB.totalFees || 0;
          comparison = amtA - amtB;
        } else if (sortField === 'feesReceivedTillDate') {
          comparison = analysisA.feesReceivedTillDate - analysisB.feesReceivedTillDate;
        } else if (sortField === 'balanceRemaining') {
          const balA = analysisA.balanceRemaining || 0;
          const balB = analysisB.balanceRemaining || 0;
          comparison = balA - balB;
        } else if (sortField === 'tenureYears') {
          const tA = typeof a.tenureYears === 'number' ? a.tenureYears : 0;
          const tB = typeof b.tenureYears === 'number' ? b.tenureYears : 0;
          comparison = tA - tB;
        } else if (sortField === 'workCompletionPercentage') {
          comparison = analysisA.workCompletionPercentage - analysisB.workCompletionPercentage;
        } else if (sortField === 'manHoursConsumed') {
          comparison = analysisA.manHoursConsumed - analysisB.manHoursConsumed;
        } else if (sortField === 'advanceAmount') {
          const amtA = typeof a.advanceAmount === 'number' ? a.advanceAmount : 0;
          const amtB = typeof b.advanceAmount === 'number' ? b.advanceAmount : 0;
          comparison = amtA - amtB;
        }
        return sortDirection === 'desc' ? -comparison : comparison;
      });
  }, [projects, filters, sortField, sortDirection]);

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.projectType) count++;
    if (filters.subType) count++;
    if (filters.sector) count++;
    if (filters.service) count++;
    if (filters.bdTeam) count++;
    if (filters.team) count++;
    if (filters.salesCategory) count++;
    if (filters.feeType) count++;
    if (filters.status) count++;
    if (filters.partnerInCharge) count++;
    if (filters.paymentStatus) count++;
    if (filters.journeyStatus) count++;
    return count;
  }, [filters]);

  const handleClearFilters = () => {
    setFilters({
      searchQuery: '',
      projectType: '',
      subType: '',
      sector: '',
      service: '',
      bdTeam: '',
      team: '',
      salesCategory: '',
      feeType: '',
      status: '',
      partnerInCharge: '',
      paymentStatus: '',
      journeyStatus: '',
    });
  };

  const handleSort = (
    field:
      | 'createdAt'
      | 'projectId'
      | 'projectCode'
      | 'projectName'
      | 'clientName'
      | 'totalFees'
      | 'advanceAmount'
      | 'feesReceivedTillDate'
      | 'balanceRemaining'
      | 'tenureYears'
      | 'workCompletionPercentage'
      | 'manHoursConsumed'
  ) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Distinct sales categories from existing projects + configured
  const combinedSalesCategoryOptions = useMemo(() => {
    const list = new Set<string>();
    salesCategories.forEach((sc) => list.add(sc.name));
    projects.forEach((p) => {
      if (p.salesCategory) list.add(p.salesCategory);
    });
    return Array.from(list);
  }, [salesCategories, projects]);

  // Calculated balance in modal:
  const modalTotalFeesNum = trackingTotalFees === '' ? null : Number(trackingTotalFees);
  const modalFeesReceivedNum = trackingFeesReceived === '' ? 0 : Number(trackingFeesReceived);
  const modalBalanceRemaining =
    modalTotalFeesNum !== null ? modalTotalFeesNum - modalFeesReceivedNum : null;
  const isModalOverpaid =
    modalTotalFeesNum !== null && modalFeesReceivedNum > modalTotalFeesNum;

  // Save updated Total Fees and Fees Received from Modal
  const handleSaveFeesSummary = async () => {
    if (!activePaymentTrackingProject) return;
    if (isModalOverpaid && !overpaymentConfirmed) {
      alert(
        'Warning: Fees received exceed Total Fees. Please check the confirmation checkbox to save this entry.'
      );
      return;
    }

    setIsSavingFees(true);
    try {
      const updatedProject: ProjectRecord = {
        ...activePaymentTrackingProject,
        totalFees: trackingTotalFees === '' ? '' : Number(trackingTotalFees),
        feesReceivedTillDate: modalFeesReceivedNum,
        balanceRemaining: modalBalanceRemaining !== null ? modalBalanceRemaining : '',
        paymentStatus: activePaymentTrackingProject.paymentStatus || 'Not Invoiced',
        updatedAt: new Date().toISOString(),
      };
      await onUpdateProject(updatedProject);
      setActivePaymentTrackingProject(updatedProject);
    } catch (err) {
      console.error('Error saving fee changes:', err);
    } finally {
      setIsSavingFees(false);
    }
  };

  // Add individual payment transaction
  const handleAddIndividualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePaymentTrackingProject || newPayAmount === '' || Number(newPayAmount) <= 0) return;

    setIsAddingPayment(true);
    try {
      const newPayment: ProjectPayment = {
        id: `pay-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        amount: Number(newPayAmount),
        date: newPayDate,
        remarks: newPayRemarks.trim(),
        recordedBy: adminEmail || 'Admin',
        createdAt: new Date().toISOString(),
      };

      const existingPayments = activePaymentTrackingProject.payments || [];
      const updatedPayments = [...existingPayments, newPayment];
      const newTotalReceived = modalFeesReceivedNum + Number(newPayAmount);
      const newBalance =
        modalTotalFeesNum !== null ? modalTotalFeesNum - newTotalReceived : null;

      const updatedProject: ProjectRecord = {
        ...activePaymentTrackingProject,
        payments: updatedPayments,
        feesReceivedTillDate: newTotalReceived,
        balanceRemaining: newBalance !== null ? newBalance : '',
        paymentStatus: activePaymentTrackingProject.paymentStatus || 'Not Invoiced',
        updatedAt: new Date().toISOString(),
      };

      await onUpdateProject(updatedProject);
      setActivePaymentTrackingProject(updatedProject);
      setTrackingFeesReceived(newTotalReceived);
      setNewPayAmount('');
      setNewPayRemarks('');
    } catch (err) {
      console.error('Error adding payment entry:', err);
    } finally {
      setIsAddingPayment(false);
    }
  };

  // Delete individual payment transaction
  const handleDeletePayment = async (paymentId: string) => {
    if (!activePaymentTrackingProject || !activePaymentTrackingProject.payments) return;
    const toDelete = activePaymentTrackingProject.payments.find((p) => p.id === paymentId);
    if (!toDelete) return;

    const updatedPayments = activePaymentTrackingProject.payments.filter((p) => p.id !== paymentId);
    const newTotalReceived = Math.max(0, modalFeesReceivedNum - toDelete.amount);
    const newBalance =
      modalTotalFeesNum !== null ? modalTotalFeesNum - newTotalReceived : null;

    const updatedProject: ProjectRecord = {
      ...activePaymentTrackingProject,
      payments: updatedPayments,
      feesReceivedTillDate: newTotalReceived,
      balanceRemaining: newBalance !== null ? newBalance : '',
      paymentStatus: activePaymentTrackingProject.paymentStatus || 'Not Invoiced',
      updatedAt: new Date().toISOString(),
    };

    await onUpdateProject(updatedProject);
    setActivePaymentTrackingProject(updatedProject);
    setTrackingFeesReceived(newTotalReceived);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F4] text-[#34383B]">
      {/* Top Navigation Bar */}
      <div className="bg-[#34383B] text-white border-b border-gray-700 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FF7900] flex items-center justify-center font-black text-white text-base shadow-sm">
              IN
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
                <span>INGRAIN</span>
                <span className="text-gray-400 font-normal text-xs sm:text-sm">|</span>
                <span className="text-sm sm:text-base font-medium text-gray-200">
                  Project Registration & Fee Tracking Dashboard
                </span>
              </h1>
              <div className="text-[11px] text-gray-300 flex items-center gap-2 flex-wrap">
                <span>Logged in:</span>
                <strong className="text-white flex items-center gap-1.5">
                  <span>{currentUser?.fullName || 'Kiran Kale'}</span>
                  <span className="text-gray-400">–</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isAdmin
                        ? 'bg-[#FF7900] text-white'
                        : isDirector
                        ? 'bg-blue-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {currentRole}
                  </span>
                </strong>
                {isDirector && (
                  <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-400/30">
                    Read-Only Mode
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {/* New Registration (Admin & Editor) */}
            {canEdit && (
              <button
                type="button"
                onClick={onOpenNewRegistration}
                className="px-3.5 py-1.5 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Registration</span>
              </button>
            )}

            {/* Team Management (Admin Only) */}
            {isAdmin && onOpenTeamManagement && (
              <button
                type="button"
                onClick={onOpenTeamManagement}
                className="px-3 py-1.5 rounded-lg bg-purple-700/80 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                title="Manage Team Members, Roles & Audit Logs"
              >
                <Users className="w-3.5 h-3.5 text-purple-200" />
                <span>Team Management</span>
              </button>
            )}

            {/* Import Excel (Admin Only) */}
            {isAdmin && onOpenExcelImport && (
              <button
                type="button"
                onClick={onOpenExcelImport}
                className="px-3 py-1.5 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Import projects from Excel"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">Import Excel</span>
              </button>
            )}

            {/* Sales Categories (Admin Only) */}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenSalesCategorySettings}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Configure Sales Categories"
              >
                <Settings className="w-3.5 h-3.5 text-[#FF7900]" />
                <span className="hidden sm:inline">Sales Categories</span>
              </button>
            )}

            {/* Contract Integration Settings */}
            {onOpenIntegrationSettings && (
              <button
                type="button"
                onClick={onOpenIntegrationSettings}
                className="px-3 py-1.5 rounded-lg bg-indigo-700/80 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                title="Contract & Proposal Portal Integration Settings"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-indigo-200" />
                <span className="hidden sm:inline">Contract Portal</span>
              </button>
            )}

            {/* Change Password (All logged-in roles) */}
            {onOpenChangePassword && (
              <button
                type="button"
                onClick={onOpenChangePassword}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs transition-colors cursor-pointer"
                title="Change My Password"
              >
                <KeyRound className="w-4 h-4 text-amber-300" />
              </button>
            )}

            <button
              type="button"
              onClick={onRefreshData}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs transition-colors cursor-pointer"
              title="Refresh database"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg bg-red-900/60 hover:bg-red-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* ------------------------------------------------------------- */}
        {/* DASHBOARD SUMMARY CARDS (Commercial & Payment Overview) */}
        {/* ------------------------------------------------------------- */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-600 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#FF7900]" />
              <span>Commercial & Fees Overview</span>
            </h2>
            <span className="text-xs text-gray-500">Live synced from database</span>
          </div>

          {/* Row 1: Commercial & Fees Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 mb-3.5">
            {/* Commercial Card A: Total Contracted / Booked Fees */}
            <div className="bg-white p-4 rounded-xl border-2 border-[#FF7900]/40 shadow-xs bg-gradient-to-br from-white to-orange-50/40">
              <span className="text-xs font-bold text-[#FF7900] block truncate uppercase tracking-wider">
                Total Booked Fees
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#34383B] mt-1 block truncate">
                {formatINR(summaryMetrics.totalBookedFees)}
              </span>
              <span className="text-[11px] text-gray-500 mt-0.5 block">Total contract value</span>
            </div>

            {/* Commercial Card B: Fees Received Till Date */}
            <div className="bg-white p-4 rounded-xl border-2 border-emerald-400/40 shadow-xs bg-gradient-to-br from-white to-emerald-50/30">
              <span className="text-xs font-bold text-emerald-700 block truncate uppercase tracking-wider">
                Fees Received Till Date
              </span>
              <span className="text-xl sm:text-2xl font-black text-emerald-700 mt-1 block truncate">
                {formatINR(summaryMetrics.totalReceivedFees)}
              </span>
              <span className="text-[11px] text-gray-500 mt-0.5 block">Total collected fees</span>
            </div>

            {/* Commercial Card C: Balance Remaining */}
            <div className="bg-white p-4 rounded-xl border-2 border-amber-400/40 shadow-xs bg-gradient-to-br from-white to-amber-50/30">
              <span className="text-xs font-bold text-amber-700 block truncate uppercase tracking-wider">
                Total Balance Pending
              </span>
              <span className="text-xl sm:text-2xl font-black text-amber-700 mt-1 block truncate">
                {formatINR(summaryMetrics.totalBalancePending)}
              </span>
              <span className="text-[11px] text-gray-500 mt-0.5 block">Outstanding client dues</span>
            </div>

            {/* Commercial Card D: Total BD & Source Allocations */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-semibold text-gray-600 block truncate uppercase tracking-wider">
                Total BD & Source Commitments
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#FF7900] mt-1 block truncate">
                {formatINR(summaryMetrics.totalBdAllocated + summaryMetrics.totalSourceAllocated)}
              </span>
              <span className="text-[11px] text-gray-400 mt-0.5 block">
                BD: {formatINR(summaryMetrics.totalBdAllocated)} | Source: {formatINR(summaryMetrics.totalSourceAllocated)}
              </span>
            </div>
          </div>

          {/* Row 2: Operational Journey, Man-Hours & Expenses Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-3.5">
            {/* Man-Hours Card */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 block">Total Man-Hours</span>
                <Hourglass className="w-3.5 h-3.5 text-[#FF7900]" />
              </div>
              <span className="text-lg sm:text-xl font-black text-[#34383B] mt-1 block">
                {summaryMetrics.totalManHoursConsumed} / {summaryMetrics.totalManHoursAllowed > 0 ? summaryMetrics.totalManHoursAllowed : '—'} hrs
              </span>
              <span className="text-[11px] text-gray-400 mt-0.5 block">
                Consumed vs Allocated
              </span>
            </div>

            {/* Work Completion Card */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 block">Avg. Work Completion</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <span className="text-lg sm:text-xl font-black text-emerald-700 mt-1 block">
                {summaryMetrics.avgWorkCompletion}%
              </span>
              <span className="text-[11px] text-gray-400 mt-0.5 block">
                Portfolio deliverable pace
              </span>
            </div>

            {/* Behind Schedule Alert Card */}
            <div
              className={`p-3.5 rounded-xl border shadow-2xs transition-colors ${
                summaryMetrics.behindScheduleCount > 0
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-600 block">Behind Schedule</span>
                <AlertTriangle
                  className={`w-3.5 h-3.5 ${
                    summaryMetrics.behindScheduleCount > 0 ? 'text-red-600' : 'text-gray-400'
                  }`}
                />
              </div>
              <span
                className={`text-lg sm:text-xl font-black mt-1 block ${
                  summaryMetrics.behindScheduleCount > 0 ? 'text-red-700' : 'text-gray-700'
                }`}
              >
                {summaryMetrics.behindScheduleCount} Project{summaryMetrics.behindScheduleCount !== 1 ? 's' : ''}
              </span>
              <span className="text-[11px] text-gray-500 mt-0.5 block">
                Tenure elapsed &gt; work completed
              </span>
            </div>

            {/* Total Expenses Card */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 block">Direct Expenses Incurred</span>
                <Receipt className="w-3.5 h-3.5 text-red-600" />
              </div>
              <span className="text-lg sm:text-xl font-black text-red-700 mt-1 block">
                {formatINR(summaryMetrics.totalExpenses)}
              </span>
              <span className="text-[11px] text-gray-400 mt-0.5 block">
                Logged direct costs & consultant fees
              </span>
            </div>
          </div>

          {/* Row 3: Standard Project & Team Distribution */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* 1. Total Projects */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-medium text-gray-500 block truncate">Total Projects</span>
              <span className="text-xl font-black text-[#34383B] mt-0.5 block">
                {summaryMetrics.totalProjects}
              </span>
            </div>

            {/* 2. Repeat Clients */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-medium text-gray-500 block truncate">Repeat Clients</span>
              <span className="text-xl font-black text-blue-600 mt-0.5 block">
                {summaryMetrics.repeatClients}
              </span>
            </div>

            {/* 3. New Clients */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-medium text-gray-500 block truncate">New Clients</span>
              <span className="text-xl font-black text-emerald-600 mt-0.5 block">
                {summaryMetrics.newClients}
              </span>
            </div>

            {/* 4. BD Team A */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-medium text-gray-500 block truncate">BD Team A</span>
              <span className="text-xl font-black text-[#FF7900] mt-0.5 block">
                {summaryMetrics.bdTeamA}
              </span>
            </div>

            {/* 5. BD Team B */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-medium text-gray-500 block truncate">BD Team B</span>
              <span className="text-xl font-black text-[#FF7900] mt-0.5 block">
                {summaryMetrics.bdTeamB}
              </span>
            </div>

            {/* 6. BD Team C */}
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-medium text-gray-500 block truncate">BD Team C</span>
              <span className="text-xl font-black text-[#FF7900] mt-0.5 block">
                {summaryMetrics.bdTeamC}
              </span>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* SEARCH, FILTER & EXCEL EXPORT CONTROLS */}
        {/* ------------------------------------------------------------- */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
                placeholder="Search by Client Name, City, Location, or Project ID..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
              />
              {filters.searchQuery && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, searchQuery: '' })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Toggle and Export Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFiltersPanel(!showFiltersPanel)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showFiltersPanel || activeFiltersCount > 0
                    ? 'border-[#FF7900] bg-orange-50 text-[#FF7900]'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#FF7900] text-white text-[10px] flex items-center justify-center font-bold">
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              {/* Working Export to Excel Button */}
              <button
                type="button"
                onClick={() => exportProjectsToExcel(filteredProjects, 'INGRAIN_Project_Registration_Master')}
                className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                title="Export to Excel workbook"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export to Excel</span>
              </button>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-xs text-gray-500 hover:text-red-600 underline px-1 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Expandable Advanced Filters Panel */}
          {showFiltersPanel && (
            <div className="pt-3 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs">
              {/* Payment Status Filter */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">Payment Status</label>
                <select
                  value={filters.paymentStatus}
                  onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Payment Statuses</option>
                  <option value="Fully Paid">Fully Paid</option>
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Overpaid">Overpaid</option>
                  <option value="Not Invoiced">Not Invoiced</option>
                </select>
              </div>

              {/* Journey Schedule Status Filter */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">Journey Status</label>
                <select
                  value={filters.journeyStatus || ''}
                  onChange={(e) => setFilters({ ...filters, journeyStatus: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Schedules</option>
                  <option value="Behind Schedule">Behind Schedule</option>
                  <option value="On Track">On Track</option>
                  <option value="Ahead of Schedule">Ahead of Schedule</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              {/* Project Type */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">Project Type</label>
                <select
                  value={filters.projectType}
                  onChange={(e) => setFilters({ ...filters, projectType: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Project Types</option>
                  {PROJECT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>{pt}</option>
                  ))}
                </select>
              </div>

              {/* Sector */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">Sector</label>
                <select
                  value={filters.sector}
                  onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Sectors</option>
                  {SECTORS.map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>

              {/* BD Team */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">BD Team</label>
                <select
                  value={filters.bdTeam}
                  onChange={(e) => setFilters({ ...filters, bdTeam: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All BD Teams</option>
                  {BD_TEAMS.map((b) => (
                    <option key={b} value={b}>Team {b}</option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              {/* Partner In Charge */}
              <div>
                <label className="block text-gray-500 font-medium mb-1">Partner In Charge</label>
                <select
                  value={filters.partnerInCharge}
                  onChange={(e) => setFilters({ ...filters, partnerInCharge: e.target.value })}
                  className="w-full px-2 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Partners</option>
                  {PARTNER_IN_CHARGE_OPTIONS.map((pic) => (
                    <option key={pic} value={pic}>{pic}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* PROJECT MASTER TABLE WITH FEES & PAYMENT COLUMNS */}
        {/* ------------------------------------------------------------- */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-[#34383B]">Project Master Database</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                Showing {filteredProjects.length} of {projects.length}
              </span>
            </div>
            <div className="text-xs text-gray-500">
              Scroll horizontally to view all commercial parameters & payment status
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-[#34383B] text-white select-none">
                <tr>
                  {/* 1. Project ID */}
                  <th
                    scope="col"
                    onClick={() => handleSort('projectId')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700 sticky left-0 bg-[#34383B] z-10"
                  >
                    <div className="flex items-center gap-1">
                      <span>1. Project ID</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* 2. Client Name */}
                  <th
                    scope="col"
                    onClick={() => handleSort('clientName')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>2. Client Name</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Project Code */}
                  <th
                    scope="col"
                    onClick={() => handleSort('projectCode')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>Project Code</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Project Name */}
                  <th
                    scope="col"
                    onClick={() => handleSort('projectName')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>Project Name</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Contract Status */}
                  <th scope="col" className="p-3 font-semibold text-center bg-indigo-950/60">
                    <div className="flex items-center justify-center gap-1 text-indigo-200">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Contract Portal</span>
                    </div>
                  </th>

                  {/* Payment Quick Action */}
                  <th scope="col" className="p-3 font-semibold text-center bg-[#292D30]">
                    Fees & Payments
                  </th>

                  {/* Total Fees */}
                  <th
                    scope="col"
                    onClick={() => handleSort('totalFees')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>Total Fees (₹)</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Fees Received */}
                  <th scope="col" className="p-3 font-semibold">Fees Received (₹)</th>

                  {/* Balance Remaining */}
                  <th scope="col" className="p-3 font-semibold">Balance Remaining (₹)</th>

                  {/* Payment Status */}
                  <th scope="col" className="p-3 font-semibold">Payment Status</th>

                  {/* Work Completed (%) */}
                  <th
                    scope="col"
                    onClick={() => handleSort('workCompletionPercentage')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>Work Done (%)</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Journey Pace & Health */}
                  <th scope="col" className="p-3 font-semibold">
                    Journey Health
                  </th>

                  {/* Man-Hours */}
                  <th
                    scope="col"
                    onClick={() => handleSort('manHoursConsumed')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>Man-Hours (Used/Allocated)</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* BD % & Amount */}
                  <th scope="col" className="p-3 font-semibold">
                    BD % & Amount
                  </th>

                  {/* Source % & Amount */}
                  <th scope="col" className="p-3 font-semibold">
                    Source % & Amount
                  </th>

                  {/* 3. Client Representatives */}
                  <th scope="col" className="p-3 font-semibold">3. Client Representatives</th>

                  {/* 4. Repeat Client */}
                  <th scope="col" className="p-3 font-semibold">4. Repeat Client</th>

                  {/* 5. Location */}
                  <th scope="col" className="p-3 font-semibold">5. Location</th>

                  {/* 6. City */}
                  <th scope="col" className="p-3 font-semibold">6. City</th>

                  {/* 7. Project Type */}
                  <th scope="col" className="p-3 font-semibold">7. Project Type</th>

                  {/* 8. Sub Type */}
                  <th scope="col" className="p-3 font-semibold">8. Sub Type</th>

                  {/* 9. Sector */}
                  <th scope="col" className="p-3 font-semibold">9. Sector</th>

                  {/* 10. Services */}
                  <th scope="col" className="p-3 font-semibold">10. Services</th>

                  {/* 11. Scale */}
                  <th scope="col" className="p-3 font-semibold">11. Scale</th>

                  {/* 12. Plot Area & Unit */}
                  <th scope="col" className="p-3 font-semibold">12. Plot Area & Unit</th>

                  {/* 13. Source */}
                  <th scope="col" className="p-3 font-semibold">13. Source</th>

                  {/* 14. Source Percentage */}
                  <th scope="col" className="p-3 font-semibold">14. Source %</th>

                  {/* 15. BD Team */}
                  <th scope="col" className="p-3 font-semibold">15. BD Team</th>

                  {/* 16. Sales Category */}
                  <th scope="col" className="p-3 font-semibold">16. Sales Category</th>

                  {/* 17. Fee Type */}
                  <th scope="col" className="p-3 font-semibold">17. Fee Type</th>

                  {/* 18. Tenure (Years) */}
                  <th scope="col" className="p-3 font-semibold">18. Tenure (Yrs)</th>

                  {/* 19. Team */}
                  <th scope="col" className="p-3 font-semibold">19. Team</th>

                  {/* 20. FSI & Unit */}
                  <th scope="col" className="p-3 font-semibold">20. FSI & Unit</th>

                  {/* 21. Status */}
                  <th scope="col" className="p-3 font-semibold">21. Status</th>

                  {/* 22. Free Pitching */}
                  <th scope="col" className="p-3 font-semibold">22. Free Pitching</th>

                  {/* 23. Partner In Charge */}
                  <th scope="col" className="p-3 font-semibold">23. Partner In Charge</th>

                  {/* 24. Advance Amount Approx. */}
                  <th
                    scope="col"
                    onClick={() => handleSort('advanceAmount')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>24. Advance Approx.</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* 25. Registration Date */}
                  <th
                    scope="col"
                    onClick={() => handleSort('createdAt')}
                    className="p-3 font-semibold cursor-pointer hover:bg-gray-700"
                  >
                    <div className="flex items-center gap-1">
                      <span>25. Reg. Date</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Actions */}
                  <th scope="col" className="p-3 font-semibold text-center sticky right-0 bg-[#34383B] z-10">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={30} className="p-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <Building2 className="w-10 h-10 text-gray-300 mb-2" />
                        <p className="font-medium text-sm text-gray-700">No project records found</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Try adjusting search or filter criteria, or register a new project.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map((p, idx) => {
                    const analysis = calculateProjectCommercialAndJourneyAnalysis(p);
                    const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5F4]/40';

                    return (
                      <tr key={p.id} className={`${rowBg} hover:bg-orange-50/50 transition-colors`}>
                        {/* 1. Project ID */}
                        <td className="p-3 font-mono font-bold text-[#FF7900] sticky left-0 bg-inherit z-10 shadow-r">
                          {p.projectId}
                        </td>

                        {/* 2. Client Name */}
                        <td className="p-3 font-semibold text-[#34383B] max-w-[200px] truncate" title={p.clientName}>
                          {p.clientName}
                        </td>

                        {/* Project Code */}
                        <td className="p-3 font-mono">
                          {p.projectCode && p.projectCode.trim() ? (
                            <span className="font-semibold text-[#34383B]">{p.projectCode}</span>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">Not Assigned</span>
                          )}
                        </td>

                        {/* Project Name */}
                        <td className="p-3 max-w-[200px] truncate" title={p.projectName}>
                          {p.projectName && p.projectName.trim() ? (
                            <span className="font-medium text-[#34383B]">{p.projectName}</span>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">Not Assigned</span>
                          )}
                        </td>

                        {/* Contract Status */}
                        <td className="p-3 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getContractStatusBadge(
                                p.contractStatus || 'Not Sent to Contract'
                              )}`}
                            >
                              {p.contractStatus || 'Not Sent to Contract'}
                            </span>
                            {p.contractId && (
                              <button
                                type="button"
                                onClick={() => onOpenContract && onOpenContract(p.contractId!)}
                                className="inline-flex items-center gap-1 font-mono text-[10px] text-indigo-700 hover:text-indigo-900 font-bold hover:underline cursor-pointer"
                                title="Open Contract in Portal"
                              >
                                <span>{p.contractId}</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Payment Quick Tracking Action */}
                        <td className="p-2 text-center bg-inherit">
                          <button
                            type="button"
                            onClick={() => handleOpenPaymentTracking(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-100 hover:bg-[#FF7900] text-[#FF7900] hover:text-white font-bold text-[11px] transition-colors cursor-pointer shadow-2xs"
                            title="Manage Fees & Payment Tracking"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>Track Fees</span>
                          </button>
                        </td>

                        {/* Total Fees */}
                        <td className="p-3 font-mono font-bold text-[#34383B]">
                          {analysis.totalFees !== null ? formatINR(analysis.totalFees) : '—'}
                        </td>

                        {/* Fees Received */}
                        <td className="p-3 font-mono font-bold text-emerald-700">
                          {formatINR(analysis.feesReceivedTillDate)}
                        </td>

                        {/* Balance Remaining */}
                        <td className="p-3 font-mono font-bold">
                          {analysis.balanceRemaining !== null ? (
                            <span className={analysis.isOverpaid ? 'text-red-600' : analysis.balanceRemaining === 0 ? 'text-emerald-700' : 'text-[#FF7900]'}>
                              {formatINR(analysis.balanceRemaining)}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>

                        {/* Payment Status */}
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              analysis.paymentStatus === 'Fully Paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : analysis.paymentStatus === 'Partially Paid'
                                ? 'bg-amber-100 text-amber-800'
                                : analysis.paymentStatus === 'Overpaid'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {analysis.paymentStatus}
                          </span>
                        </td>

                        {/* Work Completed (%) */}
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 rounded-full bg-gray-200 overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${analysis.workCompletionPercentage}%` }}
                              />
                            </div>
                            <span className="font-bold font-mono text-gray-800 text-[11px]">
                              {analysis.workCompletionPercentage}%
                            </span>
                          </div>
                        </td>

                        {/* Journey Pace & Health */}
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                        </td>

                        {/* Man-Hours (Consumed / Allowed) */}
                        <td className="p-3 font-mono">
                          <span className={analysis.isManHoursExceeded ? 'text-red-600 font-bold' : 'text-gray-800'}>
                            {analysis.manHoursConsumed}
                          </span>
                          <span className="text-gray-400 text-[11px]">
                            {analysis.manHoursAllowed !== null ? ` / ${analysis.manHoursAllowed} hrs` : ' hrs'}
                          </span>
                        </td>

                        {/* BD % & Amount */}
                        <td className="p-3">
                          {analysis.bdPercentage !== null ? (
                            <div>
                              <span className="font-semibold text-gray-800">{analysis.bdPercentage}%</span>
                              <span className="text-gray-400 text-[10px] block">
                                {analysis.bdAmount !== null ? formatINR(analysis.bdAmount) : '—'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* Source % & Amount */}
                        <td className="p-3">
                          {analysis.sourcePercentage !== null ? (
                            <div>
                              <span className="font-semibold text-gray-800">{analysis.sourcePercentage}%</span>
                              <span className="text-gray-400 text-[10px] block">
                                {analysis.sourceAmount !== null ? formatINR(analysis.sourceAmount) : '—'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">Not Specified</span>
                          )}
                        </td>

                        {/* 3. Client Representatives */}
                        <td className="p-3 max-w-[220px] truncate text-gray-600">
                          {p.clientRepresentatives && p.clientRepresentatives.length > 0 ? (
                            <span title={p.clientRepresentatives.map((r) => `${r.name} (${r.email})`).join(', ')}>
                              {p.clientRepresentatives[0].name || p.clientRepresentatives[0].email}
                              {p.clientRepresentatives.length > 1 && (
                                <span className="ml-1 text-[10px] bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded-full font-bold">
                                  +{p.clientRepresentatives.length - 1}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* 4. Repeat Client */}
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              p.repeatClient === 'Yes'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {p.repeatClient || '—'}
                          </span>
                        </td>

                        {/* 5. Location */}
                        <td className="p-3 text-gray-700 max-w-[150px] truncate" title={p.location}>
                          {p.location || '—'}
                        </td>

                        {/* 6. City */}
                        <td className="p-3 text-gray-700">{p.city || '—'}</td>

                        {/* 7. Project Type */}
                        <td className="p-3 font-medium text-[#34383B]">{p.projectType || '—'}</td>

                        {/* 8. Sub Type */}
                        <td className="p-3 text-gray-600">{p.subType || '—'}</td>

                        {/* 9. Sector */}
                        <td className="p-3 text-gray-600">{p.sector || '—'}</td>

                        {/* 10. Services */}
                        <td className="p-3 max-w-[200px] truncate text-gray-600">
                          {p.services && p.services.length > 0 ? (
                            <span title={p.services.join(', ')}>
                              {p.services[0]}
                              {p.services.length > 1 && (
                                <span className="ml-1 text-[10px] bg-orange-100 text-[#FF7900] px-1.5 py-0.5 rounded-full font-bold">
                                  +{p.services.length - 1}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* 11. Scale */}
                        <td className="p-3 text-gray-600">{p.scale || '—'}</td>

                        {/* 12. Plot Area & Unit */}
                        <td className="p-3 text-gray-700 font-mono">
                          {p.plotAreaValue !== '' && p.plotAreaValue !== undefined
                            ? `${p.plotAreaValue} ${p.plotAreaUnit}`
                            : '—'}
                        </td>

                        {/* 13. Source */}
                        <td className="p-3 text-gray-600">{p.source || '—'}</td>

                        {/* 14. Source Percentage */}
                        <td className="p-3 text-gray-600 font-mono">
                          {p.sourcePercentage !== '' && p.sourcePercentage !== undefined
                            ? `${p.sourcePercentage}%`
                            : '—'}
                        </td>

                        {/* 15. BD Team */}
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-gray-100 font-bold text-[#FF7900]">
                            {p.bdTeam || '—'}
                          </span>
                        </td>

                        {/* 16. Sales Category */}
                        <td className="p-3 text-gray-600">{p.salesCategory || '—'}</td>

                        {/* 17. Fee Type */}
                        <td className="p-3 text-gray-600">{p.feeType || '—'}</td>

                        {/* 18. Tenure (Years) */}
                        <td className="p-3 text-gray-700 font-mono">
                          {p.tenureYears !== '' && p.tenureYears !== undefined
                            ? `${p.tenureYears} Yrs`
                            : '—'}
                        </td>

                        {/* 19. Team */}
                        <td className="p-3 text-gray-600">{p.team || '—'}</td>

                        {/* 20. FSI & Unit */}
                        <td className="p-3 text-gray-700 font-mono">
                          {p.fsiValue !== '' && p.fsiValue !== undefined
                            ? `${p.fsiValue} ${p.fsiUnit}`
                            : '—'}
                        </td>

                        {/* 21. Status */}
                        <td className="p-3 font-semibold text-xs">
                          <span
                            className={`px-2.5 py-0.5 rounded-full ${
                              p.status === 'Free Pitching (FP)'
                                ? 'bg-amber-100 text-amber-800'
                                : p.status === 'Paid Pitching (PP)'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-teal-100 text-teal-800'
                            }`}
                          >
                            {p.status || '—'}
                          </span>
                        </td>

                        {/* 22. Free Pitching */}
                        <td className="p-3 text-gray-600">{p.freePitching || '—'}</td>

                        {/* 23. Partner In Charge */}
                        <td className="p-3 text-gray-700 font-medium">{p.partnerInCharge || '—'}</td>

                        {/* 24. Advance Amount Approx. */}
                        <td className="p-3 font-mono font-bold text-[#34383B]">
                          {formatINR(p.advanceAmount)}
                        </td>

                        {/* 25. Registration Date */}
                        <td className="p-3 text-gray-500">{formatDateOnly(p.createdAt)}</td>

                        {/* Actions */}
                        <td className="p-3 text-center sticky right-0 bg-inherit z-10 shadow-l">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewProject(p)}
                              className="p-1.5 rounded-md hover:bg-gray-200 text-gray-600 hover:text-[#34383B] transition-colors cursor-pointer"
                              title="View full project dossier"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {p.contractId && onOpenContract && (
                              <button
                                type="button"
                                onClick={() => onOpenContract(p.contractId!)}
                                className="p-1.5 rounded-md hover:bg-indigo-100 text-indigo-700 transition-colors cursor-pointer"
                                title="Open Contract in Portal"
                              >
                                <FileCheck2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {p.contractId && onSyncContract && canEdit && (
                              <button
                                type="button"
                                onClick={() => onSyncContract(p)}
                                className="p-1.5 rounded-md hover:bg-orange-100 text-[#FF7900] transition-colors cursor-pointer"
                                title="Sync Updated Details to Contract"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => onEditProject(p)}
                                className="p-1.5 rounded-md hover:bg-orange-100 text-[#FF7900] transition-colors cursor-pointer"
                                title="Edit registration"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProject(p)}
                                className="p-1.5 rounded-md hover:bg-red-100 text-red-500 transition-colors cursor-pointer"
                                title="Delete record (Admin only)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 3 MODAL: DEDICATED FEES & PAYMENT TRACKING */}
      {/* ------------------------------------------------------------- */}
      {activePaymentTrackingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-200 my-8 animate-in fade-in duration-150">
            {/* Modal Header */}
            <div className="p-5 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
                    Fees & Payment Tracking
                  </div>
                  <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <span className="font-mono">{activePaymentTrackingProject.projectId}</span>
                    <span className="text-gray-400 font-normal">|</span>
                    <span className="truncate max-w-[240px]">{activePaymentTrackingProject.clientName}</span>
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePaymentTrackingProject(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-[#34383B]">
              {/* Overpayment Warning Banner with Required Confirmation */}
              {isModalOverpaid && (
                <div className="p-4 bg-red-50 border-2 border-red-300 rounded-xl space-y-2">
                  <div className="flex items-start gap-2.5 text-red-800">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-sm">Overpayment Warning</h4>
                      <p className="text-xs text-red-700 mt-0.5">
                        Fees Received ({formatINR(modalFeesReceivedNum)}) exceed the Total Fees (
                        {formatINR(modalTotalFeesNum)}) by{' '}
                        <strong>{formatINR(modalFeesReceivedNum - (modalTotalFeesNum || 0))}</strong>.
                      </p>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-red-900 cursor-pointer pt-1 border-t border-red-200">
                    <input
                      type="checkbox"
                      checked={overpaymentConfirmed}
                      onChange={(e) => setOverpaymentConfirmed(e.target.checked)}
                      className="rounded border-red-300 text-red-600 focus:ring-red-500 w-4 h-4 cursor-pointer"
                    />
                    <span>I confirm and authorize this overpayment / advance surplus record.</span>
                  </label>
                </div>
              )}

              {/* 3 Core Metric Cards (Total Fees, Received, Balance) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Total Fees */}
                <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1">
                  <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block">
                    1. Total Fees (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={trackingTotalFees}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTrackingTotalFees(val === '' ? '' : parseFloat(val));
                      }}
                      placeholder="e.g. 2500000"
                      className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-gray-300 text-sm font-bold bg-white text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                    />
                  </div>
                  <span className="text-[10px] text-gray-400 block">
                    {trackingTotalFees !== '' ? formatINR(trackingTotalFees) : 'No total fees set'}
                  </span>
                </div>

                {/* 2. Fees Received Till Date */}
                <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1">
                  <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block">
                    2. Fees Received (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={trackingFeesReceived}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTrackingFeesReceived(val === '' ? '' : parseFloat(val));
                      }}
                      placeholder="e.g. 1000000"
                      className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-gray-300 text-sm font-bold bg-white text-emerald-700 focus:border-[#FF7900] focus:outline-none"
                    />
                  </div>
                  <span className="text-[10px] text-gray-400 block">
                    {trackingFeesReceived !== '' ? formatINR(trackingFeesReceived) : '₹0'}
                  </span>
                </div>

                {/* 3. Balance Remaining */}
                <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1">
                  <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block">
                    3. Balance Remaining
                  </label>
                  <div
                    className={`text-lg font-black py-1.5 px-3 rounded-lg border border-gray-200 bg-white truncate ${
                      isModalOverpaid
                        ? 'text-red-600'
                        : modalBalanceRemaining === 0 && modalTotalFeesNum !== null
                        ? 'text-emerald-700'
                        : 'text-[#FF7900]'
                    }`}
                  >
                    {modalBalanceRemaining !== null ? formatINR(modalBalanceRemaining) : '—'}
                  </div>
                  <span className="text-[10px] text-gray-400 block">
                    Auto calculated: Total Fees − Received
                  </span>
                </div>
              </div>

              {/* Save Summary Changes Button */}
              {canEdit ? (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveFeesSummary}
                    disabled={isSavingFees || (isModalOverpaid && !overpaymentConfirmed)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm ${
                      isSavingFees || (isModalOverpaid && !overpaymentConfirmed)
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-[#FF7900] hover:bg-[#E06A00] text-white'
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingFees ? 'Saving Changes...' : 'Update Fee Totals'}</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 font-medium">
                  <strong>Director Access:</strong> You are viewing commercial metrics in read-only mode. Fee updates are disabled.
                </div>
              )}

              {/* Individual Payment History & Entry Form */}
              <div className="pt-4 border-t border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>Payment Milestone History ({activePaymentTrackingProject.payments?.length || 0})</span>
                  </h4>
                  <span className="text-[11px] text-gray-400">
                    Auto-updates Fees Received & Balance
                  </span>
                </div>

                {/* Add Payment Form (Admin & Editor only) */}
                {canEdit && (
                <form
                  onSubmit={handleAddIndividualPayment}
                  className="p-3.5 rounded-xl bg-orange-50/40 border border-orange-200 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                        Payment Amount (₹) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          step="any"
                          min="1"
                          required
                          value={newPayAmount}
                          onChange={(e) =>
                            setNewPayAmount(e.target.value === '' ? '' : parseFloat(e.target.value))
                          }
                          placeholder="e.g. 500000"
                          className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] bg-white focus:border-[#FF7900] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                        Payment Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={newPayDate}
                        onChange={(e) => setNewPayDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] bg-white focus:border-[#FF7900] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                        Remarks / Milestone (Optional)
                      </label>
                      <input
                        type="text"
                        value={newPayRemarks}
                        onChange={(e) => setNewPayRemarks(e.target.value)}
                        placeholder="e.g. Concept design signoff"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] bg-white focus:border-[#FF7900] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isAddingPayment}
                      className="px-4 py-1.5 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-semibold rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAddingPayment ? 'Recording...' : 'Add Payment'}</span>
                    </button>
                  </div>
                </form>
                )}

                {/* Payment History List */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-gray-600">
                    Payment History Records ({activePaymentTrackingProject.payments?.length || 0})
                  </div>
                  {activePaymentTrackingProject.payments &&
                  activePaymentTrackingProject.payments.length > 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-gray-100 text-gray-600 border-b border-gray-200">
                          <tr>
                            <th className="p-2.5 font-semibold">Payment Date</th>
                            <th className="p-2.5 font-semibold">Amount (₹)</th>
                            <th className="p-2.5 font-semibold">Remarks</th>
                            <th className="p-2.5 font-semibold">Recorded By</th>
                            {canEdit && <th className="p-2.5 font-semibold text-center">Action</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {activePaymentTrackingProject.payments.map((pay) => (
                            <tr key={pay.id} className="hover:bg-gray-50">
                              <td className="p-2.5 font-mono text-gray-700">{pay.date}</td>
                              <td className="p-2.5 font-bold text-emerald-700">{formatINR(pay.amount)}</td>
                              <td className="p-2.5 text-gray-600">{pay.remarks || '—'}</td>
                              <td className="p-2.5 text-gray-400">{pay.recordedBy || 'Admin'}</td>
                              {canEdit && (
                                <td className="p-2.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePayment(pay.id)}
                                    className="text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                                    title="Delete payment entry"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No payment history entries recorded yet.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex justify-end">
              <button
                type="button"
                onClick={() => setActivePaymentTrackingProject(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDeleteProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-200 text-center animate-in fade-in duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-[#34383B] mb-1">Confirm Record Deletion</h4>
            <p className="text-xs text-gray-600 mb-4">
              Are you sure you want to permanently delete registration{' '}
              <strong className="font-mono text-[#FF7900]">{confirmDeleteProject.projectId}</strong> for client{' '}
              <strong>{confirmDeleteProject.clientName}</strong>?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(confirmDeleteProject);
                  setConfirmDeleteProject(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
