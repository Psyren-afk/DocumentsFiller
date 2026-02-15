import React from 'react';
import { FormField, CheckboxField } from '../../shared/FormField';
import type { SubmissionData } from '../../../types/submission';

interface Props {
  data: SubmissionData;
  onChange: (path: string, value: any) => void;
}

const REQUEST_TYPES = [
  { key: 'inmatriculare', label: 'Înmatriculare' },
  { key: 'sucursalaRomana', label: 'Înregistrare sucursală persoană juridică română' },
  { key: 'sucursalaStraina', label: 'Înregistrare sucursală persoană juridică străină' },
  { key: 'mentiuni', label: 'Înscriere mențiuni' },
  { key: 'operatiuni', label: 'Înscriere operațiuni comunicate de autoritate/instituție publică' },
  { key: 'radiere', label: 'Radiere' },
  { key: 'eroareMateriala', label: 'Îndreptare eroare materială' },
  { key: 'actualizareCAEN', label: 'Actualizare obiect de activitate conform CAEN Rev. 3' },
];

export function RequestDetailsStep({ data, onChange }: Props) {
  const r = data.request;

  const toggleRequestType = (key: string, checked: boolean) => {
    onChange(`request.requestTypes.${key}`, checked);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Request Type</h3>
        <p className="text-sm text-gray-500 mb-3">
          Select the type(s) of registration request:
        </p>
        <div className="space-y-2 bg-gray-50 rounded-lg p-4">
          {REQUEST_TYPES.map((rt) => (
            <CheckboxField
              key={rt.key}
              label={rt.label}
              checked={r.requestTypes?.[rt.key] || false}
              onChange={(checked) => toggleRequestType(rt.key, checked)}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Request Details</h3>
        <div className="grid grid-cols-1 gap-4">
          <FormField
            label="Act / Document Name"
            value={r.actName}
            onChange={(v) => onChange('request.actName', v)}
            placeholder="e.g. Act constitutiv, Hotărâre AGA"
          />
          <FormField
            label="Object of Request"
            value={r.objectOfRequest}
            onChange={(v) => onChange('request.objectOfRequest', v)}
            multiline
            rows={4}
            placeholder="Describe the object of this request..."
          />
        </div>
      </div>
    </div>
  );
}
