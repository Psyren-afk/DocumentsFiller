export interface Address {
  country?: string;
  county?: string;
  city?: string;
  street?: string;
  number?: string;
  block?: string;
  stair?: string;
  floor?: string;
  apartment?: string;
  postalCode?: string;
}

export interface Applicant {
  lastName: string;
  firstName: string;
  cnp: string;
  citizenship?: string;
  birthPlace?: string;
  birthCounty?: string;
  birthCountry?: string;
  birthDate?: string;
  idDocType?: string;
  idSeries?: string;
  idNumber?: string;
  idIssuedBy?: string;
  idIssueDate?: string;
  idExpiryDate?: string;
  domicile: Address;
  email?: string;
  phone?: string;
  capacityRole?: string;
  maritalRegime?: string;
}

export interface Company {
  name: string;
  legalForm?: string;
  cui?: string;
  registrationNumber?: string;
  euid?: string;
  headquarters: Address;
  email?: string;
  phone?: string;
  website?: string;
}

export interface CaenActivity {
  code: string;
  name: string;
}

export interface SecondaryLocationActivity extends CaenActivity {
  address: string;
}

export interface CaenActivities {
  main?: CaenActivity;
  secondary: CaenActivity[];
  thirdParty: CaenActivity[];
  secondaryLocations: SecondaryLocationActivity[];
}

export interface RequestDetails {
  requestTypes: Record<string, boolean>;
  objectOfRequest?: string;
  actName?: string;
  [key: string]: any;
}

export interface Billing {
  name?: string;
  cui?: string;
  iban?: string;
  bank?: string;
  address?: string;
  email?: string;
}

export interface Signatures {
  date?: string;
  location?: string;
  signerName?: string;
}

export interface SubmissionData {
  applicant: Applicant;
  company: Company;
  request: RequestDetails;
  caenActivities: CaenActivities;
  billing: Billing;
  signatures: Signatures;
  customFields?: Record<string, string>;
}

export type SubmissionStatus = 'Draft' | 'Ready' | 'Generated';

export interface Submission {
  id: string;
  status: SubmissionStatus;
  createdAt: string;
  updatedAt: string;
  data: SubmissionData;
  displayApplicantName?: string;
  displayCompanyName?: string;
}

export function createEmptySubmissionData(): SubmissionData {
  return {
    applicant: {
      lastName: '',
      firstName: '',
      cnp: '',
      domicile: {},
    },
    company: {
      name: '',
      headquarters: {},
    },
    request: {
      requestTypes: {},
    },
    caenActivities: {
      secondary: [],
      thirdParty: [],
      secondaryLocations: [],
    },
    billing: {},
    signatures: {},
    customFields: {},
  };
}
