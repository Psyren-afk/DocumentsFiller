import React from 'react';
import { CaenAutocomplete } from './CaenAutocomplete';

interface CaenItem {
  code: string;
  name: string;
}

interface CaenActivityTableProps {
  label: string;
  items: CaenItem[];
  onChange: (items: CaenItem[]) => void;
}

export function CaenActivityTable({ label, items, onChange }: CaenActivityTableProps) {
  const handleAdd = () => {
    onChange([...items, { code: '', name: '' }]);
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const handleUpdate = (index: number, code: string, name: string) => {
    const newItems = [...items];
    newItems[index] = { code, name };
    onChange(newItems);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        <button
          onClick={handleAdd}
          className="px-3 py-1 text-xs font-medium text-primary-700 bg-primary-50 rounded-md hover:bg-primary-100 transition-colors"
        >
          + Add
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-gray-400 italic">No activities added yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item, index) => (
            <div key={index} className="flex items-start gap-2">
              <div className="flex-1">
                <CaenAutocomplete
                  label=""
                  code={item.code}
                  name={item.name}
                  onSelect={(code, name) => handleUpdate(index, code, name)}
                />
              </div>
              <button
                onClick={() => handleRemove(index)}
                className="mt-1 px-2 py-2 text-xs text-red-500 hover:bg-red-50 rounded-md transition-colors"
                title="Remove"
              >
                X
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
