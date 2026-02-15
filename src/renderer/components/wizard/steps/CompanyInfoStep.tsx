import React from 'react';
import { FormField, SelectField } from '../../shared/FormField';
import { AddressFieldGroup } from '../../shared/AddressFieldGroup';
import type { SubmissionData } from '../../../types/submission';

interface Props {
  data: SubmissionData;
  onChange: (path: string, value: any) => void;
}

const LEGAL_FORMS = [
  { value: 'SRL', label: 'SRL - Societate cu răspundere limitată' },
  { value: 'SA', label: 'SA - Societate pe acțiuni' },
  { value: 'SNC', label: 'SNC - Societate în nume colectiv' },
  { value: 'SCS', label: 'SCS - Societate în comandită simplă' },
  { value: 'SCA', label: 'SCA - Societate în comandită pe acțiuni' },
  { value: 'PFA', label: 'PFA - Persoană fizică autorizată' },
  { value: 'II', label: 'II - Întreprindere individuală' },
  { value: 'IF', label: 'IF - Întreprindere familială' },
];

export function CompanyInfoStep({ data, onChange }: Props) {
  const c = data.company;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Company Details</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Company Name"
            value={c.name}
            onChange={(v) => onChange('company.name', v)}
            required
            className="col-span-2"
          />
          <SelectField
            label="Legal Form"
            value={c.legalForm}
            onChange={(v) => onChange('company.legalForm', v)}
            options={LEGAL_FORMS}
          />
          <FormField
            label="CUI (optional)"
            value={c.cui}
            onChange={(v) => onChange('company.cui', v)}
            placeholder="Only if already registered"
          />
          <FormField
            label="Registration Number (optional)"
            value={c.registrationNumber}
            onChange={(v) => onChange('company.registrationNumber', v)}
            placeholder="J40/1234/2025"
          />
          <FormField
            label="EUID (optional)"
            value={c.euid}
            onChange={(v) => onChange('company.euid', v)}
          />
        </div>
      </div>

      <AddressFieldGroup
        label="Headquarters Address"
        address={c.headquarters || {}}
        onChange={(field, value) => onChange(`company.headquarters.${field}`, value)}
      />

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Company Contact</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Email"
            value={c.email}
            onChange={(v) => onChange('company.email', v)}
            type="email"
          />
          <FormField
            label="Phone"
            value={c.phone}
            onChange={(v) => onChange('company.phone', v)}
            type="tel"
          />
          <FormField
            label="Website (optional)"
            value={c.website}
            onChange={(v) => onChange('company.website', v)}
            placeholder="https://..."
            className="col-span-2"
          />
        </div>
      </div>
    </div>
  );
}
