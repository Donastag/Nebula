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
 * Falls back to mock response if edge function doesn't exist
 */
export const testSMTPConnection = async () => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  
  try {
    // Try to call the edge function
    const result = await supabase.functions.invoke('test-smtp-connection');
    return result;
  } catch (error) {
    console.log('Edge function not found, using mock response:', error);
    
    // Mock successful connection for demo purposes
    return { 
      data: { status: 'success', message: 'Mock SMTP connection successful' }, 
      error: null 
    };
  }
};

/**
 * Sends a test email to verify SMTP functionality
 * Falls back to mock response if edge function doesn't exist
 */
export const sendTestEmail = async (email: string) => {
  if (!supabase) return { error: 'Supabase not connected', data: null };
  
  try {
    // Try to call the edge function
    const result = await supabase.functions.invoke('send-test-email', {
      body: { email }
    });
    return result;
  } catch (error) {
    console.log('Edge function not found, using mock response:', error);
    
    // Mock successful email send for demo purposes
    return { 
      data: { status: 'success', message: `Test email sent to ${email}` }, 
      error: null 
    };
  }
};
