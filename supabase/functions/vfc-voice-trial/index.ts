const account=Deno.env.get('VFC_TRIAL_SID');
const recipient=Deno.env.get('VFC_TRIAL_RECIPIENT');
import {script} from './demo.mjs';
const base=Deno.env.get('SUPABASE_URL')+'/functions/v1/vfc-voice-trial';
Deno.serve(async (req:Request)=>{
 const params=new URL(req.url).searchParams;
 const response=(body:string)=>new Response(body,{headers:{'Content-Type':'application/xml','Cache-Control':'no-store'}});
 if((req.method==='GET'||(req.method==='POST'&&req.headers.get('content-type')==='application/json'))&&!params.has('step'))return response(script(base,'','','',''));
 if(req.method!=='POST'||!req.headers.get('content-type')?.includes('application/x-www-form-urlencoded')||Number(req.headers.get('content-length'))>32768)return new Response(null,{status:403});
 const data=new URLSearchParams(await req.text());
 // This isolated voice demo has no database or provider permissions in its call path.
 if(!account||!recipient||data.get('AccountSid')!==account||data.get('To')!==recipient)return response('<Response/>');
 return response(script(base,params.get('step')||'',params.get('lang')||'',data.get('Digits')||'',(data.get('SpeechResult')||'').slice(0,200),params.get("turn")));
});
