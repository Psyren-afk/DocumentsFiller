import { app } from 'electron';
import path from 'path';
import fs from 'fs';
import * as db from '../database';
import { extractPdfFields } from './pdf-filler.service';
import { extractDocxPlaceholders } from './docx-filler.service';

function getTemplatesDir(): string {
  const dir = path.join(app.getPath('userData'), 'templates');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/**
 * Import a template file: copy it to userData/templates/ and register in DB.
 */
export async function importTemplateFile(
  sourcePath: string,
  displayName?: string
): Promise<any> {
  const filename = path.basename(sourcePath);
  const ext = path.extname(filename).toLowerCase();

  if (ext !== '.pdf' && ext !== '.docx') {
    throw new Error('Only PDF and DOCX files are supported');
  }

  const type = ext === '.pdf' ? 'pdf' : 'docx';
  const name = displayName || filename.replace(ext, '');

  // Copy file to templates directory
  const destPath = path.join(getTemplatesDir(), filename);
  await fs.promises.copyFile(sourcePath, destPath);

  // Extract fields
  let fieldsJson: string | undefined;
  if (type === 'pdf') {
    try {
      const fields = await extractPdfFields(destPath);
      fieldsJson = JSON.stringify(fields);
    } catch (err) {
      console.error('Failed to extract PDF fields:', err);
    }
  } else if (type === 'docx') {
    try {
      const placeholders = extractDocxPlaceholders(destPath);
      fieldsJson = JSON.stringify(placeholders.map((name) => ({ name, type: 'placeholder' })));
    } catch (err) {
      console.error('Failed to extract DOCX placeholders:', err);
    }
  }

  return db.insertTemplate({
    name,
    type,
    filename,
    filePath: destPath,
    fieldsJson,
  });
}

/**
 * Re-extract fields for an existing template (PDF fields or DOCX placeholders).
 */
export async function reExtractFields(templateId: string): Promise<any[]> {
  const template = db.getTemplate(templateId);
  if (!template) throw new Error(`Template ${templateId} not found`);

  let fields: any[];
  if (template.type === 'pdf') {
    fields = await extractPdfFields(template.filePath);
  } else {
    const placeholders = extractDocxPlaceholders(template.filePath);
    fields = placeholders.map((name) => ({ name, type: 'placeholder' }));
  }

  const fieldsJson = JSON.stringify(fields);
  db.updateTemplateFields(templateId, fieldsJson);
  return fields;
}

/**
 * Seed the initial templates from the bundled templates/ directory.
 * Only runs if no templates exist in the database.
 */
export async function seedTemplatesIfNeeded(): Promise<void> {
  const existing = db.listTemplates();
  if (existing.length > 0) return;

  // Look for templates in bundled resources or project directory
  const possibleDirs = [
    path.join(process.resourcesPath || '', 'templates'),
    path.join(app.getAppPath(), 'templates'),
    path.join(app.getAppPath(), '..', 'templates'),
  ];

  let templatesDir: string | null = null;
  for (const dir of possibleDirs) {
    if (fs.existsSync(dir)) {
      templatesDir = dir;
      break;
    }
  }

  if (!templatesDir) {
    console.warn('No templates directory found for seeding');
    return;
  }

  const files = await fs.promises.readdir(templatesDir);
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (ext === '.pdf' || ext === '.docx') {
      try {
        const sourcePath = path.join(templatesDir, file);
        await importTemplateFile(sourcePath);
        console.log(`Seeded template: ${file}`);
      } catch (err) {
        console.error(`Failed to seed template ${file}:`, err);
      }
    }
  }
}
