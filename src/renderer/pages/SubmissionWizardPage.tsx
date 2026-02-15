import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSubmission } from '../hooks/useSubmission';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { WizardStepper, type WizardStep } from '../components/wizard/WizardStepper';
import { WizardValidationPanel } from '../components/wizard/WizardValidationPanel';
import { ApplicantInfoStep } from '../components/wizard/steps/ApplicantInfoStep';
import { CompanyInfoStep } from '../components/wizard/steps/CompanyInfoStep';
import { RequestDetailsStep } from '../components/wizard/steps/RequestDetailsStep';
import { CaenActivitiesStep } from '../components/wizard/steps/CaenActivitiesStep';
import { BillingSignaturesStep } from '../components/wizard/steps/BillingSignaturesStep';
import { CustomFieldsStep } from '../components/wizard/steps/CustomFieldsStep';
import { useCustomFields } from '../hooks/useCustomFields';
import type { SubmissionData } from '../types/submission';

function validateStep(data: SubmissionData, stepIndex: number): boolean {
  switch (stepIndex) {
    case 0: // Applicant
      return !!data.applicant.lastName && !!data.applicant.firstName && !!data.applicant.cnp;
    case 1: // Company
      return !!data.company.name;
    case 2: // Request
      return Object.values(data.request.requestTypes || {}).some(Boolean);
    case 3: // CAEN
      return !!data.caenActivities.main?.code;
    case 4: // Billing & Signatures
      return !!data.signatures.date;
    default:
      return false;
  }
}

export function SubmissionWizardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { submission, loading, saving, lastSaved, updateField, updateStatus, saveNow } = useSubmission(id);
  const { fields: customFieldDefs } = useCustomFields();
  const hasCustomFields = customFieldDefs.length > 0;
  const [currentStep, setCurrentStep] = useState(0);

  // Ctrl+S: force save immediately
  useKeyboardShortcuts(useMemo(() => [
    { key: 's', ctrl: true, handler: () => { if (submission) saveNow(submission.data); } },
  ], [submission, saveNow]));

  if (loading || !submission) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400">Loading submission...</p>
      </div>
    );
  }

  const data = submission.data;

  const steps: WizardStep[] = [
    { id: 'applicant', label: 'Applicant Info', isValid: validateStep(data, 0) },
    { id: 'company', label: 'Company Info', isValid: validateStep(data, 1) },
    { id: 'request', label: 'Request Details', isValid: validateStep(data, 2) },
    { id: 'caen', label: 'CAEN Activities', isValid: validateStep(data, 3) },
    { id: 'billing', label: 'Billing & Signatures', isValid: validateStep(data, 4) },
    ...(hasCustomFields
      ? [{ id: 'custom', label: 'Custom Fields', isValid: true as boolean }]
      : []),
  ];

  const handleMarkReady = async () => {
    await updateStatus('Ready');
    navigate(`/submissions/${id}/review`);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <ApplicantInfoStep data={data} onChange={updateField} />;
      case 1:
        return <CompanyInfoStep data={data} onChange={updateField} />;
      case 2:
        return <RequestDetailsStep data={data} onChange={updateField} />;
      case 3:
        return <CaenActivitiesStep data={data} onChange={updateField} />;
      case 4:
        return <BillingSignaturesStep data={data} onChange={updateField} />;
      case 5:
        return hasCustomFields
          ? <CustomFieldsStep data={data} onChange={updateField} fieldDefinitions={customFieldDefs} />
          : null;
      default:
        return null;
    }
  };

  return (
    <div className="flex h-full">
      {/* Left: Stepper */}
      <div className="w-56 border-r border-gray-200 bg-white p-4 flex flex-col">
        <div className="mb-4">
          <button
            onClick={() => navigate('/')}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            &larr; Back to Dashboard
          </button>
        </div>
        <WizardStepper
          steps={steps}
          currentStep={currentStep}
          onStepClick={setCurrentStep}
        />
        <div className="mt-auto pt-4 border-t border-gray-200 flex gap-2">
          <button
            onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
            disabled={currentStep === 0}
            className="flex-1 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
            disabled={currentStep === steps.length - 1}
            className="flex-1 px-3 py-2 text-xs font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      </div>

      {/* Center: Form Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-3xl">
          {renderStep()}
        </div>
      </div>

      {/* Right: Validation Panel */}
      <div className="w-64 border-l border-gray-200 bg-white p-4">
        <WizardValidationPanel
          data={data}
          saving={saving}
          lastSaved={lastSaved}
          onMarkReady={handleMarkReady}
        />
      </div>
    </div>
  );
}
