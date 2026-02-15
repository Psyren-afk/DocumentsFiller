import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/ipc-client';
import type { FieldMapping } from '../types/mapping';

export function useMappings(templateId: string | null) {
  const [mappings, setMappings] = useState<FieldMapping[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!templateId) return;
    setLoading(true);
    try {
      const list = await api.getMappings(templateId);
      setMappings(list);
    } catch (err) {
      console.error('Failed to get mappings:', err);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveMappings = useCallback(async (newMappings: FieldMapping[]) => {
    if (!templateId) return;
    try {
      await api.saveMappings(templateId, newMappings);
      setMappings(newMappings);
    } catch (err) {
      console.error('Failed to save mappings:', err);
    }
  }, [templateId]);

  const exportMappings = useCallback(async () => {
    if (!templateId) return;
    await api.exportMappings(templateId);
  }, [templateId]);

  const importMappings = useCallback(async () => {
    if (!templateId) return;
    const result = await api.importMappings(templateId);
    if (result) setMappings(result);
  }, [templateId]);

  return {
    mappings,
    loading,
    refresh,
    saveMappings,
    exportMappings,
    importMappings,
  };
}
