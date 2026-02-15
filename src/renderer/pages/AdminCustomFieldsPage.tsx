import React, { useState } from 'react';
import { useCustomFields } from '../hooks/useCustomFields';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';

export function AdminCustomFieldsPage() {
  const { fields, loading, addField, removeField } = useCustomFields();
  const [newLabel, setNewLabel] = useState('');
  const [deleteKey, setDeleteKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewKey = newLabel.trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const isDuplicate = previewKey && fields.some((f) => f.key === previewKey);

  const handleAdd = async () => {
    const trimmed = newLabel.trim();
    if (!trimmed || isDuplicate) return;
    setError(null);
    try {
      await addField(trimmed);
      setNewLabel('');
    } catch (err: any) {
      setError(err.message || 'Failed to add field');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAdd();
  };

  return (
    <div className="p-6 max-w-2xl">
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Custom Fields</h2>
      <p className="text-sm text-gray-500 mb-6">
        Define extra fields that appear in every submission form and can be mapped to template blanks.
      </p>

      {/* Add new field */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Field Label</label>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Share Capital"
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
          <button
            onClick={handleAdd}
            disabled={!previewKey || !!isDuplicate}
            className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Add Field
          </button>
        </div>
        {previewKey && !isDuplicate && (
          <p className="mt-1 text-xs text-gray-400">
            Data path: <code className="font-mono text-primary-600">customFields.{previewKey}</code>
          </p>
        )}
        {isDuplicate && (
          <p className="mt-1 text-xs text-red-500">
            A field with this key already exists.
          </p>
        )}
        {error && (
          <p className="mt-1 text-xs text-red-500">{error}</p>
        )}
      </div>

      {/* Field list */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : fields.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-sm">No custom fields defined yet.</p>
          <p className="text-xs mt-1">Add a field above to get started.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Label</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Data Path</th>
                <th className="text-right px-4 py-2 text-xs font-medium text-gray-500 w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {fields.map((f) => (
                <tr key={f.key} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 font-medium text-gray-700">{f.label}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-primary-600">
                    customFields.{f.key}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => setDeleteKey(f.key)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={deleteKey !== null}
        title="Delete Custom Field"
        message="This will remove the field definition. Existing submission data will not be deleted."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteKey) {
            removeField(deleteKey);
            setDeleteKey(null);
          }
        }}
        onCancel={() => setDeleteKey(null)}
        destructive
      />
    </div>
  );
}
