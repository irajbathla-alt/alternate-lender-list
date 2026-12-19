import { createClient } from "npm:@supabase/supabase-js@2.49.10";
import nodemailer from "npm:nodemailer@10.6.3";
import { brokerDetails, brokerIssue, brokerReplyAddress, renderNewsletter, newsletterImageUrl, newsletterLayout } from "./newsletter.js";

const website = "https://vancouverfinancecompany.com";
const companyEmail = "info@vancouverfinancecompany.com";
const company = "Vancouver Finance Company Inc.";
const origins = new Set([website, "https://www.vancouverfinancecompany.com"]);
const uuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const validEmail = (value: string) => value.length <= 254 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(value);
const fieldLimits = {subject:160, preheader:180, edition:80, title:120, intro:2200, firstTitle:100, firstBody:1600, secondTitle:100, secondBody:1600, heroImage:500, heroAlt:180, firstImage:500, secondImage:500, ctaTarget:20, ctaLabel:60, ctaUrl:500};

// Use the broker portal’s existing Gmail connection and token format.

const base = Deno.env.get("SUPABASE_URL") + "/functions/v1/vfc-gmail";
const clientId = Deno.env.get("VFC_GMAIL_CLIENT_ID");
const clientSecret = Deno.env.get("VFC_GMAIL_CLIENT_SECRET");

const gmailSendScope = "https://www.googleapis.com/auth/gmail.send";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function encryptionKey() {
  const material = await crypto.subtle.importKey("raw", encoder.encode(clientSecret!), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({
    name: "HKDF", hash: "SHA-256", salt: encoder.encode(base), info: encoder.encode("VFC Gmail refresh token v1"),
  }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function decrypt(value: string, broker: string) {
  const [iv, ciphertext] = value.split(".").map(part => Uint8Array.from(atob(part), char => char.charCodeAt(0)));
  return decoder.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: encoder.encode(broker) },
    await encryptionKey(), ciphertext));
}

async function googleToken(fields: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({ client_id: clientId!, client_secret: clientSecret!, ...fields }),
    signal: AbortSignal.timeout(10000),
  });
  return { ok: response.ok, data: await response.json() };
}

async function brokerMailbox(db,actor,withToken=false) {
  const fields = withToken ? "email,encrypted_refresh_token" : "email";
  const {data,error} = await db.from("vfc_gmail_connections").select(fields).eq("broker_id",actor).maybeSingle();
  if (error) throw Error("Mailbox unavailable");
  if (!data?.email || !validEmail(data.email)) return null;
  return data;
}

// Only an explicit Send from the broker can use this access. Mailbox identity
// and address must still match the account shown on the Send screen.
async function brokerAccess(actor,connection) {
  if (!clientId || !clientSecret || !connection?.encrypted_refresh_token) return null;
  const refresh_token = await decrypt(connection.encrypted_refresh_token, actor);
  const token = await googleToken({grant_type:"refresh_token",refresh_token});
  if (!token.ok || !token.data.access_token || !String(token.data.scope || "").split(/\s+/).includes(gmailSendScope)) return null;
  const profile = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: {Authorization:"Bearer "+token.data.access_token}, signal:AbortSignal.timeout(10000),
  });
  if (!profile.ok) return null;
  const user = await profile.json();
  if (user.email_verified!==true || String(user.email).toLowerCase()!==connection.email.toLowerCase()) return null;
  return token.data.access_token;
}

async function deliverGmail(access, message) {
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method:"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},
    body:JSON.stringify({raw:message.toString("base64url")}),signal:AbortSignal.timeout(15000),
  });
  if (!response.ok) return "failed";
  return (await response.json()).id ? "accepted" : "sending";
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const origin = req.headers.get("origin");
  const headers = {
    "Cache-Control": "no-store", Vary: "Origin",
    "Access-Control-Allow-Origin": origin && origins.has(origin) ? origin : website,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers:{...headers, "Content-Type":"application/json"},
  });
  const personal = url.searchParams.get("broker")==="1";
  const page = (body: string, status = 200) => new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+(personal?'Newsletter preferences':'VFC Newsletter')+'</title><main style="font:16px Arial;max-width:38rem;margin:3rem auto;padding:1rem">' +
    '<h1>'+(personal?'Newsletter preferences':company)+'</h1>' + body + '</main></html>',
    {status, headers:{...headers,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}},
  );

  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth:{persistSession:false,autoRefreshToken:false},
    });
    if (url.searchParams.has("unsubscribe")) {
      const token = url.searchParams.get("unsubscribe");
      if (!uuid(token)) return page("<p>This unsubscribe link is invalid.</p>", 400);
      if (req.method === "GET") return page('<p>'+(personal?'Stop receiving newsletters sent through this service.':'Stop receiving Vancouver Finance Company newsletters.')+'</p><form method="post"><button type="submit">Unsubscribe</button></form>');
      if (req.method !== "POST") return page("<p>Method not allowed.</p>", 405);
      const {data, error} = await db.from("vfc_newsletter_deliveries").select("recipient").eq("unsubscribe_token",token).maybeSingle();
      if (error) throw error;
      if (!data) return page("<p>This unsubscribe link is invalid.</p>", 404);
      const saved = await db.from("vfc_newsletter_suppressions").upsert({email:data.recipient},{onConflict:"email",ignoreDuplicates:true});
      if (saved.error) throw saved.error;
      return page(personal?"<p>You have been unsubscribed.</p>":"<p>You have been unsubscribed from VFC newsletters.</p>");
    }
    if (origin && !origins.has(origin)) return json({error:"Origin not permitted."},403);
    if (req.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (req.method !== "POST") return json({error:"Method not allowed."},405);
    const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return json({error:"Sign in to use Marketing."},401);
    const {data:identity,error:authError} = await db.auth.getUser(token);
    if (authError || !identity.user) return json({error:"Sign in again to use Marketing."},401);
    const actor = identity.user.id;
    const {data:profile,error:profileError} = await db.from("profiles").select("role,active,archived_at,full_name").eq("id",actor).maybeSingle();
    if (profileError) throw profileError;
    if (!profile?.active || profile.archived_at || !["admin","broker"].includes(profile.role)) {
      return json({error:"Active Admin or Broker access required."},403);
    }
    const raw = await req.text();
    if (raw.length > 180000) return json({error:"Request too large."},413);
    const body = JSON.parse(raw);
    if (raw.length > 16000 && !(profile.role === "broker" && body?.action === "import-audience")) {
      return json({error:"Request too large."},413);
    }
    const action = body?.action;
    // Resolve only the authenticated broker. Earlier accounts predate approval requests.
    const registration = profile.role === "broker" && ["workspace","send","save-draft"].includes(action)
      ? await db.rpc("vfc_marketing_broker_signup",{p_broker_id:actor}) : null;
    // A missing onboarding record must not prevent access to existing drafts.
    if (registration?.error) console.warn("Using broker profile for Marketing",registration.error.code);
    const broker = profile.role === "broker" ? {
      name:String(registration?.data?.name || profile.full_name || identity.user.user_metadata?.full_name || identity.user.user_metadata?.name || identity.user.email || "").trim().replace(/[\r\n]/g," ").slice(0,120),
      email:String(identity.user.email || "").trim(),
      phone:String(registration?.data?.phone || identity.user.phone || identity.user.user_metadata?.business_phone || identity.user.user_metadata?.phone || "").trim(),
    } : null;
    if (broker && (!broker.name || !validEmail(broker.email))) return json({error:"A broker name and account email are required."},400);

    const scope = broker ? "broker:" + actor : "company";
    const drafts = () => db.from("vfc_newsletter_drafts");
    const audience = () => db.from("vfc_newsletter_audience");
    const limit = broker ? 200 : 10;
    async function getSuppressions(emails: string[]) {
      // Bound the encoded PostgREST filter, including long addresses and plus tags.
      const suppressed = new Set<string>();
      let group: string[] = [], size = 0;
      async function check() {
        if (!group.length) return;
        const {data,error} = await db.from("vfc_newsletter_suppressions").select("email").in("email",group);
        if (error) throw error;
        for (const row of data || []) suppressed.add(row.email);
        group = [];
        size = 0;
      }
      for (const email of emails) {
        const length = encodeURIComponent(email).length + 12;
        if (size + length > 4800 || group.length >= 100) await check();
        group.push(email);
        size += length;
      }
      await check();
      return suppressed;
    }
    if (action === "workspace") {
      const activePage = (start: number) => audience().select("id,name,email,consent_date").eq("scope",scope)
        .is("removed_at",null).order("name").order("id").range(start,start+499);
      const [saved,contacts,history] = await Promise.all([
        drafts().select("id,content,updated_at").eq("scope",scope).order("updated_at",{ascending:false}).limit(100),
        activePage(0),
        db.from("vfc_newsletter_deliveries").select("subject,recipient,status,created_at")
          .eq("actor_id",actor).order("created_at",{ascending:false}).limit(broker ? 200 : 100),
      ]);
      if (saved.error || contacts.error || history.error) throw Error("Workspace unavailable");
      // Repeated imports should not hide names beyond the first page.
      if (broker && contacts.data?.length === 500) {
        for (let start=500; ; start+=500) {
          const more = await activePage(start);
          if (more.error) throw more.error;
          contacts.data.push(...more.data);
          if (more.data.length < 500) break;
        }
      }
      const emails = (contacts.data || []).map(contact => contact.email);
      const suppressed = await getSuppressions(emails);
      const sender = broker ? (await brokerMailbox(db,actor).catch(()=>null))?.email || null : undefined;
      return json({drafts:saved.data,audience:contacts.data?.filter(row=>!suppressed.has(row.email)),history:history.data,
        brokerSender:sender,brokerSignup:broker || undefined});
    }
    if (action === "import-audience") {
      if (!broker) return json({error:"Open Broker Marketing to import contacts."},403);
      const contacts = body.contacts;
      if (!Array.isArray(contacts) || !contacts.length || contacts.length > limit) {
        return json({error:"Review between 1 and 200 contacts per import."},400);
      }
      const note = typeof body.consentNote === "string" ? body.consentNote.trim() : "";
      const date = typeof body.consentDate === "string" ? body.consentDate : "";
      if (body.confirmed !== true || note.length < 5 || note.length > 500 || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date || date > new Date().toISOString().slice(0,10)) {
        return json({error:"Confirm consent and enter a valid consent date and source for this group."},400);
      }
      const unique = new Map<string,string>();
      for (const contact of contacts) {
        const email = typeof contact?.email === "string" ? contact.email.trim().toLowerCase() : "";
        const name = typeof contact?.name === "string" ? contact.name.trim().replace(/\s+/g," ").slice(0,160) : "";
        if (!validEmail(email) || /[\u0000-\u001f\u007f"]|\.\.|^[.]|[.]@|@[.]|[.]$/.test(email) || unique.has(email)) continue;
        unique.set(email,name || email.slice(0,160));
      }
      const blocked = await getSuppressions([...unique.keys()]);
      const rows = Array.from(unique,([email,name]) => ({scope,name,email,consent_date:date,consent_note:note,recorded_by:actor}))
        .filter(row => !blocked.has(row.email));
      // The unique key also covers removed entries. Never overwrite consent or reactivate a contact.
      if (!rows.length) return json({added:0,skipped:contacts.length});
      const {data,error} = await audience().upsert(rows,{onConflict:"scope,email",ignoreDuplicates:true}).select("id");
      if (error) throw error;
      const added = data?.length || 0;
      return json({added,skipped:contacts.length-added});
    }
    if (action === "add-audience") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const name = typeof body.name === "string" ? body.name.trim().slice(0,160) : "";
      const note = typeof body.consentNote === "string" ? body.consentNote.trim().slice(0,500) : "";
      const date = typeof body.consentDate === "string" ? body.consentDate : "";
      if (!validEmail(email) || !name || note.length < 5 || body.confirmed !== true ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || date > new Date().toISOString().slice(0,10)) {
        return json({error:"Enter the contact and record their newsletter consent."},400);
      }
      const blocked = await db.from("vfc_newsletter_suppressions").select("email").eq("email",email).maybeSingle();
      if (blocked.error) throw blocked.error;
      if (blocked.data) return json({error:"This email has unsubscribed."},409);
      const result = await audience().insert({scope,name,email,consent_date:date,consent_note:note,recorded_by:actor});
      if (result.error?.code === "23505") return json({error:"This email is already recorded in your audience."},409);
      if (result.error) throw result.error;
      return json({saved:true});
    }
    if (action === "remove-audience" && uuid(body.id)) {
      const result = await audience().update({removed_at:new Date().toISOString()}).eq("scope",scope).eq("id",body.id).is("removed_at",null);
      if (result.error) throw result.error;
      return json({saved:true});
    }
    if (action === "save-draft") {
      let content = Object.fromEntries(Object.entries(fieldLimits).map(([field,limit]) => [
        field, typeof body.draft?.[field] === "string" ? body.draft[field].trim().slice(0,limit) : "",
      ]));
      if (broker) {
        const details = brokerDetails(broker,body.draft||{});
        if (["brokerName","brokerPhone","brokerEmail"].some(key => typeof body.draft?.[key] === "string" &&
          body.draft[key].trim() !== details[key])) {
          return json({error:"Check your display name, public email and phone number in Broker details."},400);
        }
        content = brokerIssue({...content,...details},broker);
        for (const [field,limit] of Object.entries(fieldLimits)) content[field] = content[field].slice(0,limit);
      }
      content.subject = content.subject.replace(/[\r\n]+/g," ");
      content.layout = newsletterLayout(body.draft?.layout);
      if (!content.subject || !content.title || !content.intro) return json({error:"Add a subject, headline and introduction."},400);
      if (["heroImage","firstImage","secondImage"].some(field => content[field] && !newsletterImageUrl(content[field]))) {
        return json({error:"Newsletter images need public HTTPS links."},400);
      }
      if (!content.ctaTarget) content.ctaTarget = "contact";
      if (!["contact","apply","eligibility","website","custom"].includes(content.ctaTarget)) {
        return json({error:"Choose a valid main website link."},400);
      }
      if (content.ctaTarget === "custom" && !newsletterImageUrl(content.ctaUrl)) {
        return json({error:"Enter a valid HTTPS link for the newsletter button."},400);
      }
      if (body.id != null && !uuid(body.id)) return json({error:"Invalid draft."},400);
      // A composer opened before the layout release still submits the previous set of fields.
      if (body.id && (body.draft?.layout === undefined || body.draft?.heroAlt === undefined)) {
        const prior = await drafts().select("content").eq("scope",scope).eq("id",body.id).maybeSingle();
        if (prior.error) throw prior.error;
        if (!prior.data) return json({error:"Draft unavailable."},404);
        if (body.draft?.layout === undefined) content.layout = newsletterLayout(prior.data.content.layout);
        if (body.draft?.heroAlt === undefined && content.heroImage === prior.data.content.heroImage) {
          content.heroAlt = typeof prior.data.content.heroAlt === "string" ? prior.data.content.heroAlt.slice(0,180) : "";
        }
      }
      const row = {content,updated_at:new Date().toISOString()};
      const save = body.id ? drafts().update(row).eq("scope",scope).eq("id",body.id) : drafts().insert({...row,scope});
      if (broker && body.id && body.draftVersion) {
        if (typeof body.draftVersion !== "string" || !Number.isFinite(Date.parse(body.draftVersion))) return json({error:"Invalid draft version."},400);
        save.eq("updated_at",body.draftVersion);
      }
      const {data,error} = await save.select("id,content,updated_at").maybeSingle();
      if (error) throw error;
      if (!data && broker && body.id && body.draftVersion) {
        return json({error:"This draft changed elsewhere. Copy your edits and reopen Marketing to check the latest version."},409);
      }
      if (!data) return json({error:"Draft unavailable."},404);
      return json({draft:data});
    }
    const selection = body?.audienceIds;
    const offset = broker ? body?.offset ?? 0 : 0;
    const batchSize = 10;
    if (action !== "send" || !uuid(body.requestId) || !uuid(body.draftId) || !Array.isArray(selection) ||
        selection.length < 1 || selection.length > limit || new Set(selection).size !== selection.length || !selection.every(uuid) ||
        !Number.isInteger(offset) || offset < 0 || offset >= selection.length || offset % batchSize !== 0) {
      return json({error:"Choose a saved newsletter and up to "+limit+" subscribers."},400);
    }
    // One confirmed campaign, continued in short requests with the same per-recipient delivery key.
    const ids = selection.slice(offset,offset + batchSize);
    const [saved,contacts] = await Promise.all([
      drafts().select("content,updated_at").eq("scope",scope).eq("id",body.draftId).maybeSingle(),
      audience().select("email,consent_note,consent_date").eq("scope",scope).is("removed_at",null).in("id",ids),
    ]);
    if (saved.error || contacts.error) throw Error("Send data unavailable");
    if (!saved.data || contacts.data?.length !== ids.length) return json({error:"The draft or one of the subscribers is unavailable."},409);
    if (body.draftVersion && body.draftVersion !== saved.data.updated_at) {
      return json({error:"This newsletter changed. Reopen Marketing and preview the latest version before sending."},409);
    }
    const draft = brokerIssue(saved.data.content,broker);
    if (broker && (!draft.brokerName || !draft.brokerAddress)) {
      return json({error:"Add your name and business mailing address in Broker details, then save the draft."},409);
    }
    if (broker && ((draft.brokerEmail && !validEmail(draft.brokerEmail)) || /[\r\n]/.test(draft.subject))) return json({error:"Review the email address and subject."},400);
    const emails = contacts.data.map(contact=>contact.email);
    const notes = new Map(contacts.data.map(contact=>[contact.email,contact.consent_date + " · " + contact.consent_note]));
    let access=null, from={name:company,address:companyEmail};
    if (broker) {
      const mailbox=await brokerMailbox(db,actor,true);
      if (!mailbox || !body.brokerSender || body.brokerSender!==mailbox.email) {
        return json({error:"Check your Gmail connection in Settings and reopen Marketing to verify your sender."},409);
      }
      access = await brokerAccess(actor,mailbox).catch(()=>null);
      if (!access) return json({error:"Reconnect your Gmail in Settings to send this newsletter."},409);
      from = {name:draft.brokerName,address:mailbox.email};
    }
    const password = broker ? null : Deno.env.get("VFC_BROKER_ALERT_SMTP_PASSWORD");
    if (!broker && !password) return json({error:"The VFC newsletter sender is unavailable."},503);
    // Broker mail is composed in memory, never submitted to the company SMTP account.
    const mailer = broker ? nodemailer.createTransport({
      streamTransport:true,buffer:true,newline:"windows",disableFileAccess:true,disableUrlAccess:true,
    }) : nodemailer.createTransport({
      host:"mail.privateemail.com",port:465,secure:true,auth:{user:companyEmail,pass:password},
      connectionTimeout:6000,greetingTimeout:6000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true,
    });
    try {
      const deliver = async (email: string) => {
        const key = {actor_id:actor,request_id:body.requestId,recipient:email};
        const claim = await db.from("vfc_newsletter_deliveries").insert({...key,subject:draft.subject,consent_note:notes.get(email)})
          .select("unsubscribe_token").single();
        if (claim.error?.code === "23505") {
          const previous = await db.from("vfc_newsletter_deliveries").select("status").match(key).maybeSingle();
          return {email,status:previous.data?.status || "unconfirmed"};
        }
        if (claim.error || !claim.data) return {email,status:"failed"};
        const fresh = await db.from("vfc_newsletter_suppressions").select("email").eq("email",email).maybeSingle();
        let status = "failed";
        if (!fresh.error && !fresh.data) {
          const unsubscribe = Deno.env.get("SUPABASE_URL") + "/functions/v1/vfc-marketing-send?unsubscribe=" + claim.data.unsubscribe_token + (broker ? "&broker=1" : "");
          const preferences = website + (broker ? "/broker/unsubscribe.html#" : "/newsletter-unsubscribe.html#") + claim.data.unsubscribe_token;
          try {
            const sent = await mailer.sendMail({
              from,replyTo:broker ? brokerReplyAddress(draft,{...broker,sender:from.address}) : companyEmail,
              to:email,subject:draft.subject,html:renderNewsletter(draft,broker ? {...broker,sender:from.address} : null,preferences),
              headers:{"List-Unsubscribe":"<"+unsubscribe+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"},
            });
            if (broker) status = await deliverGmail(access,sent.message);
            else if (sent.accepted?.some(address => String(address).toLowerCase() === email)) status = "accepted";
          } catch {
            status = "sending";
          }
        }
        const logged = await db.from("vfc_newsletter_deliveries").update({status}).match(key);
        return {email,status:logged.error ? "unconfirmed" : status};
      };
      const results = [];
      const parallel = broker ? 4 : batchSize;
      for (let i=0; i<emails.length; i+=parallel) {
        results.push(...await Promise.all(emails.slice(i,i+parallel).map(deliver)));
      }
      const nextOffset = offset + ids.length < selection.length ? offset + ids.length : null;
      return json(broker ? {results,nextOffset} : {results});
    } finally {
      mailer.close();
    }
  } catch (error) {
    console.error("VFC newsletter send failed",error instanceof Error ? error.name : "unknown");
    return json({error:"The newsletter request could not be completed."},502);
  }
});
