import { ProjectPayment, AssociateFeeEntry } from '../types.ts';

/**
 * Formats a numeric value into the Indian Numbering System (e.g., ₹5,00,000)
 */
export function formatINR(amount: number | string | '' | null | undefined): string {
  if (amount === '' || amount === null || amount === undefined || isNaN(Number(amount))) {
    return '₹0';
  }
  const numeric = typeof amount === 'number' ? amount : parseFloat(String(amount));
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(numeric);
}

/**
 * Format plain numbers in Indian numbering format without currency symbol
 */
export function formatIndianNumber(val: number | string | '' | null | undefined): string {
  if (val === '' || val === null || val === undefined || isNaN(Number(val))) {
    return '0';
  }
  const numeric = typeof val === 'number' ? val : parseFloat(String(val));
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(numeric);
}

/**
 * Parses numeric currency strings like "₹25,00,000", "25,00,000.50", "2500000"
 */
export function parseCleanNumber(val: any): number | '' {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number') return isNaN(val) ? '' : val;
  const str = String(val).replace(/[₹$,\s]/g, '').trim();
  if (str === '') return '';
  const num = Number(str);
  return isNaN(num) ? '' : num;
}

export interface ProjectFinancialsCalculation {
  totalFees: number | null;
  feesReceivedTillDate: number;
  balanceRemaining: number | null;
  paymentStatus: 'Fully Paid' | 'Partially Paid' | 'Unpaid' | 'Overpaid' | 'Not Invoiced';
  isOverpaid: boolean;
  totalPaymentsCount: number;
}

/**
 * Central financial calculator for Total Fees, Fees Received, and Balance Remaining
 */
export function calculateProjectFinancials(project: {
  totalFees?: number | string | null;
  feesReceivedTillDate?: number | string | null;
  historicalFeesReceived?: number | string | null;
  payments?: ProjectPayment[];
}): ProjectFinancialsCalculation {
  const totalFeesNum =
    project.totalFees !== '' &&
    project.totalFees !== null &&
    project.totalFees !== undefined &&
    !isNaN(Number(project.totalFees))
      ? Number(project.totalFees)
      : null;

  let calculatedReceived = 0;
  const paymentsList = Array.isArray(project.payments) ? project.payments : [];

  if (paymentsList.length > 0) {
    const paymentsSum = paymentsList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const historical =
      project.historicalFeesReceived !== undefined &&
      project.historicalFeesReceived !== '' &&
      project.historicalFeesReceived !== null &&
      !isNaN(Number(project.historicalFeesReceived))
        ? Number(project.historicalFeesReceived)
        : 0;
    calculatedReceived = paymentsSum + historical;
  } else if (
    project.feesReceivedTillDate !== undefined &&
    project.feesReceivedTillDate !== '' &&
    project.feesReceivedTillDate !== null &&
    !isNaN(Number(project.feesReceivedTillDate))
  ) {
    calculatedReceived = Number(project.feesReceivedTillDate);
  } else if (
    project.historicalFeesReceived !== undefined &&
    project.historicalFeesReceived !== '' &&
    project.historicalFeesReceived !== null &&
    !isNaN(Number(project.historicalFeesReceived))
  ) {
    calculatedReceived = Number(project.historicalFeesReceived);
  }

  // Calculate balance
  let balanceRemaining: number | null = null;
  let isOverpaid = false;

  if (totalFeesNum !== null) {
    balanceRemaining = totalFeesNum - calculatedReceived;
    if (balanceRemaining < 0) {
      isOverpaid = true;
    }
  }

  let paymentStatus: 'Fully Paid' | 'Partially Paid' | 'Unpaid' | 'Overpaid' | 'Not Invoiced' = 'Not Invoiced';

  if (totalFeesNum === null || totalFeesNum === 0) {
    paymentStatus = calculatedReceived > 0 ? 'Partially Paid' : 'Not Invoiced';
  } else if (calculatedReceived > totalFeesNum) {
    paymentStatus = 'Overpaid';
  } else if (calculatedReceived === totalFeesNum) {
    paymentStatus = 'Fully Paid';
  } else if (calculatedReceived > 0) {
    paymentStatus = 'Partially Paid';
  } else {
    paymentStatus = 'Unpaid';
  }

  return {
    totalFees: totalFeesNum,
    feesReceivedTillDate: calculatedReceived,
    balanceRemaining,
    paymentStatus,
    isOverpaid,
    totalPaymentsCount: paymentsList.length,
  };
}

export interface ProjectCommercialAndJourneyAnalysis extends ProjectFinancialsCalculation {
  // BD, Source & Associate Allocations
  bdTeam: string;
  bdPercentage: number | null;
  bdAmount: number | null;
  sourceName: string;
  sourcePercentage: number | null;
  sourceAmount: number | null;
  totalAssociateFees: number;
  associateFeesList: AssociateFeeEntry[];
  totalAllocations: number | null;
  totalBdAndSourceAllocation: number | null;
  feesAfterAllocations: number | null;
  estimatedFeesAfterAllocation: number | null;

  // Timeline & Journey
  tenureYears: number | null;
  startDate: string | null;
  plannedEndDate: string | null;
  totalPlannedDays: number | null;
  timeElapsedDays: number | null;
  timeRemainingDays: number | null;
  tenureElapsedPercentage: number | null;
  isOverdue: boolean;

  // Work Completion & Health
  workCompletionPercentage: number;
  scheduleStatus: 'Not Started' | 'Ahead of Schedule' | 'On Track' | 'Behind Schedule' | 'Completed';
  scheduleLag: number | null;

  // Man-Hours
  manHoursAllowed: number | null;
  manHoursConsumed: number;
  manHoursRemaining: number | null;
  manHoursConsumptionPercentage: number | null;
  isManHoursExceeded: boolean;
  burnRateAlert: boolean;

  // Expenses & Cash Flow
  totalExpensesIncurred: number;
  totalExpensesPaid: number;
  totalExpensesPending: number;
  netProjectCashFlow: number;
  projectedNetMargin: number | null;
  projectedMarginPercentage: number | null;

  // Forecasting
  projectedCompletionDate: string | null;
  projectedTotalManHours: number | null;
  collectionLagAlert: boolean;
}

/**
 * Calculates comprehensive project commercials, journey progression, man-hours, expenses, and forecasting
 */
export function calculateProjectCommercialAndJourneyAnalysis(project: any): ProjectCommercialAndJourneyAnalysis {
  const fin = calculateProjectFinancials(project);
  const totalFeesNum = fin.totalFees;

  // 1. BD Amount Calculation
  const bdPercentageNum =
    project.bdPercentage !== undefined &&
    project.bdPercentage !== '' &&
    project.bdPercentage !== null &&
    !isNaN(Number(project.bdPercentage))
      ? Number(project.bdPercentage)
      : null;

  let bdAmount: number | null = null;
  if (totalFeesNum !== null && bdPercentageNum !== null) {
    bdAmount = (totalFeesNum * bdPercentageNum) / 100;
  }

  // 2. Source Amount Calculation
  const sourcePercentageNum =
    project.sourcePercentage !== undefined &&
    project.sourcePercentage !== '' &&
    project.sourcePercentage !== null &&
    !isNaN(Number(project.sourcePercentage))
      ? Number(project.sourcePercentage)
      : null;

  let sourceAmount: number | null = null;
  if (totalFeesNum !== null && sourcePercentageNum !== null) {
    sourceAmount = (totalFeesNum * sourcePercentageNum) / 100;
  }

  // 3. Associate Fees Calculation
  const associateFeesList: AssociateFeeEntry[] = Array.isArray(project.associateFees)
    ? project.associateFees
    : [];

  const totalAssociateFees = associateFeesList.reduce((sum, item) => {
    const val = item && item.amount !== '' && item.amount !== null && !isNaN(Number(item.amount))
      ? Number(item.amount)
      : 0;
    return sum + val;
  }, 0);

  // 4. Total Allocations = BD Amount + Source Amount + Total Associate Fees
  let totalAllocations: number | null = null;
  if (bdAmount !== null || sourceAmount !== null || totalAssociateFees > 0 || associateFeesList.length > 0) {
    totalAllocations = (bdAmount || 0) + (sourceAmount || 0) + totalAssociateFees;
  }

  // 5. Fees After Allocations = Total Project Fees − Total Allocations
  let feesAfterAllocations: number | null = null;
  if (totalFeesNum !== null) {
    feesAfterAllocations = totalFeesNum - (totalAllocations || 0);
  }

  // For backward compatibility
  const totalBdAndSourceAllocation = totalAllocations;
  const estimatedFeesAfterAllocation = feesAfterAllocations;

  // 5. Timeline & Journey
  const tenureYearsNum =
    project.tenureYears !== undefined &&
    project.tenureYears !== '' &&
    project.tenureYears !== null &&
    !isNaN(Number(project.tenureYears))
      ? Number(project.tenureYears)
      : null;

  const startDateStr = project.startDate ? String(project.startDate).trim() : null;
  let plannedEndDate: string | null = null;
  let totalPlannedDays: number | null = null;
  let timeElapsedDays: number | null = null;
  let timeRemainingDays: number | null = null;
  let tenureElapsedPercentage: number | null = null;
  let isOverdue = false;

  if (startDateStr && tenureYearsNum && tenureYearsNum > 0) {
    const sDate = new Date(startDateStr);
    if (!isNaN(sDate.getTime())) {
      const plannedDays = Math.round(tenureYearsNum * 365.25);
      totalPlannedDays = plannedDays;

      const pEndDate = new Date(sDate.getTime() + plannedDays * 24 * 60 * 60 * 1000);
      plannedEndDate = pEndDate.toISOString().slice(0, 10);

      const now = new Date();
      const elapsedMs = now.getTime() - sDate.getTime();
      const elapsedDays = Math.max(0, Math.round(elapsedMs / (1000 * 60 * 60 * 24)));
      timeElapsedDays = elapsedDays;

      const remainingDays = Math.round((pEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      timeRemainingDays = remainingDays;

      if (remainingDays < 0) {
        isOverdue = true;
      }

      if (plannedDays > 0) {
        tenureElapsedPercentage = Math.round((elapsedDays / plannedDays) * 1000) / 10;
      }
    }
  }

  // 6. Work Completion & Status
  const workCompletionPercentage =
    project.workCompletionPercentage !== undefined &&
    project.workCompletionPercentage !== null &&
    !isNaN(Number(project.workCompletionPercentage))
      ? Math.min(100, Math.max(0, Number(project.workCompletionPercentage)))
      : 0;

  let scheduleStatus: 'Not Started' | 'Ahead of Schedule' | 'On Track' | 'Behind Schedule' | 'Completed' = 'On Track';
  let scheduleLag: number | null = null;

  if (workCompletionPercentage >= 100) {
    scheduleStatus = 'Completed';
  } else if (!startDateStr) {
    scheduleStatus = 'Not Started';
  } else if (tenureElapsedPercentage !== null) {
    scheduleLag = tenureElapsedPercentage - workCompletionPercentage;
    if (isOverdue) {
      scheduleStatus = 'Behind Schedule';
    } else if (scheduleLag > 15) {
      scheduleStatus = 'Behind Schedule';
    } else if (workCompletionPercentage > tenureElapsedPercentage + 10) {
      scheduleStatus = 'Ahead of Schedule';
    } else {
      scheduleStatus = 'On Track';
    }
  }

  // 7. Man-Hours
  const manHoursAllowed =
    project.manHoursAllowed !== undefined &&
    project.manHoursAllowed !== '' &&
    project.manHoursAllowed !== null &&
    !isNaN(Number(project.manHoursAllowed))
      ? Number(project.manHoursAllowed)
      : null;

  let manHoursConsumed = 0;
  if (Array.isArray(project.manHoursLogs) && project.manHoursLogs.length > 0) {
    manHoursConsumed = project.manHoursLogs.reduce((sum: number, l: any) => sum + (Number(l.hours) || 0), 0);
  } else if (
    project.manHoursConsumed !== undefined &&
    project.manHoursConsumed !== '' &&
    project.manHoursConsumed !== null &&
    !isNaN(Number(project.manHoursConsumed))
  ) {
    manHoursConsumed = Number(project.manHoursConsumed);
  }

  let manHoursRemaining: number | null = null;
  let manHoursConsumptionPercentage: number | null = null;
  let isManHoursExceeded = false;
  let burnRateAlert = false;

  if (manHoursAllowed !== null && manHoursAllowed > 0) {
    manHoursRemaining = manHoursAllowed - manHoursConsumed;
    manHoursConsumptionPercentage = Math.round((manHoursConsumed / manHoursAllowed) * 1000) / 10;
    if (manHoursConsumed > manHoursAllowed) {
      isManHoursExceeded = true;
    }
    // Burn rate warning: consumed % significantly outpaces work completed %
    if (
      manHoursConsumptionPercentage > 25 &&
      workCompletionPercentage < 95 &&
      manHoursConsumptionPercentage - workCompletionPercentage > 20
    ) {
      burnRateAlert = true;
    }
  }

  // 8. Expenses & Margins
  const expensesList = Array.isArray(project.expenses) ? project.expenses : [];
  let totalExpensesPaid = 0;
  let totalExpensesPending = 0;
  expensesList.forEach((exp: any) => {
    const amt = Number(exp.amount) || 0;
    if (exp.status === 'Paid') {
      totalExpensesPaid += amt;
    } else {
      totalExpensesPending += amt;
    }
  });
  const totalExpensesIncurred = totalExpensesPaid + totalExpensesPending;
  const netProjectCashFlow = fin.feesReceivedTillDate - totalExpensesPaid;

  let projectedNetMargin: number | null = null;
  let projectedMarginPercentage: number | null = null;
  if (totalFeesNum !== null && totalFeesNum > 0) {
    const allocations = totalBdAndSourceAllocation || 0;
    projectedNetMargin = totalFeesNum - allocations - totalExpensesIncurred;
    projectedMarginPercentage = Math.round((projectedNetMargin / totalFeesNum) * 1000) / 10;
  }

  // 9. Forecasting
  let projectedCompletionDate: string | null = null;
  if (
    startDateStr &&
    workCompletionPercentage > 5 &&
    workCompletionPercentage < 100 &&
    timeElapsedDays &&
    timeElapsedDays > 10
  ) {
    const estimatedTotalDays = Math.round(timeElapsedDays / (workCompletionPercentage / 100));
    const sDate = new Date(startDateStr);
    const projDate = new Date(sDate.getTime() + estimatedTotalDays * 24 * 60 * 60 * 1000);
    projectedCompletionDate = projDate.toISOString().slice(0, 10);
  }

  let projectedTotalManHours: number | null = null;
  if (workCompletionPercentage > 5 && manHoursConsumed > 0) {
    projectedTotalManHours = Math.round(manHoursConsumed / (workCompletionPercentage / 100));
  }

  // Billing / Collection Lag Alert: Work is advanced but fees received are lagging
  let collectionLagAlert = false;
  if (
    totalFeesNum !== null &&
    totalFeesNum > 0 &&
    workCompletionPercentage >= 40 &&
    fin.feesReceivedTillDate / totalFeesNum < 0.25
  ) {
    collectionLagAlert = true;
  }

  return {
    ...fin,
    bdTeam: project.bdTeam || '—',
    bdPercentage: bdPercentageNum,
    bdAmount,
    sourceName: project.source || 'Not Specified',
    sourcePercentage: sourcePercentageNum,
    sourceAmount,
    totalAssociateFees,
    associateFeesList,
    totalAllocations,
    totalBdAndSourceAllocation,
    feesAfterAllocations,
    estimatedFeesAfterAllocation,

    tenureYears: tenureYearsNum,
    startDate: startDateStr,
    plannedEndDate,
    totalPlannedDays,
    timeElapsedDays,
    timeRemainingDays,
    tenureElapsedPercentage,
    isOverdue,

    workCompletionPercentage,
    scheduleStatus,
    scheduleLag,

    manHoursAllowed,
    manHoursConsumed,
    manHoursRemaining,
    manHoursConsumptionPercentage,
    isManHoursExceeded,
    burnRateAlert,

    totalExpensesIncurred,
    totalExpensesPaid,
    totalExpensesPending,
    netProjectCashFlow,
    projectedNetMargin,
    projectedMarginPercentage,

    projectedCompletionDate,
    projectedTotalManHours,
    collectionLagAlert,
  };
}

/**
 * Generates a unique Project Registration ID in the format: ING-PRJ-2026-00001
 * Based on sequence count or timestamp
 */
export function generateProjectId(existingCount: number = 0): string {
  const currentYear = new Date().getFullYear();
  const nextNum = (existingCount + 1).toString().padStart(5, '0');
  return `ING-PRJ-${currentYear}-${nextNum}`;
}

/**
 * Formats an ISO date string into a clean readable date
 */
export function formatDateTime(isoString?: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

export function formatDateOnly(isoString?: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return isoString;
  }
}
