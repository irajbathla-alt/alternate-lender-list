import { handle } from "./handler.mjs";

Deno.serve((request: Request) => handle(request, {
  base: Deno.env.get("SUPABASE_URL"),
  anon: Deno.env.get("SUPABASE_ANON_KEY"),
  key: Deno.env.get("OPENAI_API_KEY"),
  researchModel: Deno.env.get("VFC_RESEARCH_MODEL") || "gpt-5-mini",
  copyModel: Deno.env.get("OPENAI_NEWSLETTER_MODEL") || "gpt-4.1-mini",
}));
