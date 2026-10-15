export interface ClientRepresentative {
  id: string;
  name: string;
  email: string;
}

export type RepeatClientOption = 'Yes' | 'No';
export type PlotAreaUnit = 'Sq. Mtr.' | 'Sq. Ft.' | 'Acres' | 'Sq. Km.';
export type BdTeamOption = 'A' | 'B' | 'C';
export type FeeTypeOption = 'Lumpsum' | 'On Carpet' | 'On FSI' | 'On Plot Area';
export type FsiUnit = 'Sq. Mtr.' | 'Sq. Ft.';
export type StatusOption = 'Free Pitching (FP)' | 'Paid Pitching (PP)' | 'Confirmed Appointment (CA)';
export type FreePitchingOption = 'Yes' | 'No';
export type PartnerInChargeOption = 'Kiran Kale' | 'Abhay Bhonsale';
export type ScaleOption = 'Micro' | 'Small' | 'Medium' | 'Large';

export interface ProjectPayment {
  id: string;
  amount: number;
  date: string;
  remarks?: string;
  recordedBy?: string;
  createdAt: string;
}

export interface ProjectRegistrationFormData {
  clientName: string;
  clientRepresentatives: ClientRepresentative[];
  repeatClient: RepeatClientOption | '';
  location: string;
  city: string;
  projectType: string;
  subType: string;
  sector: string;
  services: string[];
  scale: string;
  plotAreaValue: number | '';
  plotAreaUnit: PlotAreaUnit;
  source: string;
  sourcePercentage: number | '';
  bdTeam: BdTeamOption | '';
  salesCategory: string;
  feeType: FeeTypeOption | '';
  // NEW FIELD 16: Tenure (In Years) - numeric, decimal allowed, non-negative
  tenureYears: number | '';
  // NEW FIELD 17: Total Fees - numeric currency input (INR), Indian formatting, non-negative
  totalFees: number | '';
  // Renumbered remaining fields
  team: string; // 18
  fsiValue: number | ''; // 19
  fsiUnit: FsiUnit;
  status: StatusOption | ''; // 20
  freePitching: FreePitchingOption | ''; // 21
  partnerInCharge: PartnerInChargeOption | ''; // 22
  advanceAmount: number | ''; // 23
}

export interface ProjectRecord extends ProjectRegistrationFormData {
  id: string; // Firestore document ID
  projectId: string; // Formal project ID e.g. ING-PRJ-2026-00001
  createdAt: string; // ISO string
  updatedAt?: string; // ISO string

  // Fees & Payment Tracking Fields
  historicalFeesReceived?: number | '';
  feesReceivedTillDate?: number | '' | null;
  balanceRemaining?: number | '' | null;
  paymentStatus?: 'Fully Paid' | 'Partially Paid' | 'Unpaid' | 'Overpaid' | 'Not Invoiced' | 'Historical Payment Data Not Available';
  payments?: ProjectPayment[];
  isHistoricalImport?: boolean;
  importMetadata?: {
    batchId: string;
    fileName: string;
    worksheet: string;
    originalRowNumber: number;
    importedAt: string;
  };
}

export interface SalesCategoryRecord {
  id: string;
  name: string;
  createdAt: string;
}

export interface DashboardFilterState {
  searchQuery: string;
  projectType: string;
  subType: string;
  sector: string;
  service: string;
  bdTeam: string;
  team: string;
  salesCategory: string;
  feeType: string;
  status: string;
  partnerInCharge: string;
  paymentStatus?: string;
}

export type AppFieldKey =
  | 'projectId'
  | 'clientName'
  | 'clientRepresentatives'
  | 'repeatClient'
  | 'location'
  | 'city'
  | 'projectType'
  | 'subType'
  | 'sector'
  | 'services'
  | 'scale'
  | 'plotAreaValue'
  | 'plotAreaUnit'
  | 'source'
  | 'sourcePercentage'
  | 'bdTeam'
  | 'salesCategory'
  | 'feeType'
  | 'tenureYears'
  | 'totalFees'
  | 'team'
  | 'fsiValue'
  | 'fsiUnit'
  | 'status'
  | 'freePitching'
  | 'partnerInCharge'
  | 'advanceAmount'
  | 'historicalFeesReceived'
  | 'registrationDate'
  | '__ignore__';

export interface ColumnMappingDefinition {
  excelColumn: string;
  targetField: AppFieldKey;
  confidence: number;
  sampleValues: any[];
}

export type DuplicateResolutionAction = 'merge' | 'import_new' | 'update' | 'skip';

export interface ParsedExcelRow {
  rowNumber: number;
  raw: any;
  mapped: Partial<ProjectRecord>;
  hasValidationErrors: boolean;
  errors: string[];
  warnings: string[];
  isDuplicate: boolean;
  duplicateMatchedWith?: ProjectRecord;
  duplicateResolution: DuplicateResolutionAction;
}
