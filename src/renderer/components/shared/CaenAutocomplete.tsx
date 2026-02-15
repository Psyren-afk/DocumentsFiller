import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../lib/ipc-client';

interface CaenAutocompleteProps {
  label: string;
  code: string;
  name: string;
  onSelect: (code: string, name: string) => void;
  required?: boolean;
}

export function CaenAutocomplete({ label, code, name, onSelect, required }: CaenAutocompleteProps) {
  const [query, setQuery] = useState(code ? `${code} - ${name}` : '');
  const [results, setResults] = useState<{ code: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const requestIdRef = useRef(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(code ? `${code} - ${name}` : '');
  }, [code, name]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    setOpen(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const thisRequest = ++requestIdRef.current;
      setLoading(true);
      try {
        const r = await api.searchCaen(value);
        // Only apply results if this is still the latest request
        if (thisRequest === requestIdRef.current) {
          setResults(r);
        }
      } catch {
        if (thisRequest === requestIdRef.current) {
          setResults([]);
        }
      }
      if (thisRequest === requestIdRef.current) {
        setLoading(false);
      }
    }, 200);
  };

  const handleSelect = (item: { code: string; name: string }) => {
    onSelect(item.code, item.name);
    setQuery(`${item.code} - ${item.name}`);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => { if (query) handleChange(query); }}
        placeholder="Search by code or name..."
        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
      />
      {open && (results.length > 0 || loading) && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {loading && <div className="px-3 py-2 text-sm text-gray-400">Searching...</div>}
          {results.map((item) => (
            <button
              key={item.code}
              onClick={() => handleSelect(item)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-primary-50 transition-colors"
            >
              <span className="font-mono font-medium text-primary-700">{item.code}</span>
              <span className="text-gray-400 mx-1.5">-</span>
              <span className="text-gray-700">{item.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
