/**
 * All leaf data paths in the SubmissionData model.
 * Used by the mapping editor's data-path dropdown.
 */
export const DATA_PATHS: { value: string; label: string; group: string }[] = [
  // Applicant
  { value: 'applicant.lastName', label: 'Last Name', group: 'Applicant' },
  { value: 'applicant.firstName', label: 'First Name', group: 'Applicant' },
  { value: 'applicant.cnp', label: 'CNP', group: 'Applicant' },
  { value: 'applicant.citizenship', label: 'Citizenship', group: 'Applicant' },
  { value: 'applicant.birthPlace', label: 'Birth Place', group: 'Applicant' },
  { value: 'applicant.birthCounty', label: 'Birth County', group: 'Applicant' },
  { value: 'applicant.birthCountry', label: 'Birth Country', group: 'Applicant' },
  { value: 'applicant.birthDate', label: 'Birth Date', group: 'Applicant' },
  { value: 'applicant.idDocType', label: 'ID Doc Type', group: 'Applicant' },
  { value: 'applicant.idSeries', label: 'ID Series', group: 'Applicant' },
  { value: 'applicant.idNumber', label: 'ID Number', group: 'Applicant' },
  { value: 'applicant.idIssuedBy', label: 'ID Issued By', group: 'Applicant' },
  { value: 'applicant.idIssueDate', label: 'ID Issue Date', group: 'Applicant' },
  { value: 'applicant.idExpiryDate', label: 'ID Expiry Date', group: 'Applicant' },
  { value: 'applicant.email', label: 'Email', group: 'Applicant' },
  { value: 'applicant.phone', label: 'Phone', group: 'Applicant' },
  { value: 'applicant.capacityRole', label: 'Capacity / Role', group: 'Applicant' },
  { value: 'applicant.maritalRegime', label: 'Marital Regime', group: 'Applicant' },
  // Applicant Domicile
  { value: 'applicant.domicile.country', label: 'Domicile Country', group: 'Applicant Address' },
  { value: 'applicant.domicile.county', label: 'Domicile County', group: 'Applicant Address' },
  { value: 'applicant.domicile.city', label: 'Domicile City', group: 'Applicant Address' },
  { value: 'applicant.domicile.street', label: 'Domicile Street', group: 'Applicant Address' },
  { value: 'applicant.domicile.number', label: 'Domicile Number', group: 'Applicant Address' },
  { value: 'applicant.domicile.block', label: 'Domicile Block', group: 'Applicant Address' },
  { value: 'applicant.domicile.stair', label: 'Domicile Staircase', group: 'Applicant Address' },
  { value: 'applicant.domicile.floor', label: 'Domicile Floor', group: 'Applicant Address' },
  { value: 'applicant.domicile.apartment', label: 'Domicile Apartment', group: 'Applicant Address' },
  { value: 'applicant.domicile.postalCode', label: 'Domicile Postal Code', group: 'Applicant Address' },
  // Company
  { value: 'company.name', label: 'Company Name', group: 'Company' },
  { value: 'company.legalForm', label: 'Legal Form', group: 'Company' },
  { value: 'company.cui', label: 'CUI', group: 'Company' },
  { value: 'company.registrationNumber', label: 'Registration Number', group: 'Company' },
  { value: 'company.euid', label: 'EUID', group: 'Company' },
  { value: 'company.email', label: 'Company Email', group: 'Company' },
  { value: 'company.phone', label: 'Company Phone', group: 'Company' },
  { value: 'company.website', label: 'Company Website', group: 'Company' },
  // Company HQ
  { value: 'company.headquarters.country', label: 'HQ Country', group: 'Company Address' },
  { value: 'company.headquarters.county', label: 'HQ County', group: 'Company Address' },
  { value: 'company.headquarters.city', label: 'HQ City', group: 'Company Address' },
  { value: 'company.headquarters.street', label: 'HQ Street', group: 'Company Address' },
  { value: 'company.headquarters.number', label: 'HQ Number', group: 'Company Address' },
  { value: 'company.headquarters.block', label: 'HQ Block', group: 'Company Address' },
  { value: 'company.headquarters.stair', label: 'HQ Staircase', group: 'Company Address' },
  { value: 'company.headquarters.floor', label: 'HQ Floor', group: 'Company Address' },
  { value: 'company.headquarters.apartment', label: 'HQ Apartment', group: 'Company Address' },
  { value: 'company.headquarters.postalCode', label: 'HQ Postal Code', group: 'Company Address' },
  // Request
  { value: 'request.objectOfRequest', label: 'Object of Request', group: 'Request' },
  { value: 'request.actName', label: 'Act Name', group: 'Request' },
  // Request type flags
  { value: 'request.requestTypes.inmatriculare', label: 'Înmatriculare (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.sucursalaRomana', label: 'Sucursală română (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.sucursalaStraina', label: 'Sucursală străină (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.mentiuni', label: 'Mențiuni (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.operatiuni', label: 'Operațiuni (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.radiere', label: 'Radiere (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.eroareMateriala', label: 'Eroare materială (flag)', group: 'Request Flags' },
  { value: 'request.requestTypes.actualizareCAEN', label: 'Actualizare CAEN (flag)', group: 'Request Flags' },
  // CAEN
  { value: 'caenActivities.main.code', label: 'Main CAEN Code', group: 'CAEN' },
  { value: 'caenActivities.main.name', label: 'Main CAEN Name', group: 'CAEN' },
  { value: 'caenActivities.secondary', label: 'Secondary Activities (array)', group: 'CAEN' },
  { value: 'caenActivities.thirdParty', label: 'Third-Party Activities (array)', group: 'CAEN' },
  // Billing
  { value: 'billing.name', label: 'Billing Name', group: 'Billing' },
  { value: 'billing.cui', label: 'Billing CUI', group: 'Billing' },
  { value: 'billing.iban', label: 'IBAN', group: 'Billing' },
  { value: 'billing.bank', label: 'Bank', group: 'Billing' },
  { value: 'billing.address', label: 'Billing Address', group: 'Billing' },
  { value: 'billing.email', label: 'Billing Email', group: 'Billing' },
  // Signatures
  { value: 'signatures.date', label: 'Signature Date', group: 'Signatures' },
  { value: 'signatures.location', label: 'Signature Location', group: 'Signatures' },
  { value: 'signatures.signerName', label: 'Signer Name', group: 'Signatures' },
];

export function buildDataPaths(
  customFields: { key: string; label: string }[]
): { value: string; label: string; group: string }[] {
  if (customFields.length === 0) return DATA_PATHS;
  const customPaths = customFields.map((f) => ({
    value: `customFields.${f.key}`,
    label: f.label,
    group: 'Custom Fields',
  }));
  return [...DATA_PATHS, ...customPaths];
}
