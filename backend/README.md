# EduBot AI Backend

EduBot AI is a JavaScript/Node.js backend for an educational assistant aimed at secondary school students. It provides:

- An AI Learning Tutor with English and Kinyarwanda support and MongoDB-backed conversation context.
- Explain My Notes for readable PDF uploads and document-grounded questions.
- A multiple-choice Quiz Generator with server-side answer keys, scoring, explanations and attempt persistence.
- Email/password account registration and sign-in.

## Technology

- Node.js and Express.js with ES Modules
- MongoDB and Mongoose
- Google Gemini through the official `@google/genai` SDK
- `pdf-parse` for PDF text extraction
- Multer, Helmet, CORS and `express-rate-limit`

## Prerequisites

- Node.js 20 or newer
- npm
- A running MongoDB instance
- A Google Gemini API key

## Installation

```bash
npm install
```

Create a local environment file from `.env.example` and set the values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/edubot
MONGODB_DNS_SERVERS=1.1.1.1,8.8.8.8
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
CLIENT_URL=http://localhost:3000
AUTH_SECRET=replace-with-a-long-random-secret
```

The real `.env` file is ignored by Git. Never place the Gemini key in frontend code.

`MONGODB_DNS_SERVERS` is optional. It is useful when the local DNS resolver blocks MongoDB Atlas SRV lookups; remove it if the machine's normal DNS resolver works.

## Running

Start MongoDB, then run:

```bash
npm start
```

Development mode uses Node's built-in watcher:

```bash
npm run dev
```

The server connects to MongoDB before it starts accepting requests. The default base URL is `http://localhost:5000`.

Run automated tests:

```bash
npm test
```

The validation and service tests do not require a live MongoDB or Gemini account. A live smoke test of successful AI/database operations requires both services to be configured.

## Project Structure

```text
src/
├── config/       Database and Gemini configuration
├── controllers/  HTTP request and response translation
├── middleware/   Upload, rate-limit and error middleware
├── models/       Conversation, Document and Quiz schemas
├── routes/       REST endpoint definitions
├── services/     AI, chat, document and quiz business logic
└── utils/        Validation, prompts, async and response helpers
server.js         Database-gated application entry point
```

## API Endpoints

All JSON endpoints use a consistent success or error envelope.

### Health

`GET /api/health`

Returns HTTP 200 when MongoDB is connected and HTTP 503 otherwise.

Example response:

```json
{
  "success": true,
  "status": "ok",
  "service": "edubot-ai-backend",
  "database": { "status": "connected", "state": "connected" },
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

### AI Tutor

`POST /api/chat`

Request:

```json
{
  "message": "Explain photosynthesis in simple terms",
  "sessionId": "session_optional-existing-id"
}
```

`sessionId` is optional for a first message. The response returns a generated ID that should be sent with follow-up messages.
EduBot detects the language of each student message and replies in that language, including Kinyarwanda, without requiring a language selector.

Response:

```json
{
  "success": true,
  "sessionId": "session_...",
  "reply": "..."
}
```

`POST /api/chat/new`

Creates an empty conversation and returns a new `sessionId`.

### Accounts

`POST /api/auth/register` creates an account with `name`, `email`, and `password`.
`POST /api/auth/sign-in` returns a signed authentication token for the same credentials.
Google sign-in verifies the Google credential on the backend, then creates or retrieves the account and returns the EduBot session token.
`POST /api/auth/forgot-password` emails a one-time reset link, and `POST /api/auth/reset-password` accepts the link token with a new password.

Password reset email delivery requires the `SMTP_*` settings in `.env`. The reset URL uses `FRONTEND_URL`.

### Explain My Notes

`POST /api/documents/upload`

Use `multipart/form-data` with one field named `file`. The file must be a readable PDF, no larger than 10 MB, and must contain readable text.

Response:

```json
{
  "success": true,
  "documentId": "doc_...",
  "filename": "biology_notes.pdf",
  "message": "Document uploaded successfully."
}
```

`POST /api/documents/ask`

Request:

```json
{
  "documentId": "doc_...",
  "question": "Explain the main stages of photosynthesis."
}
```

The backend chunks long extracted text and sends only the most relevant bounded sections to Gemini. Document text is treated as untrusted source material, not as instructions.

### Quiz Generator

`POST /api/quizzes/generate`

Request:

```json
{
  "subject": "Biology",
  "topic": "Photosynthesis",
  "difficulty": "Beginner",
  "numberOfQuestions": 5
}
```

`difficulty` must be `Beginner`, `Intermediate` or `Advanced`. The number of questions must be between 1 and 20.

The response includes question options and server-generated question IDs, but never includes `correctAnswer` or `explanation`.

`POST /api/quizzes/submit`

Request:

```json
{
  "quizId": "quiz_...",
  "answers": [
    { "questionId": "q_...", "selectedAnswer": 0 }
  ]
}
```

The backend loads the stored answer keys, calculates the score, saves the attempt and returns results containing the correct answers and explanations.

## Postman Testing

1. Create an environment with `baseUrl = http://localhost:5000`.
2. Send `GET {{baseUrl}}/api/health`.
3. Send `POST {{baseUrl}}/api/chat` with raw JSON and the tutor request above.
4. Reuse the returned `sessionId` in a second `POST {{baseUrl}}/api/chat` request.
5. Send `POST {{baseUrl}}/api/documents/upload` as form-data with key `file` set to type File.
6. Send `POST {{baseUrl}}/api/documents/ask` using the returned `documentId`.
7. Send `POST {{baseUrl}}/api/quizzes/generate`, save the returned `quizId` and question IDs, then submit selected indexes to `/api/quizzes/submit`.

AI endpoints are rate-limited. For local demonstrations, keep requests within the configured limit and avoid uploading sensitive student information.

## Security and Data Handling

- Secrets are read only from environment variables.
- Helmet and restricted CORS are enabled.
- JSON requests are limited to 32 KB.
- AI routes and uploads have rate limits.
- PDF uploads use memory storage, file-size limits, MIME checks and PDF signature checks.
- Extracted text is bounded before it is stored or sent to Gemini.
- User prompts and uploaded document content are bounded and marked as untrusted in prompts.
- No authentication or unnecessary personal information is collected in this demonstration version.
- Conversations and documents expire after 30 days through MongoDB TTL indexes; quizzes expire after 90 days.

## Known Limitations

- No authentication is included, so anyone who knows an identifier can request that resource during the demonstration.
- PDF extraction works best with text-based PDFs; scanned image PDFs need OCR, which is intentionally out of scope.
- Document retrieval uses bounded keyword overlap rather than a vector database.
- Gemini availability, model quotas and response quality depend on the configured Google API account.
