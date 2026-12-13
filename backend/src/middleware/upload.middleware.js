import multer from 'multer';
import path from 'node:path';

import { AppError } from './error.middleware.js';

export const MAX_DOCUMENT_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_PDF_FILE_SIZE = MAX_DOCUMENT_FILE_SIZE;

const allowedMimeTypes = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'text/html',
  'application/xml',
  'text/xml',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const allowedExtensions = new Set([
  '.pdf', '.txt', '.md', '.csv', '.json', '.html', '.htm', '.xml', '.log',
  '.jpg', '.jpeg', '.png', '.webp', '.gif'
]);

export function isSupportedDocumentFile(file) {
  return allowedMimeTypes.has(file.mimetype) || allowedExtensions.has(path.extname(file.originalname || '').toLowerCase());
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_DOCUMENT_FILE_SIZE,
    files: 1
  },
  fileFilter: (req, file, callback) => {
    if (!isSupportedDocumentFile(file)) {
      callback(new AppError('Supported files include PDF, text, CSV, JSON, HTML/XML, and common images.', 400, 'INVALID_FILE_TYPE'));
      return;
    }

    callback(null, true);
  }
});

export const uploadDocumentFile = upload.single('file');
export const uploadPdf = uploadDocumentFile;
