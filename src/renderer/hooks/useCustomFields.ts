import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/ipc-client';
import type { CustomFieldDefinition } from '../types/ipc';

function slugify(label: string): string {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function useCustomFields() {
  const [fields, setFields] = useState<CustomFieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const list = await api.listCustomFields();
      setFields(list);
    } catch (err) {
      console.error('Failed to list custom fields:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addField = useCallback(async (label: string) => {
    const key = slugify(label);
    if (!key || fields.some((f) => f.key === key)) return;
    const updated = [...fields, { key, label }];
    try {
      const result = await api.saveCustomFields(updated);
      setFields(result);
    } catch (err) {
      console.error('Failed to save custom field:', err);
      throw err;
    }
  }, [fields]);

  const removeField = useCallback(async (key: string) => {
    const updated = fields.filter((f) => f.key !== key);
    try {
      const result = await api.saveCustomFields(updated);
      setFields(result);
    } catch (err) {
      console.error('Failed to remove custom field:', err);
      throw err;
    }
  }, [fields]);

  return { fields, loading, addField, removeField, refresh };
}
