import React, { useState, useEffect, useRef } from 'react';
import { DATA_PATHS } from '../../lib/constants';
import { TRANSFORM_OPTIONS } from '../../types/mapping';
import type { FieldMapping, TransformType } from '../../types/mapping';

interface FieldMappingPopupProps {
  mapping: FieldMapping;
  fieldType: string;
  anchorRect: { top: number; left: number };
  dataPaths?: { value: string; label: string; group: string }[];
  onSave: (updated: Partial<FieldMapping>) => void;
  onClose: () => void;
}

export function FieldMappingPopup({ mapping, fieldType, anchorRect, dataPaths, onSave, onClose }: FieldMappingPopupProps) {
  const [dataPath, setDataPath] = useState(mapping.dataPath || '');
  const [transform, setTransform] = useState(mapping.transform || '');
  const [defaultValue, setDefaultValue] = useState(mapping.defaultValue || '');
  const [notes, setNotes] = useState(mapping.notes || '');
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const handleSave = () => {
    onSave({
      dataPath: dataPath || null,
      transform: (transform || null) as TransformType | null,
      defaultValue: defaultValue || null,
      notes: notes || null,
    });
    onClose();
  };

  // Position the popup: try to keep it within the viewport
  const style: React.CSSProperties = {
    position: 'fixed',
    top: Math.min(anchorRect.top, window.innerHeight - 380),
    left: Math.min(anchorRect.left + 10, window.innerWidth - 340),
    zIndex: 1000,
  };

  return (
    <div ref={popupRef} style={style} className="w-80 bg-white rounded-xl border border-gray-200 shadow-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-sm font-bold text-gray-800 truncate" title={mapping.fieldName}>
            {mapping.fieldName}
          </h4>
          <span className="text-xs text-gray-400">{fieldType}</span>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">&times;</button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Data Path</label>
          <select
            value={dataPath}
            onChange={(e) => setDataPath(e.target.value)}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-primary-400"
          >
            <option value="">-- unmapped --</option>
            {(dataPaths || DATA_PATHS).map((dp) => (
              <option key={dp.value} value={dp.value}>
                {dp.group}: {dp.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Transform</label>
          <select
            value={transform}
            onChange={(e) => setTransform(e.target.value)}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-primary-400"
          >
            <option value="">None</option>
            {TRANSFORM_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Default Value</label>
          <input
            type="text"
            value={defaultValue}
            onChange={(e) => setDefaultValue(e.target.value)}
            placeholder="Fallback value..."
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-primary-400"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note..."
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-primary-400"
          />
        </div>

        <button
          onClick={handleSave}
          className="w-full px-3 py-2 text-xs font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
