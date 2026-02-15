import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { api } from '../../lib/ipc-client';
import { FieldMappingPopup } from './FieldMappingPopup';
import type { PdfField } from '../../types/template';
import type { FieldMapping } from '../../types/mapping';

// Configure pdfjs worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).href;

interface PdfVisualMapperProps {
  templateId: string;
  pdfFields: PdfField[];
  mappings: FieldMapping[];
  onUpdateMapping: (fieldName: string, updates: Partial<FieldMapping>) => void;
  dataPaths?: { value: string; label: string; group: string }[];
}

const RENDER_SCALE = 1.2;

interface PageCanvas {
  pageIndex: number;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export function PdfVisualMapper({ templateId, pdfFields, mappings, onUpdateMapping, dataPaths }: PdfVisualMapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<PageCanvas[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStatus, setLoadingStatus] = useState('Loading PDF...');
  const [error, setError] = useState<string | null>(null);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [popupAnchor, setPopupAnchor] = useState<{ top: number; left: number } | null>(null);
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const canvasContainerRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // Build a mapping lookup
  const mappingMap = new Map(mappings.map((m) => [m.fieldName, m]));

  const loadPdf = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadingStatus('Fetching PDF file...');
    try {
      const bytes = await api.getTemplateFileBytes(templateId);
      setLoadingStatus('Parsing PDF...');
      const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(bytes),
        disableAutoFetch: true,
      }).promise;
      const rendered: PageCanvas[] = [];

      for (let i = 0; i < pdf.numPages; i++) {
        setLoadingStatus(`Rendering page ${i + 1} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i + 1); // pdfjs pages are 1-indexed
        const viewport = page.getViewport({ scale: RENDER_SCALE });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d')!;
        await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
        rendered.push({ pageIndex: i, canvas, width: viewport.width, height: viewport.height });
      }

      setPages(rendered);
    } catch (err: any) {
      setError(err.message || 'Failed to load PDF');
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    loadPdf();
  }, [loadPdf]);

  // Mount canvases into their containers
  useEffect(() => {
    for (const page of pages) {
      const container = canvasContainerRefs.current.get(page.pageIndex);
      if (container) {
        container.innerHTML = '';
        container.appendChild(page.canvas);
      }
    }
  }, [pages]);

  const handleFieldClick = (fieldName: string, e: React.MouseEvent) => {
    setSelectedField(fieldName);
    setPopupAnchor({ top: e.clientY, left: e.clientX });
  };

  const handlePopupSave = (updates: Partial<FieldMapping>) => {
    if (selectedField) {
      onUpdateMapping(selectedField, updates);
    }
  };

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
      <div className="flex items-center justify-center h-64">
        <p className="text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  // Group fields by page
  const fieldsByPage = new Map<number, PdfField[]>();
  for (const f of pdfFields) {
    const page = f.page ?? 0;
    if (!fieldsByPage.has(page)) fieldsByPage.set(page, []);
    fieldsByPage.get(page)!.push(f);
  }

  const selectedMapping = selectedField ? (mappingMap.get(selectedField) || {
    id: '',
    templateId,
    fieldName: selectedField,
    dataPath: null,
    transform: null,
    defaultValue: null,
    notes: null,
  }) : null;

  const selectedFieldInfo = selectedField ? pdfFields.find((f) => f.name === selectedField) : null;

  return (
    <div ref={containerRef} className="relative">
      <div className="space-y-4">
        {pages.map((page) => {
          const fieldsOnPage = fieldsByPage.get(page.pageIndex) || [];

          return (
            <div key={page.pageIndex} className="relative inline-block border border-gray-200 rounded-lg overflow-hidden">
              {/* Page label */}
              <div className="absolute top-2 left-2 z-10 bg-gray-800/70 text-white text-xs px-2 py-0.5 rounded">
                Page {page.pageIndex + 1}
              </div>

              {/* Canvas container */}
              <div
                ref={(el) => { if (el) canvasContainerRefs.current.set(page.pageIndex, el); }}
                style={{ width: page.width, height: page.height }}
                className="relative"
              />

              {/* Field overlays */}
              {fieldsOnPage.map((field) => {
                // Skip fields without position data
                if (!field.rect || !field.pageWidth || !field.pageHeight) return null;

                const mapping = mappingMap.get(field.name);
                const isMapped = !!(mapping?.dataPath || mapping?.transform || mapping?.defaultValue);
                const isSelected = selectedField === field.name;
                const isHovered = hoveredField === field.name;

                // Convert PDF coordinates (origin bottom-left) to screen (origin top-left)
                const scaleX = page.width / field.pageWidth;
                const scaleY = page.height / field.pageHeight;
                const screenX = field.rect.x * scaleX;
                const screenY = (field.pageHeight - field.rect.y - field.rect.height) * scaleY;
                const screenW = Math.max(field.rect.width * scaleX, 14);
                const screenH = Math.max(field.rect.height * scaleY, 14);

                return (
                  <div
                    key={field.name}
                    onClick={(e) => handleFieldClick(field.name, e)}
                    onMouseEnter={() => setHoveredField(field.name)}
                    onMouseLeave={() => setHoveredField(null)}
                    title={`${field.name}${isMapped ? ' (mapped)' : ' (unmapped)'}`}
                    className={`absolute cursor-pointer border-2 transition-all ${
                      isSelected
                        ? 'border-primary-500 bg-primary-200/40'
                        : isMapped
                        ? 'border-green-400/60 bg-green-200/20 hover:bg-green-200/40'
                        : 'border-orange-400/60 bg-orange-200/20 hover:bg-orange-200/40'
                    }`}
                    style={{
                      left: screenX,
                      top: screenY,
                      width: screenW,
                      height: screenH,
                    }}
                  >
                    {/* Tooltip on hover */}
                    {isHovered && !isSelected && (
                      <div
                        className="absolute bottom-full left-0 mb-1 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-20 pointer-events-none"
                      >
                        {field.name}
                        {isMapped && mapping?.dataPath && (
                          <span className="text-green-300 ml-1">→ {mapping.dataPath}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Mapping popup */}
      {selectedField && selectedMapping && popupAnchor && (
        <FieldMappingPopup
          mapping={selectedMapping as FieldMapping}
          fieldType={selectedFieldInfo?.type || 'unknown'}
          anchorRect={popupAnchor}
          dataPaths={dataPaths}
          onSave={handlePopupSave}
          onClose={() => { setSelectedField(null); setPopupAnchor(null); }}
        />
      )}
    </div>
  );
}
