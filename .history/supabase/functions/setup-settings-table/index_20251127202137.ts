import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    // Get Supabase configuration from environment
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Create settings table if it doesn't exist
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS settings (
        user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
        smtp_host text,
        smtp_port integer,
        smtp_username text,
        smtp_password text,
        from_name text,
        from_email text
      );
      
      ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
      
      DROP POLICY IF EXISTS "Owner access" ON settings;
      CREATE POLICY "Owner access" ON settings
      FOR ALL USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
    `;

    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { 
      sql: createTableSQL 
    });

    if (error) {
      // If RPC doesn't exist, try direct table creation
      console.log('RPC method not available, trying alternative approach');
      
      // Try to insert a test row to see if table exists
      const { data: testData, error: testError } = await supabase
        .from('settings')
        .select('*')
        .limit(1);
      
      if (testError) {
        throw new Error(`Settings table may not exist or be accessible: ${testError.message}`);
      }
    }

    return new Response(JSON.stringify({ 
      data: { 
        status: 'success', 
        message: 'Settings table setup completed',
        details: {
          timestamp: new Date().toISOString()
        }
      } 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Setup Error:', error);

    const errorResponse = {
      error: {
        code: 'SETUP_ERROR',
        message: error.message || 'Failed to setup settings table',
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