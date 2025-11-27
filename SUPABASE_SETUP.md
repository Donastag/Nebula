# Supabase Setup Guide

This guide will help you set up the NebulaMail Executive database schema and deploy the necessary edge functions.

## Prerequisites

1. A Supabase project created at https://supabase.com
2. Supabase CLI installed locally
3. Your project URL and service role key

## Database Schema Deployment

### 1. Get Your Supabase Credentials

From your Supabase dashboard:
- Go to Settings > API
- Copy your Project URL
- Copy your `service_role` key (not the `anon` key)

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here

# Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# SMTP Configuration (for Edge Functions)
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USERNAME=your_smtp_username
SMTP_PASSWORD=your_smtp_password
SMTP_FROM=noreply@your-domain.com
```

### 3. Deploy Database Schema

Run the following SQL in your Supabase SQL Editor:

```sql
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
```

### 4. Deploy Edge Functions

Navigate to your project directory and deploy the edge functions:

```bash
# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Deploy edge functions
supabase functions deploy schedule-birthday-jobs
supabase functions deploy send-scheduled-birthday-emails

# Set environment variables for edge functions
supabase secrets set SMTP_HOST=smtp.your-provider.com
supabase secrets set SMTP_PORT=587
supabase secrets set SMTP_USERNAME=your_smtp_username
supabase secrets set SMTP_PASSWORD=your_smtp_password
supabase secrets set SMTP_FROM=noreply@your-domain.com
```

### 5. Set Up Cron Jobs (Optional)

For automated birthday email scheduling, set up a cron job:

```bash
# Create a cron job that runs the birthday scheduler daily at 9 AM UTC
supabase functions deploy cron-birthday-scheduler
```

### 6. Test the Setup

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Navigate to `http://localhost:3000`

3. Sign up for a new account

4. Add a test contact with today's date as their birthday

5. Create a default email template

6. Go to Settings and manually run the scheduler and email sender

### 7. Enable Email Authentication (Optional)

To enable email authentication instead of password-only:

1. Go to Authentication > Settings in your Supabase dashboard
2. Enable "Enable email confirmations"
3. Configure your email template
4. Set up SMTP settings for Supabase

## Troubleshooting

### Common Issues

1. **RLS Policy Errors**: Ensure all tables have proper RLS policies
2. **Function Deployment Errors**: Check that your Supabase CLI is updated
3. **Environment Variables**: Verify all secrets are set correctly
4. **CORS Issues**: Ensure your domain is added to allowed origins

### Checking Function Logs

```bash
# View function logs
supabase functions logs schedule-birthday-jobs
supabase functions logs send-scheduled-birthday-emails
```

### Testing Functions Manually

```bash
# Test birthday scheduler
curl -X POST "https://your-project-ref.supabase.co/functions/v1/schedule-birthday-jobs" \
  -H "Authorization: Bearer YOUR_ANON_KEY"

# Test email sender
curl -X POST "https://your-project-ref.supabase.co/functions/v1/send-scheduled-birthday-emails" \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

## Security Notes

- Never commit your service role key to version control
- Use environment variables for all sensitive configuration
- Regularly rotate API keys and passwords
- Monitor function logs for unusual activity
- Implement rate limiting for API endpoints

## Production Checklist

- [ ] Database schema deployed
- [ ] RLS policies configured
- [ ] Edge functions deployed
- [ ] Environment variables set
- [ ] SMTP configuration working
- [ ] Authentication configured
- [ ] Domain added to allowed origins
- [ ] Monitoring set up
- [ ] Backup strategy implemented