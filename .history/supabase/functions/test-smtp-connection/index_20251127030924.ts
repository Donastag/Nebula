import { serve } from "https://deno.land/std/http/server.ts";
import { testConnection } from "../_shared/smtp.ts";

serve(async () => {
  try {
    await testConnection();
    return new Response(JSON.stringify({ success: true, message: "SMTP connection test successful" }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ success: false, message: error.message }), {
      headers: { 'Content-Type': 'application/json' },
      status: 500
    });
  }
});
