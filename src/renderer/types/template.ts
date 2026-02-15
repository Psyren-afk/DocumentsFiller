export type TemplateType = 'pdf' | 'docx';

export interface FieldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfField {
  name: string;
  type: 'text' | 'checkbox' | 'radio' | 'dropdown' | 'unknown';
  page?: number;
  rect?: FieldRect;
  pageWidth?: number;
  pageHeight?: number;
}

export interface Template {
  id: string;
  name: string;
  type: TemplateType;
  filename: string;
  filePath: string;
  fieldsJson: string | null;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedDocument {
  id: string;
  submissionId: string;
  templateId: string;
  outputPath: string;
  generatedAt: string;
}
