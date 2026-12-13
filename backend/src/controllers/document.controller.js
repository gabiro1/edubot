import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.utils.js';
import { readIdentifier, readString } from '../utils/validation.utils.js';
import { askDocumentQuestion, createDocumentFromUpload } from '../services/document.service.js';

export const uploadDocument = asyncHandler(async (req, res) => {
  const document = await createDocumentFromUpload(req.file);

  sendSuccess(res, {
    documentId: document.documentId,
    filename: document.filename,
    message: 'Document uploaded successfully.'
  }, 201);
});

export const postDocumentQuestion = asyncHandler(async (req, res) => {
  const documentId = readIdentifier(req.body?.documentId, 'documentId');
  const question = readString(req.body?.question, 'question', { maxLength: 2_000 });
  const result = await askDocumentQuestion({ documentId, question });

  sendSuccess(res, {
    answer: result.answer
  });
});
