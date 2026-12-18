import { createClient } from "npm:@supabase/supabase-js@2.49.10";
import nodemailer from "npm:nodemailer@10.6.3";
import { renderNewsletter, newsletterImageUrl } from "./newsletter.js";

const website = "https://vancouverfinancecompany.com";
const companyEmail = "info@vancouverfinancecompany.com";
const company = "Vancouver Finance Company Inc.";
const origins = new Set([website, "https://www.vancouverfinancecompany.com"]);
const uuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const validEmail = (value: string) => value.length <= 254 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(value);
const fieldLimits = {subject:160, preheader:180, edition:80, title:120, intro:2200, firstTitle:100, firstBody:1600, secondTitle:100, secondBody:1600, heroImage:500, firstImage:500, secondImage:500};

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
  const page = (body: string, status = 200) => new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>VFC Newsletter</title><main style="font:16px Arial;max-width:38rem;margin:3rem auto;padding:1rem">' +
    '<h1>Vancouver Finance Company Inc.</h1>' + body + '</main></html>',
    {status, headers:{...headers,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}},
  );

  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth:{persistSession:false,autoRefreshToken:false},
    });
    if (url.searchParams.has("unsubscribe")) {
      const token = url.searchParams.get("unsubscribe");
      if (!uuid(token)) return page("<p>This unsubscribe link is invalid.</p>", 400);
      if (req.method === "GET") return page('<p>Stop receiving Vancouver Finance Company newsletters.</p><form method="post"><button type="submit">Unsubscribe</button></form>');
      if (req.method !== "POST") return page("<p>Method not allowed.</p>", 405);
      const {data, error} = await db.from("vfc_newsletter_deliveries").select("recipient").eq("unsubscribe_token",token).maybeSingle();
      if (error) throw error;
      if (!data) return page("<p>This unsubscribe link is invalid.</p>", 404);
      const saved = await db.from("vfc_newsletter_suppressions").upsert({email:data.recipient},{onConflict:"email",ignoreDuplicates:true});
      if (saved.error) throw saved.error;
      return page("<p>You have been unsubscribed from VFC newsletters.</p>");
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
    if (raw.length > 16000) return json({error:"Request too large."},413);
    const body = JSON.parse(raw);
    const broker = profile.role === "broker" ? {
      name:String(profile.full_name || identity.user.user_metadata?.full_name || identity.user.email || "").trim().replace(/[\r\n]/g," ").slice(0,160),
      email:String(identity.user.email || "").trim(),
    } : null;
    if (broker && (!broker.name || !validEmail(broker.email))) return json({error:"A broker name and account email are required."},400);

    let records = db.from("applications").select("id,business_name,application_number,clients!inner(full_name,email,archived_at,broker_id)")
      .is("archived_at",null).eq("qa_test",false).is("clients.archived_at",null);
    if (broker) records = records.eq("broker_id",actor).eq("clients.broker_id",actor);
    else records = records.not("submitted_at","is",null);

    const list = body?.action === "clients";
    const ids = body?.applicationIds;
    if (!list && (body?.action !== "send" || !uuid(body.requestId) || !Array.isArray(ids) ||
        ids.length < 1 || ids.length > 10 || new Set(ids).size !== ids.length || !ids.every(uuid))) {
      return json({error:"Select up to 10 clients and provide a valid send request."},400);
    }
    const note = typeof body?.consentNote === "string" ? body.consentNote.trim() : "";
    if (!list && (body.consentConfirmed !== true || note.length < 5 || note.length > 500)) {
      return json({error:"Confirm newsletter consent and record where it was obtained."},400);
    }
    records = list ? records.order("application_number",{ascending:false}).limit(250) : records.in("id",ids);
    const {data:rows,error:rowsError} = await records;
    if (rowsError) throw rowsError;
    const clients = (rows || []).flatMap((row:any) => {
      const email = String(row.clients?.email || "").trim().toLowerCase();
      return validEmail(email) ? [{id:row.id,name:row.clients.full_name,business:row.business_name,email}] : [];
    });
    const emails = [...new Set(clients.map(client => client.email))];
    const suppression = emails.length ? await db.from("vfc_newsletter_suppressions").select("email").in("email",emails) : {data:[],error:null};
    if (suppression.error) throw suppression.error;
    const blocked = new Set(suppression.data?.map(row => row.email));
    const eligible = clients.filter(client => !blocked.has(client.email));
    if (list) return json({clients:[...new Map(eligible.reverse().map(client => [client.email,client])).values()].reverse()});
    if (clients.length !== ids.length || eligible.length !== ids.length) return json({error:"One or more recipients are unavailable or unsubscribed."},409);

    const draft = Object.fromEntries(Object.entries(fieldLimits).map(([field,limit]) => [
      field, typeof body.draft?.[field] === "string" ? body.draft[field].trim().slice(0,limit) : "",
    ]));
    if (['heroImage','firstImage','secondImage'].some(field => draft[field] && !newsletterImageUrl(draft[field]))) {
      return json({error:"Newsletter images need public HTTPS links."},400);
    }
    draft.subject = draft.subject.replace(/[\r\n]+/g," ");
    if (!draft.subject || !draft.title || !draft.intro) return json({error:"Add a subject, headline and introduction."},400);
    const password = Deno.env.get("VFC_BROKER_ALERT_SMTP_PASSWORD");
    if (!password) return json({error:"The VFC newsletter sender is unavailable."},503);
    const mailer = nodemailer.createTransport({
      host:"mail.privateemail.com",port:465,secure:true,auth:{user:companyEmail,pass:password},
      connectionTimeout:6000,greetingTimeout:6000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true,
    });
    try {
      const results = await Promise.all(emails.map(async (email) => {
        const key = {actor_id:actor,request_id:body.requestId,recipient:email};
        const claim = await db.from("vfc_newsletter_deliveries").insert({...key,subject:draft.subject,consent_note:note})
          .select("unsubscribe_token").single();
        if (claim.error?.code === "23505") {
          const previous = await db.from("vfc_newsletter_deliveries").select("status").match(key).maybeSingle();
          return {email,status:previous.data?.status || "unconfirmed"};
        }
        if (claim.error || !claim.data) return {email,status:"failed"};
        const fresh = await db.from("vfc_newsletter_suppressions").select("email").eq("email",email).maybeSingle();
        let status = "failed";
        if (!fresh.error && !fresh.data) {
          const unsubscribe = Deno.env.get("SUPABASE_URL") + "/functions/v1/vfc-marketing-send?unsubscribe=" + claim.data.unsubscribe_token;
          try {
            const sent = await mailer.sendMail({
              from:{name:broker?.name ? broker.name + " · VFC" : company,address:companyEmail},replyTo:broker?.email || companyEmail,
              to:email,subject:draft.subject,html:renderNewsletter(draft,broker,website + "/newsletter-unsubscribe.html#" + claim.data.unsubscribe_token),
              headers:{"List-Unsubscribe":"<"+unsubscribe+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"},
            });
            if (sent.accepted?.some(address => String(address).toLowerCase() === email)) status = "accepted";
          } catch {
            status = "sending";
          }
        }
        const logged = await db.from("vfc_newsletter_deliveries").update({status}).match(key);
        return {email,status:logged.error ? "unconfirmed" : status};
      }));
      return json({results});
    } finally {
      mailer.close();
    }
  } catch (error) {
    console.error("VFC newsletter send failed",error instanceof Error ? error.name : "unknown");
    return json({error:"The newsletter request could not be completed."},502);
  }
});
