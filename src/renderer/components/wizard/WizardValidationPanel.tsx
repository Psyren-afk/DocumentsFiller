import React from 'react';
import type { SubmissionData } from '../../types/submission';

interface WizardValidationPanelProps {
  data: SubmissionData;
  saving: boolean;
  lastSaved: Date | null;
  onMarkReady: () => void;
}

interface ValidationItem {
  label: string;
  valid: boolean;
}

function getValidationItems(data: SubmissionData): ValidationItem[] {
  const items: ValidationItem[] = [];
  const a = data.applicant;
  const c = data.company;

  items.push({ label: 'Last name', valid: !!a.lastName });
  items.push({ label: 'First name', valid: !!a.firstName });
  items.push({ label: 'CNP', valid: !!a.cnp && /^\d{13}$/.test(a.cnp) });
  items.push({ label: 'Company name', valid: !!c.name });
  items.push({ label: 'Main CAEN activity', valid: !!data.caenActivities.main?.code });
  items.push({ label: 'Signature date', valid: !!data.signatures.date });

  return items;
}

export function WizardValidationPanel({ data, saving, lastSaved, onMarkReady }: WizardValidationPanelProps) {
  const items = getValidationItems(data);
  const allValid = items.every((i) => i.valid);
  const validCount = items.filter((i) => i.valid).length;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-gray-700">Validation</h4>
          <span className="text-xs text-gray-400">
            {validCount}/{items.length}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-1.5 mb-3">
          <div
            className={`h-1.5 rounded-full transition-all ${
              allValid ? 'bg-green-500' : 'bg-primary-500'
            }`}
            style={{ width: `${(validCount / items.length) * 100}%` }}
          />
        </div>
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.label} className="flex items-center gap-2 text-xs">
              <span className={item.valid ? 'text-green-500' : 'text-gray-300'}>
                {item.valid ? '✓' : '○'}
              </span>
              <span className={item.valid ? 'text-gray-600' : 'text-gray-400'}>
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-gray-200 pt-3">
        <div className="text-xs text-gray-400 mb-3">
          {saving ? (
            <span className="text-primary-600">Saving...</span>
          ) : lastSaved ? (
            <span>Saved {lastSaved.toLocaleTimeString('ro-RO')}</span>
          ) : (
            <span>Not saved yet</span>
          )}
        </div>
        <button
          onClick={onMarkReady}
          disabled={!allValid}
          className={`w-full px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            allValid
              ? 'bg-green-600 text-white hover:bg-green-700'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          {allValid ? 'Mark as Ready' : 'Complete all required fields'}
        </button>
      </div>
    </div>
  );
}
