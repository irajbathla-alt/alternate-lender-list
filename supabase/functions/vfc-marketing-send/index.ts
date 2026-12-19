import { createClient } from "npm:@supabase/supabase-js@2.49.10";
import nodemailer from "npm:nodemailer@10.6.3";
import { renderNewsletter, newsletterImageUrl, newsletterLayout } from "./newsletter.js";

const website = "https://vancouverfinancecompany.com";
const companyEmail = "info@vancouverfinancecompany.com";
const company = "Vancouver Finance Company Inc.";
const origins = new Set([website, "https://www.vancouverfinancecompany.com"]);
const uuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const validEmail = (value: string) => value.length <= 254 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(value);
const fieldLimits = {subject:160, preheader:180, edition:80, title:120, intro:2200, firstTitle:100, firstBody:1600, secondTitle:100, secondBody:1600, heroImage:500, heroAlt:180, firstImage:500, secondImage:500, ctaTarget:20, ctaLabel:60, ctaUrl:500};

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

    const scope = broker ? "broker:" + actor : "company";
    const drafts = () => db.from("vfc_newsletter_drafts");
    const audience = () => db.from("vfc_newsletter_audience");
    const action = body?.action;
    if (action === "workspace") {
      const [saved,contacts,history] = await Promise.all([
        drafts().select("id,content,updated_at").eq("scope",scope).order("updated_at",{ascending:false}).limit(100),
        audience().select("id,name,email,consent_date").eq("scope",scope).is("removed_at",null).order("name").limit(500),
        db.from("vfc_newsletter_deliveries").select("subject,recipient,status,created_at")
          .eq("actor_id",actor).order("created_at",{ascending:false}).limit(100),
      ]);
      if (saved.error || contacts.error || history.error) throw Error("Workspace unavailable");
      const emails = (contacts.data || []).map(contact => contact.email);
      const blocked = emails.length ? await db.from("vfc_newsletter_suppressions").select("email").in("email",emails) : {data:[],error:null};
      if (blocked.error) throw blocked.error;
      const suppressed = new Set(blocked.data?.map(row => row.email));
      return json({drafts:saved.data,audience:contacts.data?.filter(row=>!suppressed.has(row.email)),history:history.data});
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
      const content = Object.fromEntries(Object.entries(fieldLimits).map(([field,limit]) => [
        field, typeof body.draft?.[field] === "string" ? body.draft[field].trim().slice(0,limit) : "",
      ]));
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
      const {data,error} = await save.select("id,content,updated_at").maybeSingle();
      if (error) throw error;
      if (!data) return json({error:"Draft unavailable."},404);
      return json({draft:data});
    }
    const ids = body?.audienceIds;
    if (action !== "send" || !uuid(body.requestId) || !uuid(body.draftId) || !Array.isArray(ids) ||
        ids.length < 1 || ids.length > 10 || new Set(ids).size !== ids.length || !ids.every(uuid)) {
      return json({error:"Choose a saved newsletter and up to 10 subscribers."},400);
    }
    const [saved,contacts] = await Promise.all([
      drafts().select("content,updated_at").eq("scope",scope).eq("id",body.draftId).maybeSingle(),
      audience().select("email,consent_note,consent_date").eq("scope",scope).is("removed_at",null).in("id",ids),
    ]);
    if (saved.error || contacts.error) throw Error("Send data unavailable");
    if (!saved.data || contacts.data?.length !== ids.length) return json({error:"The draft or one of the subscribers is unavailable."},409);
    if (body.draftVersion && body.draftVersion !== saved.data.updated_at) {
      return json({error:"This newsletter changed. Reopen Marketing and preview the latest version before sending."},409);
    }
    const draft = saved.data.content;
    const emails = contacts.data.map(contact=>contact.email);
    const notes = new Map(contacts.data.map(contact=>[contact.email,contact.consent_date + " · " + contact.consent_note]));
    const password = Deno.env.get("VFC_BROKER_ALERT_SMTP_PASSWORD");
    if (!password) return json({error:"The VFC newsletter sender is unavailable."},503);
    const mailer = nodemailer.createTransport({
      host:"mail.privateemail.com",port:465,secure:true,auth:{user:companyEmail,pass:password},
      connectionTimeout:6000,greetingTimeout:6000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true,
    });
    try {
      const results = await Promise.all(emails.map(async (email) => {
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
