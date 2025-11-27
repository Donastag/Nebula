import { createClient } from '@supabase/supabase-js';

// The Supabase client is initialized only if the environment variables are present.
// This allows the app to fallback to mock data if the backend isn't connected yet.

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;

export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey)
  : null;

/**
 * Manually triggers the birthday scheduler Edge Function.
 * Useful for testing or forcing a check outside of cron hours.
 */
export const runBirthdayScheduler = async () => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  return await supabase.functions.invoke('schedule-birthday-jobs');
};

/**
 * Manually triggers the email sender Edge Function.
 * Useful for processing the queue immediately.
 */
export const runEmailSender = async () => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  return await supabase.functions.invoke('send-scheduled-birthday-emails');
};

/**
 * Tests SMTP connection by invoking a test edge function
 */
export const testSMTPConnection = async () => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  return await supabase.functions.invoke('test-smtp-connection');
};

/**
 * Sends a test email to verify SMTP functionality
 */
export const sendTestEmail = async (email: string) => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  return await supabase.functions.invoke('send-test-email', {
    body: { email }
  });
};

/**
 * Tests the SMTP connection.
 */
export const testSMTPConnection = async () => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  return await supabase.functions.invoke('test-smtp-connection');
};

/**
 * Sends a test email to the specified address.
 */
export const sendTestEmail = async (email: string) => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  return await supabase.functions.invoke('send-test-email', { body: { email } });
};
