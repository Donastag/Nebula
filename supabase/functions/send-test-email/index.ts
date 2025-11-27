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
    // Extract email from request body
    const requestData = await req.json();
    const { email } = requestData;

    if (!email) {
      throw new Error("Email address is required");
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error("Invalid email address format");
    }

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
    const smtpFrom = settings.from_email || settings.smtp_username;

    // Create test email content
    const testEmailSubject = "NebulaMail Executive - Test Email";
    const testEmailBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Test Email</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #1a0b2e, #2d1b4e); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
          .footer { background: #f0f0f0; padding: 15px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; color: #666; }
          .highlight { color: #9d00ff; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🚀 NebulaMail Executive Test Email</h1>
        </div>
        <div class="content">
          <p>Dear <span class="highlight">Email Testing User</span>,</p>
          
          <p>This is a <strong>test email</strong> sent from the NebulaMail Executive dashboard to verify your SMTP configuration.</p>
          
          <h3>✅ Test Results:</h3>
          <ul>
            <li><strong>Email Delivery:</strong> Successful</li>
            <li><strong>SMTP Connection:</strong> Working</li>
            <li><strong>Template Rendering:</strong> Active</li>
            <li><strong>Timestamp:</strong> ${new Date().toISOString()}</li>
          </ul>
          
          <p>If you received this email, your SMTP configuration is working correctly! 🎉</p>
          
          <h3>Next Steps:</h3>
          <ol>
            <li>✅ SMTP configuration verified</li>
            <li>📧 Email delivery confirmed</li>
            <li>🔄 Ready for production use</li>
          </ol>
          
          <p>You can now confidently send automated emails from your NebulaMail Executive dashboard.</p>
        </div>
        <div class="footer">
          <p>Sent by NebulaMail Executive | ${new Date().toLocaleDateString()}</p>
          <p>This email confirms your SMTP configuration is working correctly.</p>
        </div>
      </body>
      </html>
    `;

    // Send test email
    const client = new SmtpClient();
    
    try {
      await client.connect({
        hostname: smtpHost,
        port: Number(smtpPort),
        username: smtpUsername,
        password: smtpPassword,
      });

      await client.send({
        from: smtpFrom,
        to: email,
        subject: testEmailSubject,
        content: testEmailBody,
      });

      await client.close();

      return new Response(JSON.stringify({ 
        data: { 
          status: 'success', 
          message: `Test email sent successfully to ${email}`,
          details: {
            recipient: email,
            subject: testEmailSubject,
            timestamp: new Date().toISOString(),
            from: smtpFrom
          }
        } 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });

    } catch (smtpError) {
      console.error('SMTP Send Error:', smtpError);
      
      return new Response(JSON.stringify({ 
        error: {
          code: 'SMTP_SEND_FAILED',
          message: `Failed to send test email: ${smtpError.message}`,
          details: {
            recipient: email,
            smtpHost: smtpHost,
            smtpPort: smtpPort
          }
        }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('Send Test Email Error:', error);

    const errorResponse = {
      error: {
        code: 'SEND_TEST_EMAIL_ERROR',
        message: error.message || 'Failed to send test email',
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
