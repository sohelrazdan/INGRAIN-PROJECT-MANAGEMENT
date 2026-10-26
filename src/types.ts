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

export interface ProjectProgressLog {
  id: string;
  date: string;
  percentage: number;
  remarks?: string;
  updatedBy?: string;
  createdAt: string;
}

export interface ProjectManHourLog {
  id: string;
  date: string;
  hours: number;
  phaseOrRole?: string;
  remarks?: string;
  loggedBy?: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'Direct Project Costs'
  | 'Consultant & Sub-contractor'
  | 'Site Visits & Travel'
  | 'Printing & Physical Models'
  | 'BD & Commission Payouts'
  | 'Municipal & Statutory Fees'
  | 'Miscellaneous';

export interface ProjectExpense {
  id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  vendorOrPayee?: string;
  status: 'Paid' | 'Pending';
  recordedBy?: string;
  createdAt: string;
}

export interface ProjectRegistrationFormData {
  clientName: string;
  projectCode?: string; // Optional numeric project code entered manually
  projectName?: string; // Optional project title/name entered manually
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
  // NEW: BD Percentage (%) immediately below BD Team
  bdPercentage?: number | '';
  salesCategory: string;
  feeType: FeeTypeOption | '';
  // FIELD 16: Tenure (In Years) - numeric, decimal allowed, non-negative
  tenureYears: number | '';
  // NEW: Man-Hours Allowed immediately after Tenure (Years)
  manHoursAllowed?: number | '';
  // FIELD 17: Total Fees - numeric currency input (INR), Indian formatting, non-negative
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

export interface AssociateFeeEntry {
  id: string;
  name: string;
  amount: number | '';
  createdAt?: string;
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
  associateFees?: AssociateFeeEntry[];
  isHistoricalImport?: boolean;
  importMetadata?: {
    batchId: string;
    fileName: string;
    worksheet: string;
    originalRowNumber: number;
    importedAt: string;
  };

  // Project Journey, Progress, Man-Hours & Expenses
  startDate?: string; // YYYY-MM-DD
  workCompletionPercentage?: number; // 0 to 100
  progressHistory?: ProjectProgressLog[];
  manHoursConsumed?: number | '';
  manHoursLogs?: ProjectManHourLog[];
  expenses?: ProjectExpense[];

  // Contract Integration Fields
  contractStatus?: ContractStatus;
  contractId?: string; // e.g. ING-CTR-2026-0001
  contractUrl?: string; // Associated contract URL
  contractSentAt?: string; // ISO string
  contractLastSyncedAt?: string; // ISO string
  contractSyncHistory?: ContractSyncLog[];
  contractSnapshot?: Record<string, any>;
}

export interface SalesCategoryRecord {
  id: string;
  name: string;
  createdAt: string;
}

export type UserRole = 'Admin' | 'Director' | 'Editor';
export type UserStatus = 'Active' | 'Deactivated' | 'Archived';

export interface AppUser {
  id: string; // Firestore document ID
  fullName: string;
  email: string; // Lowercase
  role: UserRole;
  status: UserStatus;
  passwordHash: string;
  salt: string;
  mustChangePassword?: boolean;
  lastLogin?: string; // ISO string
  createdAt: string; // ISO string
  updatedAt?: string; // ISO string
  createdBy?: string;
}

export type AuditAction =
  | 'User Login'
  | 'User Logout'
  | 'User Creation'
  | 'User Role Changes'
  | 'Password Reset'
  | 'User Deactivation'
  | 'User Activation'
  | 'User Removal'
  | 'Project Creation'
  | 'Project Editing'
  | 'Fee Changes'
  | 'Payment Updates'
  | 'Expense Updates'
  | 'Progress Updates'
  | 'Man-Hour Updates'
  | 'Project Deletion'
  | 'Excel Import'
  | 'Application Settings'
  | 'Sent to Contract Portal'
  | 'Synced with Contract Portal';

export interface AuditLogRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  action: AuditAction;
  entity: 'User' | 'Project' | 'Payment' | 'Expense' | 'Progress' | 'ManHour' | 'Settings' | 'Contract';
  entityId: string;
  previousValue?: any;
  updatedValue?: any;
  details?: string;
  timestamp: string; // ISO string
}

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  mustChangePassword?: boolean;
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
  journeyStatus?: string;
}

export type AppFieldKey =
  | 'projectId'
  | 'projectCode'
  | 'projectName'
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
  | 'bdPercentage'
  | 'salesCategory'
  | 'feeType'
  | 'tenureYears'
  | 'manHoursAllowed'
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

// -------------------------------------------------------------
// Contract & Proposal Portal Integration Types
// -------------------------------------------------------------
export type ContractStatus =
  | 'Not Sent to Contract'
  | 'Contract Draft Created'
  | 'Contract in Preparation'
  | 'Contract Sent to Client'
  | 'Client Changes Requested'
  | 'Revised Contract Sent'
  | 'Accepted'
  | 'Signed';

export interface ContractSyncLog {
  id: string;
  syncedAt: string;
  syncedBy: string;
  updatedFields: string[];
  statusSnapshot?: ContractStatus;
  remarks?: string;
}

export interface ContractIntegrationConfig {
  configured: boolean;
  apiUrl: string;
  isSandbox: boolean;
  status: string;
  hasApiKey?: boolean;
  message?: string;
  requirements?: string[];
  lastPing?: string;
}

export interface TransferredContractPayload {
  project_registration_id: string;
  internal_database_id: string;
  project_code: string | null;
  project_name: string | null;
  client_name: string;
  client_representative: string;
  client_representative_email: string;
  client_address: string;
  contact_number: string;
  project_type: string;
  project_subtype: string;
  sector: string;
  project_location: string;
  city: string;
  plot_area: number | null;
  plot_area_unit: string;
  fsi_far: number | null;
  fsi_far_unit: string;
  services: string[];
  partner_in_charge: string;
  fee_type: string;
  total_proposed_fees: number | null;
  project_scale: string;
  assigned_bd_team: string;
  assigned_employee: string;
  other_registered_info: Record<string, any>;
  transfer_timestamp: string;
}

