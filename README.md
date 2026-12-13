# EduBot AI

EduBot AI is a Vite React frontend and Node.js/Express backend for an educational assistant.

## Project layout

- `frontend/` — Vite React app, deployed to Vercel
- `backend/` — Express API, deployed to Render
- `render.yaml` — Render backend Blueprint configuration

## Local development

```bash
cd backend
npm install
npm start
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Copy each `.env.example` to `.env` and fill in the required values. Never commit `.env` files.

## Production configuration

Set `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` in Vercel. Set the backend variables from `backend/.env.example` in Render. `CLIENT_URL` and `FRONTEND_URL` must contain the deployed Vercel URL.
