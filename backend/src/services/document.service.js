import { randomUUID } from 'node:crypto';
import path from 'node:path';
import pdfParse from 'pdf-parse';

import Document from '../models/Document.js';
import { AppError } from '../middleware/error.middleware.js';
import { isSupportedDocumentFile } from '../middleware/upload.middleware.js';
import { answerDocumentQuestion } from './ai.service.js';

export const MAX_EXTRACTED_TEXT_LENGTH = 500_000;
export const MAX_DOCUMENT_CONTEXT_CHARS = 12_000;
const CHUNK_SIZE = 4_000;
const CHUNK_OVERLAP = 400;
const MAX_CONTEXT_CHUNKS = 4;
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const TEXT_EXTENSIONS = new Set(['.txt', '.md', '.csv', '.json', '.html', '.htm', '.xml', '.log']);

const STOP_WORDS = new Set([
  'and', 'are', 'for', 'from', 'how', 'into', 'that', 'the', 'this', 'what',
  'when', 'where', 'which', 'with', 'your', 'about', 'does', 'explain', 'please'
]);

function hasPdfSignature(buffer) {
  const header = buffer.subarray(0, 1_024);
  return header.includes(Buffer.from('%PDF-'));
}

function normalizeExtractedText(text) {
  return text
    .replace(/\u0000/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function safeFilename(filename) {
  const baseName = path.basename(filename || 'document.pdf')
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_')
    .trim();

  return (baseName || 'document.pdf').slice(0, 255);
}

function getExtension(filename) {
  return path.extname(filename || '').toLowerCase();
}

function isImageFile(file) {
  return file.mimetype.startsWith('image/') || IMAGE_EXTENSIONS.has(getExtension(file.originalname));
}

function inferMimeType(file) {
  if (file.mimetype !== 'application/octet-stream') {
    return file.mimetype;
  }

  const extension = getExtension(file.originalname);
  const extensionMimeTypes = {
    '.pdf': 'application/pdf',
    '.md': 'text/markdown',
    '.csv': 'text/csv',
    '.json': 'application/json',
    '.html': 'text/html',
    '.htm': 'text/html',
    '.xml': 'application/xml',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif'
  };

  return extensionMimeTypes[extension] || 'text/plain';
}

export function splitTextIntoChunks(text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  const normalizedText = text.trim();

  if (!normalizedText) {
    return [];
  }

  if (normalizedText.length <= chunkSize) {
    return [normalizedText];
  }

  const chunks = [];
  let start = 0;

  while (start < normalizedText.length) {
    let end = Math.min(start + chunkSize, normalizedText.length);

    if (end < normalizedText.length) {
      const paragraphBreak = normalizedText.lastIndexOf('\n', end);
      if (paragraphBreak > start + chunkSize * 0.6) {
        end = paragraphBreak;
      }
    }

    const chunk = normalizedText.slice(start, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= normalizedText.length) {
      break;
    }

    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}

function getQuestionTerms(question) {
  const words = question.toLocaleLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [];
  return new Set(words.filter((word) => !STOP_WORDS.has(word)));
}

export function selectRelevantChunks(text, question, options = {}) {
  const { maxChunks = MAX_CONTEXT_CHUNKS } = options;
  const chunks = splitTextIntoChunks(text);
  const terms = getQuestionTerms(question);

  const rankedChunks = chunks
    .map((chunk, index) => {
      const lowerChunk = chunk.toLocaleLowerCase();
      const score = [...terms].reduce(
        (total, term) => total + (lowerChunk.includes(term) ? 1 : 0),
        0
      );

      return { chunk, index, score };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index);

  const selected = rankedChunks
    .filter(({ score }) => score > 0)
    .slice(0, maxChunks);

  const fallback = selected.length > 0
    ? selected
    : rankedChunks.slice(0, maxChunks);

  const ordered = fallback.sort((left, right) => left.index - right.index);
  const context = [];
  let totalCharacters = 0;

  for (const { chunk } of ordered) {
    if (totalCharacters >= MAX_DOCUMENT_CONTEXT_CHARS) {
      break;
    }

    const remaining = MAX_DOCUMENT_CONTEXT_CHARS - totalCharacters;
    const boundedChunk = chunk.slice(0, remaining);
    context.push(boundedChunk);
    totalCharacters += boundedChunk.length;
  }

  return context;
}

export async function createDocumentFromUpload(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError('A supported file is required in the file field.', 400, 'FILE_REQUIRED');
  }

  if (!isSupportedDocumentFile(file)) {
    throw new AppError('This file type is not supported.', 400, 'INVALID_FILE_TYPE');
  }

  const mimeType = inferMimeType(file);
  let extractedText = '';
  let fileData;

  if (mimeType === 'application/pdf') {
    if (!hasPdfSignature(file.buffer)) {
      throw new AppError('The uploaded file is not a valid PDF.', 400, 'INVALID_FILE_SIGNATURE');
    }

    let parsedPdf;
    try {
      parsedPdf = await pdfParse(file.buffer);
    } catch (error) {
      throw new AppError(
        'The PDF could not be read. Please upload a readable PDF file.',
        422,
        'UNREADABLE_PDF',
        { cause: error }
      );
    }

    extractedText = normalizeExtractedText(parsedPdf.text || '');
  } else if (isImageFile(file)) {
    fileData = file.buffer;
  } else if (TEXT_EXTENSIONS.has(getExtension(file.originalname)) || mimeType.startsWith('text/') || mimeType === 'application/json') {
    extractedText = normalizeExtractedText(file.buffer.toString('utf8'));
  }

  if (!extractedText && !fileData) {
    throw new AppError('The uploaded file does not contain readable content.', 422, 'EMPTY_FILE_CONTENT');
  }

  if (extractedText.length > MAX_EXTRACTED_TEXT_LENGTH) {
    throw new AppError(
      'The extracted PDF text is too large to process.',
      413,
      'EXTRACTED_TEXT_TOO_LARGE'
    );
  }

  const document = await Document.create({
    documentId: `doc_${randomUUID()}`,
    filename: safeFilename(file.originalname),
    extractedText,
    mimeType,
    ...(fileData ? { fileData } : {}),
    fileSize: file.size || file.buffer.length
  });

  return document;
}

export async function askDocumentQuestion({ documentId, question }) {
  const document = await Document.findOne({ documentId }).select('+fileData');

  if (!document) {
    throw new AppError('The requested document was not found.', 404, 'DOCUMENT_NOT_FOUND');
  }

  const chunks = document.extractedText ? selectRelevantChunks(document.extractedText, question) : [];
  const answer = await answerDocumentQuestion({
    question,
    chunks,
    filename: document.filename,
    image: document.fileData ? { mimeType: document.mimeType, data: document.fileData.toString('base64') } : null
  });

  return {
    documentId,
    filename: document.filename,
    answer
  };
}

export { hasPdfSignature, normalizeExtractedText, safeFilename };
