import {createClient} from 'npm:@supabase/supabase-js@2.49.8';
import {handle} from './voice.mjs';
const env=Deno.env.get;
const base=env('SUPABASE_URL')!;
const db=createClient(base,env('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
Deno.serve(req=>handle(req,db,{base,anon:env('SUPABASE_ANON_KEY'),key:env('OPENAI_API_KEY'),
 sid:env('TWILIO_ACCOUNT_SID'),token:env('TWILIO_AUTH_TOKEN'),number:env('VFC_TWILIO_NUMBER'),
 advisor:env('VFC_ADVISOR_NUMBER'),live:env('VFC_VOICE_LIVE')==='true',out:env('VFC_VOICE_OUTBOUND')==='true'}));
