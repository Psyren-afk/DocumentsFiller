import React from 'react';
import { FormField, SelectField } from '../../shared/FormField';
import { AddressFieldGroup } from '../../shared/AddressFieldGroup';
import type { SubmissionData } from '../../../types/submission';

interface Props {
  data: SubmissionData;
  onChange: (path: string, value: any) => void;
}

const ID_DOC_TYPES = [
  { value: 'CI', label: 'Carte de identitate (CI)' },
  { value: 'BI', label: 'Buletin de identitate (BI)' },
  { value: 'Pasaport', label: 'Pașaport' },
];

const CAPACITY_ROLES = [
  { value: 'asociat', label: 'Asociat' },
  { value: 'administrator', label: 'Administrator' },
  { value: 'asociat unic', label: 'Asociat unic' },
  { value: 'reprezentant', label: 'Reprezentant' },
  { value: 'imputernicit', label: 'Împuternicit' },
];

export function ApplicantInfoStep({ data, onChange }: Props) {
  const a = data.applicant;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Personal Information</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Last Name"
            value={a.lastName}
            onChange={(v) => onChange('applicant.lastName', v)}
            required
          />
          <FormField
            label="First Name"
            value={a.firstName}
            onChange={(v) => onChange('applicant.firstName', v)}
            required
          />
          <FormField
            label="CNP (Personal Numeric Code)"
            value={a.cnp}
            onChange={(v) => onChange('applicant.cnp', v)}
            required
            placeholder="1234567890123"
          />
          <FormField
            label="Citizenship"
            value={a.citizenship}
            onChange={(v) => onChange('applicant.citizenship', v)}
            placeholder="română"
          />
          <FormField
            label="Birth Place"
            value={a.birthPlace}
            onChange={(v) => onChange('applicant.birthPlace', v)}
          />
          <FormField
            label="Birth County"
            value={a.birthCounty}
            onChange={(v) => onChange('applicant.birthCounty', v)}
          />
          <FormField
            label="Birth Country"
            value={a.birthCountry}
            onChange={(v) => onChange('applicant.birthCountry', v)}
            placeholder="România"
          />
          <FormField
            label="Birth Date"
            value={a.birthDate}
            onChange={(v) => onChange('applicant.birthDate', v)}
            type="date"
          />
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Identity Document</h3>
        <div className="grid grid-cols-2 gap-4">
          <SelectField
            label="Document Type"
            value={a.idDocType}
            onChange={(v) => onChange('applicant.idDocType', v)}
            options={ID_DOC_TYPES}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Series"
              value={a.idSeries}
              onChange={(v) => onChange('applicant.idSeries', v)}
              placeholder="XY"
            />
            <FormField
              label="Number"
              value={a.idNumber}
              onChange={(v) => onChange('applicant.idNumber', v)}
              placeholder="123456"
            />
          </div>
          <FormField
            label="Issued By"
            value={a.idIssuedBy}
            onChange={(v) => onChange('applicant.idIssuedBy', v)}
          />
          <FormField
            label="Issue Date"
            value={a.idIssueDate}
            onChange={(v) => onChange('applicant.idIssueDate', v)}
            type="date"
          />
          <FormField
            label="Expiry Date"
            value={a.idExpiryDate}
            onChange={(v) => onChange('applicant.idExpiryDate', v)}
            type="date"
          />
        </div>
      </div>

      <AddressFieldGroup
        label="Domicile Address"
        address={a.domicile || {}}
        onChange={(field, value) => onChange(`applicant.domicile.${field}`, value)}
      />

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Contact & Role</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Email"
            value={a.email}
            onChange={(v) => onChange('applicant.email', v)}
            type="email"
          />
          <FormField
            label="Phone"
            value={a.phone}
            onChange={(v) => onChange('applicant.phone', v)}
            type="tel"
          />
          <SelectField
            label="Capacity / Role"
            value={a.capacityRole}
            onChange={(v) => onChange('applicant.capacityRole', v)}
            options={CAPACITY_ROLES}
          />
          <FormField
            label="Marital Regime (optional)"
            value={a.maritalRegime}
            onChange={(v) => onChange('applicant.maritalRegime', v)}
          />
        </div>
      </div>
    </div>
  );
}
