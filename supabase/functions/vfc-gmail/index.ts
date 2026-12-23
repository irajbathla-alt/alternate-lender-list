import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const base = Deno.env.get("SUPABASE_URL") + "/functions/v1/vfc-gmail";
const clientId = Deno.env.get("VFC_GMAIL_CLIENT_ID");
const clientSecret = Deno.env.get("VFC_GMAIL_CLIENT_SECRET");
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const portal = "https://www.vancouverfinancecompany.com";
const allowedOrigins = [portal, "https://vancouverfinancecompany.com"];
const scope = "https://www.googleapis.com/auth/gmail.send";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function encode(bytes: Uint8Array) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}
const urlEncode = (bytes: Uint8Array) => encode(bytes).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const random = () => urlEncode(crypto.getRandomValues(new Uint8Array(32)));
const digest = async (value: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
const hash = async (value: string) => Array.from(await digest(value), byte => byte.toString(16).padStart(2, "0")).join("");
const address = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);

async function encryptionKey() {
  const material = await crypto.subtle.importKey("raw", encoder.encode(clientSecret!), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({
    name: "HKDF", hash: "SHA-256", salt: encoder.encode(base), info: encoder.encode("VFC Gmail refresh token v1"),
  }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function encrypt(value: string, broker: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encoder.encode(broker) },
    await encryptionKey(), encoder.encode(value));
  return encode(iv) + "." + encode(new Uint8Array(ciphertext));
}

async function decrypt(value: string, broker: string) {
  const [iv, ciphertext] = value.split(".").map(part => Uint8Array.from(atob(part), char => char.charCodeAt(0)));
  return decoder.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: encoder.encode(broker) },
    await encryptionKey(), ciphertext));
}

function json(origin: string, status: number, data: unknown) {
  return Response.json(data, { status, headers: {
    "Cache-Control": "no-store", "Access-Control-Allow-Origin": origin, "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  } });
}

function redirect(url: string, cookie?: string) {
  const headers = new Headers({ Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

const cookieAttrs = "; Path=/functions/v1/vfc-gmail/callback; Secure; HttpOnly; SameSite=Lax";
const finish = (status: string) => redirect(portal + "/broker/#gmail=" + status, "vfc_gmail_browser=" + cookieAttrs + "; Max-Age=0");

async function activeBroker(id: string) {
  const { data } = await db.from("profiles").select("role,active").eq("id", id).maybeSingle();
  return data?.active === true && data.role === "broker";
}

async function pendingGmailSignup(id: string) {
  const { data } = await db.rpc("vfc_gmail_pending_signup", { p_user: id });
  return data === true;
}

async function googleToken(fields: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({ client_id: clientId!, client_secret: clientSecret!, ...fields }),
    signal: AbortSignal.timeout(10000),
  });
  return { ok: response.ok, data: await response.json() };
}

async function browserFlow(req: Request, url: URL) {
  const state = url.searchParams.get("state") || "";
  if (!/^[\w-]{43}$/.test(state)) return finish("failed");
  const stateHash = await hash(state);
  const now = new Date().toISOString();
  if (url.pathname.endsWith("/authorize")) {
    const browser = random();
    const { data } = await db.from("vfc_gmail_oauth_states").update({ browser_hash: await hash(browser) })
      .eq("state_hash", stateHash).is("browser_hash", null).gt("expires_at", now).select("verifier").maybeSingle();
    if (!data) return finish("failed");
    const query = new URLSearchParams({
      client_id: clientId!, redirect_uri: base + "/callback", response_type: "code",
      scope: scope + " openid email", prompt: "consent select_account", access_type: "offline",
      state, code_challenge: urlEncode(await digest(data.verifier)), code_challenge_method: "S256",
    });
    return redirect("https://accounts.google.com/o/oauth2/v2/auth?" + query,
      "vfc_gmail_browser=" + browser + cookieAttrs + "; Max-Age=600");
  }
  const browser = req.headers.get("cookie")?.match(/(?:^|;\s*)vfc_gmail_browser=([\w-]{43})(?:;|$)/)?.[1];
  if (!browser) { console.warn("gmail callback: browser binding missing"); return finish("failed"); }
  const { data: flow } = await db.from("vfc_gmail_oauth_states").delete().eq("state_hash", stateHash)
    .eq("browser_hash", await hash(browser)).gt("expires_at", now).select("broker_id,verifier").maybeSingle();
  const code = url.searchParams.get("code");
  if (!flow || !code || !(await activeBroker(flow.broker_id)) && !(await pendingGmailSignup(flow.broker_id))) { console.warn("gmail callback: state or broker check failed"); return finish("failed"); }
  const token = await googleToken({
    grant_type: "authorization_code", code, code_verifier: flow.verifier, redirect_uri: base + "/callback",
  });
  if (!token.ok) {
    const known = ["invalid_client", "invalid_grant", "unauthorized_client", "invalid_request"];
    console.warn("gmail callback: token exchange rejected", known.includes(token.data.error) ? token.data.error : "other");
    return finish("failed");
  }
  if (typeof token.data.refresh_token !== "string" || typeof token.data.access_token !== "string"
      || !String(token.data.scope).split(" ").includes(scope)) {
    console.warn("gmail callback: token or send permission missing", {
      refresh: typeof token.data.refresh_token === "string", access: typeof token.data.access_token === "string",
      send: String(token.data.scope).split(" ").includes(scope),
    });
    return finish("failed");
  }
  const identity = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: "Bearer " + token.data.access_token }, signal: AbortSignal.timeout(10000),
  });
  if (!identity.ok) { console.warn("gmail callback: identity lookup rejected", identity.status); return finish("failed"); }
  const { email, email_verified } = await identity.json();
  if (email_verified !== true || !address(email)) { console.warn("gmail callback: verified identity missing"); return finish("failed"); }
  const { error } = await db.from("vfc_gmail_connections").upsert({
    broker_id: flow.broker_id, email, encrypted_refresh_token: await encrypt(token.data.refresh_token, flow.broker_id),
  });
  if (error) console.warn("gmail callback: connection storage failed");
  return finish(error ? "failed" : "connected");
}


// Accept a Google refresh token returned by broker sign-in only after validating it
// with the same OAuth client used for existing signed-document and marketing sends.
async function connectFromGoogleLogin(person: {id:string;email?:string}, input: Record<string, unknown>) {
  const {data:existing,error:lookupError}=await db.from("vfc_gmail_connections").select("email").eq("broker_id",person.id).maybeSingle();
  if(lookupError)return {error:"Gmail connection status could not be checked."};
  if(existing?.email)return {email:existing.email,connected:true};
  const refresh=input.provider_refresh_token;
  if(typeof refresh!=="string"||refresh.length<20||refresh.length>4096||!address(person.email))return {connected:false};
  const token=await googleToken({grant_type:"refresh_token",refresh_token:refresh});
  const granted=String(token.data.scope||"").split(/\s+/).filter(Boolean);
  const allowed=new Set([scope,"openid","email","profile","https://www.googleapis.com/auth/userinfo.email","https://www.googleapis.com/auth/userinfo.profile"]);
  if(!token.ok||typeof token.data.access_token!=="string"||!granted.includes(scope)||granted.some(s=>!allowed.has(s)))return {connected:false};
  const identity=await fetch("https://openidconnect.googleapis.com/v1/userinfo",{
    headers:{Authorization:"Bearer "+token.data.access_token},signal:AbortSignal.timeout(10000),
  });
  if(!identity.ok)return {connected:false};
  const {email,email_verified}=await identity.json();
  if(email_verified!==true||!address(email)||email.toLowerCase()!==person.email.toLowerCase())return {connected:false};
  // Never replace an independently connected mailbox, even if a connection is
  // created concurrently while this sign-in is being completed.
  const {error}=await db.from("vfc_gmail_connections").upsert({
    broker_id:person.id,email,encrypted_refresh_token:await encrypt(refresh,person.id)
  },{onConflict:"broker_id",ignoreDuplicates:true});
  if(error)return {connected:false};
  const {data:stored}=await db.from("vfc_gmail_connections").select("email").eq("broker_id",person.id).maybeSingle();
  return {email:stored?.email||null,connected:Boolean(stored?.email)};
}

function signingMessage(from: string, to: string, subject: string, description: string, link: string, pnwLink?: string) {
  const boundary = "vfc-" + crypto.randomUUID();
  const primaryLabel = link.includes("/pnw/#") ? "Please Review and Sign (Personal)" : "Please Review and Sign (Business)";
  const personalLabel = "Please Review and Sign (Personal)";
  const plain = ["Hello,", "", description, "", primaryLabel + ": " + link, ...(pnwLink ? ["", personalLabel + ": " + pnwLink] : []), "", "Vancouver Finance Company Inc."].join("\r\n");
  const button = (url: string, label: string) => `<tr><td align="center" style="padding:5px 0"><table role="presentation" cellspacing="0" cellpadding="0" width="300" style="width:100%;max-width:300px"><tr><td align="center" bgcolor="#0866e5" style="border-radius:8px"><a href="${url}" style="display:block;padding:12px 14px;text-align:center;color:#fff;font:normal 13px/1.4 Georgia,serif;text-decoration:none">${label}</a></td></tr></table></td></tr>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#edf3fa;font-family:'Helvetica Neue',Arial,sans-serif;color:#263342"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:22px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#fff;border:1px solid #dbe4ee;border-radius:12px"><tr><td align="center" style="padding:28px 18px;text-align:center"><p style="margin:0 0 12px;font-size:11px;letter-spacing:1.5px;color:#355575">VANCOUVER FINANCE COMPANY INC.</p><h1 style="margin:0 0 12px;font:normal 27px/1.2 Georgia,serif">Signature Requested</h1><p style="margin:0 0 18px;font-size:14px;line-height:1.6">${description}</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${button(link,primaryLabel)}${pnwLink ? button(pnwLink,personalLabel) : ""}</table></td></tr></table></td></tr></table></body></html>`;
  const part = (type: string, content: string) => [
    "--" + boundary,
    "Content-Type: " + type + "; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    (encode(encoder.encode(content)).match(/.{1,76}/g) || []).join("\r\n"),
  ].join("\r\n");
  return [
    "From: " + from, "To: " + to, "Subject: " + subject, "MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="' + boundary + '"', "",
    part("text/plain", plain), part("text/html", html), "--" + boundary + "--", "",
  ].join("\r\n");
}

async function sendInvitation(brokerId: string, input: Record<string, unknown>) {
  if (typeof input.token !== "string" || !/^[a-f0-9]{64}$/.test(input.token)
      || typeof input.signing_id !== "string" || !/^[0-9a-f-]{36}$/i.test(input.signing_id)) {
    return { error: "Invalid signing request." };
  }
  const { data: rec } = await db.from("vfc_signing_links")
    .select("id,application_id,signer_name,signer_email,status,token_hash,expires_at")
    .eq("id", input.signing_id).eq("broker_id", brokerId).maybeSingle();
  if (!rec || rec.status !== "pending" || Date.parse(rec.expires_at) <= Date.now()
      || (await hash(input.token)) !== rec.token_hash || !address(rec.signer_email)) {
    return { error: "Signing request is unavailable." };
  }
  let pnwRequest;
  if (input.pnw_request_id !== undefined || input.pnw_token !== undefined) {
    if (typeof input.pnw_token !== "string" || !/^[a-f0-9]{64}$/.test(input.pnw_token)
        || typeof input.pnw_request_id !== "string" || !/^[0-9a-f-]{36}$/i.test(input.pnw_request_id)) {
      return { error: "Invalid net worth statement link." };
    }
    const { data } = await db.from("vfc_pnw_requests")
      .select("id,signer_email,token_hash,expires_at,created_at")
      .eq("id", input.pnw_request_id).eq("application_id", rec.application_id).eq("broker_id", brokerId)
      .is("revoked_at", null).is("signed_at", null).is("send_state", null).maybeSingle();
    if (!data || data.signer_email !== rec.signer_email || Date.parse(data.expires_at) <= Date.now()
        || data.token_hash !== await hash(input.pnw_token)) return { error: "Net worth statement link is unavailable." };
    pnwRequest = data;
  }
  const { data: connection } = await db.from("vfc_gmail_connections").select("email,encrypted_refresh_token")
    .eq("broker_id", brokerId).maybeSingle();
  if (!connection || !address(connection.email)) return { error: "Connect Gmail before sending." };

  const token = await googleToken({
    grant_type: "refresh_token", refresh_token: await decrypt(connection.encrypted_refresh_token, brokerId),
  });
  if (!token.ok || typeof token.data.access_token !== "string") {
    return { error: "Gmail authorization is unavailable. Reconnect Gmail and try again." };
  }
  const { error: claimed } = await db.from("vfc_gmail_invitation_attempts").insert({ signing_id: rec.id, status: "sending" });
  if (claimed) return { error: "An email has already been attempted for this signing link." };
  if (pnwRequest) {
    const { data } = await db.from("vfc_pnw_requests").update({ send_state: "sending" })
      .eq("id", pnwRequest.id).is("send_state", null).is("revoked_at", null).select("id").maybeSingle();
    if (!data) {
      await db.from("vfc_gmail_invitation_attempts").delete().eq("signing_id", rec.id);
      return { error: "Net worth statement could not be added." };
    }
  }
  const mime = signingMessage(connection.email, rec.signer_email,
    pnwRequest ? "Please sign your Vancouver Finance Company forms" : "Please sign your Vancouver Finance Company application",
    pnwRequest ? "Please review and sign your financing application, then complete and sign your Personal Net Worth Statement." : "Please review and electronically sign your financing application.",
    portal + "/sign/?token=" + input.token,
    pnwRequest ? portal + "/pnw/#" + input.pnw_token : undefined);
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST", headers: { Authorization: "Bearer " + token.data.access_token, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: urlEncode(encoder.encode(mime)) }), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if ([400, 401, 403, 429].includes(response.status)) {
      await db.from("vfc_gmail_invitation_attempts").delete().eq("signing_id", rec.id);
      if (pnwRequest) await db.from("vfc_pnw_requests").update({ send_state: "failed" }).eq("id", pnwRequest.id);
      return { error: "Gmail rejected the invitation. Check the connected account and try again." };
    }
    return { error: "Gmail delivery could not be confirmed. Check Sent before resending." };
  }
  if (pnwRequest) {
    await db.from("vfc_pnw_requests").update({ send_state: "sent" }).eq("id", pnwRequest.id);
    await db.from("vfc_pnw_requests").update({ revoked_at: new Date().toISOString() })
      .eq("application_id", rec.application_id).eq("broker_id", brokerId)
      .lt("created_at", pnwRequest.created_at).is("signed_at", null).is("revoked_at", null);
  }
  const message = await response.json();
  const [progress, audit] = await Promise.all([
    db.from("vfc_gmail_invitation_attempts").update({ status: "sent" }).eq("signing_id", rec.id),
    db.from("audit_logs").insert({
      application_id: rec.application_id, actor_id: brokerId, action: "signing_link_emailed", entity_type: "application",
      entity_id: rec.application_id, metadata: { signing_id: rec.id, email_provider: "gmail", gmail_message_id: message.id },
    }),
  ]);
  return { email_status: "sent", audit_recorded: !audit.error && !progress.error };
}

async function sendPnwInvitation(brokerId: string, input: Record<string, unknown>) {
  if (typeof input.token !== "string" || !/^[a-f0-9]{64}$/.test(input.token)
      || typeof input.request_id !== "string" || !/^[0-9a-f-]{36}$/i.test(input.request_id)) {
    return { error: "Invalid PNW request." };
  }
  const { data: rec } = await db.from("vfc_pnw_requests")
    .select("id,application_id,signer_email,token_hash,expires_at,created_at")
    .eq("id", input.request_id).eq("broker_id", brokerId).is("revoked_at", null).maybeSingle();
  if (!rec || Date.parse(rec.expires_at) <= Date.now()
      || (await hash(input.token)) !== rec.token_hash || !address(rec.signer_email)) {
    return { error: "PNW request is unavailable." };
  }
  const { data: connection } = await db.from("vfc_gmail_connections").select("email,encrypted_refresh_token")
    .eq("broker_id", brokerId).maybeSingle();
  if (!connection || !address(connection.email)) return { error: "Connect Gmail before sending." };

  const token = await googleToken({
    grant_type: "refresh_token", refresh_token: await decrypt(connection.encrypted_refresh_token, brokerId),
  });
  if (!token.ok || typeof token.data.access_token !== "string") {
    return { error: "Gmail authorization is unavailable. Reconnect Gmail and try again." };
  }
  const { data: claimed } = await db.from("vfc_pnw_requests").update({ send_state: "sending" })
    .eq("id", rec.id).is("send_state", null).select("id").maybeSingle();
  if (!claimed) return { error: "An email has already been attempted for this link." };
  const mime = signingMessage(connection.email, rec.signer_email,
    "Complete and sign your Personal Net Worth Statement",
    "Please complete and electronically sign your Personal Net Worth Statement.",
    portal + "/pnw/#" + input.token);
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST", headers: { Authorization: "Bearer " + token.data.access_token, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: urlEncode(encoder.encode(mime)) }), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if ([400, 401, 403, 429].includes(response.status)) {
      await db.from("vfc_pnw_requests").update({ send_state: "failed" }).eq("id", rec.id);
      return { error: "Gmail rejected the invitation. Check the connected account and try again." };
    }
    return { error: "Gmail delivery could not be confirmed. Check Sent before resending." };
  }
  await db.from("vfc_pnw_requests").update({ send_state: "sent" }).eq("id", rec.id);
  await db.from("vfc_pnw_requests").update({ revoked_at: new Date().toISOString() })
    .eq("application_id",rec.application_id).eq("broker_id",brokerId)
    .lt("created_at",rec.created_at).is("signed_at",null).is("revoked_at",null);
  return { email_status: "sent" };
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const origin = req.headers.get("Origin") || "";
  const browserRoute = req.method === "GET" && /\/(authorize|callback)$/.test(url.pathname);
  if (req.method === "OPTIONS" && allowedOrigins.includes(origin)) return json(origin, 200, {});
  try {
    if (browserRoute) return clientId && clientSecret ? await browserFlow(req, url) : finish("failed");
    if (req.method !== "POST" || !allowedOrigins.includes(origin)) return json("", 403, { error: "Request forbidden." });
    const bearer = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!bearer) return json(origin, 401, { error: "Broker sign-in required." });
    const { data } = await db.auth.getUser(bearer);
    const person = data.user;
    if (!person) return json(origin, 401, { error: "Broker sign-in required." });
    const input = await req.json();
    const approved = await activeBroker(person.id);
    const setupAction = ["status","connect","connect_from_google_login"].includes(input.action);
    if (!approved && !(setupAction && await pendingGmailSignup(person.id))) {
      return json(origin, 403, { error: "Broker access required." });
    }
    if (!clientId || !clientSecret) return json(origin, 503, { error: "Gmail OAuth is not configured." });
    if (input.action === "status") {
      const { data: connection, error } = await db.from("vfc_gmail_connections").select("email").eq("broker_id", person.id).maybeSingle();
      if (error) return json(origin, 503, { error: "Gmail connection status is unavailable." });
      return json(origin, 200, { email: connection?.email || null });
    }
    if (input.action === "connect_from_google_login") return json(origin, 200, await connectFromGoogleLogin(person,input));
    if (input.action === "connect") {
      const state = random();
      const { error } = await db.from("vfc_gmail_oauth_states").insert({
        state_hash: await hash(state), broker_id: person.id, verifier: random(),
        expires_at: new Date(Date.now() + 600000).toISOString(),
      });
      if (error) return json(origin, 503, { error: "Could not start Gmail authorization." });
      await db.from("vfc_gmail_oauth_states").delete().lt("expires_at", new Date().toISOString());
      return json(origin, 200, { url: base + "/authorize?state=" + state });
    }
    if (input.action === "disconnect") {
      const { error } = await db.from("vfc_gmail_connections").delete().eq("broker_id", person.id);
      return json(origin, error ? 503 : 200, error ? { error: "Could not disconnect Gmail." } : { disconnected: true });
    }
    if (input.action === "send_pnw_invitation") return json(origin, 200, await sendPnwInvitation(person.id, input));
    if (input.action === "send_invitation") return json(origin, 200, await sendInvitation(person.id, input));
    return json(origin, 400, { error: "Unknown Gmail request." });
  } catch {
    if (browserRoute) console.warn("gmail callback: unexpected server error");
    return browserRoute ? finish("failed") : json(origin, 503, { error: "Gmail request could not be confirmed." });
  }
});
