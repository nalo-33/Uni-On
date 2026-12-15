# Uni On
Your University. Your World. Always On. — React + Vite + TypeScript + Supabase PWA (Midnight Glass).

## Run
1. `npm install && npm run dev`
2. No keys? The app runs in **local demo mode** (seeded data, stored in your browser).
3. With Supabase: create a project, run `supabase/schema.sql` in the SQL editor, copy `.env.example` to `.env`, fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and add your site URL under Auth → URL Configuration (needed for password reset).

## AI assistant
The key never touches the frontend. `supabase functions deploy ai-assistant` then `supabase secrets set ANTHROPIC_API_KEY=your_key` (optional `AI_MODEL`).

## Deploy
`npm run build`, then host `dist/` on Vercel/Netlify/Cloudflare Pages (SPA fallback to index.html). Over HTTPS the app is installable: Safari → Share → Add to Home Screen; Chrome → Install.

## Privacy
Tasks, events, courses, lectures and grades use RLS `user_id = auth.uid()`. Calendar data is never read by the social features. Groups and messages are visible only to group members.

## Not yet built
Direct-message UI (schema is ready: `messages.recipient_id`), file sharing (Supabase Storage + `messages.file_url`), PNG icons for older iOS, push notifications.
