-- Run after the main schema.sql. Stores each sent stage to prevent duplicate emails.
create table if not exists public.reminder_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null,
  item_kind text not null,
  stage text not null check (stage in ('7d','1d','today')),
  due_date date not null,
  sent_at timestamptz not null default now(),
  unique(user_id,item_id,item_kind,stage)
);
alter table public.reminder_logs enable row level security;
create policy "users can read own reminder history" on public.reminder_logs for select using (user_id = auth.uid());
-- The Edge Function uses the service role to write logs; do not expose the service role key.

-- Optional daily scheduler. First enable pg_cron and pg_net in Supabase,
-- then store the project URL and CRON_SECRET in Vault and replace the two placeholders.
-- select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'project_url');
-- select vault.create_secret('YOUR_LONG_RANDOM_CRON_SECRET', 'cron_secret');
-- select cron.schedule('uni-on-deadline-reminders', '0 6 * * *', $$
--   select net.http_post(
--     url := (select decrypted_secret from vault.decrypted_secrets where name='project_url') || '/functions/v1/send-deadline-reminders',
--     headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='cron_secret')),
--     body := '{}'::jsonb
--   );
-- $$);
