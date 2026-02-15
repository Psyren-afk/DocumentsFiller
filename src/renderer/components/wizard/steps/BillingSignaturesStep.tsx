import React from 'react';
import { FormField } from '../../shared/FormField';
import type { SubmissionData } from '../../../types/submission';

interface Props {
  data: SubmissionData;
  onChange: (path: string, value: any) => void;
}

export function BillingSignaturesStep({ data, onChange }: Props) {
  const b = data.billing;
  const s = data.signatures;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Billing Information (optional)</h3>
        <p className="text-sm text-gray-500 mb-3">
          For invoice issuance. Leave blank to use the applicant's details.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Name / Company"
            value={b.name}
            onChange={(v) => onChange('billing.name', v)}
            className="col-span-2"
          />
          <FormField
            label="CUI / CNP"
            value={b.cui}
            onChange={(v) => onChange('billing.cui', v)}
          />
          <FormField
            label="Email"
            value={b.email}
            onChange={(v) => onChange('billing.email', v)}
            type="email"
          />
          <FormField
            label="Bank"
            value={b.bank}
            onChange={(v) => onChange('billing.bank', v)}
          />
          <FormField
            label="IBAN"
            value={b.iban}
            onChange={(v) => onChange('billing.iban', v)}
            placeholder="RO..."
          />
          <FormField
            label="Address"
            value={b.address}
            onChange={(v) => onChange('billing.address', v)}
            className="col-span-2"
          />
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Signature Details</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Date"
            value={s.date}
            onChange={(v) => onChange('signatures.date', v)}
            type="date"
          />
          <FormField
            label="Location"
            value={s.location}
            onChange={(v) => onChange('signatures.location', v)}
            placeholder="e.g. București"
          />
          <FormField
            label="Signer Name"
            value={s.signerName}
            onChange={(v) => onChange('signatures.signerName', v)}
            className="col-span-2"
          />
        </div>
      </div>
    </div>
  );
}
