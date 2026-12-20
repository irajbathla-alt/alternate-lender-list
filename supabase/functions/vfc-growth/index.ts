import { handle } from "./handler.mjs";

Deno.serve((request: Request) => handle(request, {
  base: Deno.env.get("SUPABASE_URL"),
  claimKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
  anon: Deno.env.get("SUPABASE_ANON_KEY"),
  key: Deno.env.get("OPENAI_API_KEY"),
  researchModel: Deno.env.get("VFC_RESEARCH_MODEL")?.trim() || Deno.env.get("OPENAI_NEWSLETTER_MODEL")?.trim() || "gpt-4.1-mini",
  copyModel: Deno.env.get("OPENAI_NEWSLETTER_MODEL") || "gpt-4.1-mini",
}));
