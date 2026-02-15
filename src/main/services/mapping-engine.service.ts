import get from 'lodash.get';

const DIACRITICS_MAP: Record<string, string> = {
  'ă': 'a', 'Ă': 'A',
  'â': 'a', 'Â': 'A',
  'î': 'i', 'Î': 'I',
  'ș': 's', 'Ș': 'S', 'ş': 's', 'Ş': 'S',
  'ț': 't', 'Ț': 'T', 'ţ': 't', 'Ţ': 'T',
};

function stripDiacritics(str: string): string {
  return str.replace(/[ăĂâÂîÎșȘşŞțȚţŢ]/g, (ch) => DIACRITICS_MAP[ch] || ch);
}

interface Address {
  country?: string;
  county?: string;
  city?: string;
  street?: string;
  number?: string;
  block?: string;
  stair?: string;
  floor?: string;
  apartment?: string;
  postalCode?: string;
}

interface FieldMapping {
  fieldName: string;
  dataPath: string | null;
  transform: string | null;
  defaultValue: string | null;
}

function formatDateRO(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return isoDate;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  } catch {
    return isoDate;
  }
}

function formatYear(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return isoDate;
    return String(d.getFullYear());
  } catch {
    return isoDate;
  }
}

function joinAddress(addr: Address | undefined): string {
  if (!addr) return '';
  const parts: string[] = [];
  if (addr.street) {
    let line = addr.street;
    if (addr.number) line += ' nr. ' + addr.number;
    parts.push(line);
  }
  if (addr.block) {
    let line = 'bl. ' + addr.block;
    if (addr.stair) line += ', sc. ' + addr.stair;
    if (addr.floor) line += ', et. ' + addr.floor;
    if (addr.apartment) line += ', ap. ' + addr.apartment;
    parts.push(line);
  }
  if (addr.city) parts.push(addr.city);
  if (addr.county) parts.push(addr.county);
  if (addr.country && addr.country !== 'România' && addr.country !== 'Romania') {
    parts.push(addr.country);
  }
  return parts.join(', ');
}

function applyTransform(
  transform: string,
  value: any,
  fullData: any,
  mapping: FieldMapping
): string {
  switch (transform) {
    case 'uppercase':
      return String(value ?? '').toUpperCase();

    case 'lowercase':
      return String(value ?? '').toLowerCase();

    case 'dateRO':
      return value ? formatDateRO(String(value)) : '';

    case 'dateYear':
      return value ? formatYear(String(value)) : '';

    case 'joinAddress':
      return joinAddress(value as Address);

    case 'fullName': {
      const lastName = get(fullData, 'applicant.lastName') || '';
      const firstName = get(fullData, 'applicant.firstName') || '';
      return `${lastName.toUpperCase()} ${firstName}`.trim();
    }

    case 'booleanX':
      return value === true || value === 'true' || value === 'Da' ? 'X' : '';

    case 'booleanYes':
      return value === true || value === 'true' ? 'Da' : '';

    case 'staticValue':
      return mapping.defaultValue || '';

    case 'prefix':
      return (mapping.defaultValue || '') + String(value ?? '');

    case 'suffix':
      return String(value ?? '') + (mapping.defaultValue || '');

    case 'caenMainCode':
      return get(fullData, 'caenActivities.main.code') || '';

    case 'caenMainName':
      return get(fullData, 'caenActivities.main.name') || '';

    case 'caenSecondaryList': {
      const secondary = get(fullData, 'caenActivities.secondary') as any[] || [];
      return secondary
        .map((item: any) => `${item.code} - ${item.name}`)
        .join('\n');
    }

    default:
      return String(value ?? '');
  }
}

export function resolveAllMappings(
  data: any,
  mappings: FieldMapping[]
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const mapping of mappings) {
    if (!mapping.dataPath && !mapping.transform && !mapping.defaultValue) {
      continue; // unmapped field, skip
    }

    try {
      const rawValue = mapping.dataPath
        ? get(data, mapping.dataPath)
        : null;

      const transformed = mapping.transform
        ? applyTransform(mapping.transform, rawValue, data, mapping)
        : String(rawValue ?? '');

      result[mapping.fieldName] = stripDiacritics(transformed || mapping.defaultValue || '');
    } catch (err) {
      console.error(`Mapping error for field "${mapping.fieldName}":`, err);
      result[mapping.fieldName] = stripDiacritics(mapping.defaultValue || '');
    }
  }

  return result;
}

/**
 * Flatten SubmissionData into a flat key-value map for DOCX placeholders.
 * Keys use underscores: "applicant_lastName", "company_headquarters_city"
 */
export function flattenForDocx(data: any, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(data)) {
    const flatKey = prefix ? `${prefix}_${key}` : key;

    if (value === null || value === undefined) {
      result[flatKey] = '';
    } else if (Array.isArray(value)) {
      // For arrays, create a formatted list
      if (value.length > 0 && typeof value[0] === 'object') {
        result[flatKey] = value
          .map((item: any) => {
            if (item.code && item.name) return `${item.code} - ${item.name}`;
            return JSON.stringify(item);
          })
          .join('\n');
      } else {
        result[flatKey] = value.join(', ');
      }
    } else if (typeof value === 'object') {
      Object.assign(result, flattenForDocx(value, flatKey));
    } else {
      result[flatKey] = String(value);
    }
  }

  return result;
}
