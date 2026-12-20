import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../supabase/functions/vfc-growth/handler.mjs';
const cfg = {base:'https://db.invalid',anon:'public-key',key:'model-key',copyModel:'gpt-4.1-mini',researchModel:'gpt-5-mini'};
const now = new Date('2026-12-20T02:05:00Z');
const market = {industry:'Cafés & bakeries',city:'Surrey',province:'BC'};
const search = {action:'research',...market,signal:'opening'};
const post = {action:'campaign',...market,product:'Equipment financing'};
const result = {business:'Test Coffee',city:'Surrey',province:'BC',source:'https://news.sample.ca/story',website:'https://coffee.sample.ca/',evidence:'A second cafe opened in Surrey.',event_date:'2026-12-10'};
const company = {linkedin:'A post',instagram:'A photo caption',newsletter:{subject:'Sample',preheader:'An introduction',title:'Before you buy',intro:'A new oven',firstTitle:'Check delivery',firstBody:'Ask about installation.',secondTitle:'The quote',secondBody:'Ask for a written quote.'}};
const json = (obj,status=200)=>new Response(JSON.stringify(obj),{status});
function simulation(body,options={}) {
  const calls=[];
  const request=async (url,init)=>{
    calls.push({url,init});
    if (url===cfg.base+'/rest/v1/rpc/vfc_growth_access') return json(options.allow??true,options.authStatus||200);
    if (options.error) return json({},options.error);
    if(options.fallback && calls.length===2) return json({error:{message:'json_schema not supported'}},400);
    const output=[{type:'message',content:[{type:'output_text',text:JSON.stringify(options.result||{leads:[result]}),annotations:options.annotations||[]}]}];
    if(!options.noSearch)output.unshift({type:'web_search_call',status:'completed',action:{sources:[{url:result.source+'?utm_source=test'}]}});
    return json({status:'completed',output});
  };
  const req = new Request('https://db.invalid/vfc-growth',{method:'POST',body:JSON.stringify(body),headers:{origin:options.origin||'https://vancouverfinancecompany.com',authorization:options.token??'Bearer mock-user'}});
  return handle(req,cfg,request,now).then(async r=>({calls,status:r.status,data:await r.json()}));
}
test('No AI access without a current enrolled session, even with a claimed role or address',async()=>{
  for(const [params,status] of [[{token:''},401],[{allow:false},403],[{allow:{allowed:true}},403],[{origin:'https://other.invalid'},403],[{authStatus:401},401],[{authStatus:500},403]]) {
    const r=await simulation({...search,role:'admin',email:'spoof@example.com'},params);
    assert.equal(r.status,status);assert.ok(r.calls.length<=1);
  }
});
test('Only search and drafting actions can run and only with valid Canadian markets',async()=>{
  for(const payload of [{action:'send'},{city:'xx@invalid'},{signal:'toString'},{province:'CA'},{industry:'https://abc.ca'},{city:'aa\nhello'},{city:'test 6045555555'}]){
    const r=await simulation({...search,...payload});assert.equal(r.status,400);assert.equal(r.calls.length,1);
  }
});
test('The model receives market fields only, scope uses Vancouver time and one bounded web search',async()=>{
  const r=await simulation({...search,notes:'PRIVATE',email:'PRIVATE',applicant:'PRIVATE'});
  assert.equal(r.status,200);assert.equal(r.data.dates.end,'2026-12-19');
  assert.equal(r.calls[0].init.headers.authorization,'Bearer mock-user');assert.equal(r.calls[0].init.headers.apikey,'public-key');
  const p=JSON.parse(r.calls[1].init.body);assert.equal(p.store,false);assert.equal(p.max_tool_calls,4);assert.equal(p.tool_choice,'required');assert.doesNotMatch(r.calls[1].init.body,/PRIVATE|mock-user/);
  assert.equal(r.data.leads[0].source,result.source);assert.equal(r.data.leads[0].website,'');
});
test('Filter invented sources, unexpected dates, wrong cities, contact information, duplicates and unsafe links',async()=>{
  const extra=[{business:'Test-Coffee!'},{city:'Vancouver'},{province:'ON'},{event_date:'2026-12-20'},{event_date:'2026-11-31'},{event_date:'2026-06-01'},{event_date:''},{source:'https://missing.sample.ca'},{source:'javascript:alert(1)'},{source:'https://127.0.0.1/x'},{source:'https://user@news.sample.ca/story'},{evidence:'Email us at someone@example.ca'}];
  const r=await simulation(search,{annotations:[{type:'url_citation',url:result.website},...extra.map(x=>({type:'url_citation',url:x.source?.includes('missing')?'':x.source}))],result:{leads:[result,...extra.map((x,i)=>({...result,business:'Wrong '+i,...x}))]}});
  assert.equal(r.data.leads.length,1);assert.equal(r.data.leads[0].website,result.website);
});
test('Model without a search, unsupported structured result and provider rate limit have safe outcomes',async()=>{
  assert.equal((await simulation(search,{noSearch:true})).status,502);
  assert.equal((await simulation(search,{error:429})).status,429);
  const r=await simulation(search,{fallback:true});assert.equal(r.data.leads.length,1);assert.equal(r.calls.length,3);
  assert.equal((await simulation(search,{result:{leads:[]}})).data.leads.length,0);
});
test('Existing businesses may have no opening date. Expansions need supporting dates',async()=>{
  for (const [signal,count] of [['expansion',0],['operating',1]]) {
    const r=await simulation({...search,signal},{result:{leads:[{...result,event_date:''}]}});assert.equal(r.data.leads.length,count);
  }
});
test('Drafts are local marketing copy. No contact list, model-generated link or delivery action',async()=>{
  const r=await simulation({...post,recipient:'PRIVATE',note:'PRIVATE'},{result:company,noSearch:true});
  assert.equal(r.status,200);assert.equal(r.calls.length,2);assert.doesNotMatch(r.calls[1].init.body,/PRIVATE/);
  const content=r.data.campaign.content;
  assert.match(content.linkedin,/vancouverfinancecompany\.com\/eligibility\//);assert.match(content.instagram,/Due Diligence/);
  assert.equal(content.newsletter.subject,'Sample');
  for (const linkedin of ['https://evil.invalid/','Guaranteed approval','someone@example.ca','<img>','Only 7%']) {
    assert.equal((await simulation(post,{result:{...company,linkedin}})).status,502);
  }
});
test('Further searches omit earlier businesses and do not pass notes or emails',async()=>{
  const r=await simulation({...search,exclude:['Test COFFEE','a@example.ca'],note:'client file'});
  assert.equal(r.data.leads.length,0);
  assert.deepEqual(JSON.parse(JSON.parse(r.calls[1].init.body).input).exclude,['Test COFFEE']);
});
test('A missing model retries once on the working model without reasoning options',async()=>{
 const requests=[];
 const req=new Request('https://db.invalid',{method:'POST',headers:{authorization:'Bearer demo'},body:JSON.stringify(search)});
 const response=await handle(req,cfg,async(url,init)=>{
   if(url.includes('/rpc/'))return json(true);
   requests.push(JSON.parse(init.body));
   if(requests.length===1)return json({error:{code:'model_not_found'}},404);
   return json({status:'completed',output:[{type:'web_search_call',status:'completed',action:{sources:[{url:result.source}]}},{type:'message',content:[{type:'output_text',text:JSON.stringify({leads:[result]})}]}]});
 },now);
 assert.equal(requests.length,2);assert.equal(requests[1].model,'gpt-4.1-mini');
 assert.equal(requests[1].reasoning,undefined);assert.equal((await response.json()).leads.length,1);
});
test('Upcoming openings do not count as completed',async()=>{
 const r=await simulation(search,{result:{leads:[{...result,evidence:'The bakery is opening next week.'}]}});
 assert.equal(r.data.leads.length,0);
});
test('Inline source citations still require an exact retrieved URL',async()=>{
 const r=await simulation(search,{result:{leads:[
   {...result,source:'([news.sample.ca](https://news.sample.ca/story?utm_source=openai))'},
   {...result,business:'Other Cafe',source:'[news.sample.ca](https://wrong.sample.ca/)'}
 ]}});
 assert.equal(r.data.leads.length,1);assert.equal(r.data.leads[0].source,result.source);
});

import {contactDetails} from '../supabase/functions/vfc-growth/handler.mjs';
import {priority,photoUrl} from '../broker/growth-tools.js';
test('contacts require a retrieved same-site page and a general mailbox',()=>{
  const row={...result,contact_source:result.website+'contact',phone:'604 222 3333',email:'info@coffee.sample.ca'};
  const sources=new Set([row.contact_source]);
  assert.deepEqual(contactDetails(row,new Set()),{});
  assert.deepEqual(contactDetails({...row,website:result.source},sources),{});
  assert.deepEqual(contactDetails(row,sources),{phone:'+16042223333',url:row.contact_source,email:row.email});
  assert.equal(contactDetails({...row,email:'owner.name@coffee.sample.ca'},sources).email,'');
});
test('activity score reflects recency and public contact evidence',()=>{
  const row={...result,signal:'expansion',contact:{url:result.website,phone:'+16042223333'}};
  assert.equal(priority(row,+now).score,100);
  assert.equal(priority({...row,event_date:null,contact:{}},+now).score,55);
  assert.equal(priority({signal:'operating'},+now).score,10);
});
test('campaign photos are restricted to the newsletter image bucket',()=>{
  const src='https://wyejyzxecvvspdruryzh.supabase.co/storage/v1/object/public/vfc-newsletter-images/sample.jpg';
  assert.equal(photoUrl(src),src);
  assert.equal(photoUrl(src.replace('supabase.co','other.test')),'');
  assert.equal(photoUrl(src.replace('newsletter-images','other')),'');
});
