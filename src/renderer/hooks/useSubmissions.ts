import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/ipc-client';
import type { Submission } from '../types/submission';
import { createEmptySubmissionData } from '../types/submission';

export function useSubmissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const list = await api.listSubmissions();
      setSubmissions(list);
    } catch (err) {
      console.error('Failed to list submissions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createSubmission = useCallback(async () => {
    const sub = await api.saveSubmission({ data: createEmptySubmissionData() });
    await refresh();
    return sub;
  }, [refresh]);

  const deleteSubmission = useCallback(async (id: string) => {
    await api.deleteSubmission(id);
    await refresh();
  }, [refresh]);

  const duplicateSubmission = useCallback(async (id: string) => {
    const sub = await api.duplicateSubmission(id);
    await refresh();
    return sub;
  }, [refresh]);

  return {
    submissions,
    loading,
    refresh,
    createSubmission,
    deleteSubmission,
    duplicateSubmission,
  };
}
