import { PDFDocument, PDFName } from 'pdf-lib';
import fs from 'fs';

export interface PdfFieldInfo {
  name: string;
  type: 'text' | 'checkbox' | 'radio' | 'dropdown' | 'unknown';
  page: number;
  rect: { x: number; y: number; width: number; height: number };
  pageWidth: number;
  pageHeight: number;
}

/**
 * Extract all AcroForm fields from a PDF file, including their page and position.
 */
export async function extractPdfFields(pdfPath: string): Promise<PdfFieldInfo[]> {
  const bytes = await fs.promises.readFile(pdfPath);
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  const fields = form.getFields();
  const pages = pdfDoc.getPages();

  // Build a map from page ref string → page index
  const pageRefToIndex = new Map<string, number>();
  for (let i = 0; i < pages.length; i++) {
    pageRefToIndex.set(pages[i].ref.toString(), i);
  }

  const result: PdfFieldInfo[] = [];

  for (const field of fields) {
    const name = field.getName();
    const constructor = field.constructor.name;

    let type: PdfFieldInfo['type'] = 'unknown';
    if (constructor === 'PDFTextField') type = 'text';
    else if (constructor === 'PDFCheckBox') type = 'checkbox';
    else if (constructor === 'PDFRadioGroup') type = 'radio';
    else if (constructor === 'PDFDropdown') type = 'dropdown';

    // Get widget position
    let pageIndex = 0;
    let rect = { x: 0, y: 0, width: 100, height: 20 };

    try {
      const widgets = field.acroField.getWidgets();
      if (widgets.length > 0) {
        const widget = widgets[0];
        rect = widget.getRectangle();

        // Find which page this widget belongs to
        const pageRef = widget.dict.get(PDFName.of('P'));
        if (pageRef) {
          const idx = pageRefToIndex.get(pageRef.toString());
          if (idx !== undefined) pageIndex = idx;
        }
      }
    } catch {
      // Fall back to defaults if widget inspection fails
    }

    const page = pages[pageIndex] || pages[0];
    const { width: pageWidth, height: pageHeight } = page.getSize();

    result.push({ name, type, page: pageIndex, rect, pageWidth, pageHeight });
  }

  return result;
}

/**
 * Fill a PDF template with the given field values.
 */
export async function fillPdf(
  templatePath: string,
  fieldValues: Record<string, string>,
  outputPath: string,
  options: { flatten?: boolean } = { flatten: true }
): Promise<void> {
  const templateBytes = await fs.promises.readFile(templatePath);
  const pdfDoc = await PDFDocument.load(templateBytes, { ignoreEncryption: true });
  const form = pdfDoc.getForm();

  for (const [fieldName, value] of Object.entries(fieldValues)) {
    if (!value && value !== '') continue;

    try {
      // Try text field first
      const textField = form.getTextField(fieldName);
      textField.setText(value || '');
      continue;
    } catch {
      // Not a text field
    }

    try {
      // Try checkbox
      const checkbox = form.getCheckBox(fieldName);
      if (value === 'X' || value === 'true' || value === 'Da' || value === 'Yes') {
        checkbox.check();
      } else {
        checkbox.uncheck();
      }
      continue;
    } catch {
      // Not a checkbox
    }

    try {
      // Try dropdown
      const dropdown = form.getDropdown(fieldName);
      dropdown.select(value);
      continue;
    } catch {
      // Not a dropdown
    }

    try {
      // Try radio group
      const radio = form.getRadioGroup(fieldName);
      radio.select(value);
      continue;
    } catch {
      // Not a radio group
    }

    console.warn(`PDF field "${fieldName}" not found or unsupported type`);
  }

  if (options.flatten) {
    form.flatten();
  }

  const outputBytes = await pdfDoc.save();
  await fs.promises.writeFile(outputPath, outputBytes);
}
