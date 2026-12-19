import nodemailer from "npm:nodemailer@10.6.3";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const mailbox = "info@vancouverfinancecompany.com";
const appPassword = Deno.env.get("VFC_BROKER_ALERT_SMTP_PASSWORD");
const database = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const mailer = nodemailer.createTransport({
  host: "mail.privateemail.com",
  port: 465,
  secure: true,
  auth: { user: mailbox, pass: appPassword },
  connectionTimeout: 6000,
  greetingTimeout: 6000,
  socketTimeout: 10000,
});

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const body = await request.json().catch(() => null);
  const deliveryId = body?.delivery_id;
  if (typeof deliveryId !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(deliveryId)) {
    return new Response(null, { status: 400 });
  }
  if (!appPassword) { console.warn("Broker alert SMTP secret missing"); return new Response(null, { status: 503 }); }
  const claim = await database.rpc("vfc_broker_alert_delivery", { p_delivery_id: deliveryId, p_transition: "claim" });
  if (claim.error) { console.warn("Broker alert claim failed", claim.error.code); return new Response(null, { status: 503 }); }
  if (claim.data !== true) return new Response(null, { status: 204 });

  let outcome = "failed";
  try {
    const result = await mailer.sendMail({
      from: { name: "Vancouver Finance Company Inc.", address: mailbox },
      to: mailbox,
      subject: "New broker signup | Vancouver Finance Company",
      text: "A broker has submitted an access request. Sign in to the VFC Admin Portal and open the broker directory to review it.\n\nhttps://vancouverfinancecompany.com/admin/",
    });
    if (result.accepted.length > 0) outcome = "sent";
  } catch (error) {
    const code = (error as { code?: string }).code;
    console.warn("Broker alert SMTP error", ["EAUTH", "ECONNECTION", "ETIMEDOUT", "ESOCKET", "EENVELOPE"].includes(code ?? "") ? code : "other");
  }

  const saved = await database.rpc("vfc_broker_alert_delivery", { p_delivery_id: deliveryId, p_transition: outcome });
  return new Response(null, { status: saved.error || saved.data !== true || outcome !== "sent" ? 503 : 204 });
});
