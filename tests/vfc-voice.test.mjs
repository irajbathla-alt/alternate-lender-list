import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {turn,office,intent,validPhone} from '../supabase/functions/vfc-voice/dialog.mjs';
import {signed,prompt,handle} from '../supabase/functions/vfc-voice/voice.mjs';
const call={phase:'welcome',step:0,lang:'en'};
const ai=async()=>'unknown';
test('English financing intake, advisor and slot confirmation',async()=>{
 const need=await turn(call,'1','',ai);
 assert.equal(need.phase,'need');
 const next=await turn(need,'','A truck for my company',ai);
 assert.equal(next.topic,'equipment');
 assert.equal((await turn(next,'0','',ai,null,true)).outcome,'Transfer requested');
 assert.equal((await turn(next,'0','',ai,null,false)).phase,'next');
 const offer=await turn(next,'4','',ai,'2027-01-15T21:00:00Z');
 assert.equal(offer.phase,'confirm');
 assert.equal((await turn(offer,'1','',ai)).outcome,'Appointment booked');
 assert.notEqual((await turn(offer,'2','',ai)).outcome,'Appointment booked');
});
test('Punjabi, stop codes, refusal and no voice input',async()=>{
 assert.equal((await turn(call,'2','',ai)).lang,'pa');
 for(const phase of ['welcome','need','next','confirm']){
  for(const [key,text] of [['9',''],['','please stop calling'],['','ਮੈਨੂੰ ਕਾਲ ਨਾ ਕਰੋ']])
   assert.equal((await turn({...call,phase},key,text,ai)).outcome,'Do not call');
 }
 assert.equal(intent('no thanks'),'decline');
 assert.equal((await turn(call,'','',ai)).phase,'end');
});
test('Pacific weekday window and phone formats',()=>{
 assert(office(new Date('2026-12-21T18:00Z')));
 assert(!office(new Date('2026-12-21T22:00Z')));
 assert(!office(new Date('2026-12-20T18:00Z')));
 assert(validPhone('+16045550123'));assert(!validPhone('6045550123'));
});
test('TwiML escapes text, and no recording requested',async()=>{
 const xml=await prompt('https://example.org',call,'A & B <Dial>').text();
 assert.match(xml,/A &amp; B &lt;Dial&gt;/);
 assert.doesNotMatch(xml,/<Record|<Dial>/);
});
test('unsigned users and provider requests denied',async()=>{
 const url='https://example.org/functions/v1/vfc-voice';
 assert.equal((await handle(new Request(url,{method:'POST'}),{},{})).status,401);
 const req=new Request(url,{method:'POST',body:new URLSearchParams({From:'+16045550123'})});
 assert.equal((await handle(req,{},{})).status,403);
 assert.equal(await signed(url,{},'abc','bad'),false);
});
test('signed webhook simulation covers booking contention, block and stale step',async()=>{
 const base='https://example.org',url=base+'/functions/v1/vfc-voice?step=2';
 const cfg={base,live:true,number:'+16045550123',sid:'AC'+'a'.repeat(32),token:'test'};
 const row={...call,id:'mock',created_at:new Date().toISOString(),phone:'+16045550111',inbound:true,phase:'confirm',step:2,offer:'2027-01-15T21:00:00Z'};
 const writes=[];
 const db={from(table){
  let update;
  const q=new Proxy({},{get(_,key){
   if(key==='then')return resolve=>{if(update)writes.push([table,update]);resolve({data:table.endsWith('calls')?{...row,...update}:table.endsWith('slots')&&!update?[]:null})};
   return arg=>{if(['upsert','update'].includes(key))update=arg;return q;};
  }});return q;
 }};
 async function simulate(Digits){
  const f={Digits,AccountSid:cfg.sid,CallSid:'CA'+'b'.repeat(32)};
  const sig=createHmac('sha1',cfg.token).update(url+Object.keys(f).sort().map(k=>k+f[k]).join('')).digest('base64');
  const req=new Request(url,{method:'POST',body:new URLSearchParams(f),headers:{'x-twilio-signature':sig}});
  return (await handle(req,db,cfg)).text();
 }
 assert.match(await simulate('1'),/unavailable/);
 assert.match(await simulate('9'),/do not call list/);
 assert(writes.some(([t,r])=>t==='vfc_voice_blocks'&&r.phone===row.phone));
 row.step=3;assert.equal(await simulate('1'),'<Response><Hangup/></Response>');
});
