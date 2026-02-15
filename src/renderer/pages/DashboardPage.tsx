import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSubmissions } from '../hooks/useSubmissions';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { SubmissionsTable } from '../components/dashboard/SubmissionsTable';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';

export function DashboardPage() {
  const navigate = useNavigate();
  const { submissions, loading, createSubmission, deleteSubmission, duplicateSubmission } = useSubmissions();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleNew = useCallback(async () => {
    const sub = await createSubmission();
    if (sub) navigate(`/submissions/${sub.id}`);
  }, [createSubmission, navigate]);

  useKeyboardShortcuts(useMemo(() => [
    { key: 'n', ctrl: true, handler: () => { handleNew(); } },
  ], [handleNew]));

  const handleOpen = (id: string) => {
    navigate(`/submissions/${id}`);
  };

  const handleDuplicate = async (id: string) => {
    const sub = await duplicateSubmission(id);
    if (sub) navigate(`/submissions/${sub.id}`);
  };

  const handleGenerate = (id: string) => {
    navigate(`/submissions/${id}/review`);
  };

  const handleDeleteConfirm = async () => {
    if (deleteId) {
      await deleteSubmission(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Submissions</h2>
          <p className="text-sm text-gray-500 mt-1">
            {submissions.length} submission{submissions.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={handleNew}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
        >
          + New Submission
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <p className="text-gray-400">Loading...</p>
        </div>
      ) : (
        <SubmissionsTable
          submissions={submissions}
          onOpen={handleOpen}
          onDuplicate={handleDuplicate}
          onDelete={setDeleteId}
          onGenerate={handleGenerate}
        />
      )}

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Submission"
        message="Are you sure you want to delete this submission? This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
        destructive
      />
    </div>
  );
}
