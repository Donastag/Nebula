import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "@supabase/supabase-js";

declare const Deno: any;

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async () => {
  const today = new Date();
  const month = today.getMonth() + 1;
  const day = today.getDate();

  const { data: contacts } = await supabase
    .from("contacts")
    .select("*")
    .filter("extract(month from birthday)", "eq", month)
    .filter("extract(day from birthday)", "eq", day);

  if (!contacts) return new Response("No birthdays today");

  for (const contact of contacts) {
    const { data: template } = await supabase
      .from("email_templates")
      .select("*")
      .eq("user_id", contact.user_id)
      .eq("is_default", true)
      .single();

    if (!template) continue;

    const scheduledDate = new Date(today);
    scheduledDate.setHours(8, 0, 0, 0); // 8AM EAT
    scheduledDate.setHours(scheduledDate.getHours() - 3); // UTC

    await supabase.from("scheduled_jobs").insert({
      user_id: contact.user_id,
      contact_id: contact.id,
      template_id: template.id,
      scheduled_at: scheduledDate.toISOString(),
      status: "pending"
    });
  }

  return new Response("Birthday jobs scheduled");
});