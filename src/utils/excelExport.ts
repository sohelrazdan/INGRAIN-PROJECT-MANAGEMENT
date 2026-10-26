import * as XLSX from 'xlsx';
import { ProjectRecord } from '../types.ts';
import { formatDateTime, calculateProjectCommercialAndJourneyAnalysis } from './formatters.ts';

export function exportProjectsToExcel(
  projects: ProjectRecord[],
  filenamePrefix: string = 'INGRAIN_Project_Master'
) {
  const wb = XLSX.utils.book_new();

  // 1. Sheet 1: Master Projects Table (all fields + Journey, Man-Hours, Expenses, BD/Source calculations)
  const masterData = projects.map((p) => {
    const repsSummary = p.clientRepresentatives && p.clientRepresentatives.length > 0
      ? p.clientRepresentatives.map((r) => `${r.name || 'N/A'} (${r.email || 'N/A'})`).join('; ')
      : 'None';

    const servicesSummary = p.services && p.services.length > 0
      ? p.services.join(', ')
      : 'None';

    const analysis = calculateProjectCommercialAndJourneyAnalysis(p);

    return {
      'Project ID': p.projectId,
      'Project Code': p.projectCode || 'Not Assigned',
      'Project Name': p.projectName || 'Not Assigned',
      'Client Name': p.clientName,
      'Client Representatives': repsSummary,
      'Repeat Client': p.repeatClient,
      'Location': p.location || '',
      'City': p.city || '',
      'Project Type': p.projectType,
      'Sub Type': p.subType || '',
      'Sector': p.sector || '',
      'Services': servicesSummary,
      'Scale': p.scale || '',
      'Plot Area Value': p.plotAreaValue !== '' && p.plotAreaValue !== undefined ? Number(p.plotAreaValue) : '',
      'Plot Area Unit': p.plotAreaUnit || '',
      'Source': p.source || '',
      'Source Percentage (%)': analysis.sourcePercentage !== null ? `${analysis.sourcePercentage}%` : 'Not Specified',
      'Calculated Source Amount (₹)': analysis.sourceAmount !== null ? analysis.sourceAmount : 'Not Available',
      'BD Team': p.bdTeam,
      'BD Percentage (%)': analysis.bdPercentage !== null ? `${analysis.bdPercentage}%` : 'Not Specified',
      'Calculated BD Amount (₹)': analysis.bdAmount !== null ? analysis.bdAmount : 'Not Available',
      'Total Associate Fees (₹)': analysis.totalAssociateFees,
      'Total Allocations (₹)': analysis.totalAllocations !== null ? analysis.totalAllocations : 'Not Available',
      'Fees After Allocations (₹)': analysis.feesAfterAllocations !== null ? analysis.feesAfterAllocations : 'Not Available',
      'Total BD & Source Allocation (₹)': analysis.totalBdAndSourceAllocation !== null ? analysis.totalBdAndSourceAllocation : 'Not Available',
      'Sales Category': p.salesCategory || '',
      'Fee Type': p.feeType || '',
      'Tenure (Years)': p.tenureYears !== '' && p.tenureYears !== undefined ? Number(p.tenureYears) : '',
      'Man-Hours Allowed': analysis.manHoursAllowed !== null ? analysis.manHoursAllowed : '',
      'Man-Hours Consumed': analysis.manHoursConsumed,
      'Man-Hours Remaining': analysis.manHoursRemaining !== null ? analysis.manHoursRemaining : '',
      'Project Start Date': analysis.startDate || '',
      'Planned End Date': analysis.plannedEndDate || '',
      'Work Completed (%)': `${analysis.workCompletionPercentage}%`,
      'Schedule Status': analysis.scheduleStatus,
      'Total Fees (₹)': analysis.totalFees !== null ? analysis.totalFees : '',
      'Fees Received Till Date (₹)': analysis.feesReceivedTillDate,
      'Balance Remaining (₹)': analysis.balanceRemaining !== null ? analysis.balanceRemaining : '',
      'Payment Status': analysis.paymentStatus,
      'Total Expenses Incurred (₹)': analysis.totalExpensesIncurred,
      'Net Project Cash Flow (₹)': analysis.netProjectCashFlow,
      'Team': p.team || '',
      'FSI Value': p.fsiValue !== '' && p.fsiValue !== undefined ? Number(p.fsiValue) : '',
      'FSI Unit': p.fsiUnit || '',
      'Status': p.status,
      'Free Pitching': p.freePitching,
      'Partner In Charge': p.partnerInCharge,
      'Advance Amount Approx (₹)': p.advanceAmount !== '' && p.advanceAmount !== undefined ? Number(p.advanceAmount) : 0,
      'Submission Date & Time': formatDateTime(p.createdAt),
      'Origin': p.isHistoricalImport ? 'Excel Historical Import' : 'Portal Registration',
    };
  });

  const wsMaster = XLSX.utils.json_to_sheet(masterData);
  const masterCols = [
    { wch: 22 }, // Project ID
    { wch: 30 }, // Client Name
    { wch: 40 }, // Reps
    { wch: 14 }, // Repeat
    { wch: 24 }, // Location
    { wch: 20 }, // City
    { wch: 20 }, // Project Type
    { wch: 24 }, // Sub Type
    { wch: 18 }, // Sector
    { wch: 35 }, // Services
    { wch: 12 }, // Scale
    { wch: 16 }, // Plot Area Val
    { wch: 14 }, // Plot Area Unit
    { wch: 20 }, // Source
    { wch: 20 }, // Source %
    { wch: 24 }, // Source Amount
    { wch: 10 }, // BD Team
    { wch: 18 }, // BD %
    { wch: 24 }, // BD Amount
    { wch: 28 }, // Total BD/Source
    { wch: 20 }, // Sales Cat
    { wch: 16 }, // Fee Type
    { wch: 14 }, // Tenure
    { wch: 18 }, // Man-Hours Allowed
    { wch: 18 }, // Man-Hours Consumed
    { wch: 20 }, // Man-Hours Remaining
    { wch: 18 }, // Start Date
    { wch: 18 }, // Planned End Date
    { wch: 18 }, // Work Completed %
    { wch: 18 }, // Schedule Status
    { wch: 20 }, // Total Fees
    { wch: 24 }, // Received
    { wch: 22 }, // Balance
    { wch: 24 }, // Payment Status
    { wch: 24 }, // Expenses
    { wch: 24 }, // Net Cash Flow
    { wch: 14 }, // Team
    { wch: 14 }, // FSI Val
    { wch: 14 }, // FSI Unit
    { wch: 24 }, // Status
    { wch: 14 }, // Free Pitching
    { wch: 22 }, // Partner In Charge
    { wch: 26 }, // Advance Amount
    { wch: 24 }, // Submission Date
    { wch: 22 }, // Origin
  ];
  wsMaster['!cols'] = masterCols;
  XLSX.utils.book_append_sheet(wb, wsMaster, 'Projects Master');

  // 2. Sheet 2: Payment History
  const paymentsData: Array<{
    'Project ID': string;
    'Client Name': string;
    'Payment Amount (₹)': number;
    'Payment Date': string;
    'Remarks': string;
    'Type': string;
    'Recorded By': string;
    'Logged At': string;
  }> = [];

  projects.forEach((p) => {
    // Check historical opening balance
    if (
      p.historicalFeesReceived !== undefined &&
      p.historicalFeesReceived !== '' &&
      p.historicalFeesReceived !== null &&
      Number(p.historicalFeesReceived) > 0
    ) {
      paymentsData.push({
        'Project ID': p.projectId,
        'Client Name': p.clientName,
        'Payment Amount (₹)': Number(p.historicalFeesReceived),
        'Payment Date': p.createdAt?.slice(0, 10) || 'Historical',
        'Remarks': 'Historical opening balance from Excel import',
        'Type': 'Opening Balance',
        'Recorded By': 'System Import',
        'Logged At': formatDateTime(p.createdAt),
      });
    }

    // Individual payments
    if (Array.isArray(p.payments) && p.payments.length > 0) {
      p.payments.forEach((pay) => {
        paymentsData.push({
          'Project ID': p.projectId,
          'Client Name': p.clientName,
          'Payment Amount (₹)': Number(pay.amount),
          'Payment Date': pay.date,
          'Remarks': pay.remarks || '',
          'Type': 'Payment Transaction',
          'Recorded By': pay.recordedBy || 'Admin',
          'Logged At': formatDateTime(pay.createdAt),
        });
      });
    }
  });

  const wsPayments = XLSX.utils.json_to_sheet(paymentsData);
  wsPayments['!cols'] = [
    { wch: 22 },
    { wch: 30 },
    { wch: 22 },
    { wch: 16 },
    { wch: 35 },
    { wch: 20 },
    { wch: 18 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPayments, 'Payment History');

  // 3. Sheet 3: Project Expenses Ledger
  const expensesData: Array<{
    'Project ID': string;
    'Client Name': string;
    'Expense Date': string;
    'Category': string;
    'Amount (₹)': number;
    'Description': string;
    'Vendor / Payee': string;
    'Status': string;
    'Recorded By': string;
  }> = [];

  projects.forEach((p) => {
    if (Array.isArray(p.expenses) && p.expenses.length > 0) {
      p.expenses.forEach((exp) => {
        expensesData.push({
          'Project ID': p.projectId,
          'Client Name': p.clientName,
          'Expense Date': exp.date,
          'Category': exp.category,
          'Amount (₹)': Number(exp.amount),
          'Description': exp.description,
          'Vendor / Payee': exp.vendorOrPayee || '',
          'Status': exp.status,
          'Recorded By': exp.recordedBy || 'Admin',
        });
      });
    }
  });

  if (expensesData.length > 0) {
    const wsExpenses = XLSX.utils.json_to_sheet(expensesData);
    wsExpenses['!cols'] = [
      { wch: 22 },
      { wch: 30 },
      { wch: 16 },
      { wch: 25 },
      { wch: 20 },
      { wch: 35 },
      { wch: 25 },
      { wch: 14 },
      { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, wsExpenses, 'Expenses Ledger');
  }

  // 4. Sheet 4: Summary KPIs
  let totalBooked = 0;
  let totalReceived = 0;
  let totalPending = 0;
  let totalExpenses = 0;
  let totalManHoursAllowed = 0;
  let totalManHoursConsumed = 0;
  let behindSchedule = 0;

  projects.forEach((p) => {
    const a = calculateProjectCommercialAndJourneyAnalysis(p);
    if (a.totalFees !== null) totalBooked += a.totalFees;
    totalReceived += a.feesReceivedTillDate;
    if (a.balanceRemaining !== null && a.balanceRemaining > 0) {
      totalPending += a.balanceRemaining;
    }
    totalExpenses += a.totalExpensesIncurred;
    if (a.manHoursAllowed !== null) totalManHoursAllowed += a.manHoursAllowed;
    totalManHoursConsumed += a.manHoursConsumed;
    if (a.scheduleStatus === 'Behind Schedule') behindSchedule++;
  });

  const summarySheetData = [
    { KPI: 'Total Projects Registered', Value: projects.length },
    { KPI: 'Total Contracted / Booked Fees (₹)', Value: totalBooked },
    { KPI: 'Total Fees Received Till Date (₹)', Value: totalReceived },
    { KPI: 'Total Outstanding Balance (₹)', Value: totalPending },
    { KPI: 'Total Direct Project Expenses (₹)', Value: totalExpenses },
    { KPI: 'Net Portfolio Cash Inflow (₹)', Value: totalReceived - totalExpenses },
    { KPI: 'Total Man-Hours Allocated', Value: totalManHoursAllowed },
    { KPI: 'Total Man-Hours Consumed', Value: totalManHoursConsumed },
    { KPI: 'Projects Flagged Behind Schedule', Value: behindSchedule },
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summarySheetData);
  wsSummary['!cols'] = [{ wch: 35 }, { wch: 25 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '-');
  const filename = `${filenamePrefix}_${dateStr}_${timeStr}.xlsx`;

  XLSX.writeFile(wb, filename);
}
