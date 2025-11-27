import { SmtpClient } from "https://deno.land/x/smtp/mod.ts";

declare const Deno: any;

export async function sendEmail(to: string, subject: string, html: string) {
  const client = new SmtpClient();

  await client.connect({
    hostname: Deno.env.get("SMTP_HOST")!,
    port: Number(Deno.env.get("SMTP_PORT")!),
    username: Deno.env.get("SMTP_USERNAME")!,
    password: Deno.env.get("SMTP_PASSWORD")!,
  });

  await client.send({
    from: Deno.env.get("SMTP_FROM")!,
    to,
    subject,
    content: html
  });

  await client.close();
}

export async function testConnection() {
  const client = new SmtpClient();

  try {
    await client.connect({
      hostname: Deno.env.get("SMTP_HOST")!,
      port: Number(Deno.env.get("SMTP_PORT")!),
      username: Deno.env.get("SMTP_USERNAME")!,
      password: Deno.env.get("SMTP_PASSWORD")!,
    });
    await client.close();
    return { success: true };
  } catch (error) {
    throw error;
  }
}
