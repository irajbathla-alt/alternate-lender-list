import {createClient} from 'npm:@supabase/supabase-js@2.49.8';
import {handle} from './voice.mjs';
const env=Deno.env.get;
const base=env('SUPABASE_URL')!;
const db=createClient(base,env('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
import {bridge} from './stream.mjs';
const config={base,anon:env('SUPABASE_ANON_KEY'),key:env('OPENAI_API_KEY'),
 sid:env('TWILIO_ACCOUNT_SID'),token:env('TWILIO_AUTH_TOKEN'),number:env('VFC_TWILIO_NUMBER'),
 advisor:env('VFC_ADVISOR_NUMBER'),live:env('VFC_VOICE_LIVE')==='true',out:env('VFC_VOICE_OUTBOUND')==='true',realtime:env('VFC_VOICE_REALTIME')==='true'};
Deno.serve(req=>{
 if(req.headers.get('upgrade')?.toLowerCase()==='websocket'){
  const {socket,response}=Deno.upgradeWebSocket(req);
  EdgeRuntime.waitUntil(bridge(socket,db,config));
  return response;
 }
 return handle(req,db,config);
});
