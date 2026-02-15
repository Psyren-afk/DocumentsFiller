import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../lib/ipc-client';
import type { Submission, SubmissionData, SubmissionStatus } from '../types/submission';
import { createEmptySubmissionData } from '../types/submission';

function setNestedValue(obj: any, path: string, value: any): any {
  const result = JSON.parse(JSON.stringify(obj));
  const keys = path.split('.');
  let current = result;

  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]] || typeof current[keys[i]] !== 'object') {
      current[keys[i]] = {};
    }
    current = current[keys[i]];
  }

  current[keys[keys.length - 1]] = value;
  return result;
}

export function useSubmission(id: string | undefined) {
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.getSubmission(id).then((sub) => {
      if (sub) {
        // Ensure data has the full structure even for old submissions
        const empty = createEmptySubmissionData();
        sub.data = {
          ...empty,
          ...sub.data,
          applicant: { ...empty.applicant, ...sub.data?.applicant, domicile: { ...empty.applicant.domicile, ...sub.data?.applicant?.domicile } },
          company: { ...empty.company, ...sub.data?.company, headquarters: { ...empty.company.headquarters, ...sub.data?.company?.headquarters } },
          request: { ...empty.request, ...sub.data?.request },
          caenActivities: { ...empty.caenActivities, ...sub.data?.caenActivities },
          billing: { ...empty.billing, ...sub.data?.billing },
          signatures: { ...empty.signatures, ...sub.data?.signatures },
          customFields: { ...sub.data?.customFields },
        };
      }
      setSubmission(sub);
      setLoading(false);
    }).catch((err) => {
      console.error('Failed to load submission:', err);
      setLoading(false);
    });
  }, [id]);

  const saveNow = useCallback(async (data: SubmissionData, status?: SubmissionStatus) => {
    if (!id) return;
    // Cancel any pending debounced save to avoid duplicate writes
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = undefined;
    }
    setSaving(true);
    try {
      const updated = await api.saveSubmission({
        id,
        data,
        status: status || undefined,
      });
      setSubmission(updated);
      setLastSaved(new Date());
    } catch (err) {
      console.error('Failed to save submission:', err);
    } finally {
      setSaving(false);
    }
  }, [id]);

  const updateField = useCallback((path: string, value: any) => {
    setSubmission((prev) => {
      if (!prev) return prev;
      const newData = setNestedValue(prev.data, path, value);
      const next = { ...prev, data: newData };

      // Debounced autosave
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveNow(newData);
      }, 1000);

      return next;
    });
  }, [saveNow]);

  const updateStatus = useCallback(async (status: SubmissionStatus) => {
    if (!submission) return;
    await saveNow(submission.data, status);
  }, [submission, saveNow]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return {
    submission,
    loading,
    saving,
    lastSaved,
    updateField,
    updateStatus,
    saveNow,
  };
}
