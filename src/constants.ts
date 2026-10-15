import { PlotAreaUnit, BdTeamOption, FeeTypeOption, FsiUnit, StatusOption, FreePitchingOption, PartnerInChargeOption } from './types.ts';

export const BRAND_COLORS = {
  charcoal: '#34383B',
  orange: '#FF7900',
  white: '#FFFFFF',
  lightGrey: '#F5F5F4',
};

// FIELD 6 - Project Type
export const PROJECT_TYPES = [
  'Residential',
  'Redevelopment',
  'Commercial',
  'Institution',
  'Healthcare',
  'Hospitality',
  'Industrial',
  'Transportation',
  'Mixed Use',
  'Township',
  'Cultural',
  'Rejuvenation',
  'Civic Government',
  'Urban Design',
  'Sports',
] as const;

// FIELD 7 - Sub Type (deduplicated in original presentation order)
const RAW_SUB_TYPES = [
  'Retail',
  'Banks',
  'Corporate Offices',
  'Commercial Building',
  'IT Park',
  'Market',
  'Cultural Building',
  'Temple',
  'Mosque',
  'Auditorium',
  'Hospital',
  'Hotel',
  'Resort',
  'Resort Homes',
  'Manufacturing Facility',
  'Warehousing',
  'Logistic park',
  'Bus Depot',
  'Railway station',
  'Airport',
  'Ports',
  'Flyovers & Bridges',
  'School',
  'College',
  'University',
  'Hostel',
  'Residential + Commercial',
  'Residential + Entertainment',
  'Club House',
  'Sales Pavilion',
  'Residential',
  'SRA',
  'PMAY',
  'Bungalow/Villa',
  'Farm House',
  'MHADA',
  'Row House',
  'Senior Living',
  'Mall',
  'Restaurant',
  'Showroom',
  'Sports Complex',
  'Sports Stadium',
  'Township',
  'Urban Design',
];

export const SUB_TYPES = Array.from(new Set(RAW_SUB_TYPES));

// FIELD 8 - Sector
export const SECTORS = [
  'Real Estate',
  'Manufacturing',
  'Services',
  'Governmental',
  'Infrastructure',
  'Agriculture',
] as const;

// FIELD 9 - Service
export const SERVICES = [
  'Urban Design (UD)',
  'Architecture Design (AD)',
  'Design Build (DB)',
  'Real Estate Advisory (REA)',
  'Comprehensive Design (CD)',
  'Development Management (DM)',
  'Master Planning (MP)',
  'Interior Design (ID)',
  'Structure (RCC)',
  'MEPF',
  'Landscape (LS)',
  'Liaisoning (APP)',
  'Building Information Modelling (BIM)',
] as const;

// FIELD 10 - Scale
export const SCALE_OPTIONS = ['Micro', 'Small', 'Medium', 'Large'] as const;

// FIELD 11 - Plot Area Units
export const PLOT_AREA_UNITS: PlotAreaUnit[] = ['Sq. Mtr.', 'Sq. Ft.', 'Acres', 'Sq. Km.'];

// FIELD 12 - Source Percentages (0% to 100%)
export const SOURCE_PERCENTAGES = Array.from({ length: 101 }, (_, i) => i);

// FIELD 13 - BD Team
export const BD_TEAMS: BdTeamOption[] = ['A', 'B', 'C'];

// FIELD 15 - Fee Type
export const FEE_TYPES: FeeTypeOption[] = ['Lumpsum', 'On Carpet', 'On FSI', 'On Plot Area'];

// FIELD 16 - Team (Team 1 through Team 30)
export const TEAMS = Array.from({ length: 30 }, (_, i) => `Team ${i + 1}`);

// FIELD 17 - FSI Units
export const FSI_UNITS: FsiUnit[] = ['Sq. Mtr.', 'Sq. Ft.'];

// FIELD 18 - Status
export const STATUS_OPTIONS: StatusOption[] = [
  'Free Pitching (FP)',
  'Paid Pitching (PP)',
  'Confirmed Appointment (CA)',
];

// FIELD 19 - Free Pitching
export const FREE_PITCHING_OPTIONS: FreePitchingOption[] = ['Yes', 'No'];

// FIELD 20 - Partner In Charge
export const PARTNER_IN_CHARGE_OPTIONS: PartnerInChargeOption[] = [
  'Kiran Kale',
  'Abhay Bhonsale',
];

export const AUTHORIZED_ADMIN_EMAIL = 'kiran@ingrainarchitects.com';
export const DEFAULT_ADMIN_PASSWORD = 'Ingrain@Admin2026';
