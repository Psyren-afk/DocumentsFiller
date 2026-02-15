import fs from 'fs';
import path from 'path';
import { app } from 'electron';

interface CaenEntry {
  code: string;
  name: string;
}

let caenData: CaenEntry[] = [];

function loadCaenData(): void {
  if (caenData.length > 0) return;

  const possiblePaths = [
    path.join(process.resourcesPath || '', 'data', 'caen-codes.json'),
    path.join(app.getAppPath(), 'data', 'caen-codes.json'),
    path.join(app.getAppPath(), '..', 'data', 'caen-codes.json'),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      try {
        const raw = fs.readFileSync(p, 'utf-8');
        caenData = JSON.parse(raw);
        console.log(`Loaded ${caenData.length} CAEN codes from ${p}`);
        return;
      } catch (err) {
        console.error(`Failed to load CAEN codes from ${p}:`, err);
      }
    }
  }

  console.warn('CAEN codes file not found');
}

export function searchCaen(query: string): CaenEntry[] {
  loadCaenData();

  if (!query || query.trim().length === 0) {
    return caenData.slice(0, 50); // return first 50 if no query
  }

  const q = query.toLowerCase().trim();
  const results: CaenEntry[] = [];

  for (const entry of caenData) {
    if (results.length >= 50) break;

    if (
      entry.code.startsWith(q) ||
      entry.name.toLowerCase().includes(q)
    ) {
      results.push(entry);
    }
  }

  return results;
}
