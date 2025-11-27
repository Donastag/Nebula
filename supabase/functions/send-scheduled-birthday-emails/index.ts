import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "../_shared/smtp.ts";
import { renderTemplate } from "../_shared/templates.ts";

declare const Deno: any;

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async () => {
  const now = new Date().toISOString();

  const { data: jobs } = await supabase
    .from("scheduled_jobs")
    .select("*")
    .lte("scheduled_at", now)
    .eq("status", "pending");

  if (!jobs) return new Response("No pending jobs");

  for (const job of jobs) {
    try {
      const { data: contact } = await supabase.from("contacts").select("*").eq("id", job.contact_id).single();
      const { data: template } = await supabase.from("email_templates").select("*").eq("id", job.template_id).single();

      const html = renderTemplate(template.body_html, { name: contact.full_name });

      await sendEmail(contact.email, template.subject, html);

      await supabase.from("scheduled_jobs").update({ status: "sent" }).eq("id", job.id);
      await supabase.from("email_logs").insert({
        user_id: job.user_id,
        contact_id: job.contact_id,
        template_id: job.template_id,
        status: "sent"
      });
    } catch (err) {
      await supabase.from("scheduled_jobs").update({ status: "failed" }).eq("id", job.id);
    }
  }

  return new Response("Birthday emails sent.");
});