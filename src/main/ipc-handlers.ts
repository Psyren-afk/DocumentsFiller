import { ipcMain, dialog, shell, BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import * as db from './database';
import { importTemplateFile, reExtractFields } from './services/template-manager.service';
import { resolveAllMappings, flattenForDocx } from './services/mapping-engine.service';
import { fillPdf, extractPdfFields } from './services/pdf-filler.service';
import { fillDocx, getDocxPreviewHtml, detectBlanksFromHtml, replaceDocxBlanks, revertDocxPlaceholders, extractDocxPlaceholders } from './services/docx-filler.service';
import { bundleZip } from './services/zip-bundler.service';
import { searchCaen } from './services/caen-lookup.service';

function getOutputDir(submissionId: string): string {
  const dir = path.join(app.getPath('userData'), 'output', submissionId);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function sanitizeFilename(name: string): string {
  return (name || 'unnamed').replace(/[<>:"/\\|?*]/g, '_').substring(0, 50);
}

function sendProgress(win: BrowserWindow | null, data: any) {
  if (win && !win.isDestroyed()) {
    win.webContents.send('generate:progress', data);
  }
}

export function registerIpcHandlers(): void {
  // ===================== Submissions =====================

  ipcMain.handle('submissions:list', () => {
    return db.listSubmissions();
  });

  ipcMain.handle('submissions:get', (_e, id: string) => {
    return db.getSubmission(id);
  });

  ipcMain.handle('submissions:save', (_e, sub: any) => {
    return db.saveSubmission(sub);
  });

  ipcMain.handle('submissions:delete', (_e, id: string) => {
    db.deleteSubmission(id);
  });

  ipcMain.handle('submissions:duplicate', (_e, id: string) => {
    return db.duplicateSubmission(id);
  });

  // ===================== Templates =====================

  ipcMain.handle('templates:list', () => {
    return db.listTemplates();
  });

  ipcMain.handle('templates:import', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Template',
      filters: [
        { name: 'Documents', extensions: ['pdf', 'docx'] },
      ],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) return null;

    return importTemplateFile(result.filePaths[0]);
  });

  ipcMain.handle('templates:delete', async (_e, id: string) => {
    const template = db.getTemplate(id);
    // Delete DB records first, then clean up the file
    db.deleteGeneratedDocumentsByTemplate(id);
    db.deleteTemplate(id);
    if (template) {
      try {
        await fs.promises.unlink(template.filePath);
      } catch { /* ignore — file may already be gone */ }
    }
  });

  ipcMain.handle('templates:extract-fields', async (_e, templateId: string) => {
    return reExtractFields(templateId);
  });

  ipcMain.handle('templates:toggle', (_e, id: string, enabled: boolean) => {
    db.toggleTemplate(id, enabled);
  });

  ipcMain.handle('templates:get-file-bytes', async (_e, templateId: string) => {
    const template = db.getTemplate(templateId);
    if (!template) throw new Error(`Template ${templateId} not found`);
    const bytes = await fs.promises.readFile(template.filePath);
    // Node Buffer.buffer returns the underlying ArrayBuffer pool which may be larger
    // than the actual data. Slice to get an exact copy for safe IPC transfer.
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  });

  // ===================== DOCX Visual Mapper =====================

  ipcMain.handle('templates:docx-preview', async (_e, templateId: string) => {
    const template = db.getTemplate(templateId);
    if (!template) throw new Error(`Template ${templateId} not found`);
    if (!fs.existsSync(template.filePath)) {
      throw new Error(`Template file not found on disk. Try re-importing the template.`);
    }
    const html = await getDocxPreviewHtml(template.filePath);
    const blanks = detectBlanksFromHtml(html);
    return { html, blanks };
  });

  ipcMain.handle('templates:apply-docx-blanks', async (_e, templateId: string, replacements: any[]) => {
    const template = db.getTemplate(templateId);
    if (!template) throw new Error(`Template ${templateId} not found`);

    // Replace blanks in the DOCX file
    await replaceDocxBlanks(template.filePath, replacements);

    // Re-extract placeholders and update DB
    const placeholders = extractDocxPlaceholders(template.filePath);
    const fields = placeholders.map((name: string) => ({ name, type: 'placeholder' }));
    db.updateTemplateFields(templateId, JSON.stringify(fields));

    // Return updated preview
    const html = await getDocxPreviewHtml(template.filePath);
    const blanks = detectBlanksFromHtml(html);
    return { html, blanks, fields };
  });

  ipcMain.handle('templates:revert-docx-placeholders', async (_e, templateId: string) => {
    const template = db.getTemplate(templateId);
    if (!template) throw new Error(`Template ${templateId} not found`);
    if (!fs.existsSync(template.filePath)) {
      throw new Error(`Template file not found on disk.`);
    }

    // Revert {{placeholder}} tags back to dots in the DOCX file
    await revertDocxPlaceholders(template.filePath);

    // Re-extract placeholders (should now be empty) and update DB
    const placeholders = extractDocxPlaceholders(template.filePath);
    const fields = placeholders.map((name: string) => ({ name, type: 'placeholder' }));
    db.updateTemplateFields(templateId, JSON.stringify(fields));
  });

  // ===================== Mappings =====================

  ipcMain.handle('mappings:get', (_e, templateId: string) => {
    return db.getMappings(templateId);
  });

  ipcMain.handle('mappings:save', (_e, templateId: string, mappings: any[]) => {
    return db.saveMappings(templateId, mappings);
  });

  ipcMain.handle('mappings:export', async (_e, templateId: string) => {
    const mappings = db.getMappings(templateId);
    const result = await dialog.showSaveDialog({
      title: 'Export Mappings',
      defaultPath: `mapping_${templateId}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });

    if (result.canceled || !result.filePath) return null;

    await fs.promises.writeFile(result.filePath, JSON.stringify(mappings, null, 2));
    return result.filePath;
  });

  ipcMain.handle('mappings:import', async (_e, templateId: string) => {
    const result = await dialog.showOpenDialog({
      title: 'Import Mappings',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) return null;

    const raw = await fs.promises.readFile(result.filePaths[0], 'utf-8');
    let mappings: any;
    try {
      mappings = JSON.parse(raw);
    } catch {
      throw new Error('Invalid JSON file. Please select a valid mappings JSON file.');
    }

    if (!Array.isArray(mappings)) {
      throw new Error('Invalid mappings file. Expected an array of mapping objects.');
    }

    // Create new objects with the correct templateId (avoid mutating input)
    const withTemplateId = mappings.map((m: any) => ({ ...m, templateId }));

    return db.saveMappings(templateId, withTemplateId);
  });

  // ===================== Generation =====================

  ipcMain.handle('generate:all', async (event, submissionId: string) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const submission = db.getSubmission(submissionId);
    if (!submission) throw new Error(`Submission ${submissionId} not found`);

    const templates = db.listTemplates().filter((t: any) => t.enabled);
    const outputDir = getOutputDir(submissionId);
    const companyName = sanitizeFilename(submission.data.company?.name || 'unnamed');
    const dateStr = new Date().toISOString().split('T')[0];
    const outputPaths: string[] = [];
    let hasFailure = false;

    for (const template of templates) {
      const mappings = db.getMappings(template.id);
      const ext = template.type === 'pdf' ? 'pdf' : 'docx';
      const templateBaseName = sanitizeFilename(template.name);
      const outputFilename = `${templateBaseName}_${companyName}_${dateStr}.${ext}`;
      const outputPath = path.join(outputDir, outputFilename);

      sendProgress(win, {
        templateId: template.id,
        templateName: template.name,
        step: 'resolving',
        percent: 0,
      });

      try {
        if (template.type === 'pdf') {
          const fieldValues = resolveAllMappings(submission.data, mappings);

          sendProgress(win, {
            templateId: template.id,
            templateName: template.name,
            step: 'filling',
            percent: 50,
          });

          await fillPdf(template.filePath, fieldValues, outputPath);
        } else {
          // DOCX — use mapping engine when mappings exist, fallback to flattenForDocx
          const docxData = mappings.length > 0
            ? resolveAllMappings(submission.data, mappings)
            : flattenForDocx(submission.data);

          sendProgress(win, {
            templateId: template.id,
            templateName: template.name,
            step: 'filling',
            percent: 50,
          });

          await fillDocx(template.filePath, docxData, outputPath);
        }

        db.recordGeneratedDocument(submissionId, template.id, outputPath);
        outputPaths.push(outputPath);

        sendProgress(win, {
          templateId: template.id,
          templateName: template.name,
          step: 'done',
          percent: 100,
        });
      } catch (err: any) {
        sendProgress(win, {
          templateId: template.id,
          templateName: template.name,
          step: 'error',
          percent: 0,
          error: err.message,
        });
        console.error(`Generation failed for template ${template.name}:`, err);
        hasFailure = true;
      }
    }

    // Only mark as Generated if at least one template succeeded and none failed
    if (outputPaths.length > 0 && !hasFailure) {
      db.saveSubmission({ id: submissionId, status: 'Generated', data: submission.data });
    }

    return outputPaths;
  });

  ipcMain.handle('generate:single', async (event, submissionId: string, templateId: string) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const submission = db.getSubmission(submissionId);
    if (!submission) throw new Error(`Submission ${submissionId} not found`);

    const template = db.getTemplate(templateId);
    if (!template) throw new Error(`Template ${templateId} not found`);

    const mappings = db.getMappings(templateId);
    const outputDir = getOutputDir(submissionId);
    const companyName = sanitizeFilename(submission.data.company?.name || 'unnamed');
    const dateStr = new Date().toISOString().split('T')[0];
    const ext = template.type === 'pdf' ? 'pdf' : 'docx';
    const outputFilename = `${sanitizeFilename(template.name)}_${companyName}_${dateStr}.${ext}`;
    const outputPath = path.join(outputDir, outputFilename);

    try {
      sendProgress(win, {
        templateId: template.id,
        templateName: template.name,
        step: 'filling',
        percent: 50,
      });

      if (template.type === 'pdf') {
        const fieldValues = resolveAllMappings(submission.data, mappings);
        await fillPdf(template.filePath, fieldValues, outputPath);
      } else {
        // DOCX — use mapping engine when mappings exist, fallback to flattenForDocx
        const docxData = mappings.length > 0
          ? resolveAllMappings(submission.data, mappings)
          : flattenForDocx(submission.data);
        await fillDocx(template.filePath, docxData, outputPath);
      }

      db.recordGeneratedDocument(submissionId, templateId, outputPath);

      sendProgress(win, {
        templateId: template.id,
        templateName: template.name,
        step: 'done',
        percent: 100,
      });

      return outputPath;
    } catch (err: any) {
      sendProgress(win, {
        templateId: template.id,
        templateName: template.name,
        step: 'error',
        percent: 0,
        error: err.message,
      });
      throw err;
    }
  });

  ipcMain.handle('generate:zip', async (_e, submissionId: string) => {
    const submission = db.getSubmission(submissionId);
    if (!submission) throw new Error(`Submission ${submissionId} not found`);

    const outputDir = getOutputDir(submissionId);
    const companyName = sanitizeFilename(submission.data.company?.name || 'unnamed');
    const dateStr = new Date().toISOString().split('T')[0];
    const zipFilename = `All_${companyName}_${dateStr}.zip`;
    const zipPath = path.join(outputDir, zipFilename);

    // Find all generated files (exclude the zip itself)
    const files = (await fs.promises.readdir(outputDir))
      .filter((f) => !f.endsWith('.zip'))
      .map((f) => ({
        path: path.join(outputDir, f),
        name: f,
      }));

    if (files.length === 0) throw new Error('No generated files found');

    await bundleZip(files, zipPath);

    // Offer save dialog
    const result = await dialog.showSaveDialog({
      title: 'Save ZIP',
      defaultPath: zipFilename,
      filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
    });

    if (result.canceled || !result.filePath) return null;

    await fs.promises.copyFile(zipPath, result.filePath);
    return result.filePath;
  });

  ipcMain.handle('generate:open-folder', async (_e, submissionId: string) => {
    const outputDir = getOutputDir(submissionId);
    if (fs.existsSync(outputDir)) {
      shell.openPath(outputDir);
    }
  });

  // ===================== CAEN =====================

  ipcMain.handle('caen:search', (_e, query: string) => {
    return searchCaen(query);
  });

  // ===================== Settings =====================

  ipcMain.handle('settings:get', (_e, key: string) => {
    return db.getSetting(key);
  });

  ipcMain.handle('settings:set', (_e, key: string, value: string) => {
    db.setSetting(key, value);
  });

  // ===================== Custom Fields =====================

  ipcMain.handle('custom-fields:list', () => {
    return db.getCustomFieldDefinitions();
  });

  ipcMain.handle('custom-fields:save', (_e, defs: any[]) => {
    db.saveCustomFieldDefinitions(defs);
    return db.getCustomFieldDefinitions();
  });
}
