import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTemplates } from '../hooks/useTemplates';
import { useMappings } from '../hooks/useMappings';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { PdfVisualMapper } from '../components/admin/PdfVisualMapper';
import { DocxVisualMapper } from '../components/admin/DocxVisualMapper';
import type { DocxVisualMapperHandle } from '../components/admin/DocxVisualMapper';
import { DATA_PATHS, buildDataPaths } from '../lib/constants';
import { TRANSFORM_OPTIONS } from '../types/mapping';
import { useCustomFields } from '../hooks/useCustomFields';
import { api } from '../lib/ipc-client';
import type { Template, PdfField } from '../types/template';
import type { FieldMapping } from '../types/mapping';

type ViewMode = 'visual' | 'table';

export function AdminTemplatesPage() {
  const { templates, loading, importTemplate, deleteTemplate, toggleTemplate } = useTemplates();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [pdfFields, setPdfFields] = useState<PdfField[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const selected = templates.find((t) => t.id === selectedId) || null;
  const { mappings, saveMappings, exportMappings, importMappings } = useMappings(selectedId);
  const [editMappings, setEditMappings] = useState<FieldMapping[]>([]);
  const [dirty, setDirty] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('visual');
  const [docxResetKey, setDocxResetKey] = useState(0);
  const docxMapperRef = useRef<DocxVisualMapperHandle>(null);
  const { fields: customFieldDefs } = useCustomFields();
  const allDataPaths = useMemo(() => buildDataPaths(customFieldDefs), [customFieldDefs]);

  // Load PDF fields when template selected; auto-re-extract if position data is missing
  useEffect(() => {
    if (selected?.type === 'pdf' && selected.fieldsJson) {
      try {
        const parsed: PdfField[] = JSON.parse(selected.fieldsJson);
        const needsReExtract = parsed.length > 0 && parsed.some((f) => !f.rect || !f.pageWidth || !f.pageHeight);
        if (needsReExtract) {
          // Old data lacks position info — re-extract
          api.extractFields(selected.id).then((fields) => {
            setPdfFields(fields);
          }).catch(() => {
            setPdfFields(parsed); // fallback to old data
          });
        } else {
          setPdfFields(parsed);
        }
      } catch {
        setPdfFields([]);
      }
    } else {
      setPdfFields([]);
    }
  }, [selected]);

  // Sync editMappings when mappings load
  useEffect(() => {
    if (selected?.type === 'pdf' && pdfFields.length > 0) {
      const mappingMap = new Map(mappings.map((m) => [m.fieldName, m]));
      const merged = pdfFields.map((f) => {
        const existing = mappingMap.get(f.name);
        return existing || {
          id: '',
          templateId: selectedId || '',
          fieldName: f.name,
          dataPath: null,
          transform: null,
          defaultValue: null,
          notes: null,
        };
      });
      setEditMappings(merged);
    } else {
      setEditMappings(mappings);
    }
    setDirty(false);
  }, [mappings, pdfFields, selected, selectedId]);

  const handleReExtract = async () => {
    if (!selectedId) return;
    try {
      const fields = await api.extractFields(selectedId);
      setPdfFields(fields);
    } catch (err) {
      console.error('Failed to re-extract fields:', err);
    }
  };

  const updateMapping = (index: number, field: keyof FieldMapping, value: any) => {
    setEditMappings((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value || null };
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    // For DOCX: apply pending blank replacements first
    if (selected?.type === 'docx' && docxMapperRef.current) {
      await docxMapperRef.current.applyPendingBlanks();
    }

    const toSave = editMappings.filter(
      (m) => m.dataPath || m.transform || m.defaultValue
    );
    await saveMappings(toSave);
    setDirty(false);
  };

  const handleVisualUpdate = (fieldName: string, updates: Partial<FieldMapping>) => {
    setEditMappings((prev) => {
      const idx = prev.findIndex((m) => m.fieldName === fieldName);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...updates };
        return next;
      }
      // Field doesn't exist yet in mappings, add it
      return [...prev, {
        id: '',
        templateId: selectedId || '',
        fieldName,
        dataPath: null,
        transform: null,
        defaultValue: null,
        notes: null,
        ...updates,
      } as FieldMapping];
    });
    setDirty(true);
  };

  // Ctrl+S: save mappings
  useKeyboardShortcuts(useMemo(() => [
    { key: 's', ctrl: true, handler: () => { if (dirty) handleSave(); } },
  ], [dirty, handleSave]));

  const filteredMappings = searchQuery
    ? editMappings.filter((m) =>
        m.fieldName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.dataPath && m.dataPath.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.notes && m.notes.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : editMappings;

  return (
    <div className="flex h-full">
      {/* Left: Template List */}
      <div className="w-72 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-800 mb-3">Templates</h2>
          <button
            onClick={importTemplate}
            className="w-full px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
          >
            + Import Template
          </button>
        </div>
        <div className="flex-1 overflow-auto p-2">
          {loading ? (
            <p className="text-sm text-gray-400 p-2">Loading...</p>
          ) : templates.length === 0 ? (
            <p className="text-sm text-gray-400 p-2">No templates imported yet.</p>
          ) : (
            <div className="space-y-1">
              {templates.map((t: Template) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    selectedId === t.id
                      ? 'bg-primary-50 text-primary-700 border border-primary-200'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{t.type === 'pdf' ? '📄' : '📝'}</span>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{t.name}</p>
                      <p className="text-xs text-gray-400">
                        {t.type.toUpperCase()}
                        {!t.enabled && ' (disabled)'}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Mapping Editor */}
      <div className="flex-1 overflow-auto">
        {!selected ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-400">Select a template to view its fields and mappings</p>
          </div>
        ) : (
          <div className="p-6">
            {/* Template Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-800">{selected.name}</h3>
                <p className="text-sm text-gray-500">
                  {selected.type.toUpperCase()} &middot; {selected.filename}
                  {selected.type === 'pdf' && ` \u00b7 ${pdfFields.length} fields`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!selected.enabled}
                    onChange={(e) => toggleTemplate(selected.id, e.target.checked)}
                    className="rounded border-gray-300 text-primary-600"
                  />
                  Enabled
                </label>
                <button
                  onClick={() => setDeleteId(selected.id)}
                  className="px-3 py-1.5 text-xs text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>

            {selected.type === 'pdf' ? (
              <>
                {/* Toolbar */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {/* View toggle */}
                    <div className="flex bg-gray-100 rounded-lg p-0.5">
                      <button
                        onClick={() => setViewMode('visual')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          viewMode === 'visual'
                            ? 'bg-white text-gray-800 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        Visual
                      </button>
                      <button
                        onClick={() => setViewMode('table')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          viewMode === 'table'
                            ? 'bg-white text-gray-800 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        Table
                      </button>
                    </div>
                    {viewMode === 'table' && (
                      <input
                        type="text"
                        placeholder="Search fields..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="px-3 py-2 text-sm border border-gray-300 rounded-lg w-56 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleReExtract}
                      className="px-3 py-1.5 text-xs text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      Re-extract Fields
                    </button>
                    <button
                      onClick={() => setResetId(selectedId)}
                      className="px-3 py-1.5 text-xs text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors"
                    >
                      Reset Mappings
                    </button>
                    <button
                      onClick={exportMappings}
                      className="px-3 py-1.5 text-xs text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      Export JSON
                    </button>
                    <button
                      onClick={importMappings}
                      className="px-3 py-1.5 text-xs text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      Import JSON
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={!dirty}
                      className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        dirty
                          ? 'bg-primary-600 text-white hover:bg-primary-700'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      Save Mappings
                    </button>
                  </div>
                </div>

                {viewMode === 'visual' ? (
                  /* Visual PDF Mapper */
                  <PdfVisualMapper
                    templateId={selectedId!}
                    pdfFields={pdfFields}
                    mappings={editMappings}
                    dataPaths={allDataPaths}
                    onUpdateMapping={handleVisualUpdate}
                  />
                ) : (
                  /* Mapping Table */
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-44">PDF Field</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-12">Type</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Data Path</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-40">Transform</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-32">Default</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-32">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredMappings.map((m) => {
                          const realIdx = editMappings.indexOf(m);
                          const fieldInfo = pdfFields.find((f) => f.name === m.fieldName);
                          return (
                            <tr key={m.fieldName} className="hover:bg-gray-50">
                              <td className="px-3 py-1.5 font-mono text-xs text-gray-800 truncate" title={m.fieldName}>
                                {m.fieldName}
                              </td>
                              <td className="px-3 py-1.5 text-xs text-gray-400">
                                {fieldInfo?.type || '?'}
                              </td>
                              <td className="px-3 py-1.5">
                                <select
                                  value={m.dataPath || ''}
                                  onChange={(e) => updateMapping(realIdx, 'dataPath', e.target.value)}
                                  className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:border-primary-400"
                                >
                                  <option value="">-- unmapped --</option>
                                  {allDataPaths.map((dp) => (
                                    <option key={dp.value} value={dp.value}>
                                      {dp.group}: {dp.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-3 py-1.5">
                                <select
                                  value={m.transform || ''}
                                  onChange={(e) => updateMapping(realIdx, 'transform', e.target.value)}
                                  className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:border-primary-400"
                                >
                                  <option value="">None</option>
                                  {TRANSFORM_OPTIONS.map((t) => (
                                    <option key={t.value} value={t.value}>
                                      {t.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-3 py-1.5">
                                <input
                                  type="text"
                                  value={m.defaultValue || ''}
                                  onChange={(e) => updateMapping(realIdx, 'defaultValue', e.target.value)}
                                  className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:border-primary-400"
                                  placeholder="Default..."
                                />
                              </td>
                              <td className="px-3 py-1.5">
                                <input
                                  type="text"
                                  value={m.notes || ''}
                                  onChange={(e) => updateMapping(realIdx, 'notes', e.target.value)}
                                  className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:border-primary-400"
                                  placeholder="Note..."
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              /* DOCX Visual Mapper */
              <>
                {/* Toolbar */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">
                      Click on dotted-line blanks to map them to data fields
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setResetId(selectedId)}
                      className="px-3 py-1.5 text-xs text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors"
                    >
                      Reset Mappings
                    </button>
                    <button
                      onClick={exportMappings}
                      className="px-3 py-1.5 text-xs text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      Export JSON
                    </button>
                    <button
                      onClick={importMappings}
                      className="px-3 py-1.5 text-xs text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      Import JSON
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={!dirty}
                      className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        dirty
                          ? 'bg-primary-600 text-white hover:bg-primary-700'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      Save Mappings
                    </button>
                  </div>
                </div>

                <DocxVisualMapper
                  ref={docxMapperRef}
                  key={docxResetKey}
                  templateId={selectedId!}
                  mappings={editMappings}
                  onUpdateMapping={handleVisualUpdate}
                  dataPaths={allDataPaths}
                  onBlanksApplied={(fields) => {
                    // Update fields from re-extracted placeholders
                    setPdfFields(fields.map((f: any) => ({ name: f.name, type: f.type })));
                  }}
                  onDirty={() => setDirty(true)}
                />

                {/* Collapsible placeholder reference */}
                <details className="mt-6">
                  <summary className="text-sm font-medium text-gray-600 cursor-pointer hover:text-gray-800">
                    Available Placeholders Reference (for manual editing in Word)
                  </summary>
                  <div className="mt-3 bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Placeholder</th>
                          <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Description</th>
                          <th className="text-left px-4 py-2 text-xs font-medium text-gray-500 w-16">Copy</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {allDataPaths.map((dp) => {
                          const placeholder = `{{${dp.value.replace(/\./g, '_')}}}`;
                          return (
                            <tr key={dp.value} className="hover:bg-gray-50">
                              <td className="px-4 py-2 font-mono text-xs text-primary-700">
                                {placeholder}
                              </td>
                              <td className="px-4 py-2 text-xs text-gray-600">
                                {dp.group}: {dp.label}
                              </td>
                              <td className="px-4 py-2">
                                <button
                                  onClick={() => navigator.clipboard.writeText(placeholder)}
                                  className="px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors"
                                >
                                  Copy
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Template"
        message="Are you sure you want to delete this template and all its field mappings?"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteId) {
            if (selectedId === deleteId) setSelectedId(null);
            setDeleteId(null);
            await deleteTemplate(deleteId);
          }
        }}
        onCancel={() => setDeleteId(null)}
        destructive
      />

      <ConfirmDialog
        open={resetId !== null}
        title="Reset Mappings"
        message="This will clear all field mappings for this template. This cannot be undone."
        confirmLabel="Reset"
        onConfirm={async () => {
          if (resetId) {
            // For DOCX: revert {{placeholder}} tags back to dots in the file
            const resetTemplate = templates.find((t) => t.id === resetId);
            if (resetTemplate?.type === 'docx') {
              try {
                await api.revertDocxPlaceholders(resetId);
              } catch (err) {
                console.error('Failed to revert DOCX placeholders:', err);
              }
            }
            await saveMappings([]);
            setEditMappings([]);
            setDirty(false);
            // Force DocxVisualMapper to remount and re-fetch the updated preview
            if (resetTemplate?.type === 'docx') {
              setDocxResetKey((k) => k + 1);
            }
            setResetId(null);
          }
        }}
        onCancel={() => setResetId(null)}
        destructive
      />
    </div>
  );
}
