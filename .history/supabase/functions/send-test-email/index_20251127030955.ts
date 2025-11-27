import { serve } from "https://deno.land/std/http/server.ts";
import { sendEmail } from "../_shared/smtp.ts";

serve(async (req) => {
  if (req.method === 'POST') {
    const { email } = await req.json();
    if (!email) {
      return new Response(JSON.stringify({ success: false, message: "Email address is required" }), {
        headers: { 'Content-Type': 'application/json' },
        status: 400
      });
    }

    try {
      await sendEmail(email, "SMTP Test Email", "<h1>Test Email from Nebulamail</h1><p>This is a test email to verify SMTP configuration.</p>");
      return new Response(JSON.stringify({ success: true, message: "Test email sent successfully" }), {
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ success: false, message: error.message }), {
        headers: { 'Content-Type': 'application/json' },
        status: 500
      });
    }
  } else {
    return new Response(JSON.stringify({ success: false, message: "Method not allowed" }), {
      headers: { 'Content-Type': 'application/json' },
      status: 405
    });
  }
});
