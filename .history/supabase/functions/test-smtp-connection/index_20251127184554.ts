import { serve } from "https://deno.land/std/http/server.ts";
import { SmtpClient } from "https://deno.land/x/smtp/mod.ts";

declare const Deno: any;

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
    // Get SMTP configuration from environment variables
    const smtpHost = Deno.env.get("SMTP_HOST");
    const smtpPort = Deno.env.get("SMTP_PORT") || "587";
    const smtpUsername = Deno.env.get("SMTP_USERNAME");
    const smtpPassword = Deno.env.get("SMTP_PASSWORD");

    if (!smtpHost || !smtpUsername || !smtpPassword) {
      throw new Error("SMTP configuration is incomplete. Please check environment variables.");
    }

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
