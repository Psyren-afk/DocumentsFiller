import React from 'react';
import { StatusBadge } from './StatusBadge';
import type { Submission } from '../../types/submission';

interface SubmissionsTableProps {
  submissions: Submission[];
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onGenerate: (id: string) => void;
}

export function SubmissionsTable({
  submissions,
  onOpen,
  onDuplicate,
  onDelete,
  onGenerate,
}: SubmissionsTableProps) {
  if (submissions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <div className="text-4xl mb-3">📋</div>
        <p className="text-gray-500 text-lg mb-1">No submissions yet</p>
        <p className="text-gray-400 text-sm">Create your first submission to get started</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Applicant</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
            <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {submissions.map((sub) => (
            <tr key={sub.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-sm text-gray-900">
                {sub.displayApplicantName || <span className="text-gray-400 italic">Not set</span>}
              </td>
              <td className="px-4 py-3 text-sm text-gray-900">
                {sub.displayCompanyName || <span className="text-gray-400 italic">Not set</span>}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={sub.status} />
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">
                {new Date(sub.updatedAt).toLocaleDateString('ro-RO', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => onOpen(sub.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 rounded-md hover:bg-primary-100 transition-colors"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => onDuplicate(sub.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                    title="Duplicate"
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => onGenerate(sub.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-md hover:bg-green-100 transition-colors"
                    title="Generate documents"
                  >
                    Generate
                  </button>
                  <button
                    onClick={() => onDelete(sub.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors"
                    title="Delete"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
