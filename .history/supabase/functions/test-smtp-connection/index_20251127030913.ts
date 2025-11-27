import { createClient } from "supabase";
import { corsHeaders } from "../_shared/cors.ts";
import { testConnection } from "../_shared/smtp.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { data, error } = await testConnection();
    if (error) throw error;
    return new Response(JSON.stringify({ success: true, message: "SMTP connection test successful" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200
    });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ success: false, message: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500
    });
  }
});
