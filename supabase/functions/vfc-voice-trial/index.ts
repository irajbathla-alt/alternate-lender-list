const account=Deno.env.get('VFC_TRIAL_SID');
const recipient=Deno.env.get('VFC_TRIAL_RECIPIENT');
import {createClient} from 'npm:@supabase/supabase-js@2.49.8';
import {signed} from '../vfc-voice/voice.mjs';
import {connect,resume} from '../vfc-voice/stream.mjs';
const origin=Deno.env.get('SUPABASE_URL')!;
const db=createClient(origin,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
import {script} from './demo.mjs';
const base=Deno.env.get('SUPABASE_URL')+'/functions/v1/vfc-voice-trial';
Deno.serve(async (req:Request)=>{
 const params=new URL(req.url).searchParams;
 const response=(body:string)=>new Response(body,{headers:{'Content-Type':'application/xml','Cache-Control':'no-store'}});
 if((req.method==='GET'||(req.method==='POST'&&req.headers.get('content-type')==='application/json'))&&!params.has('step'))return response(script(base,'','','',''));
 if(req.method!=='POST'||!req.headers.get('content-type')?.includes('application/x-www-form-urlencoded')||Number(req.headers.get('content-length'))>32768)return new Response(null,{status:403});
 const data=new URLSearchParams(await req.text());

 if(!account||!recipient||data.get('AccountSid')!==account||data.get('To')!==recipient)return response('<Response/>');
 const sid=data.get('CallSid')||'';
 if(params.has('test')||params.has('resume')){
  const token=Deno.env.get('TWILIO_AUTH_TOKEN');
  if(!token||Deno.env.get('VFC_VOICE_REALTIME')!=='true')return response('<Response><Say>Realtime is unavailable on this account.</Say><Hangup/></Response>');
  if(!await signed(base+new URL(req.url).search,Object.fromEntries(data),token,req.headers.get('x-twilio-signature')))return response('<Response/>');
 }
 if(params.has('test')){
  if(!/^outbound/.test(data.get('Direction')||''))return response('<Response/>');
  const xml=await connect(db,origin,sid,params.get('test'));
  return response(xml||'<Response><Say>Test link expired. Please request a new link.</Say><Hangup/></Response>');
 }
 if(params.has('resume')){
  const outcome=await resume(db,params.get('resume'),sid,'trial');
  if(outcome==='human')return response('<Response><Say>Human transfer is unavailable in this practice call.</Say><Hangup/></Response>');
  if(outcome!=='fallback')return response('<Response><Hangup/></Response>');
 }
 return response(script(base,params.get('step')||'',params.get('lang')||'',data.get('Digits')||'',(data.get('SpeechResult')||'').slice(0,200),params.get("turn")));
});
