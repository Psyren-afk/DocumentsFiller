import React, { useEffect, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { api } from '../../lib/ipc-client';
import { FieldMappingPopup } from './FieldMappingPopup';
import { DATA_PATHS } from '../../lib/constants';
import type { FieldMapping } from '../../types/mapping';
import type { DocxBlank } from '../../types/ipc';

interface DocxVisualMapperProps {
  templateId: string;
  mappings: FieldMapping[];
  onUpdateMapping: (fieldName: string, updates: Partial<FieldMapping>) => void;
  onBlanksApplied: (fields: { name: string; type: string }[]) => void;
  onDirty: () => void;
  dataPaths?: { value: string; label: string; group: string }[];
}

// Map of blank IDs to the data path the user assigned (before saving)
interface PendingBlankMapping {
  blankId: string;
  placeholder: string; // e.g. "applicant_lastName"
  dataPath: string;    // e.g. "applicant.lastName"
}

export interface DocxVisualMapperHandle {
  applyPendingBlanks: () => Promise<void>;
}

export const DocxVisualMapper = forwardRef<DocxVisualMapperHandle, DocxVisualMapperProps>(function DocxVisualMapper({ templateId, mappings, onUpdateMapping, onBlanksApplied, onDirty, dataPaths }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState('');
  const [blanks, setBlanks] = useState<DocxBlank[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStatus, setLoadingStatus] = useState('Loading document...');
  const [error, setError] = useState<string | null>(null);

  const [selectedBlankId, setSelectedBlankId] = useState<string | null>(null);
  const [selectedPlaceholder, setSelectedPlaceholder] = useState<string | null>(null);
  const [popupAnchor, setPopupAnchor] = useState<{ top: number; left: number } | null>(null);

  // Pending blank → placeholder mappings (before they're applied to the DOCX file)
  const [pendingBlanks, setPendingBlanks] = useState<PendingBlankMapping[]>([]);

  const mappingMap = new Map(mappings.map((m) => [m.fieldName, m]));

  // ── Load preview ─────────────────────────────────────

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadingStatus('Converting document...');
    try {
      const result = await api.getDocxPreview(templateId);
      setHtml(result.html);
      setBlanks(result.blanks);
    } catch (err: any) {
      // Strip Electron IPC prefix from error messages
      const msg = (err.message || 'Failed to load DOCX preview')
        .replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    loadPreview();
    setPendingBlanks([]);
  }, [loadPreview]);

  // ── Process HTML to highlight blanks and placeholders ─

  function processHtml(rawHtml: string): string {
    let blankIndex = 0;
    // Wrap dot/underscore sequences as clickable blanks
    let processed = rawHtml.replace(
      /([.]{3,}|[_]{3,}|[…]{2,}|_(?:[\s\u00a0]_){2,})/g,
      (match) => {
        const id = `blank_${blankIndex}`;
        const pending = pendingBlanks.find((p) => p.blankId === id);
        blankIndex++;
        if (pending) {
          // This blank has a pending mapping — show it as mapped (yellow)
          return `<span class="docx-blank-pending" data-blank-id="${id}" title="Will become {{${pending.placeholder}}}">{{${pending.placeholder}}}</span>`;
        }
        return `<span class="docx-blank" data-blank-id="${id}">${match}</span>`;
      }
    );

    // Wrap existing {{placeholder}} tags as mapped fields
    processed = processed.replace(
      /\{\{([^}]+)\}\}/g,
      (match, name) => {
        const isMapped = mappingMap.has(name);
        return `<span class="docx-placeholder${isMapped ? ' mapped' : ''}" data-placeholder="${name}">${match}</span>`;
      }
    );

    return processed;
  }

  // ── Click handling via event delegation ───────────────

  const handleContainerClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;

    // Check if clicked a blank
    const blankEl = target.closest('[data-blank-id]') as HTMLElement;
    if (blankEl) {
      const blankId = blankEl.dataset.blankId!;
      setSelectedBlankId(blankId);
      setSelectedPlaceholder(null);
      setPopupAnchor({ top: e.clientY, left: e.clientX });
      return;
    }

    // Check if clicked a placeholder
    const placeholderEl = target.closest('[data-placeholder]') as HTMLElement;
    if (placeholderEl) {
      const placeholder = placeholderEl.dataset.placeholder!;
      setSelectedPlaceholder(placeholder);
      setSelectedBlankId(null);
      setPopupAnchor({ top: e.clientY, left: e.clientX });
      return;
    }
  };

  // ── Popup save handlers ──────────────────────────────

  const handleBlankMappingSave = (updates: Partial<FieldMapping>) => {
    if (!selectedBlankId || !updates.dataPath) return;

    // Derive placeholder name from data path
    const placeholder = updates.dataPath.replace(/\./g, '_');

    // Store as pending (will be applied when Save Mappings is clicked)
    setPendingBlanks((prev) => {
      const filtered = prev.filter((p) => p.blankId !== selectedBlankId);
      return [...filtered, { blankId: selectedBlankId, placeholder, dataPath: updates.dataPath! }];
    });

    // Also create a mapping entry for this placeholder
    onUpdateMapping(placeholder, updates);
    onDirty();
  };

  const handlePlaceholderMappingSave = (updates: Partial<FieldMapping>) => {
    if (!selectedPlaceholder) return;
    onUpdateMapping(selectedPlaceholder, updates);
  };

  const handlePopupClose = () => {
    setSelectedBlankId(null);
    setSelectedPlaceholder(null);
    setPopupAnchor(null);
  };

  // ── Apply pending blanks (called by parent before saving mappings) ──

  const applyPendingBlanks = useCallback(async () => {
    if (pendingBlanks.length === 0) return;

    const replacements = pendingBlanks.map((p) => ({
      blankId: p.blankId,
      placeholder: p.placeholder,
    }));

    try {
      const result = await api.applyDocxBlanks(templateId, replacements);
      setHtml(result.html);
      setBlanks(result.blanks);
      onBlanksApplied(result.fields);
      setPendingBlanks([]);
    } catch (err: any) {
      console.error('Failed to apply DOCX blanks:', err);
    }
  }, [pendingBlanks, templateId, onBlanksApplied]);

  // Expose applyPendingBlanks to parent via ref
  useImperativeHandle(ref, () => ({ applyPendingBlanks }), [applyPendingBlanks]);

  // ── Build mapping for popup ──────────────────────────

  const getPopupMapping = (): FieldMapping | null => {
    if (selectedPlaceholder) {
      return mappingMap.get(selectedPlaceholder) || {
        id: '',
        templateId,
        fieldName: selectedPlaceholder,
        dataPath: null,
        transform: null,
        defaultValue: null,
        notes: null,
      };
    }
    if (selectedBlankId) {
      // Check if this blank has a pending mapping
      const pending = pendingBlanks.find((p) => p.blankId === selectedBlankId);
      if (pending) {
        return mappingMap.get(pending.placeholder) || {
          id: '',
          templateId,
          fieldName: pending.placeholder,
          dataPath: pending.dataPath,
          transform: null,
          defaultValue: null,
          notes: null,
        };
      }
      // Fresh blank — find context from blanks array
      const blank = blanks.find((b) => b.id === selectedBlankId);
      // Try to auto-suggest a data path from context
      return {
        id: '',
        templateId,
        fieldName: selectedBlankId,
        dataPath: null,
        transform: null,
        defaultValue: null,
        notes: blank ? `Context: "${blank.context}"` : null,
      };
    }
    return null;
  };

  // ── Render ───────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-2">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
        <p className="text-gray-400 text-sm">{loadingStatus}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-red-500 text-sm">{error}</p>
        <p className="text-gray-400 text-xs">You can delete this template using the button above.</p>
      </div>
    );
  }

  const processedHtml = processHtml(html);
  const popupMapping = (selectedBlankId || selectedPlaceholder) ? getPopupMapping() : null;
  const fieldType = selectedBlankId ? 'blank' : 'placeholder';

  const unmappedBlanks = blanks.length - pendingBlanks.length;
  const mappedPlaceholders = mappings.filter((m) => m.dataPath || m.transform || m.defaultValue).length;

  return (
    <div ref={containerRef} className="relative">
      {/* Stats bar */}
      <div className="flex items-center gap-4 mb-3 text-xs text-gray-500">
        {blanks.length > 0 && (
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded border-2 border-orange-400 bg-orange-100 inline-block" />
            {unmappedBlanks} unmapped blank{unmappedBlanks !== 1 ? 's' : ''}
          </span>
        )}
        {pendingBlanks.length > 0 && (
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded border-2 border-yellow-400 bg-yellow-100 inline-block" />
            {pendingBlanks.length} pending (save to apply)
          </span>
        )}
        {mappedPlaceholders > 0 && (
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded border-2 border-green-400 bg-green-100 inline-block" />
            {mappedPlaceholders} mapped placeholder{mappedPlaceholders !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Document preview */}
      <div
        onClick={handleContainerClick}
        className="docx-preview-container bg-white border border-gray-200 rounded-lg p-8 max-h-[70vh] overflow-auto cursor-default"
        dangerouslySetInnerHTML={{ __html: processedHtml }}
      />

      {/* Inline styles for the preview */}
      <style>{`
        .docx-preview-container {
          font-family: 'Times New Roman', serif;
          font-size: 12pt;
          line-height: 1.5;
          color: #1a1a1a;
        }
        .docx-preview-container p {
          margin: 0.3em 0;
        }
        .docx-preview-container table {
          border-collapse: collapse;
          width: 100%;
          margin: 0.5em 0;
        }
        .docx-preview-container td, .docx-preview-container th {
          border: 1px solid #ccc;
          padding: 4px 8px;
          font-size: 11pt;
        }

        /* Unmapped blank (dots/underscores) */
        .docx-blank {
          background: rgba(251, 146, 60, 0.2);
          border: 2px solid rgba(251, 146, 60, 0.6);
          border-radius: 3px;
          padding: 1px 2px;
          cursor: pointer;
          transition: all 0.15s;
        }
        .docx-blank:hover {
          background: rgba(251, 146, 60, 0.4);
          border-color: rgba(251, 146, 60, 0.9);
        }

        /* Pending blank (mapped but not yet saved to DOCX) */
        .docx-blank-pending {
          background: rgba(250, 204, 21, 0.2);
          border: 2px solid rgba(250, 204, 21, 0.6);
          border-radius: 3px;
          padding: 1px 4px;
          cursor: pointer;
          font-family: monospace;
          font-size: 10pt;
          transition: all 0.15s;
        }
        .docx-blank-pending:hover {
          background: rgba(250, 204, 21, 0.4);
        }

        /* Existing {{placeholder}} */
        .docx-placeholder {
          background: rgba(209, 213, 219, 0.3);
          border: 2px solid rgba(209, 213, 219, 0.6);
          border-radius: 3px;
          padding: 1px 2px;
          cursor: pointer;
          font-family: monospace;
          font-size: 10pt;
          transition: all 0.15s;
        }
        .docx-placeholder:hover {
          background: rgba(209, 213, 219, 0.5);
        }
        .docx-placeholder.mapped {
          background: rgba(74, 222, 128, 0.2);
          border-color: rgba(74, 222, 128, 0.6);
        }
        .docx-placeholder.mapped:hover {
          background: rgba(74, 222, 128, 0.4);
        }
      `}</style>

      {/* Mapping popup */}
      {popupMapping && popupAnchor && (
        <FieldMappingPopup
          mapping={popupMapping as FieldMapping}
          fieldType={fieldType}
          anchorRect={popupAnchor}
          dataPaths={dataPaths}
          onSave={selectedBlankId ? handleBlankMappingSave : handlePlaceholderMappingSave}
          onClose={handlePopupClose}
        />
      )}
    </div>
  );
});
