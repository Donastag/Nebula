-- 1. Contacts
CREATE TABLE contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  birthday date NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 2. Email Templates
CREATE TABLE email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  subject text NOT NULL,
  body_html text NOT NULL,
  background_url text,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Ensure only one default template per user
CREATE UNIQUE INDEX only_one_default
ON email_templates (user_id)
WHERE is_default = true;

-- 3. Email Logs
CREATE TABLE email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  contact_id uuid REFERENCES contacts(id),
  template_id uuid REFERENCES email_templates(id),
  sent_at timestamptz DEFAULT now(),
  status text,
  error_message text
);

-- 4. SMTP Settings
CREATE TABLE settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  from_name text,
  from_email text
);

-- 5. Scheduled Jobs
CREATE TABLE scheduled_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  contact_id uuid REFERENCES contacts(id),
  template_id uuid REFERENCES email_templates(id),
  scheduled_at timestamptz NOT NULL,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);


-- Row-Level Security Examples:

ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner access" ON contacts
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Repeat RLS for templates, logs, scheduled_jobs.
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner access" ON email_templates
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner access" ON email_logs
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

ALTER TABLE scheduled_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner access" ON scheduled_jobs
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner access" ON settings
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
