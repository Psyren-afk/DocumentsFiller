import React from 'react';

export interface WizardStep {
  id: string;
  label: string;
  isValid: boolean;
}

interface WizardStepperProps {
  steps: WizardStep[];
  currentStep: number;
  onStepClick: (index: number) => void;
}

export function WizardStepper({ steps, currentStep, onStepClick }: WizardStepperProps) {
  return (
    <nav className="space-y-1">
      {steps.map((step, index) => {
        const isCurrent = index === currentStep;
        const isCompleted = step.isValid && index !== currentStep;

        return (
          <button
            key={step.id}
            onClick={() => onStepClick(index)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
              isCurrent
                ? 'bg-primary-50 text-primary-700 border border-primary-200'
                : isCompleted
                ? 'text-green-700 hover:bg-green-50'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <span
              className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                isCurrent
                  ? 'bg-primary-600 text-white'
                  : isCompleted
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {isCompleted ? '✓' : index + 1}
            </span>
            <span className="truncate">{step.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
