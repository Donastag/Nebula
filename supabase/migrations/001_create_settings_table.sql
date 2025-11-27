-- Create settings table for SMTP configuration
CREATE TABLE IF NOT EXISTS settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  from_name text,
  from_email text
);

-- Enable Row Level Security
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Owner access" ON settings;

-- Create policy to allow users to access only their own settings
CREATE POLICY "Owner access" ON settings
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Grant necessary permissions
GRANT ALL ON settings TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;