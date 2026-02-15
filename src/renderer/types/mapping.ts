export type TransformType =
  | 'uppercase'
  | 'lowercase'
  | 'dateRO'
  | 'dateYear'
  | 'joinAddress'
  | 'fullName'
  | 'booleanX'
  | 'booleanYes'
  | 'staticValue'
  | 'prefix'
  | 'suffix'
  | 'caenMainCode'
  | 'caenMainName'
  | 'caenSecondaryList';

export interface FieldMapping {
  id: string;
  templateId: string;
  fieldName: string;
  dataPath: string | null;
  transform: TransformType | null;
  defaultValue: string | null;
  notes: string | null;
}

export interface MappingConfig {
  templateId: string;
  templateName: string;
  mappings: FieldMapping[];
}

export const TRANSFORM_OPTIONS: { value: TransformType; label: string; description: string }[] = [
  { value: 'uppercase', label: 'UPPERCASE', description: 'Convert text to uppercase' },
  { value: 'lowercase', label: 'lowercase', description: 'Convert text to lowercase' },
  { value: 'dateRO', label: 'Date (DD.MM.YYYY)', description: 'Format ISO date as Romanian date' },
  { value: 'dateYear', label: 'Year only', description: 'Extract year from ISO date' },
  { value: 'joinAddress', label: 'Join Address', description: 'Format Address object as single string' },
  { value: 'fullName', label: 'Full Name', description: 'LASTNAME Firstname from applicant data' },
  { value: 'booleanX', label: 'Boolean → X', description: 'true → "X", false → ""' },
  { value: 'booleanYes', label: 'Boolean → Da', description: 'true → "Da", false → ""' },
  { value: 'staticValue', label: 'Static Value', description: 'Always use the default value' },
  { value: 'prefix', label: 'Prefix', description: 'Prepend default value to field value' },
  { value: 'suffix', label: 'Suffix', description: 'Append default value to field value' },
  { value: 'caenMainCode', label: 'CAEN Main Code', description: 'Main CAEN activity code' },
  { value: 'caenMainName', label: 'CAEN Main Name', description: 'Main CAEN activity name' },
  { value: 'caenSecondaryList', label: 'CAEN Secondary List', description: 'Formatted list of secondary CAEN activities' },
];
