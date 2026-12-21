import assert from 'node:assert/strict';
import {settings,bridge,connect,resume} from '../functions/vfc-voice/stream.mjs';
import {handle} from '../functions/vfc-voice/voice.mjs';
const sid='CA'+'1'.repeat(32), nonce=crypto.randomUUID(), streamSid='MZ'+'a'.repeat(32);
const ai=settings(true,[]);
assert.equal(ai.audio.output.voice,'marin');
for(const mode of [true,false]){
 const prompt=settings(mode,[]).instructions;
 assert.match(prompt,/FIRST meaningful spoken reply/);
 assert.match(prompt,/If they reply in English, speak English only/);
 assert.match(prompt,/If they reply in Punjabi or naturally mix Punjabi and English/);
 assert.match(prompt,/Never ask them to choose a language as a routine question/);
 assert.match(prompt,/A stated preference always wins/);
}
assert.equal(ai.audio.input.format.type,'audio/pcmu');
assert.equal(ai.audio.output.format.type,'audio/pcmu');
assert.ok(!settings(false,[]).instructions.includes('fictional gross sales'));
assert.equal(await connect({},'https://example.com',sid,'invalid'),'');
assert.equal(await resume({},'invalid',sid,'trial'),'stop');
for(const scenario of ['human','opt_out','fallback','hangup','unauthorized']){
 let final,opened=false;
 const db={from(name){return {update(v){if(v.result)final=v;return this},eq(){return this},gt(){return this},select(){return this},order(){return this},limit(){return {data:[]}},maybeSingle(){return {data:scenario==='unauthorized'?null:{kind:'trial',sid,id:nonce}}}}}};
 const socket=()=>({sent:[],readyState:1,send(x){this.sent.push(JSON.parse(x))},close(){}});
 const tel=socket(),model=socket();
 const done=bridge(tel,db,{key:'mock',realtime:true},()=>{opened=true;return model});
 const fromPhone=(event,extra={})=>tel.onmessage({data:JSON.stringify({event,streamSid,...extra})});
 const fromAI=(type,extra={})=>model.onmessage({data:JSON.stringify({type,...extra})});
 await fromPhone('start',{start:{streamSid,callSid:sid,customParameters:{nonce},mediaFormat:{encoding:'audio/x-mulaw',sampleRate:8000}}});
 if(scenario==='unauthorized'){await done;assert.equal(opened,false);continue;}
 await fromAI('session.created');await fromAI('session.updated');
 await fromPhone('media',{media:{payload:'//8='}});
 assert.equal(model.sent.at(-1).type,'input_audio_buffer.append');
 await fromAI('response.output_audio.delta',{item_id:'item',delta:'//8='});
 assert.equal(tel.sent[0].event,'media');
 await fromAI('input_audio_buffer.speech_started');
 assert.equal(tel.sent.at(-1).event,'clear');
 assert.equal(model.sent.at(-1).type,'conversation.item.truncate');
 if(scenario==='fallback')model.onerror();
 else if(scenario==='hangup')await fromPhone('stop');
 else await fromPhone('dtmf',{dtmf:{digit:scenario==='human'?'0':'9'}});
 await done;assert.equal(final.result,scenario);
}
global.fetch=async()=>Response.json(true);
const resp=await handle(new Request('https://example.com',{method:'POST',headers:{authorization:'Bearer fake'},body:JSON.stringify({action:'trialLink'})}),{},{base:'https://example.com',key:'mock'});
assert.equal(resp.status,400);
console.log('Realtime controls passed');
