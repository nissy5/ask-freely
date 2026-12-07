# ASK FREELY — new project

A simple public anonymous question page and a separate password-protected admin page.

## Before publishing
1. Create a Supabase project at https://supabase.com.
2. In Supabase, open **SQL Editor**, paste `supabase.sql`, and run it.
3. In Supabase **Project Settings → API**, copy the Project URL and `service_role` key. Keep the service-role key private.
4. Create a new GitHub repository and upload all files in this folder.
5. On Render, create a **New Web Service** and connect that repository. Build command: `npm install`; Start command: `npm start`.
6. In Render → Environment, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD` (set a new private password; do not send it in chat)
   - `SESSION_SECRET` (a random secret of at least 32 characters)
7. Deploy. Public page: `https://YOUR-SERVICE.onrender.com/`
8. Admin page: `https://YOUR-SERVICE.onrender.com/admin.html`

Both admins use the same `ADMIN_PASSWORD`.

## Privacy limits
The application does not ask visitors for identity details and the database stores only question text plus an automatically generated row ID needed to manage/delete questions. The app does not intentionally store IP addresses, user agents, location, or sender timestamps. However, hosting, network, and database providers may process technical connection data or keep infrastructure logs under their own policies. Do not promise absolute zero data collection. Rate limiting is used to reduce spam; it is in-memory and does not create an identity profile.

Use HTTPS only. Keep the Supabase service-role key and admin password in Render environment variables, never in frontend files or GitHub.
