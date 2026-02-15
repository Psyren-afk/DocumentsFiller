import type { Submission } from './submission';
import type { Template, PdfField } from './template';
import type { FieldMapping } from './mapping';

export interface DocxBlank {
  id: string;
  context: string;
  text: string;
  paragraphIndex: number;
  runIndex: number;
}

export interface DocxPreviewResult {
  html: string;
  blanks: DocxBlank[];
}

export interface DocxApplyResult {
  html: string;
  blanks: DocxBlank[];
  fields: { name: string; type: string }[];
}

export interface CustomFieldDefinition {
  key: string;
  label: string;
}

export interface GenerationProgress {
  templateId: string;
  templateName: string;
  step: 'resolving' | 'filling' | 'done' | 'error';
  percent: number;
  error?: string;
}

export interface ElectronAPI {
  // Submissions
  listSubmissions(): Promise<Submission[]>;
  getSubmission(id: string): Promise<Submission>;
  saveSubmission(sub: Partial<Submission> & { id?: string; data?: any }): Promise<Submission>;
  deleteSubmission(id: string): Promise<void>;
  duplicateSubmission(id: string): Promise<Submission>;

  // Templates
  listTemplates(): Promise<Template[]>;
  importTemplate(): Promise<Template | null>;
  deleteTemplate(id: string): Promise<void>;
  extractFields(templateId: string): Promise<PdfField[]>;
  toggleTemplate(id: string, enabled: boolean): Promise<void>;
  getTemplateFileBytes(templateId: string): Promise<ArrayBuffer>;
  getDocxPreview(templateId: string): Promise<DocxPreviewResult>;
  applyDocxBlanks(templateId: string, replacements: { blankId: string; placeholder: string }[]): Promise<DocxApplyResult>;
  revertDocxPlaceholders(templateId: string): Promise<void>;

  // Mappings
  getMappings(templateId: string): Promise<FieldMapping[]>;
  saveMappings(templateId: string, mappings: FieldMapping[]): Promise<void>;
  exportMappings(templateId: string): Promise<string | null>;
  importMappings(templateId: string): Promise<FieldMapping[] | null>;

  // Generation
  generateAll(submissionId: string): Promise<string[]>;
  generateSingle(submissionId: string, templateId: string): Promise<string>;
  downloadZip(submissionId: string): Promise<string | null>;
  openOutputFolder(submissionId: string): Promise<void>;

  // Generation progress
  onGenerationProgress(callback: (progress: GenerationProgress) => void): () => void;

  // CAEN
  searchCaen(query: string): Promise<{ code: string; name: string }[]>;

  // Settings
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;

  // Custom Fields
  listCustomFields(): Promise<CustomFieldDefinition[]>;
  saveCustomFields(defs: CustomFieldDefinition[]): Promise<CustomFieldDefinition[]>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
