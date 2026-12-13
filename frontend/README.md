# EduBot AI Frontend

The frontend is a Vite React application in `EDUBOTS/frontend`. It uses the existing backend in `EDUBOTS/backend` without changing or replacing it.

## Current Integration

The existing backend provides these connected flows:

- AI Tutor through `POST /api/chat` and `POST /api/chat/new`.
- PDF upload and document questions through `/api/documents/upload` and `/api/documents/ask`.
- Quiz generation and server-side submission through `/api/quizzes/generate` and `/api/quizzes/submit`.
- Service health through `GET /api/health`.
- Email/password registration and sign-in, Google sign-in, and password recovery.

The frontend stores the active guest session ID and the visible conversation transcript locally so a refresh can restore the current guest experience. The backend still owns AI context and quiz answer keys.

The current backend issues a signed EduBot session token after email/password or verified Google sign-in. Guest conversations remain available locally, while authenticated users can access the same tutor experience with a saved account session.

## Setup

```bash
npm install
```

Create `frontend/.env` from `.env.example` when the API is not running at the default URL:

```env
VITE_API_URL=http://localhost:5000/api
```

The Vite development server uses port `3000`, matching the existing backend CORS configuration.

## Run

Start the backend first from `EDUBOTS/backend`, then run the frontend:

```bash
npm run dev
```

Open `http://localhost:3000`.

Production build and preview:

```bash
npm run build
npm run preview
```

Tests:

```bash
npm test
```

## Design

- DM Sans is the only font family.
- The interface uses the specified EduBot purple ramp and semantic theme tokens.
- Dark mode uses pure black `#000000` as its main background.
- No gradients or emoji icons are used.
- Lucide icons, keyboard focus states, responsive navigation, reduced-motion support, and accessible labels are included.
