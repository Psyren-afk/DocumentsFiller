import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/ipc-client';
import type { Template } from '../types/template';

export function useTemplates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const list = await api.listTemplates();
      setTemplates(list);
    } catch (err) {
      console.error('Failed to list templates:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const importTemplate = useCallback(async () => {
    const result = await api.importTemplate();
    if (result) await refresh();
    return result;
  }, [refresh]);

  const deleteTemplate = useCallback(async (id: string) => {
    await api.deleteTemplate(id);
    await refresh();
  }, [refresh]);

  const toggleTemplate = useCallback(async (id: string, enabled: boolean) => {
    await api.toggleTemplate(id, enabled);
    await refresh();
  }, [refresh]);

  return {
    templates,
    loading,
    refresh,
    importTemplate,
    deleteTemplate,
    toggleTemplate,
  };
}
