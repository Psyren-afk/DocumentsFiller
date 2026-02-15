import React from 'react';
import { FormField, SelectField } from './FormField';
import type { Address } from '../../types/submission';

const COUNTIES = [
  'Alba', 'Arad', 'Argeș', 'Bacău', 'Bihor', 'Bistrița-Năsăud', 'Botoșani',
  'Brașov', 'Brăila', 'București Sector 1', 'București Sector 2', 'București Sector 3',
  'București Sector 4', 'București Sector 5', 'București Sector 6',
  'Buzău', 'Caraș-Severin', 'Călărași', 'Cluj', 'Constanța', 'Covasna',
  'Dâmbovița', 'Dolj', 'Galați', 'Giurgiu', 'Gorj', 'Harghita', 'Hunedoara',
  'Ialomița', 'Iași', 'Ilfov', 'Maramureș', 'Mehedinți', 'Mureș', 'Neamț',
  'Olt', 'Prahova', 'Satu Mare', 'Sălaj', 'Sibiu', 'Suceava', 'Teleorman',
  'Timiș', 'Tulcea', 'Vaslui', 'Vâlcea', 'Vrancea',
];

interface AddressFieldGroupProps {
  label: string;
  address: Address;
  onChange: (field: string, value: string) => void;
}

export function AddressFieldGroup({ label, address, onChange }: AddressFieldGroupProps) {
  return (
    <fieldset className="border border-gray-200 rounded-lg p-4">
      <legend className="text-sm font-medium text-gray-600 px-2">{label}</legend>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          label="Country"
          value={address.country}
          onChange={(v) => onChange('country', v)}
          placeholder="România"
        />
        <SelectField
          label="County / Sector"
          value={address.county}
          onChange={(v) => onChange('county', v)}
          options={COUNTIES.map((c) => ({ value: c, label: c }))}
        />
        <FormField
          label="City"
          value={address.city}
          onChange={(v) => onChange('city', v)}
          placeholder="e.g. București"
        />
        <FormField
          label="Street"
          value={address.street}
          onChange={(v) => onChange('street', v)}
        />
        <FormField
          label="Number"
          value={address.number}
          onChange={(v) => onChange('number', v)}
          className="col-span-1"
        />
        <FormField
          label="Block"
          value={address.block}
          onChange={(v) => onChange('block', v)}
        />
        <FormField
          label="Staircase"
          value={address.stair}
          onChange={(v) => onChange('stair', v)}
        />
        <FormField
          label="Floor"
          value={address.floor}
          onChange={(v) => onChange('floor', v)}
        />
        <FormField
          label="Apartment"
          value={address.apartment}
          onChange={(v) => onChange('apartment', v)}
        />
        <FormField
          label="Postal Code"
          value={address.postalCode}
          onChange={(v) => onChange('postalCode', v)}
        />
      </div>
    </fieldset>
  );
}
