# SyncRoom Workspace Rules

- **Stack**: React + Vite + Tailwind CSS + `lucide-react` icons, with a Vercel Serverless Function at `api/classify.js`.
- **Security**: Never expose `GEMINI_API_KEY` in frontend code; all LLM calls go through `/api/classify`.
- **Verification**: Always verify changes by running `npm run build` and checking the UI in the built-in browser preview.
