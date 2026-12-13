import assert from 'node:assert/strict';
import test from 'node:test';

import {
  hasPdfSignature,
  safeFilename,
  selectRelevantChunks,
  splitTextIntoChunks
} from '../src/services/document.service.js';

test('hasPdfSignature checks the file bytes instead of the filename', () => {
  assert.equal(hasPdfSignature(Buffer.from('%PDF-1.7\nbody')), true);
  assert.equal(hasPdfSignature(Buffer.from('not really a pdf')), false);
});

test('safeFilename removes path and control characters', () => {
  assert.equal(safeFilename('../private/notes<>.pdf'), 'notes__.pdf');
});

test('splitTextIntoChunks bounds long document sections', () => {
  const chunks = splitTextIntoChunks('alpha '.repeat(2_000), 500, 50);

  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 500));
});

test('selectRelevantChunks prioritizes sections matching the question', () => {
  const text = [
    'A history section about ancient trade routes.',
    'Photosynthesis uses sunlight, water and carbon dioxide to make glucose.',
    'A mathematics section about angles and triangles.'
  ].join('\n'.repeat(20));

  const chunks = selectRelevantChunks(text, 'How does photosynthesis make glucose?');

  assert.match(chunks.join('\n'), /Photosynthesis/);
});
