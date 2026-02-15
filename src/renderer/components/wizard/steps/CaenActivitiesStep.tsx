import React from 'react';
import { CaenAutocomplete } from '../../shared/CaenAutocomplete';
import { CaenActivityTable } from '../../shared/CaenActivityTable';
import type { SubmissionData } from '../../../types/submission';

interface Props {
  data: SubmissionData;
  onChange: (path: string, value: any) => void;
}

export function CaenActivitiesStep({ data, onChange }: Props) {
  const ca = data.caenActivities;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Main Activity (CAEN)</h3>
        <CaenAutocomplete
          label="Main CAEN Activity"
          code={ca.main?.code || ''}
          name={ca.main?.name || ''}
          onSelect={(code, name) => onChange('caenActivities.main', { code, name })}
          required
        />
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Secondary Activities</h3>
        <p className="text-sm text-gray-500 mb-3">
          Activities at the headquarters / main office:
        </p>
        <CaenActivityTable
          label="Secondary CAEN Activities"
          items={ca.secondary || []}
          onChange={(items) => onChange('caenActivities.secondary', items)}
        />
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Third-Party Activities</h3>
        <p className="text-sm text-gray-500 mb-3">
          Activities performed at third-party locations:
        </p>
        <CaenActivityTable
          label="Third-Party CAEN Activities"
          items={ca.thirdParty || []}
          onChange={(items) => onChange('caenActivities.thirdParty', items)}
        />
      </div>
    </div>
  );
}
