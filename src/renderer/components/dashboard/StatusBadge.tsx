import React from 'react';
import type { SubmissionStatus } from '../../types/submission';

const statusConfig: Record<SubmissionStatus, { bg: string; text: string; label: string }> = {
  Draft: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Draft' },
  Ready: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Ready' },
  Generated: { bg: 'bg-green-100', text: 'text-green-700', label: 'Generated' },
};

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  const config = statusConfig[status] || statusConfig.Draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
