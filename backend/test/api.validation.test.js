import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';

import app from '../src/app.js';

test('GET /api/health reports database status', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 503);
  assert.equal(response.body.success, false);
  assert.equal(response.body.database.state, 'disconnected');
});

test('requests from an unconfigured browser origin are rejected', async () => {
  const response = await request(app)
    .get('/api/health')
    .set('Origin', 'https://untrusted.example');

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'CORS_ORIGIN_DENIED');
});

test('POST /api/chat rejects an empty message', async () => {
  const response = await request(app)
    .post('/api/chat')
    .send({ message: '' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/auth/register validates account details', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'not-an-email', password: 'short' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/auth/sign-in validates the password length', async () => {
  const response = await request(app)
    .post('/api/auth/sign-in')
    .send({ email: 'student@example.com', password: 'short' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/auth/forgot-password validates the email address', async () => {
  const response = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'not-an-email' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/auth/reset-password requires a reset token', async () => {
  const response = await request(app)
    .post('/api/auth/reset-password')
    .send({ password: 'new-password-123' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/auth/google requires a credential', async () => {
  const response = await request(app)
    .post('/api/auth/google')
    .send({ credential: '' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/documents/ask rejects malformed identifiers', async () => {
  const response = await request(app)
    .post('/api/documents/ask')
    .send({ documentId: 'not a valid id', question: 'What is this about?' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});

test('POST /api/documents/upload rejects a file with a fake PDF extension', async () => {
  const response = await request(app)
    .post('/api/documents/upload')
    .attach('file', Buffer.from('not a PDF'), 'notes.pdf');

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_FILE_SIGNATURE');
});

test('POST /api/quizzes/generate validates the question count', async () => {
  const response = await request(app)
    .post('/api/quizzes/generate')
    .send({
      subject: 'Biology',
      topic: 'Photosynthesis',
      difficulty: 'Beginner',
      numberOfQuestions: 0
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_INPUT');
});
