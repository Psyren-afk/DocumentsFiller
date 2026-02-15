import React from 'react';
import { FormField } from '../../shared/FormField';
import type { SubmissionData } from '../../../types/submission';
import type { CustomFieldDefinition } from '../../../types/ipc';

interface Props {
  data: SubmissionData;
  onChange: (path: string, value: any) => void;
  fieldDefinitions: CustomFieldDefinition[];
}

export function CustomFieldsStep({ data, onChange, fieldDefinitions }: Props) {
  const cf = data.customFields || {};

  if (fieldDefinitions.length === 0) {
    return (
      <div className="text-sm text-gray-400 py-8 text-center">
        No custom fields have been defined.{' '}
        <span className="text-gray-500">
          Go to Custom Fields in the sidebar to add some.
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Additional Fields</h3>
        <div className="grid grid-cols-2 gap-4">
          {fieldDefinitions.map((def) => (
            <FormField
              key={def.key}
              label={def.label}
              value={cf[def.key]}
              onChange={(v) => onChange(`customFields.${def.key}`, v)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
