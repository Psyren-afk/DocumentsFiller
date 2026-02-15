import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/ipc-client';
import type { GenerationProgress } from '../types/ipc';

export function useGeneration() {
  const [progresses, setProgresses] = useState<Record<string, GenerationProgress>>({});
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cleanup = api.onGenerationProgress((progress) => {
      setProgresses((prev) => ({
        ...prev,
        [progress.templateId]: progress,
      }));
    });
    return cleanup;
  }, []);

  const generateAll = useCallback(async (submissionId: string) => {
    setGenerating(true);
    setDone(false);
    setError(null);
    setProgresses({});
    try {
      await api.generateAll(submissionId);
      setDone(true);
    } catch (err: any) {
      setError(err.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }, []);

  const downloadZip = useCallback(async (submissionId: string) => {
    try {
      await api.downloadZip(submissionId);
    } catch (err: any) {
      setError(err.message || 'ZIP download failed');
    }
  }, []);

  const openFolder = useCallback(async (submissionId: string) => {
    try {
      await api.openOutputFolder(submissionId);
    } catch (err: any) {
      console.error('Failed to open folder:', err);
    }
  }, []);

  return {
    progresses,
    generating,
    done,
    error,
    generateAll,
    downloadZip,
    openFolder,
  };
}
