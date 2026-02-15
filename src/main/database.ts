import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'path';
import crypto from 'crypto';

let db: Database.Database;

function generateId(): string {
  return crypto.randomBytes(8).toString('hex');
}

export function getDb(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function initDatabase(): void {
  const dbPath = path.join(app.getPath('userData'), 'database.sqlite');
  db = new Database(dbPath);

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  runMigrations();
}

function runMigrations(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS submissions (
      id                     TEXT PRIMARY KEY,
      status                 TEXT NOT NULL DEFAULT 'Draft'
                               CHECK(status IN ('Draft','Ready','Generated')),
      created_at             TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at             TEXT NOT NULL DEFAULT (datetime('now')),
      data                   TEXT NOT NULL DEFAULT '{}',
      display_applicant_name TEXT,
      display_company_name   TEXT
    );

    CREATE TABLE IF NOT EXISTS templates (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      type        TEXT NOT NULL CHECK(type IN ('pdf','docx')),
      filename    TEXT NOT NULL,
      file_path   TEXT NOT NULL,
      fields_json TEXT,
      enabled     INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS field_mappings (
      id            TEXT PRIMARY KEY,
      template_id   TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
      field_name    TEXT NOT NULL,
      data_path     TEXT,
      transform     TEXT,
      default_value TEXT,
      notes         TEXT,
      UNIQUE(template_id, field_name)
    );

    CREATE TABLE IF NOT EXISTS generated_documents (
      id            TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
      template_id   TEXT NOT NULL REFERENCES templates(id),
      output_path   TEXT NOT NULL,
      generated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

// ===================== Submissions =====================

export function listSubmissions() {
  const stmt = db.prepare(`
    SELECT id, status, created_at as createdAt, updated_at as updatedAt,
           data, display_applicant_name as displayApplicantName,
           display_company_name as displayCompanyName
    FROM submissions
    ORDER BY updated_at DESC
  `);
  const rows = stmt.all() as any[];
  return rows.map((r) => {
    let data = {};
    try { data = JSON.parse(r.data); } catch { /* corrupted JSON — use empty */ }
    return { ...r, data };
  });
}

export function getSubmission(id: string) {
  const stmt = db.prepare(`
    SELECT id, status, created_at as createdAt, updated_at as updatedAt,
           data, display_applicant_name as displayApplicantName,
           display_company_name as displayCompanyName
    FROM submissions WHERE id = ?
  `);
  const row = stmt.get(id) as any;
  if (!row) return null;
  let data = {};
  try { data = JSON.parse(row.data); } catch { /* corrupted JSON — use empty */ }
  return { ...row, data };
}

export function saveSubmission(sub: any) {
  const id = sub.id || generateId();
  const data = sub.data || {};
  const dataJson = JSON.stringify(data);

  const displayApplicant = [data.applicant?.lastName, data.applicant?.firstName]
    .filter(Boolean)
    .join(' ') || null;
  const displayCompany = data.company?.name || null;

  const existing = db.prepare('SELECT id FROM submissions WHERE id = ?').get(id);

  if (existing) {
    db.prepare(`
      UPDATE submissions
      SET data = ?, status = COALESCE(?, status),
          display_applicant_name = ?, display_company_name = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(dataJson, sub.status || null, displayApplicant, displayCompany, id);
  } else {
    db.prepare(`
      INSERT INTO submissions (id, status, data, display_applicant_name, display_company_name)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, sub.status || 'Draft', dataJson, displayApplicant, displayCompany);
  }

  return getSubmission(id);
}

export function deleteSubmission(id: string) {
  db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
}

export function duplicateSubmission(id: string) {
  const original = getSubmission(id);
  if (!original) throw new Error(`Submission ${id} not found`);

  const newId = generateId();
  const data = original.data;
  const dataJson = JSON.stringify(data);

  const displayApplicant = [data.applicant?.lastName, data.applicant?.firstName]
    .filter(Boolean)
    .join(' ') || null;
  const displayCompany = data.company?.name || null;

  db.prepare(`
    INSERT INTO submissions (id, status, data, display_applicant_name, display_company_name)
    VALUES (?, 'Draft', ?, ?, ?)
  `).run(newId, dataJson, displayApplicant, displayCompany);

  return getSubmission(newId);
}

// ===================== Templates =====================

export function listTemplates() {
  return db.prepare(`
    SELECT id, name, type, filename, file_path as filePath,
           fields_json as fieldsJson, enabled,
           created_at as createdAt, updated_at as updatedAt
    FROM templates ORDER BY created_at ASC
  `).all() as any[];
}

export function getTemplate(id: string) {
  return db.prepare(`
    SELECT id, name, type, filename, file_path as filePath,
           fields_json as fieldsJson, enabled,
           created_at as createdAt, updated_at as updatedAt
    FROM templates WHERE id = ?
  `).get(id) as any;
}

export function insertTemplate(tmpl: {
  name: string;
  type: string;
  filename: string;
  filePath: string;
  fieldsJson?: string;
}) {
  const id = generateId();
  db.prepare(`
    INSERT INTO templates (id, name, type, filename, file_path, fields_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, tmpl.name, tmpl.type, tmpl.filename, tmpl.filePath, tmpl.fieldsJson || null);
  return getTemplate(id);
}

export function updateTemplateFields(id: string, fieldsJson: string) {
  db.prepare(`
    UPDATE templates SET fields_json = ?, updated_at = datetime('now') WHERE id = ?
  `).run(fieldsJson, id);
}

export function deleteTemplate(id: string) {
  db.prepare('DELETE FROM templates WHERE id = ?').run(id);
}

export function toggleTemplate(id: string, enabled: boolean) {
  db.prepare('UPDATE templates SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);
}

// ===================== Field Mappings =====================

export function getMappings(templateId: string) {
  return db.prepare(`
    SELECT id, template_id as templateId, field_name as fieldName,
           data_path as dataPath, transform, default_value as defaultValue, notes
    FROM field_mappings WHERE template_id = ?
    ORDER BY field_name ASC
  `).all(templateId) as any[];
}

export function saveMappings(templateId: string, mappings: any[]) {
  const deleteStmt = db.prepare('DELETE FROM field_mappings WHERE template_id = ?');
  const insertStmt = db.prepare(`
    INSERT INTO field_mappings (id, template_id, field_name, data_path, transform, default_value, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction(() => {
    deleteStmt.run(templateId);
    for (const m of mappings) {
      insertStmt.run(
        m.id || generateId(),
        templateId,
        m.fieldName,
        m.dataPath || null,
        m.transform || null,
        m.defaultValue || null,
        m.notes || null
      );
    }
  });

  transaction();
  return getMappings(templateId);
}

// ===================== Generated Documents =====================

export function recordGeneratedDocument(submissionId: string, templateId: string, outputPath: string) {
  const id = generateId();
  db.prepare(`
    INSERT INTO generated_documents (id, submission_id, template_id, output_path)
    VALUES (?, ?, ?, ?)
  `).run(id, submissionId, templateId, outputPath);
  return id;
}

export function deleteGeneratedDocumentsByTemplate(templateId: string) {
  db.prepare('DELETE FROM generated_documents WHERE template_id = ?').run(templateId);
}

export function getGeneratedDocuments(submissionId: string) {
  return db.prepare(`
    SELECT id, submission_id as submissionId, template_id as templateId,
           output_path as outputPath, generated_at as generatedAt
    FROM generated_documents WHERE submission_id = ?
    ORDER BY generated_at DESC
  `).all(submissionId) as any[];
}

// ===================== Settings =====================

export function getSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as any;
  return row?.value || null;
}

export function setSetting(key: string, value: string) {
  db.prepare(`
    INSERT INTO app_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value);
}

// ===================== Custom Field Definitions =====================

export interface CustomFieldDefinition {
  key: string;
  label: string;
}

export function getCustomFieldDefinitions(): CustomFieldDefinition[] {
  const raw = getSetting('custom_field_definitions');
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveCustomFieldDefinitions(defs: CustomFieldDefinition[]): void {
  setSetting('custom_field_definitions', JSON.stringify(defs));
}
