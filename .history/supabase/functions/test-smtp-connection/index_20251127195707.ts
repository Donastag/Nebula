import { serve } from "https://deno.land/std/http/server.ts";
import { SmtpClient } from "https://deno.land/x/smtp/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: any;

// Get Supabase configuration from environment
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    // Get SMTP configuration from database settings
    const { data: settings, error } = await supabase
      .from('settings')
      .select('*')
      .single();

    if (error) {
      throw new Error(`Failed to load SMTP settings: ${error.message}`);
    }

    if (!settings || !settings.smtp_host || !settings.smtp_username || !settings.smtp_password) {
      throw new Error("SMTP configuration incomplete. Please save your settings first.");
    }

    const smtpHost = settings.smtp_host;
    const smtpPort = settings.smtp_port?.toString() || "587";
    const smtpUsername = settings.smtp_username;
    const smtpPassword = settings.smtp_password;

    // Test SMTP connection
    const client = new SmtpClient();
    
    try {
      await client.connect({
        hostname: smtpHost,
        port: Number(smtpPort),
        username: smtpUsername,
        password: smtpPassword,
      });

      // If we get here, connection was successful
      await client.close();

      return new Response(JSON.stringify({ 
        data: { 
          status: 'success', 
          message: 'SMTP connection test successful',
          details: {
            host: smtpHost,
            port: smtpPort,
            username: smtpUsername,
            timestamp: new Date().toISOString()
          }
        } 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });

    } catch (smtpError) {
      console.error('SMTP Connection Error:', smtpError);
      
      return new Response(JSON.stringify({ 
        error: {
          code: 'SMTP_CONNECTION_FAILED',
          message: `SMTP connection failed: ${smtpError.message}`,
          details: {
            host: smtpHost,
            port: smtpPort,
            username: smtpUsername
          }
        }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('Test SMTP Connection Error:', error);

    const errorResponse = {
      error: {
        code: 'TEST_CONNECTION_ERROR',
        message: error.message || 'Failed to test SMTP connection',
        details: {
          timestamp: new Date().toISOString()
        }
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
