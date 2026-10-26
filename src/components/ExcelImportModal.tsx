import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  ProjectRecord,
  AppFieldKey,
  ColumnMappingDefinition,
  ParsedExcelRow,
  DuplicateResolutionAction,
  PlotAreaUnit,
  FsiUnit,
} from '../types.ts';
import {
  PROJECT_TYPES,
  SUB_TYPES,
  SECTORS,
  SERVICES,
  SCALE_OPTIONS,
  PLOT_AREA_UNITS,
  FSI_UNITS,
  BD_TEAMS,
  FEE_TYPES,
  TEAMS,
  STATUS_OPTIONS,
  PARTNER_IN_CHARGE_OPTIONS,
} from '../constants.ts';
import {
  formatINR,
  parseCleanNumber,
  calculateProjectFinancials,
  generateProjectId,
} from '../utils/formatters.ts';
import {
  X,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  FileCheck,
} from 'lucide-react';

interface ExcelImportModalProps {
  isOpen: boolean;
  existingProjects: ProjectRecord[];
  onClose: () => void;
  onImportComplete: (importedCount: number) => void;
  onSaveBatch: (newProjects: ProjectRecord[], updatedProjects: ProjectRecord[]) => Promise<void>;
}

const AVAILABLE_TARGET_FIELDS: { key: AppFieldKey; label: string }[] = [
  { key: '__ignore__', label: '-- Ignore this column --' },
  { key: 'projectId', label: 'Project Number / ID' },
  { key: 'projectCode', label: 'Project Code (Optional - Numeric)' },
  { key: 'projectName', label: 'Project Name (Optional)' },
  { key: 'clientName', label: '1. Client Name' },
  { key: 'clientRepresentatives', label: '2. Client Representative(s) / Email' },
  { key: 'repeatClient', label: '3. Repeat Client (Yes/No)' },
  { key: 'location', label: '4. Location / Locality' },
  { key: 'city', label: '5. City' },
  { key: 'projectType', label: '6. Project Type' },
  { key: 'subType', label: '7. Sub Type' },
  { key: 'sector', label: '8. Sector' },
  { key: 'services', label: '9. Services (Multi-value)' },
  { key: 'scale', label: '10. Scale (Micro/Small/Med/Large)' },
  { key: 'plotAreaValue', label: '11. Plot Area' },
  { key: 'plotAreaUnit', label: 'Plot Area Unit' },
  { key: 'source', label: '12. Source / Referral' },
  { key: 'sourcePercentage', label: 'Source Percentage (%)' },
  { key: 'bdTeam', label: '13. BD Team (A/B/C)' },
  { key: 'bdPercentage', label: 'BD Percentage (%)' },
  { key: 'salesCategory', label: '14. Sales Category' },
  { key: 'feeType', label: '15. Fee Type' },
  { key: 'tenureYears', label: '16. Tenure (Years)' },
  { key: 'manHoursAllowed', label: 'Man-Hours Allowed' },
  { key: 'totalFees', label: '17. Total Fees / Contract Value (₹)' },
  { key: 'team', label: '18. Assigned Team' },
  { key: 'fsiValue', label: '19. FSI Value' },
  { key: 'fsiUnit', label: 'FSI Unit' },
  { key: 'status', label: '20. Status (FP/PP/CA)' },
  { key: 'freePitching', label: '21. Free Pitching (Yes/No)' },
  { key: 'partnerInCharge', label: '22. Partner In Charge' },
  { key: 'advanceAmount', label: '23. Advance Amount Approx (₹)' },
  { key: 'historicalFeesReceived', label: 'Fees Received Till Date / Total Received (₹)' },
  { key: 'registrationDate', label: 'Registration / Submission Date' },
];

const FIELD_MATCHING_RULES: Record<AppFieldKey, string[]> = {
  projectId: ['project id', 'project number', 'project no', 'prj id', 'proj id', 'prj no', 'ing no', 'id'],
  projectCode: ['project code', 'prj code', 'proj code', 'code', 'numeric code'],
  projectName: ['project name', 'project title', 'prj name', 'proj name', 'title'],
  clientName: ['client', 'client name', 'developer', 'company', 'organization'],
  clientRepresentatives: ['representative', 'contact person', 'contact', 'client rep', 'email', 'email id', 'contact email', 'spoc'],
  repeatClient: ['repeat', 'repeat client', 'is repeat'],
  location: ['location', 'project location', 'locality', 'site location', 'address'],
  city: ['city', 'project city', 'town'],
  projectType: ['project type', 'type', 'primary type'],
  subType: ['sub type', 'subtype', 'project sub type'],
  sector: ['sector', 'client sector', 'industry'],
  services: ['service', 'services', 'scope', 'allied service', 'main service'],
  scale: ['scale', 'project scale', 'size'],
  plotAreaValue: ['plot area', 'site area', 'land area', 'plot size', 'area'],
  plotAreaUnit: ['plot unit', 'area unit', 'unit'],
  source: ['source', 'referral', 'lead source'],
  sourcePercentage: ['source %', 'source percentage', 'commission'],
  bdTeam: ['bd team', 'bd'],
  bdPercentage: ['bd %', 'bd percentage', 'bd commission'],
  salesCategory: ['sales category', 'deal category'],
  feeType: ['fee type', 'billing type'],
  tenureYears: ['tenure', 'tenure (years)', 'duration', 'tenure years', 'period'],
  manHoursAllowed: ['man hours', 'man hours allowed', 'hours allowed', 'allocated hours', 'manhours'],
  totalFees: ['total fees', 'fees', 'contract fees', 'contract value', 'total fee', 'contract amount', 'proposal value'],
  team: ['team', 'assigned team'],
  fsiValue: ['fsi', 'fsi value', 'far'],
  fsiUnit: ['fsi unit', 'far unit'],
  status: ['status', 'immediate status', 'current status'],
  freePitching: ['free pitching', 'fp'],
  partnerInCharge: ['partner', 'partner in charge', 'pic'],
  advanceAmount: ['advance', 'advance amount', 'advance approx'],
  historicalFeesReceived: ['fees received', 'total received', 'payment received', 'received till date', 'received', 'collected'],
  registrationDate: ['registration date', 'date', 'submission date', 'created at'],
  __ignore__: [],
};

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  existingProjects,
  onClose,
  onImportComplete,
  onSaveBatch,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [fileName, setFileName] = useState('');
  const [availableSheets, setAvailableSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [rawRows, setRawRows] = useState<any[]>([]);

  const [defaultPlotUnit, setDefaultPlotUnit] = useState<PlotAreaUnit>('Sq. Ft.');
  const [defaultFsiUnit, setDefaultFsiUnit] = useState<FsiUnit>('Sq. Ft.');

  const [columnMappings, setColumnMappings] = useState<ColumnMappingDefinition[]>([]);
  const [parsedRows, setParsedRows] = useState<ParsedExcelRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    imported: number;
    updated: number;
    skipped: number;
    failed: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  function autoDetectField(colName: string): { target: AppFieldKey; confidence: number } {
    const normalized = colName.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
    for (const [targetKey, patterns] of Object.entries(FIELD_MATCHING_RULES)) {
      if (targetKey === '__ignore__') continue;
      for (const pat of patterns) {
        if (normalized === pat || normalized.includes(pat) || pat.includes(normalized)) {
          return { target: targetKey as AppFieldKey, confidence: normalized === pat ? 1.0 : 0.85 };
        }
      }
    }
    return { target: '__ignore__', confidence: 0.1 };
  }

  const loadSheetData = (wb: XLSX.WorkBook, sheetName: string) => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    const data: any[] = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
    setRawRows(data);
    if (data.length > 0) {
      const headers = Object.keys(data[0]);
      const initialMappings: ColumnMappingDefinition[] = headers.map((colName) => {
        const { target, confidence } = autoDetectField(colName);
        const sampleValues = data.slice(0, 3).map((r) => r[colName]).filter(Boolean);
        return { excelColumn: colName, targetField: target, confidence, sampleValues };
      });
      setColumnMappings(initialMappings);
    }
  };

  const processWorkbook = (wb: XLSX.WorkBook, name: string) => {
    setWorkbook(wb);
    setFileName(name);
    setAvailableSheets(wb.SheetNames);
    const targetSheet = wb.SheetNames.includes('Import Projects') ? 'Import Projects' : wb.SheetNames[0];
    setSelectedSheet(targetSheet);
    loadSheetData(wb, targetSheet);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
        processWorkbook(wb, file.name);
      } catch (err) {
        alert('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleLoadSampleWorkbook = () => {
    const sampleData = [
      {
        'Project Number': 'ING-2024-0012',
        'Client / Developer': 'K Raheja Corp',
        'Contact Person': 'Sunil Rane (sunil.r@krahejacorp.com)',
        'Repeat': 'Yes',
        'Project Location': 'Mindspace Airoli',
        'Project City': 'Navi Mumbai',
        'Project Type': 'Commercial',
        'Subtype': 'IT Park',
        'Sector': 'Real Estate',
        'Services': 'Architecture Design (AD), MEPF, Structure (RCC)',
        'Scale': 'Large',
        'Plot Area': '350000',
        'Tenure (Years)': '2',
        'Contract Value': '4500000',
        'Total Received': '3000000',
        'Fee Type': 'On Carpet',
        'BD Team': 'A',
        'Team': 'Team 4',
        'Partner In Charge': 'Kiran Kale',
        'Status': 'Confirmed Appointment (CA)',
        'Advance Amount': '1000000',
        'Registration Date': '2024-08-15',
      },
      {
        'Project Number': 'ING-2024-0018',
        'Client / Developer': 'Tata Realty & Infrastructure',
        'Contact Person': 'Anand Swaminathan (anand.s@tatarealty.in)',
        'Repeat': 'No',
        'Project Location': 'Thane West',
        'Project City': 'Thane',
        'Project Type': 'Township',
        'Subtype': 'Township',
        'Sector': 'Real Estate',
        'Services': 'Master Planning (MP), Urban Design (UD), Landscape (LS)',
        'Scale': 'Large',
        'Plot Area': '65',
        'Tenure (Years)': '3.5',
        'Contract Value': '8200000',
        'Total Received': '2500000',
        'Fee Type': 'Lumpsum',
        'BD Team': 'B',
        'Team': 'Team 10',
        'Partner In Charge': 'Abhay Bhonsale',
        'Status': 'Paid Pitching (PP)',
        'Advance Amount': '1500000',
        'Registration Date': '2024-11-20',
      },
      {
        'Project Number': 'ING-PRJ-2026-00001',
        'Client / Developer': 'Prestige Estates Projects Ltd',
        'Contact Person': 'Rajesh Nair',
        'Repeat': 'Yes',
        'Project Location': 'Whitefield',
        'Project City': 'Bengaluru',
        'Project Type': 'Commercial',
        'Subtype': 'IT Park',
        'Sector': 'Real Estate',
        'Services': 'Architecture Design (AD), Comprehensive Design (CD)',
        'Scale': 'Large',
        'Plot Area': '450000',
        'Tenure (Years)': '2',
        'Contract Value': '2500000',
        'Total Received': '1500000',
        'Fee Type': 'On Carpet',
        'BD Team': 'A',
        'Team': 'Team 3',
        'Partner In Charge': 'Kiran Kale',
        'Status': 'Confirmed Appointment (CA)',
        'Advance Amount': '2500000',
        'Registration Date': '2026-01-15',
      },
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sampleData);
    XLSX.utils.book_append_sheet(wb, ws, 'Import Projects');
    processWorkbook(wb, 'INGRAIN_Historical_Projects_2024_2025.xlsx');
  };

  const handleUpdateMapping = (excelCol: string, newTarget: AppFieldKey) => {
    setColumnMappings((prev) =>
      prev.map((m) => (m.excelColumn === excelCol ? { ...m, targetField: newTarget, confidence: 1.0 } : m))
    );
  };

  const generatePreviewAndValidate = () => {
    setIsProcessing(true);
    const activeMappings = columnMappings.filter((m) => m.targetField !== '__ignore__');
    const mappingDict: Record<string, AppFieldKey> = {};
    activeMappings.forEach((m) => {
      mappingDict[m.excelColumn] = m.targetField;
    });

    const parsed: ParsedExcelRow[] = [];

    rawRows.forEach((row, idx) => {
      const rowNumber = idx + 2;
      const mappedRecord: Partial<ProjectRecord> = {
        clientRepresentatives: [],
        services: [],
      };
      const errors: string[] = [];

      for (const [colName, targetField] of Object.entries(mappingDict)) {
        const rawVal = row[colName];
        if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') continue;
        const valStr = String(rawVal).trim();

        switch (targetField) {
          case 'projectId':
            mappedRecord.projectId = valStr;
            break;
          case 'projectCode':
            mappedRecord.projectCode = valStr;
            break;
          case 'projectName':
            mappedRecord.projectName = valStr;
            break;
          case 'clientName':
            mappedRecord.clientName = valStr;
            break;
          case 'clientRepresentatives': {
            const parts = valStr.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean);
            mappedRecord.clientRepresentatives = parts.map((part, pIdx) => {
              const emailMatch = part.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
              const email = emailMatch ? emailMatch[1] : '';
              const name = part.replace(/<[^>]+>|\([^)]+\)/, '').replace(email, '').trim();
              return { id: `rep-${idx}-${pIdx}`, name: name || part, email };
            });
            break;
          }
          case 'repeatClient':
            mappedRecord.repeatClient = /yes|true|y|1/i.test(valStr) ? 'Yes' : 'No';
            break;
          case 'location':
            mappedRecord.location = valStr;
            break;
          case 'city':
            mappedRecord.city = valStr;
            break;
          case 'projectType': {
            const matched = PROJECT_TYPES.find((pt) => pt.toLowerCase() === valStr.toLowerCase());
            mappedRecord.projectType = matched || valStr;
            break;
          }
          case 'subType': {
            const matched = SUB_TYPES.find((st) => st.toLowerCase() === valStr.toLowerCase());
            mappedRecord.subType = matched || valStr;
            break;
          }
          case 'sector': {
            const matched = SECTORS.find((s) => s.toLowerCase() === valStr.toLowerCase());
            mappedRecord.sector = matched || valStr;
            break;
          }
          case 'services': {
            const splitted = valStr.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
            const matched = splitted.map((srv) => {
              const f = SERVICES.find((orig) => orig.toLowerCase().includes(srv.toLowerCase()));
              return f || srv;
            });
            mappedRecord.services = Array.from(new Set(matched));
            break;
          }
          case 'scale': {
            const matched = SCALE_OPTIONS.find((s) => s.toLowerCase() === valStr.toLowerCase());
            mappedRecord.scale = matched || valStr || 'Large';
            break;
          }
          case 'plotAreaValue': {
            const num = parseCleanNumber(valStr);
            mappedRecord.plotAreaValue = num !== '' ? num : '';
            break;
          }
          case 'plotAreaUnit': {
            const matched = PLOT_AREA_UNITS.find((u) => u.toLowerCase() === valStr.toLowerCase());
            mappedRecord.plotAreaUnit = matched || defaultPlotUnit;
            break;
          }
          case 'source':
            mappedRecord.source = valStr;
            break;
          case 'sourcePercentage': {
            const num = parseCleanNumber(valStr);
            mappedRecord.sourcePercentage = num !== '' ? num : '';
            break;
          }
          case 'bdTeam': {
            const matched = BD_TEAMS.find((b) => b.toLowerCase() === valStr.toLowerCase().replace('team', '').trim());
            mappedRecord.bdTeam = matched || 'A';
            break;
          }
          case 'salesCategory':
            mappedRecord.salesCategory = valStr;
            break;
          case 'feeType': {
            const matched = FEE_TYPES.find((f) => f.toLowerCase() === valStr.toLowerCase());
            mappedRecord.feeType = matched || (valStr as any);
            break;
          }
          case 'tenureYears': {
            const num = parseCleanNumber(valStr);
            mappedRecord.tenureYears = num !== '' ? Math.max(0, num) : '';
            break;
          }
          case 'totalFees': {
            const num = parseCleanNumber(valStr);
            mappedRecord.totalFees = num !== '' ? Math.max(0, num) : '';
            break;
          }
          case 'team': {
            const matched = TEAMS.find((t) => t.toLowerCase() === valStr.toLowerCase());
            mappedRecord.team = matched || valStr;
            break;
          }
          case 'fsiValue': {
            const num = parseCleanNumber(valStr);
            mappedRecord.fsiValue = num !== '' ? num : '';
            break;
          }
          case 'fsiUnit': {
            const matched = FSI_UNITS.find((u) => u.toLowerCase() === valStr.toLowerCase());
            mappedRecord.fsiUnit = matched || defaultFsiUnit;
            break;
          }
          case 'status': {
            const matched = STATUS_OPTIONS.find((st) => st.toLowerCase().includes(valStr.toLowerCase()));
            mappedRecord.status = matched || (valStr as any);
            break;
          }
          case 'freePitching':
            mappedRecord.freePitching = /yes|true|y|1/i.test(valStr) ? 'Yes' : 'No';
            break;
          case 'partnerInCharge': {
            const matched = PARTNER_IN_CHARGE_OPTIONS.find((p) => p.toLowerCase() === valStr.toLowerCase());
            mappedRecord.partnerInCharge = matched || (valStr as any);
            break;
          }
          case 'advanceAmount': {
            const num = parseCleanNumber(valStr);
            mappedRecord.advanceAmount = num !== '' ? Math.max(0, num) : 0;
            break;
          }
          case 'historicalFeesReceived': {
            const num = parseCleanNumber(valStr);
            mappedRecord.historicalFeesReceived = num !== '' ? Math.max(0, num) : '';
            break;
          }
          case 'registrationDate':
            mappedRecord.createdAt = new Date(valStr).toISOString();
            break;
        }
      }

      if (!mappedRecord.plotAreaUnit) mappedRecord.plotAreaUnit = defaultPlotUnit;
      if (!mappedRecord.fsiUnit) mappedRecord.fsiUnit = defaultFsiUnit;
      if (!mappedRecord.clientName) errors.push('Missing Client Name');

      const financials = calculateProjectFinancials(mappedRecord);
      mappedRecord.feesReceivedTillDate = financials.feesReceivedTillDate;
      mappedRecord.balanceRemaining = financials.balanceRemaining;
      mappedRecord.paymentStatus = financials.paymentStatus;

      let isDuplicate = false;
      let duplicateMatchedWith: ProjectRecord | undefined;

      const matchedById = mappedRecord.projectId
        ? existingProjects.find((p) => p.projectId.toLowerCase() === mappedRecord.projectId?.toLowerCase())
        : undefined;

      const matchedByClientAndLocation = existingProjects.find(
        (p) =>
          p.clientName.toLowerCase() === (mappedRecord.clientName || '').toLowerCase() &&
          p.location.toLowerCase() === (mappedRecord.location || '').toLowerCase() &&
          p.location !== ''
      );

      if (matchedById) {
        isDuplicate = true;
        duplicateMatchedWith = matchedById;
      } else if (matchedByClientAndLocation) {
        isDuplicate = true;
        duplicateMatchedWith = matchedByClientAndLocation;
      }

      parsed.push({
        rowNumber,
        raw: row,
        mapped: mappedRecord,
        hasValidationErrors: errors.length > 0,
        errors,
        warnings: [],
        isDuplicate,
        duplicateMatchedWith,
        duplicateResolution: isDuplicate ? 'merge' : 'import_new',
      });
    });

    setParsedRows(parsed);
    setIsProcessing(false);
    setCurrentStep(3);
  };

  const handleConfirmImport = async () => {
    setIsProcessing(true);
    const batchId = `BATCH-${Date.now()}`;
    const importedAt = new Date().toISOString();

    const newRecordsToInsert: ProjectRecord[] = [];
    const recordsToUpdate: ProjectRecord[] = [];
    let skippedCount = 0;
    let failedCount = 0;

    parsedRows.forEach((item, idx) => {
      if (item.hasValidationErrors) {
        failedCount++;
        return;
      }

      if (item.isDuplicate) {
        if (item.duplicateResolution === 'skip') {
          skippedCount++;
          return;
        }
        if (item.duplicateResolution === 'update' || item.duplicateResolution === 'merge') {
          if (item.duplicateMatchedWith) {
            const merged: ProjectRecord = {
              ...item.duplicateMatchedWith,
              ...item.mapped,
              id: item.duplicateMatchedWith.id,
              projectId: item.duplicateMatchedWith.projectId,
              services: Array.from(new Set([...(item.duplicateMatchedWith.services || []), ...(item.mapped.services || [])])),
              clientRepresentatives: [
                ...(item.duplicateMatchedWith.clientRepresentatives || []),
                ...(item.mapped.clientRepresentatives || []),
              ],
              historicalFeesReceived:
                item.mapped.historicalFeesReceived !== undefined
                  ? item.mapped.historicalFeesReceived
                  : item.duplicateMatchedWith.historicalFeesReceived,
              totalFees: item.mapped.totalFees !== undefined ? item.mapped.totalFees : item.duplicateMatchedWith.totalFees,
              updatedAt: importedAt,
            };
            const fin = calculateProjectFinancials(merged);
            merged.feesReceivedTillDate = fin.feesReceivedTillDate;
            merged.balanceRemaining = fin.balanceRemaining;
            merged.paymentStatus = fin.paymentStatus;
            recordsToUpdate.push(merged);
            return;
          }
        }
      }

      const finalProjectId = item.mapped.projectId || generateProjectId(existingProjects.length + newRecordsToInsert.length);

      const record: ProjectRecord = {
        id: `imported-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        projectId: finalProjectId,
        projectCode: item.mapped.projectCode || '',
        projectName: item.mapped.projectName || '',
        clientName: item.mapped.clientName || 'Unnamed Client',
        clientRepresentatives: item.mapped.clientRepresentatives || [],
        repeatClient: item.mapped.repeatClient || 'No',
        location: item.mapped.location || '',
        city: item.mapped.city || '',
        projectType: item.mapped.projectType || 'Commercial',
        subType: item.mapped.subType || '',
        sector: item.mapped.sector || '',
        services: item.mapped.services || [],
        scale: item.mapped.scale || 'Large',
        plotAreaValue: item.mapped.plotAreaValue !== undefined ? item.mapped.plotAreaValue : '',
        plotAreaUnit: item.mapped.plotAreaUnit || defaultPlotUnit,
        source: item.mapped.source || '',
        sourcePercentage: item.mapped.sourcePercentage !== undefined ? item.mapped.sourcePercentage : '',
        bdTeam: item.mapped.bdTeam || 'A',
        salesCategory: item.mapped.salesCategory || '',
        feeType: item.mapped.feeType || '',
        tenureYears: item.mapped.tenureYears !== undefined ? item.mapped.tenureYears : '',
        totalFees: item.mapped.totalFees !== undefined ? item.mapped.totalFees : '',
        team: item.mapped.team || '',
        fsiValue: item.mapped.fsiValue !== undefined ? item.mapped.fsiValue : '',
        fsiUnit: item.mapped.fsiUnit || defaultFsiUnit,
        status: item.mapped.status || 'Free Pitching (FP)',
        freePitching: item.mapped.freePitching || 'No',
        partnerInCharge: item.mapped.partnerInCharge || 'Kiran Kale',
        advanceAmount: item.mapped.advanceAmount !== undefined ? item.mapped.advanceAmount : 0,
        historicalFeesReceived: item.mapped.historicalFeesReceived !== undefined ? item.mapped.historicalFeesReceived : '',
        feesReceivedTillDate: item.mapped.feesReceivedTillDate !== undefined ? item.mapped.feesReceivedTillDate : null,
        balanceRemaining: item.mapped.balanceRemaining !== undefined ? item.mapped.balanceRemaining : null,
        paymentStatus: item.mapped.paymentStatus || 'Historical Payment Data Not Available',
        payments: [],
        createdAt: item.mapped.createdAt || importedAt,
        updatedAt: importedAt,
        isHistoricalImport: true,
        importMetadata: {
          batchId,
          fileName,
          worksheet: selectedSheet,
          originalRowNumber: item.rowNumber,
          importedAt,
        },
      };

      newRecordsToInsert.push(record);
    });

    try {
      await onSaveBatch(newRecordsToInsert, recordsToUpdate);
      setImportSummary({
        imported: newRecordsToInsert.length,
        updated: recordsToUpdate.length,
        skipped: skippedCount,
        failed: failedCount,
      });
      setCurrentStep(4);
      onImportComplete(newRecordsToInsert.length + recordsToUpdate.length);
    } catch (err) {
      alert(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateDuplicateResolution = (rowNumber: number, resolution: DuplicateResolutionAction) => {
    setParsedRows((prev) =>
      prev.map((r) => (r.rowNumber === rowNumber ? { ...r, duplicateResolution: resolution } : r))
    );
  };

  const handleBulkDuplicateResolution = (resolution: DuplicateResolutionAction) => {
    setParsedRows((prev) =>
      prev.map((r) => (r.isDuplicate ? { ...r, duplicateResolution: resolution } : r))
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 my-8">
        {/* Wizard Header */}
        <div className="p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm font-black">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
                Excel Bulk Upload & Data Detection
              </div>
              <h3 className="text-lg font-bold">Import Previous Project Data</h3>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold">
              <span className={`px-2.5 py-1 rounded-full ${currentStep === 1 ? 'bg-[#FF7900] text-white' : 'bg-gray-700 text-gray-300'}`}>1. Upload</span>
              <span className="text-gray-500">→</span>
              <span className={`px-2.5 py-1 rounded-full ${currentStep === 2 ? 'bg-[#FF7900] text-white' : 'bg-gray-700 text-gray-300'}`}>2. Mapping</span>
              <span className="text-gray-500">→</span>
              <span className={`px-2.5 py-1 rounded-full ${currentStep === 3 ? 'bg-[#FF7900] text-white' : 'bg-gray-700 text-gray-300'}`}>3. Review</span>
              <span className="text-gray-500">→</span>
              <span className={`px-2.5 py-1 rounded-full ${currentStep === 4 ? 'bg-[#FF7900] text-white' : 'bg-gray-700 text-gray-300'}`}>4. Done</span>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Wizard Body */}
        <div className="p-6 overflow-y-auto flex-1 text-sm text-[#34383B]">
          {/* STEP 1: UPLOAD */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h4 className="text-xl font-bold text-[#34383B]">Upload Excel Workbook</h4>
                <p className="text-xs text-gray-500">
                  Select your existing historical projects spreadsheet (.xlsx, .xls). The system will automatically detect the columns, client information, services, and financial totals.
                </p>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-[#FF7900] bg-gray-50/70 hover:bg-orange-50/20 rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 group"
              >
                <div className="w-16 h-16 rounded-full bg-orange-100 text-[#FF7900] flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs">
                  <Upload className="w-8 h-8" />
                </div>
                <div>
                  <span className="text-sm font-bold text-[#34383B] block">Click to select file or drag & drop here</span>
                  <span className="text-xs text-gray-400 block mt-1">Supports Microsoft Excel (.xlsx, .xls)</span>
                </div>
                <input ref={fileInputRef} type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
              </div>

              <div className="bg-gradient-to-r from-orange-50 to-amber-50 p-4 rounded-xl border border-orange-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-[#FF7900] shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold text-[#34383B] block">Want to test with sample historical records?</span>
                    <span className="text-gray-600">Loads a pre-configured workbook with realistic historical INGRAIN projects and "Import Projects" sheet.</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLoadSampleWorkbook}
                  className="px-4 py-2 bg-white hover:bg-gray-50 border border-orange-300 text-xs font-bold text-[#FF7900] rounded-lg shadow-2xs transition-colors shrink-0"
                >
                  Load Sample Historical Excel Data
                </button>
              </div>

              {workbook && (
                <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-2xs space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-5 h-5 text-emerald-600" />
                      <div>
                        <span className="font-bold text-sm block">{fileName}</span>
                        <span className="text-xs text-gray-500">{rawRows.length} rows detected • {columnMappings.length} columns</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-1">Select Worksheet to Import:</label>
                      <select
                        value={selectedSheet}
                        onChange={(e) => {
                          const s = e.target.value;
                          setSelectedSheet(s);
                          loadSheetData(workbook, s);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs bg-white focus:border-[#FF7900] focus:outline-none"
                      >
                        {availableSheets.map((sh) => (
                          <option key={sh} value={sh}>
                            {sh} {sh === 'Import Projects' ? '(Recommended)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end justify-end">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="w-full sm:w-auto px-6 py-2.5 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <span>Proceed to Column Detection</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: MAPPING */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-4">
                <div>
                  <h4 className="font-bold text-base text-[#34383B]">Automatic Column Detection</h4>
                  <p className="text-xs text-gray-500">Verify and map the Excel headers to INGRAIN application registration fields.</p>
                </div>

                <div className="flex items-center gap-3 text-xs bg-gray-50 p-2 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-500">Default Plot Unit:</span>
                    <select
                      value={defaultPlotUnit}
                      onChange={(e) => setDefaultPlotUnit(e.target.value as PlotAreaUnit)}
                      className="px-2 py-1 bg-white border border-gray-300 rounded text-xs"
                    >
                      {PLOT_AREA_UNITS.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-500">Default FSI Unit:</span>
                    <select
                      value={defaultFsiUnit}
                      onChange={(e) => setDefaultFsiUnit(e.target.value as FsiUnit)}
                      className="px-2 py-1 bg-white border border-gray-300 rounded text-xs"
                    >
                      {FSI_UNITS.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#34383B] text-white">
                    <tr>
                      <th className="p-3 font-semibold">Excel Column Header</th>
                      <th className="p-3 font-semibold">Sample Excel Values</th>
                      <th className="p-3 font-semibold">Detected Application Field</th>
                      <th className="p-3 font-semibold text-center">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {columnMappings.map((m) => {
                      const isIgnored = m.targetField === '__ignore__';
                      return (
                        <tr key={m.excelColumn} className={isIgnored ? 'bg-gray-50/60 opacity-60' : 'hover:bg-gray-50'}>
                          <td className="p-3 font-bold text-[#34383B]">{m.excelColumn}</td>
                          <td className="p-3 text-gray-500 max-w-[200px] truncate">{m.sampleValues.join(', ') || '—'}</td>
                          <td className="p-3">
                            <select
                              value={m.targetField}
                              onChange={(e) => handleUpdateMapping(m.excelColumn, e.target.value as AppFieldKey)}
                              className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:border-[#FF7900] focus:outline-none"
                            >
                              {AVAILABLE_TARGET_FIELDS.map((f) => (
                                <option key={f.key} value={f.key}>{f.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3 text-center">
                            {m.confidence >= 0.8 ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">Matched</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">Unmapped</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-2 border border-gray-300 text-xs font-semibold rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={generatePreviewAndValidate}
                  className="px-6 py-2.5 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm"
                >
                  <span>Preview Data & Review Duplicates</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3.5 rounded-xl border border-gray-200">
                  <span className="text-[11px] text-gray-500 block">Total Rows Detected</span>
                  <span className="text-xl font-bold text-[#34383B]">{parsedRows.length}</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/20">
                  <span className="text-[11px] text-emerald-700 block">Ready to Import</span>
                  <span className="text-xl font-bold text-emerald-700">
                    {parsedRows.filter((r) => !r.hasValidationErrors && !r.isDuplicate).length}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-amber-200 bg-amber-50/20">
                  <span className="text-[11px] text-amber-700 block">Duplicates Detected</span>
                  <span className="text-xl font-bold text-amber-700">
                    {parsedRows.filter((r) => r.isDuplicate).length}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-red-200 bg-red-50/20">
                  <span className="text-[11px] text-red-700 block">Rows with Errors</span>
                  <span className="text-xl font-bold text-red-700">
                    {parsedRows.filter((r) => r.hasValidationErrors).length}
                  </span>
                </div>
              </div>

              {parsedRows.some((r) => r.isDuplicate) && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-amber-900 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Duplicate project records detected in Excel file.</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-gray-600 text-[11px]">Set all duplicates to:</span>
                    <button
                      type="button"
                      onClick={() => handleBulkDuplicateResolution('merge')}
                      className="px-2 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded text-[11px] font-semibold text-amber-900"
                    >
                      Merge Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkDuplicateResolution('update')}
                      className="px-2 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded text-[11px] font-semibold text-amber-900"
                    >
                      Update Existing
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkDuplicateResolution('import_new')}
                      className="px-2 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded text-[11px] font-semibold text-amber-900"
                    >
                      Import Separately
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkDuplicateResolution('skip')}
                      className="px-2 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded text-[11px] font-semibold text-amber-900"
                    >
                      Skip
                    </button>
                  </div>
                </div>
              )}

              <div className="border border-gray-200 rounded-xl overflow-x-auto shadow-2xs max-h-96">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-[#34383B] text-white sticky top-0 z-10">
                    <tr>
                      <th className="p-2.5 font-semibold">Row</th>
                      <th className="p-2.5 font-semibold">Project ID</th>
                      <th className="p-2.5 font-semibold">Client Name</th>
                      <th className="p-2.5 font-semibold">Project Type</th>
                      <th className="p-2.5 font-semibold">Services</th>
                      <th className="p-2.5 font-semibold">Tenure</th>
                      <th className="p-2.5 font-semibold">Total Fees (₹)</th>
                      <th className="p-2.5 font-semibold">Received Till Date (₹)</th>
                      <th className="p-2.5 font-semibold">Balance Remaining (₹)</th>
                      <th className="p-2.5 font-semibold text-center">Status / Duplicate Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {parsedRows.map((r) => {
                      const bg = r.hasValidationErrors ? 'bg-red-50/50' : r.isDuplicate ? 'bg-amber-50/40' : 'hover:bg-gray-50';
                      return (
                        <tr key={r.rowNumber} className={bg}>
                          <td className="p-2.5 font-mono text-gray-500">#{r.rowNumber}</td>
                          <td className="p-2.5 font-mono font-bold text-[#FF7900]">
                            {r.mapped.projectId || <span className="text-gray-400 italic">Auto-generated</span>}
                          </td>
                          <td className="p-2.5 font-semibold text-[#34383B]">
                            {r.mapped.clientName || <span className="text-red-500">Missing Client Name</span>}
                          </td>
                          <td className="p-2.5">{r.mapped.projectType || '—'}</td>
                          <td className="p-2.5 max-w-[200px] truncate" title={r.mapped.services?.join(', ')}>
                            {r.mapped.services && r.mapped.services.length > 0 ? r.mapped.services.join(', ') : '—'}
                          </td>
                          <td className="p-2.5 font-mono">
                            {r.mapped.tenureYears ? `${r.mapped.tenureYears} yrs` : '—'}
                          </td>
                          <td className="p-2.5 font-mono font-semibold">
                            {r.mapped.totalFees ? formatINR(r.mapped.totalFees) : '—'}
                          </td>
                          <td className="p-2.5 font-mono text-emerald-600">
                            {r.mapped.feesReceivedTillDate !== null ? formatINR(r.mapped.feesReceivedTillDate) : '—'}
                          </td>
                          <td className="p-2.5 font-mono font-bold text-[#FF7900]">
                            {r.mapped.balanceRemaining !== null ? formatINR(r.mapped.balanceRemaining) : '—'}
                          </td>
                          <td className="p-2.5 text-center">
                            {r.isDuplicate ? (
                              <div className="flex items-center gap-1 justify-center">
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">Duplicate</span>
                                <select
                                  value={r.duplicateResolution}
                                  onChange={(e) => handleUpdateDuplicateResolution(r.rowNumber, e.target.value as DuplicateResolutionAction)}
                                  className="text-[11px] border border-amber-300 rounded px-1.5 py-0.5 bg-white font-semibold"
                                >
                                  <option value="merge">Merge</option>
                                  <option value="update">Update</option>
                                  <option value="import_new">Import Separately</option>
                                  <option value="skip">Skip</option>
                                </select>
                              </div>
                            ) : r.hasValidationErrors ? (
                              <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">{r.errors[0]}</span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded flex items-center justify-center gap-1">
                                <Check className="w-3 h-3" /> Valid
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-2 border border-gray-300 text-xs font-semibold rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Mapping</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleConfirmImport}
                  className="px-8 py-3 bg-[#FF7900] hover:bg-[#E06A00] disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Importing into Database...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>CONFIRM & IMPORT PROJECTS</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: SUMMARY */}
          {currentStep === 4 && importSummary && (
            <div className="text-center py-8 max-w-lg mx-auto space-y-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h4 className="text-2xl font-bold text-[#34383B]">Import Successfully Completed</h4>
                <p className="text-xs text-gray-500 mt-1">
                  Historical project records and financial balances have been saved to the permanent database.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-left bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div>
                  <span className="text-xs text-gray-500 block">New Projects Created</span>
                  <span className="text-xl font-bold text-emerald-600">{importSummary.imported}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 block">Existing Records Updated</span>
                  <span className="text-xl font-bold text-blue-600">{importSummary.updated}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 block">Duplicates Skipped</span>
                  <span className="text-xl font-bold text-amber-600">{importSummary.skipped}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 block">Failed Records</span>
                  <span className="text-xl font-bold text-red-600">{importSummary.failed}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-[#34383B] hover:bg-black text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
                >
                  View In All Project Entries
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
