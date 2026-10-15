import * as XLSX from 'xlsx';
import { ProjectRecord } from '../types.ts';
import { formatDateTime, calculateProjectFinancials } from './formatters.ts';

export function exportProjectsToExcel(
  projects: ProjectRecord[],
  filenamePrefix: string = 'INGRAIN_Project_Master'
) {
  const wb = XLSX.utils.book_new();

  // 1. Sheet 1: Master Projects Table (all 23 fields + Payment tracking columns + ID + Date)
  const masterData = projects.map((p) => {
    const repsSummary = p.clientRepresentatives && p.clientRepresentatives.length > 0
      ? p.clientRepresentatives.map((r) => `${r.name || 'N/A'} (${r.email || 'N/A'})`).join('; ')
      : 'None';

    const servicesSummary = p.services && p.services.length > 0
      ? p.services.join(', ')
      : 'None';

    const fin = calculateProjectFinancials(p);

    return {
      'Project ID': p.projectId,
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
      'Source Percentage (%)': p.sourcePercentage !== '' && p.sourcePercentage !== undefined ? `${p.sourcePercentage}%` : '',
      'BD Team': p.bdTeam,
      'Sales Category': p.salesCategory || '',
      'Fee Type': p.feeType || '',
      'Tenure (Years)': p.tenureYears !== '' && p.tenureYears !== undefined ? Number(p.tenureYears) : '',
      'Total Fees (₹)': fin.totalFees !== null ? fin.totalFees : '',
      'Fees Received Till Date (₹)': fin.feesReceivedTillDate !== null ? fin.feesReceivedTillDate : '',
      'Balance Remaining (₹)': fin.balanceRemaining !== null ? fin.balanceRemaining : '',
      'Payment Status': fin.paymentStatus,
      'Team': p.team || '',
      'FSI Value': p.fsiValue !== '' && p.fsiValue !== undefined ? Number(p.fsiValue) : '',
      'FSI Unit': p.fsiUnit || '',
      'Status': p.status,
      'Free Pitching': p.freePitching,
      'Partner In Charge': p.partnerInCharge,
      'Advance Amount Approx (INR)': p.advanceAmount !== '' && p.advanceAmount !== undefined ? Number(p.advanceAmount) : 0,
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
    { wch: 10 }, // BD Team
    { wch: 20 }, // Sales Cat
    { wch: 16 }, // Fee Type
    { wch: 14 }, // Tenure
    { wch: 20 }, // Total Fees
    { wch: 24 }, // Received
    { wch: 22 }, // Balance
    { wch: 24 }, // Payment Status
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

  // 2. Sheet 2: Payment History (NEW REQUIREMENT: Separate Payment History worksheet)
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

  if (paymentsData.length === 0) {
    paymentsData.push({
      'Project ID': 'N/A',
      'Client Name': 'No payments recorded',
      'Payment Amount (₹)': 0,
      'Payment Date': '—',
      'Remarks': '—',
      'Type': '—',
      'Recorded By': '—',
      'Logged At': '—',
    });
  }

  const wsPayments = XLSX.utils.json_to_sheet(paymentsData);
  wsPayments['!cols'] = [
    { wch: 22 },
    { wch: 30 },
    { wch: 20 },
    { wch: 16 },
    { wch: 35 },
    { wch: 20 },
    { wch: 16 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPayments, 'Payment History');

  // 3. Sheet 3: Client Representatives
  const repsData: Array<{
    'Project ID': string;
    'Client Name': string;
    'Representative Name': string;
    'Email ID': string;
  }> = [];

  projects.forEach((p) => {
    if (p.clientRepresentatives && p.clientRepresentatives.length > 0) {
      p.clientRepresentatives.forEach((r) => {
        repsData.push({
          'Project ID': p.projectId,
          'Client Name': p.clientName,
          'Representative Name': r.name || '',
          'Email ID': r.email || '',
        });
      });
    }
  });

  const wsReps = XLSX.utils.json_to_sheet(repsData.length > 0 ? repsData : [{ 'Project ID': 'None', 'Client Name': 'None', 'Representative Name': 'None', 'Email ID': 'None' }]);
  wsReps['!cols'] = [{ wch: 22 }, { wch: 30 }, { wch: 28 }, { wch: 32 }];
  XLSX.utils.book_append_sheet(wb, wsReps, 'Client Representatives');

  // 4. Sheet 4: Services Breakdown
  const servicesData: Array<{
    'Project ID': string;
    'Client Name': string;
    'Service': string;
    'Project Type': string;
    'BD Team': string;
    'Status': string;
  }> = [];

  projects.forEach((p) => {
    if (p.services && p.services.length > 0) {
      p.services.forEach((srv) => {
        servicesData.push({
          'Project ID': p.projectId,
          'Client Name': p.clientName,
          'Service': srv,
          'Project Type': p.projectType,
          'BD Team': p.bdTeam,
          'Status': p.status,
        });
      });
    }
  });

  const wsServices = XLSX.utils.json_to_sheet(servicesData.length > 0 ? servicesData : [{ 'Project ID': 'None', 'Client Name': 'None', 'Service': 'None', 'Project Type': 'None', 'BD Team': 'None', 'Status': 'None' }]);
  wsServices['!cols'] = [{ wch: 22 }, { wch: 30 }, { wch: 35 }, { wch: 20 }, { wch: 12 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsServices, 'Project Services');

  // 5. Sheet 5: Executive Financial Summary
  let totalFeesSum = 0;
  let totalReceivedSum = 0;
  let totalBalanceSum = 0;
  let totalAdvanceSum = 0;
  let fullyPaidCount = 0;
  let partiallyPaidCount = 0;
  let unpaidCount = 0;
  let missingPaymentCount = 0;

  projects.forEach((p) => {
    const fin = calculateProjectFinancials(p);
    if (fin.totalFees !== null) totalFeesSum += fin.totalFees;
    if (fin.feesReceivedTillDate !== null) totalReceivedSum += fin.feesReceivedTillDate;
    if (fin.balanceRemaining !== null) totalBalanceSum += fin.balanceRemaining;
    if (typeof p.advanceAmount === 'number') totalAdvanceSum += p.advanceAmount;

    if (fin.paymentStatus === 'Fully Paid') fullyPaidCount++;
    else if (fin.paymentStatus === 'Partially Paid') partiallyPaidCount++;
    else if (fin.paymentStatus === 'Unpaid') unpaidCount++;
    else missingPaymentCount++;
  });

  const summaryData = [
    { 'Metric': 'Total Registered Projects', 'Value': projects.length },
    { 'Metric': 'Total Contract Fees (INR)', 'Value': totalFeesSum },
    { 'Metric': 'Total Fees Received (INR)', 'Value': totalReceivedSum },
    { 'Metric': 'Total Outstanding Balance (INR)', 'Value': totalBalanceSum },
    { 'Metric': 'Total Approx. Advance Amount (INR)', 'Value': totalAdvanceSum },
    { 'Metric': 'Projects Fully Paid', 'Value': fullyPaidCount },
    { 'Metric': 'Projects Partially Paid', 'Value': partiallyPaidCount },
    { 'Metric': 'Projects Unpaid', 'Value': unpaidCount },
    { 'Metric': 'Projects With Missing Payment Data', 'Value': missingPaymentCount },
    { 'Metric': 'Report Generated At', 'Value': new Date().toLocaleString() },
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  wsSummary['!cols'] = [{ wch: 38 }, { wch: 25 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Financial Summary');

  // Trigger download
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filenamePrefix}_${dateStr}.xlsx`);
}
