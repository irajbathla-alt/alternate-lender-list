import nodemailer from "npm:nodemailer@10.6.3";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { Buffer } from "node:buffer";

const url = Deno.env.get("SUPABASE_URL")!;
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const password = Deno.env.get("VFC_BROKER_ALERT_SMTP_PASSWORD");
const mailbox = "info@vancouverfinancecompany.com";
const gmailMailbox = "vancouverfinancecompany@gmail.com";
const gmailClientId = Deno.env.get("VFC_GMAIL_CLIENT_ID");
const gmailClientSecret = Deno.env.get("VFC_GMAIL_CLIENT_SECRET");
const gmailSendScope = "https://www.googleapis.com/auth/gmail.send";
const origins = new Set(["https://vancouverfinancecompany.com", "https://www.vancouverfinancecompany.com"]);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const email = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const limit = 12 * 1024 * 1024;

const mailer = () => nodemailer.createTransport({ host: "mail.privateemail.com", port: 465, secure: true,
      auth: { user: mailbox, pass: password }, connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 15000 });

async function gmailAccessToken(admin: string, encrypted: string) {
  if (!gmailClientId || !gmailClientSecret) return null;
  const encoder = new TextEncoder();
  const tokenParts = encrypted.split(".").map(part => Uint8Array.from(atob(part), c => c.charCodeAt(0)));
  const material = await crypto.subtle.importKey("raw", encoder.encode(gmailClientSecret), "HKDF", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({
    name: "HKDF", hash: "SHA-256", salt: encoder.encode(url + "/functions/v1/vfc-intelligence"),
    info: encoder.encode("VFC Intelligence refresh token v1"),
  }, material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const refreshToken = new TextDecoder().decode(await crypto.subtle.decrypt({
    name: "AES-GCM", iv: tokenParts[0], additionalData: encoder.encode("lender-send:" + admin),
  }, key, tokenParts[1]));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({
      client_id: gmailClientId, client_secret: gmailClientSecret,
      grant_type: "refresh_token", refresh_token: refreshToken,
    }), signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  return response.ok && typeof data.access_token === "string" && String(data.scope || "").split(" ").includes(gmailSendScope)
    ? data.access_token : null;
}

function advisorEmail(number: string, isMessage: boolean) {
  const portal = "https://vancouverfinancecompany.com/broker/";
  const brand = "Vancouver Finance Company Inc.";
  const title = isMessage ? "You have a new message" : "An update is available";
  const intro = isMessage
    ? "VFC Admin has sent you a new message about this application."
    : "VFC Admin has posted an update to this financing application.";
  const instruction = "Sign in to the Broker Portal to review the details and any next steps.";
  const privacy = "For your privacy, financing details stay in the Broker Portal.";
  return {
    text: [title, intro, instruction, "Review Your File: " + portal, "Application: " + number, privacy, brand].join("\n\n"),
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0f4fa;color:#252525;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f0f4fa"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #dce5f0;border-radius:12px">
<tr><td style="padding:27px 24px">
<p style="margin:0 0 15px;color:#315b96;font-size:11px;letter-spacing:1px;text-transform:uppercase">${brand}</p>
<div role="heading" aria-level="1" style="margin:0 0 12px;color:#25364b;font:normal 400 19px/1.4 Arial,Helvetica,sans-serif">${title}</div>
<p style="margin:0 0 18px;color:#344459;font-size:14px;line-height:1.65">${intro} ${instruction}</p>
<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px"><tr><td bgcolor="#0866ff" style="border-radius:8px"><a href="${portal}" style="display:inline-block;padding:12px 17px;font-size:13px;font-weight:600;color:#fff;text-decoration:none">Review Your File</a></td></tr></table>
<p style="margin:0 0 9px;color:#52647a;font-size:14px">Application: ${number}</p>
<p style="margin:0 0 22px;color:#52647a;font-size:14px;line-height:1.5">${privacy}</p>
<p style="margin:0;padding-top:16px;border-top:1px solid #e5e5e5;color:#52647a;font-size:13px">${brand}</p>
</td></tr></table></td></tr></table></body></html>`,
  };
}

async function notifyAdvisor(actor: string, input: any, respond: (status: number, data: object) => Response) {
  const isMessage = input.action === "advisor_message_email";
  const key = String(isMessage ? input.message_id : input.event_id);
  if (!(isMessage ? uuid.test(key) : /^[1-9]\d{0,17}$/.test(key))) return respond(400, { error: "Invalid update reference." });
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const record = isMessage
    ? await db.from("messages").select("application_id").eq("id", key).eq("sender_id", actor)
        .eq("channel", "broker_admin").gte("created_at", cutoff).maybeSingle()
    : await db.from("audit_logs").select("application_id").eq("id", key).eq("actor_id", actor)
        .eq("action", "broker_decision_published").gte("created_at", cutoff).maybeSingle();
  if (record.error || !record.data?.application_id) return respond(403, { error: "This update is not eligible for email." });
  const { data: app } = await db.from("applications").select("id,application_number,source,broker_id,submitted_at")
    .eq("id", record.data.application_id).is("archived_at",null).eq("qa_test",false).maybeSingle();
  if (!app?.submitted_at || app.source !== "broker" || !app.broker_id) return respond(400, { error: "No assigned broker on this application." });
  const [profile, account] = await Promise.all([
    db.from("profiles").select("active,role").eq("id", app.broker_id).maybeSingle(),
    db.auth.admin.getUserById(app.broker_id),
  ]);
  const to = account.data.user?.email;
  if (!profile.data?.active || profile.data.role !== "broker" || !account.data.user?.email_confirmed_at ||
      !to || !email.test(to) || to.endsWith("@example.invalid")) return respond(400, { error: "The assigned broker has no verified email." });
  if (!password) return respond(503, { error: "VFC mail is unavailable." });
  const attempts = await db.from("audit_logs").select("id", { count: "exact", head: true }).eq("actor_id", actor)
    .eq("action", "admin_advisor_email_attempted").gte("created_at", new Date(Date.now() - 3600000).toISOString());
  if (attempts.error) return respond(503, { error: "Could not verify the email audit log." });
  if ((attempts.count || 0) >= 20) return respond(429, { error: "Hourly advisor email limit reached." });

  const number = "VFC-" + String(app.application_number).padStart(4, "0");
  const audit = { application_id: app.id, actor_id: actor, entity_type: "application", entity_id: app.id,
    metadata: { email_key: (isMessage ? "message:" : "update:") + key, recipient: to, broker_id: app.broker_id, email_provider: "private_email" } };
  const attempt = await db.from("audit_logs").insert({ ...audit, action: "admin_advisor_email_attempted" });
  if (attempt.error) return respond(attempt.error.code === "23505" ? 409 : 503, {
    error: attempt.error.code === "23505" ? "Email already attempted for this update. Verify delivery before resending." : "Could not record the send attempt.",
  });
  const kind = isMessage ? "message" : "application update";
  try {
    const delivery = await mailer().sendMail({
      from: { name: "Vancouver Finance Company Inc.", address: mailbox }, to,
      subject: number + " | New " + kind + " from VFC Admin",
      ...advisorEmail(number, isMessage),
    });
    if (!delivery.accepted.length) throw Error("No recipient accepted");
  } catch {
    await db.from("audit_logs").insert({ ...audit, action: "admin_advisor_email_unconfirmed" });
    return respond(502, { error: "Mail acceptance could not be confirmed. Verify delivery before resending." });
  }
  const logged = await db.from("audit_logs").insert({ ...audit, action: "admin_advisor_email_sent" });
  return respond(200, { status: "sent", logged: !logged.error });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  const headers = { "Access-Control-Allow-Origin": origins.has(origin) ? origin : "https://vancouverfinancecompany.com",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
  const respond = (status: number, data: object) => Response.json(data, { status, headers });
  if (origin && !origins.has(origin)) return respond(403, { error: "Origin not allowed." });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return respond(405, { error: "Use POST." });
  try {
    const bearer = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!bearer) return respond(401, { error: "Admin sign-in required." });
    const { data: auth } = await db.auth.getUser(bearer);
    if (!auth.user) return respond(401, { error: "Admin sign-in required." });
    const actor = auth.user.id;
    const { data: profile } = await db.from("profiles").select("role,active").eq("id", actor).maybeSingle();
    if (!profile?.active || profile.role !== "admin") return respond(403, { error: "VFC Admin access required." });

    const input = await req.json().catch(() => null);
    if (input?.action === "advisor_message_email" || input?.action === "advisor_update_email") return await notifyAdvisor(actor, input, respond);
    const readGmailConnection = () => db.from("vfc_lender_gmail_connections").select("encrypted_refresh_token").eq("admin_id", actor).maybeSingle();
    if (input?.action === "sender_options") {
      const {data, error} = await readGmailConnection();
      if (error) return respond(503, {error:"Gmail connection could not be checked."});
      return respond(200, {gmail_configured:Boolean(gmailClientId && gmailClientSecret && data)});
    }
    if (input?.sender != null && input.sender !== "gmail" && input.sender !== "business") {
      return respond(400, { error: "Choose a valid sender." });
    }
    const useGmail = input?.sender === "gmail";
    const senderAddress = useGmail ? gmailMailbox : mailbox;
    const appId = String(input?.application_id || "");
    const recipient = String(input?.recipient_email || "").trim();
    const presets = { afnbcc: "brokers@bccfund.com", icapital: "domenic@icapital.ca", bizcap: "teamjs@bizcapfunding.com", arbutus: "credit@arbutuscapital.com", elect: "hello@electcapital.ca", canacap: "apps@canacap.ca", sheaves: "apps@sheavescapital.ca", km: "submissions@kmcapital.ca", xuper: "iso@xpfunding.com" };
    const preset = input?.lender_preset;
    if (preset != null && (!Object.hasOwn(presets, preset) || recipient.toLowerCase() !== presets[preset])) {
      return respond(400, { error: "The recipient does not match the selected lender." });
    }
    const recipientCc = preset === "xuper" ? "isosubmission@xpfunding2.com" : undefined;
    let subject = String(input?.subject || "").trim();
    const lenderName = String(input?.lender_name || "").trim();
    const message = String(input?.body || "").trim();
    const ids = input?.document_ids;
    const signedId = input?.signed_application_id;
    const pnwId = input?.signed_pnw_id;
    if (!uuid.test(appId) || (pnwId != null && (typeof pnwId !== "string" || !uuid.test(pnwId))) || (signedId != null && (typeof signedId !== "string" || !uuid.test(signedId))) || recipient.length > 180 || !email.test(recipient) || subject.length < 6 ||
        subject.length > 180 || /[\r\n]/.test(subject) || message.length < 20 || message.length > 8000 ||
        !Array.isArray(ids) || ids.some(id => typeof id !== "string" || !uuid.test(id)) ||
        new Set(ids).size !== ids.length || input?.authorization_confirmed !== true) {
      return respond(400, { error: "Verify the lender email, message, document selection, and client authorization." });
    }

    if (ids.length + Number(Boolean(pnwId)) > 25) {
      return respond(400, { error: "Select up to 25 additional documents. The selected e-signed application is counted separately." });
    }

    if (!useGmail && !password) return respond(503, { error: "VFC mail is unavailable." });

    const { data: app } = await db.from("applications").select("id,application_number,submitted_at,version").eq("id", appId).is("archived_at",null).eq("qa_test",false).maybeSingle();
    if (!app?.submitted_at) return respond(403, { error: "Only active, submitted, non-test applications can be emailed to lenders." });
    let accessToken: string | null = null;
    if (useGmail) {
      const {data, error} = await readGmailConnection();
      if (error) return respond(503, {error:"Gmail connection could not be checked."});
      if (data) accessToken = await gmailAccessToken(actor, data.encrypted_refresh_token).catch(() => null);
      if (!accessToken) return respond(409, {error:"Connect or reconnect Gmail before using it to send."});
    }
    const ref = "VFC-" + String(app.application_number).padStart(4,"0");
    const suppliedRefs = [...subject.matchAll(/\bVFC-0*(\d{1,16})\b/gi)].map(m=>m[1].replace(/^0+/,"")||"0");
    if(suppliedRefs.some(n=>n!==String(app.application_number)))return respond(400,{error:"The subject contains a different VFC application reference."});
    if(preset==null&&!subject.toUpperCase().startsWith(ref+" | "))subject=(ref+" | "+subject.replace(new RegExp("^VFC-0*"+app.application_number+"\\s*[|:–—-]?\\s*","i"),"")).slice(0,180);
    const lenderLabel=lenderName||recipient.toLowerCase();
    if(lenderLabel.length<2||lenderLabel.length>100||/[\r\n]/.test(lenderLabel))return respond(400,{error:"Enter a valid lender name."});
    const sources: { path: string; filename: string }[] = [];
    let signedVersion: string | null = null;
    let signedApplicationId: string | null = null;
    // Explicit null opts out. Older portal clients may omit the field to attach the current version.
    if (signedId !== null) {
      const signedQuery = db.from("vfc_signing_links").select("id,signed_pdf_path,signed_pdf_sha256,application_snapshot")
        .eq("application_id", appId).eq("status", "signed");
      const { data: signed, error: signedError } = await (signedId
        ? signedQuery.eq("id", signedId)
        : signedQuery.eq("application_snapshot->>version", String(app.version)))
        .order("signed_at", { ascending: false }).limit(1).maybeSingle();
      signedVersion = String(signed?.application_snapshot?.version ?? "");
      if (signedError) return respond(503, { error: "Could not verify the selected signed application." });
      if (!signed?.signed_pdf_path || !/^[a-f0-9]{64}$/i.test(signed.signed_pdf_sha256 || "") || !/^\d+$/.test(signedVersion)) {
        return respond(409, { error: "Select a saved signed application for this deal." });
      }
  
      sources.push({ path: signed.signed_pdf_path, filename: "VFC-" + String(app.application_number).padStart(4, "0") + "-Signed-v" + signedVersion + ".pdf" });
      signedApplicationId = signed.id;
    }
    if (ids.length) {
      const asAdmin = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: "Bearer " + bearer } } });
      const { data: files, error } = await asAdmin.rpc("vfc_admin_document_inbox",{p_application:appId});
      if (error) return respond(503, { error: "Could not verify shared documents." });
      for (const id of ids) {
        const file = files.find((f: any) => f.document_id === id && String(f.application_number) === String(app.application_number));
        if (!file?.storage_path || file.scan_status !== "clean") return respond(400, { error: "Only shared documents that passed their security scan can be attached." });
        sources.push({ path: file.storage_path, filename: String(file.filename).replace(/[\r\n\u0000]/g, "").slice(0, 180) || "Shared document" });
      }
    }

    const attempts = await db.from("audit_logs").select("id", { count: "exact", head: true }).eq("actor_id", actor)
      .eq("action", "admin_lender_email_attempted").gte("created_at", new Date(Date.now() - 3600000).toISOString());
    if (attempts.error) return respond(503, { error: "Could not verify the email audit log." });
    if ((attempts.count || 0) >= 15) return respond(429, { error: "Hourly lender email limit reached." });
    const attachments = [];
    let total = 0;
    for (const source of sources) {
      const { data: file, error } = await db.storage.from("application-documents").download(source.path);
      if (error || !file) return respond(503, { error: "An attachment could not be loaded." });
      total += file.size;
      if (total > limit) return respond(400, { error: "Attachments total more than 12 MB. Select fewer documents." });
      attachments.push({ filename: source.filename, content: Buffer.from(await file.arrayBuffer()) });
    }
    if (pnwId) {
      const { data: pnw, error: pnwError } = await db.from("vfc_pnw_requests").select("id")
        .eq("id", pnwId).eq("application_id", appId).not("signed_at", "is", null).maybeSingle();
      if (pnwError) return respond(503, { error: "Could not verify the signed Personal Net Worth Statement." });
      if (!pnw) return respond(400, { error: "The signed Personal Net Worth Statement does not belong to this application." });
      const sealed = await fetch(url + "/functions/v1/vfc-pnw-pdf", {
        method: "POST",
        headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")!, Authorization: "Bearer " + bearer, "Content-Type": "application/json" },
        body: JSON.stringify({ id: pnwId }),
        signal: AbortSignal.timeout(25000),
      });
      if (!sealed.ok || !sealed.headers.get("Content-Type")?.includes("application/pdf")) return respond(503, { error: "The signed Personal Net Worth Statement could not be prepared. No email was sent." });
      const pdf = Buffer.from(await sealed.arrayBuffer());
      total += pdf.byteLength;
      if (total > limit) return respond(400, { error: "Attachments total more than 12 MB. Select fewer documents." });
      attachments.push({ filename: "VFC-" + String(app.application_number).padStart(4, "0") + "-Signed-Personal-Net-Worth.pdf", content: pdf });
    }
    const latest = await db.from("applications").select("version").eq("id", appId).is("archived_at",null).eq("qa_test",false).maybeSingle();
    if (latest.error || latest.data?.version !== app.version) return respond(409, { error: "The application changed. Reopen it before sending." });
    const audit = { application_id: appId, actor_id: actor, entity_type: "application", entity_id: appId,
      metadata: { recipient:recipient.toLowerCase(), ...(recipientCc ? { recipient_cc: recipientCc } : {}), application_reference:ref, application_version: signedVersion, current_application_version: app.version, signed_application_id: signedApplicationId, signed_pnw_id: pnwId || null, document_ids: ids, sender_email: senderAddress, email_provider: useGmail ? "gmail" : "private_email" } };
    const attempted = await db.from("audit_logs").insert({ ...audit, action: "admin_lender_email_attempted" });
    if (attempted.error) return respond(503, { error: "Could not record the send attempt. No email was sent." });

    try {
      const messageOptions = { from: { name: "Vancouver Finance Company Inc.", address: senderAddress },
        to: recipient, cc: recipientCc, subject, text: message, attachments };
      if (accessToken) {
        const mime = await nodemailer.createTransport({streamTransport:true,buffer:true,newline:"windows"}).sendMail(messageOptions);
        const delivery = await fetch("https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media", {
          method:"POST", headers:{Authorization:"Bearer " + accessToken,"Content-Type":"message/rfc822"},
          body:new Uint8Array(mime.message), signal:AbortSignal.timeout(25000),
        });
        if (!delivery.ok || !(await delivery.json()).id) throw Error("Gmail acceptance unconfirmed");
      } else {
        const delivery = await mailer().sendMail(messageOptions);
        const accepted = new Set(delivery.accepted.map(address => String(address).toLowerCase()));
        if (!accepted.has(recipient.toLowerCase()) || (recipientCc && !accepted.has(recipientCc))) throw new Error("Recipient acceptance incomplete");
      }
    } catch {
      await db.from("audit_logs").insert({ ...audit, action: "admin_lender_email_unconfirmed" });
      return respond(502, { error: "Mail acceptance could not be confirmed. Verify delivery before resending." });
    }
    const logged = await db.from("audit_logs").insert({ ...audit, action: "admin_lender_email_sent" });
    const tracking=await db.rpc("vfc_record_lender_event",{p_admin:actor,p_event:{application_id:appId,lender:lenderLabel,status:"submitted",decision_date:new Date().toISOString().slice(0,10)}});
    return respond(200, { status: "sent", attachment_count: attachments.length, logged: !logged.error, tracking_saved:!tracking.error, application_reference:ref });
  } catch {
    return respond(503, { error: "The email request could not be confirmed." });
  }
});
