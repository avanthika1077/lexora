import mammoth from 'mammoth';

export interface ExtractedPayload {
  kind: 'text' | 'multimodal';
  text?: string;
  mimeType: string;
  base64?: string;
  fileName: string;
  pageCount: number;
}

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.docx',
  '.txt',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

const ALLOWED_MIME_MAP = new Map<string, string>([
  ['application/pdf', 'application/pdf'],
  [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  ['text/plain', 'text/plain'],
  ['image/png', 'image/png'],
  ['image/jpeg', 'image/jpeg'],
  ['image/jpg', 'image/jpeg'],
  ['image/webp', 'image/webp'],
]);

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function estimatePagesFromText(text: string): number {
  const explicitMarkers = text.match(/---\s*Page\s+\d+\s*---/gi);
  if (explicitMarkers && explicitMarkers.length > 0) {
    return explicitMarkers.length;
  }
  const formFeeds = text.split('\f').length;
  if (formFeeds > 1) return formFeeds;
  return Math.max(1, Math.ceil(text.length / 2600));
}

function addPageMarkersIfMissing(text: string): string {
  if (/---\s*Page\s+\d+\s*---/i.test(text)) {
    return text.trim();
  }
  if (text.includes('\f')) {
    return text
      .split('\f')
      .map((chunk, i) => `--- Page ${i + 1} ---\n${chunk.trim()}`)
      .filter((chunk) => chunk.length > 18)
      .join('\n\n');
  }
  return `--- Page 1 ---\n${text.trim()}`;
}

export async function extractUploadedDocument(file: {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}): Promise<ExtractedPayload> {
  const ext = getExtension(file.originalname);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      'Unsupported file format. Please upload a PDF, DOCX, TXT, PNG, JPG, or WEBP file.'
    );
  }
  if (file.size === 0 || file.buffer.length === 0) {
    throw new Error('The uploaded file appears to be empty.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('File exceeds the 12 MB upload limit.');
  }

  // Handle TXT
  if (ext === '.txt' || file.mimetype === 'text/plain') {
    const rawText = file.buffer.toString('utf8').replace(/\0/g, '').trim();
    if (!rawText) {
      throw new Error('The text file contains no readable text.');
    }
    const formatted = addPageMarkersIfMissing(rawText);
    return {
      kind: 'text',
      text: formatted,
      mimeType: 'text/plain',
      fileName: file.originalname,
      pageCount: estimatePagesFromText(formatted),
    };
  }

  // Handle DOCX with real mammoth text extraction
  if (
    ext === '.docx' ||
    file.mimetype ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    const rawText = (result.value || '').trim();
    if (!rawText) {
      throw new Error('No readable text could be extracted from this DOCX document.');
    }
    const formatted = addPageMarkersIfMissing(rawText);
    return {
      kind: 'text',
      text: formatted,
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileName: file.originalname,
      pageCount: estimatePagesFromText(formatted),
    };
  }

  // Handle PDF and scanned images via Gemini multimodal OCR
  const normalizedMime =
    ALLOWED_MIME_MAP.get(file.mimetype) ||
    (ext === '.pdf'
      ? 'application/pdf'
      : ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : 'image/jpeg');

  return {
    kind: 'multimodal',
    mimeType: normalizedMime,
    base64: file.buffer.toString('base64'),
    fileName: file.originalname,
    pageCount: 1,
  };
}
