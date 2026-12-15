# Uni On deadline reminders

## What is implemented
- Tasks are rendered directly on their due date in the existing private calendar (no duplicate event rows are created).
- Midterm and Final are one-tap presets in each course. Assignments, quizzes, presentations, projects, practical exams, OSPE and custom types can be added with their own dates.
- Items within 7 days are highlighted red in Daily Tasks, Calendar, course assessments and the Dashboard. Tomorrow, today and overdue have stronger red states.
- The reminder Edge Function sends email at 7 days, 1 day and on the due date, with a unique log per item and reminder stage.

## Setup email reminders
1. Run `supabase/reminders.sql` in the Supabase SQL Editor after `supabase/schema.sql`.
2. Deploy: `supabase functions deploy send-deadline-reminders`.
3. Set function secrets:
   - `RESEND_API_KEY` — API key from Resend.
   - `EMAIL_FROM` — a verified sender, e.g. `Uni On <reminders@your-verified-domain.com>`.
   - `CRON_SECRET` — a long random secret.
   - `DEFAULT_TIME_ZONE` — defaults to `Asia/Riyadh`.
   Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions automatically; never expose the service-role key in the browser.
4. Enable `pg_cron`, `pg_net`, and Vault in Supabase. In SQL Editor, create Vault secrets named `project_url` and `cron_secret` using the example statements in `supabase/reminders.sql`, then uncomment and run the `cron.schedule` block. The job runs at 06:00 UTC (09:00 Riyadh).
5. In Supabase Authentication settings, enable email confirmations and configure your site's redirect URLs. Sign-up and password reset already use the authenticated email.
6. Test by creating a task or assessment due in 7 days, then invoke the function using the `CRON_SECRET` bearer token. The reminder log prevents repeat sends for the same stage.

Email reminders cannot send until a verified Resend sender, secrets, function deployment and scheduled job are configured. In-app red alerts work independently of email setup.
