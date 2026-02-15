import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import mammoth from 'mammoth';
import fs from 'fs';

// ── Types ──────────────────────────────────────────────

export interface DocxBlank {
  id: string;            // "blank_0", "blank_1", ...
  context: string;       // preceding text label in same paragraph
  text: string;          // the actual dot/underscore sequence
  paragraphIndex: number;
  runIndex: number;
}

// ── Fill ───────────────────────────────────────────────

/**
 * Fill a DOCX template with the given data using docxtemplater.
 * The template should contain {{placeholder}} tags.
 */
export async function fillDocx(
  templatePath: string,
  data: Record<string, any>,
  outputPath: string
): Promise<void> {
  const content = await fs.promises.readFile(templatePath);
  const zip = new PizZip(content);

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '{{', end: '}}' },
    nullGetter() { return ''; },
  });

  doc.render(data);

  const outputBuffer = doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });

  await fs.promises.writeFile(outputPath, outputBuffer);
}

// ── Preview ────────────────────────────────────────────

/**
 * Convert DOCX to HTML using mammoth.
 */
export async function getDocxPreviewHtml(docxPath: string): Promise<string> {
  const buffer = await fs.promises.readFile(docxPath);
  const result = await mammoth.convertToHtml({ buffer });
  return result.value;
}

// ── Placeholder extraction ─────────────────────────────

/**
 * Extract all {{...}} placeholder names from a DOCX file.
 * Uses docxtemplater's nullGetter to reliably handle XML run-splitting.
 */
export function extractDocxPlaceholders(docxPath: string): string[] {
  const content = fs.readFileSync(docxPath);
  const zip = new PizZip(content);
  const tags = new Set<string>();

  try {
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: '{{', end: '}}' },
      nullGetter(part: any) {
        if (part.value) tags.add(part.value);
        return '';
      },
    });
    doc.render({});
  } catch {
    // Ignore render errors — we just want the tag names
  }

  return Array.from(tags).sort();
}

// ── Blank detection ────────────────────────────────────

const BLANK_PATTERN = /[.]{3,}|[_]{3,}|[…]{2,}|_(?:\s_){2,}/;

/**
 * Detect blanks from the mammoth HTML output.
 * Uses the same regex as the frontend processHtml, ensuring blank IDs match.
 */
export function detectBlanksFromHtml(html: string): DocxBlank[] {
  const blanks: DocxBlank[] = [];
  const regex = /[.]{3,}|[_]{3,}|[…]{2,}|_(?:[\s\u00a0]_){2,}/g;
  let match;
  let index = 0;

  while ((match = regex.exec(html)) !== null) {
    // Extract context: strip HTML tags from the text before the match
    const before = html.slice(Math.max(0, match.index - 200), match.index);
    const contextText = before.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const contextWords = contextText.split(/\s+/).filter(Boolean);
    const shortContext = contextWords.slice(-4).join(' ');

    blanks.push({
      id: `blank_${index}`,
      context: shortContext || `(blank ${index + 1})`,
      text: match[0],
      paragraphIndex: 0,
      runIndex: 0,
    });
    index++;
  }

  return blanks;
}

// ── Blank replacement ──────────────────────────────────

/**
 * Replace detected blanks in the DOCX with {{placeholder}} tags.
 * Walks through all <w:t> elements sequentially, counting blank matches
 * to match the same ordering as the HTML-based detection.
 * Modifies the file on disk.
 */
/**
 * Revert all {{placeholder}} tags in the DOCX back to dot sequences.
 * Used when resetting mappings to restore the original blank appearance.
 */
export async function revertDocxPlaceholders(docxPath: string): Promise<void> {
  const content = await fs.promises.readFile(docxPath);
  const zip = new PizZip(content);
  let xml = zip.file('word/document.xml')?.asText();
  if (!xml) return;

  let anyModified = false;
  xml = xml.replace(
    /(<w:t([^>]*)>)([\s\S]*?)(<\/w:t>)/g,
    (fullMatch, openTag, _attrs, textContent, closeTag) => {
      let localModified = false;
      const newContent = textContent.replace(
        /\{\{([^}]+)\}\}/g,
        (_tagMatch: string, _name: string) => {
          localModified = true;
          anyModified = true;
          // Replace with dots of similar visual length (20 dots as a standard blank)
          return '....................';
        }
      );
      return localModified ? openTag + newContent + closeTag : fullMatch;
    }
  );

  if (!anyModified) return;

  zip.file('word/document.xml', xml);
  const outputBuffer = zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' });
  await fs.promises.writeFile(docxPath, outputBuffer);
}

export async function replaceDocxBlanks(
  docxPath: string,
  replacements: { blankId: string; placeholder: string }[]
): Promise<void> {
  if (replacements.length === 0) return;

  const content = await fs.promises.readFile(docxPath);
  const zip = new PizZip(content);
  let xml = zip.file('word/document.xml')?.asText();
  if (!xml) return;

  // Build a map from blank index → placeholder text
  const replaceMap = new Map<number, string>();
  for (const r of replacements) {
    const idx = parseInt(r.blankId.replace('blank_', ''), 10);
    replaceMap.set(idx, r.placeholder);
  }

  // Walk through all <w:t> elements in document order,
  // counting blank pattern matches sequentially.
  // This matches the HTML-based detection order.
  let blankCounter = 0;
  xml = xml.replace(
    /(<w:t([^>]*)>)([\s\S]*?)(<\/w:t>)/g,
    (fullMatch, openTag, _attrs, textContent, closeTag) => {
      const blankRegex = new RegExp(BLANK_PATTERN.source, 'g');
      let modified = false;
      const newContent = textContent.replace(blankRegex, (bMatch: string) => {
        const idx = blankCounter++;
        const placeholder = replaceMap.get(idx);
        if (placeholder) {
          modified = true;
          return `{{${placeholder}}}`;
        }
        return bMatch;
      });
      return modified ? openTag + newContent + closeTag : fullMatch;
    }
  );

  zip.file('word/document.xml', xml);
  const outputBuffer = zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' });
  await fs.promises.writeFile(docxPath, outputBuffer);
}
