import test from 'node:test';
import assert from 'node:assert/strict';
import {conversation} from '../supabase/functions/vfc-voice/conversation.mjs';
import {handle} from '../supabase/functions/vfc-voice/voice.mjs';
const offer='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
test('voice practice rejects invalid offers and missing credentials before spending',async()=>{
 let requested=false;const send=()=>{requested=true};
 for(const sdp of ['invalid',offer+'m=video 9',offer+'a'.repeat(34000)]){
  assert((await conversation(sdp,'key',send)).error);
 }
 assert((await conversation(offer,'',send)).error);assert.equal(requested,false);
});
test('session is audio only, handles interruptions, and returns only the answer',async()=>{
 const result=await conversation(offer,'private',async(url,init)=>{
  assert.equal(url,'https://api.openai.com/v1/realtime/calls');
  const session=JSON.parse(init.body.get('session'));
  assert.equal(session.audio.input.turn_detection.interrupt_response,true);
  assert.equal(session.tools,undefined);assert.match(session.instructions,/Punjabi/);
  assert.equal(init.body.get('sdp'),offer);
  return new Response('v=0 answer');
 });
 assert.deepEqual(result,{answer:'v=0 answer'});
});
test('untrusted portal caller cannot create a session',async()=>{
 const r=await handle(new Request('https://example.org',{method:'POST',body:JSON.stringify({action:'conversation',sdp:offer})}),{},{});
 assert.equal(r.status,401);
});
test('upstream errors do not expose provider messages',async()=>{
 const r=await conversation(offer,'fake',async()=>new Response('internal message',{status:403}));
 assert(r.error&&!r.error.includes('internal message'));
});
