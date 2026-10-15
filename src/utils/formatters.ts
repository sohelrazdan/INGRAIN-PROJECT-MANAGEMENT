import { ProjectPayment } from '../types.ts';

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
