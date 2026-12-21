import assert from 'node:assert/strict';
import {handle} from '../functions/vfc-voice/voice.mjs';
import {settings} from '../functions/vfc-voice/stream.mjs';
const id='11111111-1111-4111-8111-111111111111', stream='22222222-2222-4222-8222-222222222222';
let providerCalls=0,reserved=0,source='chat',record={status:'issued',id},providerReject=false;
const config={base:'https://example.com',anon:'mock',key:'mock',token:'mock',sid:'AC'+'1'.repeat(32),number:'+16045550101',realtime:true,live:false,out:false};
// Model mutable PostgREST builders: query parameters persist on a reused
// builder, and multiple status filters must all match the current row.
const db={rpc(){reserved++;return {data:id}},from(name){
 let update,filters=[];
 const write=()=>{
  if(name!=='vfc_voice_test_requests'||!update)return {data:null};
  if(!filters.every(([k,v])=>(k==='source'?source:record[k])===v))return {data:null};
  Object.assign(record,update);return {data:{id}};
 };
 const q={select(){return q},eq(k,v){filters.push([k,v]);return q},gt(){return q},update(v){update=v;return q},insert(){return q},single(){return {data:{id:stream}}},maybeSingle(){if(name==='vfc_voice_test_settings')return {data:{recipient:'+16045550102'}};return write()},then(resolve){resolve(write())}};
 return q;
}};
global.fetch=async(url,options)=>{if(url.includes('/rest/v1/rpc/'))return Response.json(true);providerCalls++;assert.equal(record.status,'claimed');assert.equal(record.stream_id,stream);assert.match(url,/api.twilio.com/);assert.equal(options.body.get('To'),'+16045550102');assert.equal(options.body.get('Record'),'false');assert.equal(options.body.get('TimeLimit'),'120');assert.match(options.body.get('Url'),new RegExp(stream));return providerReject?Response.json({message:'mock provider error'},{status:400}):Response.json({sid:'CA'+'2'.repeat(32)})};
const req=(url,body,authorization)=>new Request(url,{method:'POST',headers:{'content-type':'application/json',...(authorization?{authorization:'Bearer mock'}:{})},body:JSON.stringify(body)});
assert.equal((await handle(req('https://example.com?dispatchTest=1',{requestId:'00000000-0000-0000-0000-000000000000'}),db,config)).status,403);
assert.equal(providerCalls,0);
assert.equal((await handle(req('https://example.com?dispatchTest=1',{requestId:id,to:'+16045550103'}),db,config)).status,200);
assert.equal(providerCalls,1);assert.equal(record.status,'queued');assert.equal(record.sid,'CA'+'2'.repeat(32));
assert.equal((await handle(req('https://example.com?dispatchTest=1',{requestId:id}),db,config)).status,403);
assert.equal(providerCalls,1);
record={id,status:'issued'};source='portal';
assert.equal((await handle(req('https://example.com',{action:'testCall',confirm:true}),db,config)).status,401);
assert.equal((await handle(req('https://example.com',{action:'testCall',confirm:false},true),db,config)).status,403);
assert.equal(providerCalls,1);
assert.equal((await handle(req('https://example.com',{action:'testCall',confirm:true,phone:'+16045550103'},true),db,config)).status,200);
assert.equal(providerCalls,2);assert.equal(reserved,1);assert.equal(record.status,'queued');
record={id,status:'issued'};providerReject=true;
assert.equal((await handle(req('https://example.com',{action:'testCall',confirm:true},true),db,config)).status,502);
assert.equal(record.status,'failed');assert.equal(providerCalls,3);
assert.match(settings(true,[]).instructions,/Do you have two minutes/);
assert.match(settings(false,[],true).instructions,/A clear yes to this offer/);
assert.match(settings(false,[]).instructions,/Do not ask for credit scores/);
console.log('Private test call controls passed (mock provider; no real calls).');
