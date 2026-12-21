import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {bridge,settings} from '../functions/vfc-voice/stream.mjs';
import {handle} from '../functions/vfc-voice/voice.mjs';
const sid='CA'+'1'.repeat(32), callbackSid='CA'+'2'.repeat(32), nonce=crypto.randomUUID(), streamSid='MZ'+'a'.repeat(32), id=crypto.randomUUID();
const config={base:'https://example.com',anon:'mock',key:'mock',token:'mock',sid:'AC'+'1'.repeat(32),number:'+16045550101',realtime:true,live:true,out:false};
const registered='+16045550102';
const url=config.base+'/functions/v1/vfc-voice';
const desk=settings(false,[],false,true);
assert.equal(desk.audio.output.voice,'marin');
assert.deepEqual(desk.tools.map(x=>x.name),['lookup_file','opt_out','finish']);
assert.ok(!settings(false,[]).tools.some(x=>x.name==='lookup_file'));
assert.ok(!settings(true,[]).tools.some(x=>x.name==='lookup_file'));
let providerCalls=0,offered=false,confirmed=false,closed=false;
const db={rpc(_name,{p_action,p_data}){
 switch(p_action){
 case 'reserve': assert.equal(p_data.sid,sid);return {data:{id,to:registered}};
 case 'enabled':return {data:true};
 case 'offer':offered=true;assert.equal(p_data.sid,callbackSid);assert.equal(p_data.to,registered);return {data:true};
 case 'confirm':confirmed=true;assert.equal(p_data.sid,callbackSid);return {data:true};
 case 'active':return {data:p_data.sid===callbackSid&&confirmed};
 case 'lookup':assert.equal(p_data.sid,callbackSid);assert.equal(p_data.query,'VFC-1234');return {data:{result:'found',reference:'VFC-1234',status:'conditional_approval',publishedApprovalAmount:75000,commission:9000,lender:'hidden',note:'private',pendingDocumentCategories:['Bank statements','Lender commission']}}; 
 case 'close':closed=true;return {data:true};
 default:throw Error(p_action);
 }
},from(name){
 const q={update(){return q},insert(){return q},eq(){return q},gt(){return q},select(){return q},order(){return q},limit(){return {data:[]}},maybeSingle(){
 if(name==='vfc_voice_calls')return {data:{phase:'welcome',step:0,phone:registered,inbound:true,created_at:new Date().toISOString()}};
 if(name==='vfc_voice_streams')return {data:{id,kind:'live',sid:callbackSid}};
 return {data:null};
 },then(resolve){resolve({data:null})}};return q;
}};
global.fetch=async(_url,options)=>{providerCalls++;assert.equal(options.body.get('To'),registered);assert.equal(options.body.get('Record'),'false');assert.equal(options.body.get('Url'),url+'?desk='+id);return Response.json({sid:callbackSid})};
function request(path,f,signed=true){
 const target=url+path, data=Object.keys(f).sort().map(k=>k+f[k]).join('');
 const signature=createHmac('sha1',config.token).update(target+data).digest('base64');
 return new Request(target,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','x-twilio-signature':signed?signature:'fake'},body:new URLSearchParams(f)});
}
const inForm={AccountSid:config.sid,CallSid:sid,From:registered,To:config.number,Direction:'inbound',Digits:'7'};
const outForm={AccountSid:config.sid,CallSid:callbackSid,From:config.number,To:registered,Direction:'outbound-api'};
assert.equal((await handle(request('?step=0',inForm,false),db,config)).status,403);
assert.equal(providerCalls,0);
assert.equal((await handle(request('?step=0',inForm),db,{...config,live:false})).status,403);
const call=await handle(request('?step=0',inForm),db,config);assert.match(await call.text(),/registered number shortly/);assert.equal(providerCalls,1);
const offer=await handle(request('?desk='+id,outForm),db,config);assert.match(await offer.text(),/Press 1 to continue/);assert.ok(offered);assert.ok(!confirmed);
const accepted=await handle(request('?deskConfirm='+id,{...outForm,Digits:'1'}),db,config);const xml=await accepted.text();assert.match(xml,/<Connect><Stream/);assert.equal((xml.match(/<Response>/g)||[]).length,1);assert.ok(confirmed);
const socket=()=>({sent:[],readyState:1,send(x){this.sent.push(JSON.parse(x))},close(){}});
const tel=socket(),model=socket();const done=bridge(tel,db,config,()=>model);
await tel.onmessage({data:JSON.stringify({event:'start',streamSid,start:{streamSid,callSid:callbackSid,accountSid:config.sid,customParameters:{nonce},mediaFormat:{encoding:'audio/x-mulaw',sampleRate:8000}}})});
const ai=(type,extra={})=>model.onmessage({data:JSON.stringify({type,...extra})});
await ai('session.created');assert.ok(model.sent.at(-1).session.tools.some(t=>t.name==='lookup_file'));
await ai('session.updated');await ai('response.created');await ai('response.function_call_arguments.done',{name:'lookup_file',call_id:'call_test',arguments:JSON.stringify({query:'VFC-1234'})});
const output=model.sent.find(x=>x.type==='conversation.item.create').item.output;
assert.match(output,/75000/);assert.doesNotMatch(output,/9000|hidden|private|Lender commission|lender|commission/);
await ai('response.done',{response:{status:'completed'}});
assert.equal(model.sent.at(-1).type,'response.create');
await tel.onmessage({data:JSON.stringify({event:'stop',streamSid})});await done;assert.ok(closed);
console.log('Broker voice desk controls passed (mock provider; no real calls).');
