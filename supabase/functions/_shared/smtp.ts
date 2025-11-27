import { SmtpClient } from "https://deno.land/x/smtp/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: any;

// Get Supabase configuration from environment
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function getSMTPSettings() {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned"
    console.error('Error fetching SMTP settings:', error);
    throw new Error('Failed to load SMTP settings');
  }

  return data;
}

export async function sendEmail(to: string, subject: string, html: string) {
  const settings = await getSMTPSettings();

  if (!settings) {
    throw new Error('SMTP settings not configured');
  }

  const client = new SmtpClient();

  await client.connect({
    hostname: settings.smtp_host,
    port: Number(settings.smtp_port),
    username: settings.smtp_username,
    password: settings.smtp_password,
  });

  await client.send({
    from: settings.from_email || settings.smtp_username,
    to,
    subject,
    content: html
  });

  await client.close();
}

export async function testConnection() {
  const settings = await getSMTPSettings();

  if (!settings) {
    throw new Error('SMTP settings not configured');
  }

  const client = new SmtpClient();

  try {
    await client.connect({
      hostname: settings.smtp_host,
      port: Number(settings.smtp_port),
      username: settings.smtp_username,
      password: settings.smtp_password,
    });
    await client.close();
    return { success: true };
  } catch (error) {
    throw error;
  }
}
