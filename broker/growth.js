import {voicePanel} from './voice.js?v=ruksar2';
import {priority,photoUrl,drawGraphic} from './growth-tools.js?v=1';
// Loaded only after vfc_growth_access returns true. Database access and AI
// requests independently recheck the signed-in user on the server.
const styles = document.createElement('link');
styles.rel = 'stylesheet';
styles.href = new URL('./growth.css?v=7',import.meta.url).href;
document.head.append(styles);

const provinces = ['BC','AB','SK','MB','ON','QC','NB','NS','PE','NL','YT','NT','NU'];
const industries = ['Restaurants','Construction','Trucking','Cafés & Bakeries','Retail','Automotive Repair','Manufacturing','Dental Clinics','Beauty Salons','Cleaning Services','Landscaping','Physiotherapy Clinics'];
const signals = {opening:'New Openings',expansion:'Expansions',operating:'All Operating Businesses'};
const stages = {saved:'Saved',reviewed:'Reviewed',contacted:'Contacted',interested:'Interested',archived:'Archived'};
const channels = {linkedin:'LinkedIn',instagram:'Instagram',newsletter:'Newsletter'};
const products = ['Business financing','Equipment financing','Business line of credit','Term loan','Flex Funds Advance'];
const esc = input => String(input ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options = (rows,selected) => Object.entries(rows).map(([key,label])=>
  '<option value="'+esc(key)+'"'+(selected===key?' selected':'')+'>'+esc(label)+'</option>').join('');
const choices = items => options(Object.fromEntries(items.map(item=>[item,item.replace(/\b(financing|line|credit|loan)\b/g,w=>w[0].toUpperCase()+w.slice(1))])));
const title = row => row.industry+' · '+row.city+', '+row.province;
const key = row => [row.province,row.city.trim().toLowerCase(),row.business.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')].join('|');
const stamp = date => new Date(date).toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Vancouver'});
const eventTime = date => date ? new Date((date.length===7?date+'-01':date)+'T12:00:00Z').toLocaleDateString('en-CA',
  {month:'short',year:'numeric',day:date.length===7?undefined:'numeric',timeZone:'UTC'}) : '';

function sourceLink(raw,label) {
  try {
    const u = new URL(raw);
    if (u.protocol!=='https:' || u.username || u.password || u.port || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return '';
    return '<a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+esc(u.href)+'">'+
      esc(label||u.hostname.replace(/^www\./,''))+' <span aria-hidden="true">↗</span></a>';
  } catch {return '';}
}

const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Vancouver'}).format(new Date());
const due = r => r.stage!=='archived' && r.follow_up_on && r.follow_up_on<=today();
function conversation(row){
  const sector=row.industry.toLowerCase();
  if (/restaurant|café|cafe|bakery|food/.test(sector))return 'Which opening costs fall due first, kitchen equipment or the first inventory order?';
  if (/truck|transport|logistic/.test(sector))return 'How much time passes between paying fuel and payroll and collecting a freight invoice?';
  if (/construct|landscap|contract/.test(sector))return 'How do you cover materials and payroll before the first progress payment?';
  if (/retail|store|shop/.test(sector))return 'When are supplier deposits due relative to your busiest selling season?';
  if (/clinic|dental|manufactur|repair/.test(sector))return 'Does your equipment quote include delivery, installation and training?';
  return row.signal==='expansion'?'Which expansion costs come due before the added sales begin?':'What business expense would you like to plan for over the next three months?';
}
const searchIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7.5 10.5h6m-3-3v6"/></svg>';
const empty = (heading,detail) => '<div class="vg-empty"><span>'+searchIcon+'</span><strong>'+esc(heading)+'</strong><p>'+esc(detail)+'</p></div>';

export function createGrowthPanel({db,current,permitted,openMarketing,revoked,startDeal}) {
  const dialog = document.createElement('dialog');
  dialog.id='vfc-growth';
  dialog.setAttribute('aria-labelledby','vg-heading');
  dialog.innerHTML = `
    <header><div><small>Vancouver Finance Company Inc.</small>
      <h2 id="vg-heading">Leads &amp; Marketing</h2></div>
      <button type="button" class="vg-close" aria-label="Close leads" autofocus>×</button>
    </header>
    <nav aria-label="Leads and marketing">
      <button data-tab="find" aria-pressed="true">Find Leads</button>
      <button data-tab="saved" aria-pressed="false">Saved <span id="vg-count"></span></button>
      <button data-tab="campaign" aria-pressed="false">Marketing</button>
      <button data-tab="voice" aria-pressed="false">Voice</button>
    </nav>
    <div class="vg-body">
      <form id="vg-market" autocomplete="off">
        <div class="vg-fields">
          <label class="vg-industry">Industry<input required minlength="2" maxlength="72" name="industry" list="vg-industries" placeholder="Type or select" value="Restaurants"></label>
          <datalist id="vg-industries">${choices(industries)}</datalist>
          <label>City<input name="city" required minlength="2" maxlength="72" value="Vancouver" placeholder="City"></label>
          <label>Province<select name="province">${choices(provinces)}</select></label>
          <label id="vg-signal">Search For<select name="signal">${options(signals)}</select></label>
          <label id="vg-product" hidden>Product<select name="product">${choices(products)}</select></label>
          <button type="submit" class="vg-primary">Find Leads</button>
        </div>
        <div class="vg-limit"><label>Business Limit<select name="businessLimit"><option>10</option><option>25</option><option selected>50</option></select></label><button type="button" id="vg-stop" hidden>Stop Search</button></div>
        <label class="vg-art" hidden><input type="checkbox" name="artwork" checked>Include AI Photo in Newsletter &amp; Graphic</label>
        <p id="vg-hint"></p>
      </form>
      <div role="status" aria-live="polite" class="vg-status"></div>
      <section data-pane="find">
        <details class="vg-daily"><summary>Daily Lead Search <span id="vg-state">Off</span></summary>
          <p id="vg-schedule"></p><p>Runs at 8 AM Vancouver time using your OpenAI API. Saves new businesses privately. No email is sent.</p>
          <div class="vg-actions"><button data-enable>Schedule This Market</button><button data-pause hidden>Pause</button></div>
        </details><label class="vg-recent" hidden>Recent Searches<select aria-label="Recent Searches"></select></label><div id="vg-results"></div></section>
      <section data-pane="saved" hidden>
        <div class="vg-stats"></div><div class="vg-filter"><label>Search Saved Leads<input type="search" placeholder="Business, city or industry" maxlength="150"></label>
        <label>Stage<select><option value="all">All Active Leads</option><option value="due">Due or Overdue</option>${options(stages)}</select></label>
        <button type="button" class="vg-refresh">Refresh</button></div>
        <div class="vg-tools"><span id="vg-total"></span><button class="vg-export" type="button">Export Filtered CSV</button></div><div id="vg-saved"></div>
      </section>
      <section data-pane="voice" hidden></section>
      <section data-pane="campaign" hidden>
        <label class="vg-history" hidden>Recent Drafts<select aria-label="Recent campaigns"></select></label>
        <div id="vg-copy"></div>
      </section>
    </div>
    <footer>Research only. Saving a business does not subscribe it. Review consent before outreach.</footer>`;
  document.body.append(dialog);
  const q=selector=>dialog.querySelector(selector);
  const form=q('form'), fields=form.elements, submit=q('[type=submit]');
  const status=q('.vg-status'), results=q('#vg-results'), saved=q('#vg-saved'), copy=q('#vg-copy');
  const history=q('.vg-history select'), filter=q('.vg-filter input'), stage=q('.vg-filter select');
  let page='find', channel='linkedin', working=false, library=[], campaigns=[], selected=null, lastSearch=null;
  const recentSearch=q('.vg-recent select');
  let searches=[],visible=[];
  function historyList(){
    recentSearch.parentElement.hidden=!searches.length;
    recentSearch.replaceChildren(new Option('Reopen results without a new search',''),...searches.map(r=>new Option(
      stamp(r.created_at)+' · '+title(r.market)+' · '+signals[r.signal]+' ('+r.matches.length+')',r.id)));
    recentSearch.value=lastSearch?.id||'';
  }
  recentSearch.onchange=()=>{
    const item=searches.find(r=>r.id===recentSearch.value);
    if(!item)return;
    setMarket(item.market);fields.signal.value=item.signal;explain();
    lastSearch={id:item.id,target:item.market,signal:item.signal,rows:item.matches};
    drawResults();setStatus('Showing saved research from '+stamp(item.created_at)+'. Search again for current results.');
  };
  const unsaved = new Map(), postEdits = new Map();
  const setStatus=(message='',bad=false)=>{status.textContent=message;status.classList.toggle('vg-error',bad);};
  const market=()=>({city:fields.city.value.trim(),province:fields.province.value,industry:fields.industry.value.trim()});
  let daily=null;
  function scheduleUI(){
    const enabled=daily?.enabled===true;
    q('#vg-state').textContent=enabled?'On':'Off';
    q('[data-enable]').textContent=enabled?'Change Market':daily?'Resume With Current Market':'Schedule This Market';
    q('[data-pause]').hidden=!enabled;
    q('#vg-schedule').textContent=daily?title(daily)+' · '+signals[daily.signal]+' · Up to '+daily.cap+
      (daily.last_day?' · Last run '+daily.last_day+' · '+daily.progress+' · '+daily.added+' saved':''):'Choose your market and limit above to enable one daily search.';
  }
  async function schedule(enabled){
    const values=enabled?{enabled,...market(),signal:fields.signal.value,cap:Number(fields.businessLimit.value)}:{enabled:false};
    if(enabled&&(!form.reportValidity()||!confirm('Run '+title(values)+' · '+signals[values.signal]+' daily at 8 AM Vancouver time? Up to '+values.cap+' businesses per day using your OpenAI API.'))){setStatus();return;}
    const table=db.from('vfc_growth_daily');
    const request=daily?table.update(values).eq('broker_id',daily.broker_id):table.insert(values);
    const {data,error}=await request.select('*').single();
    if(error||!data)throw Error('Could not change the schedule. Refresh and retry.');
    daily=data;scheduleUI();setStatus(enabled?'Daily search enabled.':'Daily search paused.');
  }
  q('[data-enable]').onclick=()=>void run('Saving schedule…',()=>schedule(true));
  q('[data-pause]').onclick=()=>void run('Pausing…',()=>schedule(false));
  function setMarket(row) {
    for (const name of ['city','province','industry']) fields[name].value=row[name];
    if (products.includes(row.product)) fields.product.value=row.product;
  }
  function explain(){
    q('#vg-hint').textContent=page==='campaign'
      ? 'Includes a downloadable graphic. AI photos use your API and have a public image link.'
      : (fields.signal.value==='operating'?'Search public business pages.':'Search for recent openings or expansions within six months.')+' Review the linked evidence before outreach.';
  }
  let voiceId='';
  const voice=voicePanel(q('[data-pane=voice]'),db,esc,()=>library,current);
  function switchPage(name) {
    page=name;
    dialog.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===name)));
    dialog.querySelectorAll('[data-pane]').forEach(el=>el.hidden=el.dataset.pane!==name);
    form.hidden=name==='saved'||name==='voice';
    voice.stop();
    q('footer').textContent=name==='voice'?'Practice uses fictional replies. Live callbacks require express permission and confirmation.':'Research only. Saving a business does not subscribe it. Review consent before outreach.';
    if(name==='voice')voice.open(voiceId);
    voiceId='';
    q('#vg-signal').hidden=name!=='find';
    q('.vg-art').hidden=name!=='campaign';
    q('.vg-limit').hidden=name!=='find';
    q('#vg-product').hidden=name!=='campaign';
    switchButton();
    q('.vg-body').scrollTop=0;
    setStatus();explain();
    if(name==='saved') drawSaved();
    if(name==='campaign') drawCampaign();
    if(name==='find') drawResults();
  }
  function lock(value) {
    working=value;
    dialog.setAttribute('aria-busy',String(value));
    dialog.querySelectorAll('button:not(.vg-close):not(#vg-stop),input,select,textarea').forEach(el=>el.disabled=value);
  }
  async function run(message,fn) {
    if(working||!current())return;
    lock(true);setStatus(message);
    try {
      if(!await permitted()){revoked();return;}
      await fn();
    } catch(error) {
      if(current())setStatus(error?.message||'Please try again.',true);
    } finally {
      if(current()){lock(false);switchButton();}
    }
  }
  function switchButton(){submit.textContent=page==='campaign'?'Create Drafts':'Find Leads';}
  async function invoke(body) {
    const {data,error}=await db.functions.invoke('vfc-growth',{body});
    if(!current())throw Error('Please sign in again.');
    if(error){
      const detail=await error.context?.json?.().catch(()=>null);
      if(error.context?.status===401||error.context?.status===403)revoked();
      throw Error(detail?.error||'The service is unavailable. Please try again.');
    }
    if(data?.error)throw Error(data.error);
    return data;
  }
  async function refresh() {
    const setting=await db.from('vfc_growth_daily').select('*').maybeSingle();
    if(!current())return;
    daily=Array.isArray(setting.data)?null:setting.data;
    scheduleUI();
    if(setting.error)q('#vg-state').textContent='Unavailable';
    const items=[];
    for(let start=0;;start+=250){
      const {data,error}=await db.from('vfc_growth_prospects').select('*').order('created_at',{ascending:false}).order('id').range(start,start+249);
      if(error||!Array.isArray(data))throw Error('Could not refresh saved leads. Try again.');
      items.push(...data);
      if(data.length<250)break;
    }
    const [recent,past]=await Promise.all(['vfc_growth_campaigns','vfc_growth_searches'].map(
      table=>db.from(table).select('*').order('created_at',{ascending:false}).limit(25)));
    if(!past.error){searches=past.data||[];historyList();}
    if(!current())return;
    library=items;drawCount();drawSaved();drawResults();
    if(recent.error)throw Error('Could not load your recent drafts.');
    campaigns=recent.data||[];
    selected=(selected&&!selected.id?selected:campaigns.find(c=>c.id===selected?.id))||campaigns[0]||null;
    if(!lastSearch&&selected&&page==='campaign')setMarket(selected);
    drawCampaign();setStatus(past.error?'Search history is unavailable.':'',!!past.error);
  }
  function drawCount() {
    const count=library.filter(l=>l.stage!=='archived').length;
    q('#vg-count').textContent=count?String(count):'';
  }
  function leadCard(row,controls) {
    const {score,reason}=priority(row);
    const contact=row.contact||{};
    const phone=/^\+1\d{10}$/.test(contact.phone||'')?contact.phone:'';
    const inbox=String(contact.email||'');

    const label={opening:'Opening',expansion:'Expansion',operating:'Operating'}[row.signal];
    return `<article class="vg-lead">
      <div class="vg-lead-head"><span>${esc(label)}${row.event_date?' · '+esc(eventTime(row.event_date)):''}</span><small>${esc(row.city)}, ${esc(row.province)}</small></div>
      <h3>${esc(row.business)}</h3><p class="vg-industry-label">${esc(row.industry)}</p>
      <p class="vg-evidence">${esc(row.evidence)}</p>
      <div class="vg-links">Source ${sourceLink(row.source)}${row.website&&row.website!==row.source?sourceLink(row.website,'Website'):''}</div>
      <details class="vg-idea"><summary>Opportunity Score · ${score}/100</summary><p>${esc(reason)}. Research priority only. Financing need and creditworthiness are unknown.</p></details>
      <div class="vg-contact">
      ${contact.url&&sourceLink(contact.url)?`<strong>Public Business Contact</strong>
      ${phone?'<a href="tel:'+phone+'">'+phone+'</a>':''}
      ${inbox?'<span>'+esc(inbox)+'</span>':''}
      ${sourceLink(contact.url,'Check Contact Source')}<small>Check accuracy and permission before contact.</small>`:''}
      <button type="button" data-lookup="${esc(key(row))}">${contact.url?'Refresh Contact':'Find Contact'}</button></div>
      <details class="vg-idea"><summary>Conversation Starter</summary><p>${esc(conversation(row))}</p></details>
      ${controls}
    </article>`;
  }
  function drawResults() {
    if(!lastSearch){
      results.innerHTML=empty('Find Businesses in Your Market','Choose an industry and city to research up to 50 businesses. Each result includes a public source.');
      return;
    }
    const {rows,target,signal}=lastSearch;
    const known=new Map(library.map(row=>[key(row),row]));
    const fresh=rows.filter(row=>!known.has(key(row))).length;
    results.innerHTML=`<div class="vg-summary"><div><strong>${esc(title(target))}</strong><p>${esc(signals[signal])} · ${fresh} unsaved of ${rows.length}</p></div>
      ${fresh>1?'<button data-batch>Save All New ('+fresh+')</button>':''}
      ${rows.length&&rows.length<50?'<button data-more>Find More</button>':''}
      <button data-use-market>Draft Campaign</button></div>`+
      (rows.length?'<div class="vg-grid">'+rows.map((row,index)=>{
        const existing=known.get(key(row));
        return leadCard(existing||row,`<div class="vg-actions">${existing?
          '<button data-jump="'+index+'">'+esc(stages[existing.stage])+' · View</button>':
          '<button data-save="'+index+'" class="vg-primary">Save Lead</button>'}</div>`);
      }).join('')+'</div>':empty('No Matching Sources Found','Try another industry, a nearby city or all operating businesses.'));
  }
  async function saveLead(row,batch=false) {
    const {business,city,province,industry,signal,event_date,evidence,source,website,contact={}}=row;
    const {data,error}=await db.from('vfc_growth_prospects').insert({business,city,province,industry,signal,event_date,evidence,source,website,contact}).select('*').single();
    if(error?.code==='23505'){
      await refresh();setStatus('This business is already saved.');return;
    }
    if(error||!data)throw Error('Could not save this business. Try again.');
    library.unshift(data);drawCount();if(batch)return;drawResults();setStatus('Saved '+data.business+'.');
  }
  dialog.addEventListener('click',event=>{
    const btn=event.target.closest('[data-lookup]');
    if(!btn)return;
    const id=btn.dataset.lookup;
    const savedRow=library.find(r=>key(r)===id),result=lastSearch?.rows.find(r=>key(r)===id);
    const row=savedRow||result;
    if(!row)return;
    void run('Checking the official business contact page…',async()=>{
      btn.textContent='Checking…';
      try{
        const {business,city,province,industry}=row;
        const {contact}=await invoke({action:'contact',business,city,province,industry});
        if(!contact?.url){setStatus('No public business contact found on a matching source.');btn.textContent='No Match · Retry';return;}
        if(savedRow){
          const reply=await db.from('vfc_growth_prospects').update({contact}).eq('id',savedRow.id).select('id').single();
          if(reply.error||!reply.data)throw Error('Unable to save the contact.');
          savedRow.contact=contact;
        }
        if(result)result.contact=contact;
        drawResults();drawSaved();setStatus(savedRow?'Business contact updated.':'Save the lead to keep this contact.');
      }finally{if(btn.textContent==='Checking…')btn.textContent='Find Contact';}
    });
  });
  function drawSaved(){
    const query=filter.value.trim().toLowerCase();
    const active=library.filter(r=>r.stage!=='archived');
    const stats=[['all','Active',active.length],['due','Follow Up',active.filter(due).length],['interested','Interested',active.filter(r=>r.stage==='interested').length]];
    q('.vg-stats').innerHTML=stats.map(([k,name,n])=>'<button data-stage="'+k+'" aria-pressed="'+(stage.value===k)+'">'+name+'<strong>'+n+'</strong></button>').join('');
    const rows=library.filter(r=>(stage.value==='due'?due(r):stage.value==='all'?r.stage!=='archived':r.stage===stage.value)&&
      (r.business+' '+title(r)).toLowerCase().includes(query));
    // Newest saved leads first; the Due filter still selects follow-ups independently.
    visible=rows.sort((a,b)=>(b.created_at||'').localeCompare(a.created_at||'')||String(b.id).localeCompare(String(a.id)));
    q('#vg-total').textContent=rows.length+' '+(rows.length===1?'lead':'leads');
    q('.vg-export').hidden=!rows.length;
    saved.innerHTML=rows.length?'<div class="vg-grid">'+rows.map(row=>{
      const note=unsaved.get(row.id)||row;
      return leadCard(row,`<form class="vg-tracker" data-id="${esc(row.id)}">
        <label>Stage<select name="stage">${options(stages,note.stage)}</select></label>
        <label class="${due(row)?'vg-due':''}">Follow-Up Date${due(row)?' · Due':''}<input type="date" name="follow_up_on" value="${esc(note.follow_up_on)}"></label>
        <label>Private Note<textarea name="note" maxlength="500" rows="2" placeholder="Add a next step">${esc(note.note)}</textarea></label>
        <div class="vg-actions"><button type="submit" class="vg-primary">Update</button>
        <button type="button" data-market="${esc(row.id)}">Draft Campaign</button><button type="button" data-voice="${esc(row.id)}">Voice</button>
        ${row.stage==='interested'?'<button type="button" data-deal="'+esc(row.id)+'">Start Deal</button>':''}</div></form>`);
    }).join('')+'</div>':empty(library.length?'No Matching Leads':'Your Saved Leads Will Appear Here',library.length?'Change the search or stage.':'Save a business from Find Leads to track it here.');
  }
  async function updateLead(id,values) {
    const row=library.find(r=>r.id===id);
    if(!row||!values)return;
    const {data,error}=await db.from('vfc_growth_prospects')
      .update({stage:values.stage,follow_up_on:values.follow_up_on||null,note:values.note.trim(),revision:values.revision+1})
      .eq('id',id).eq('revision',values.revision).select('*').maybeSingle();
    if(error)throw Error('Could not update the lead.');
    if(!data){
      unsaved.delete(id);await refresh();
      throw Error('This lead changed elsewhere. Review the latest version before updating.');
    }
    Object.assign(row,data);unsaved.delete(id);
    if(stage.value!=='all')stage.value=row.stage;
    drawCount();drawSaved();drawResults();setStatus('Updated '+row.business+'.');
  }
  function drawCampaign() {
    q('.vg-history').hidden=!campaigns.length;
    history.replaceChildren(...campaigns.map(c=>new Option(stamp(c.created_at)+' · '+title(c)+' · '+c.product,c.id)));
    history.value=selected?.id||'';
    if(!selected){
      copy.innerHTML=empty('Create a Local Campaign','Choose a market and product. You can edit the posts or open the email in Marketing for review.');return;
    }
    const content=selected.content, n=content.newsletter;
    const post=postEdits.get(selected.id+':'+channel) ?? content[channel];
    const social=channel!=='newsletter';
    copy.innerHTML=`<div class="vg-campaign">
      <div class="vg-summary"><div><strong>${esc(title(selected))}</strong><p>${esc(selected.product)} · Draft</p></div></div>
      <div class="vg-visual"><canvas aria-label="Campaign graphic"></canvas><div><strong>Campaign Artwork</strong>
        <p>Use the 1080 × 1350 graphic on social media. The photo also appears in your newsletter.</p>
        <button data-download>Download Graphic</button><button data-photo>${photoUrl(n.heroImage)?'Replace Photo':'Generate Photo'}</button>
        <small>AI photos use your API and have a public link.</small></div></div>
      <div class="vg-channels">${Object.entries(channels).map(([key,label])=>'<button data-channel="'+key+'" aria-pressed="'+(key===channel)+'">'+label+'</button>').join('')}</div>
      ${social?`<textarea rows="10" class="vg-post" aria-label="${channels[channel]} draft">${esc(post)}</textarea>
      <div class="vg-actions"><button class="vg-primary" data-copy>Copy Post</button><p>Your edits stay here until you close this page.</p></div>`:
      `<div class="vg-email">${photoUrl(n.heroImage)?'<img src="'+esc(photoUrl(n.heroImage))+'" alt="Newsletter photo">':''}<small>Subject</small><strong>${esc(n.subject)}</strong><p>${esc(n.preheader)}</p>
        <h3>${esc(n.title)}</h3><p>${esc(n.intro)}</p><strong>${esc(n.firstTitle)}</strong><p>${esc(n.firstBody)}</p>
        <strong>${esc(n.secondTitle)}</strong><p>${esc(n.secondBody)}</p></div>
        <div class="vg-actions"><button data-newsletter class="vg-primary">Open in Marketing</button><p>Review and save a new draft. No recipients are selected.</p></div>`}
      </div>`;
    const canvas=q('.vg-visual canvas');
    drawGraphic(canvas,selected,()=>{if(canvas.isConnected)setStatus('The photo could not load. A text graphic is available.',true);});
  }
  async function addPhoto(c){
    const scene='A fictional independent '+c.industry+' business in '+c.city+', '+c.province+', Canada. Show daily operations and authentic equipment. Premium black and white editorial photograph.';
    const {data,error}=await db.functions.invoke('vfc-marketing-ai',{body:{action:'artwork',scene}});
    if(error||!photoUrl(data?.heroImage))throw Error('Photo unavailable. Your copy and text graphic are ready.');
    c.content.newsletter.heroImage=photoUrl(data.heroImage);
    c.content.newsletter.heroAlt=c.industry+' · illustrative business scene';
  }
  function useMarket(row) {
    setMarket(row);switchPage('campaign');selected=null;drawCampaign();
    setStatus('Choose a product to draft for '+title(row)+'.');
    fields.product.focus({preventScroll:true});
  }
  async function createCampaign(target,product) {
    const {campaign}=await invoke({action:'campaign',...target,product});
    if(!campaign?.content?.newsletter?.subject)throw Error('Could not prepare this campaign.');
    let warning='';
    if(fields.artwork.checked){
      setStatus('Creating the newsletter photo and social graphic…');
      try{await addPhoto(campaign);}catch(e){warning=e.message;}
    }
    if(!current())return;
    selected=campaign;channel='linkedin';
    const {data,error}=await db.from('vfc_growth_campaigns').insert(campaign).select('*').single();
    if(data&&!error){campaigns=[data,...campaigns].slice(0,25);selected=data;}
    drawCampaign();
    setStatus(error||!data?'Drafts created, but history could not be saved. Copy them before leaving.':warning||'Drafts saved. Nothing has been sent or posted.',!!error||!data||!!warning);
    reveal(status);
  }
  function reveal(target) {
    if (dialog.open && window.matchMedia('(max-width: 680px)').matches) {
      target.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function close(){if(dialog.open)dialog.close();}
  q('.vg-close').onclick=close;
  const outside=event=>{
    const r=dialog.getBoundingClientRect();
    return event.target===dialog && (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom);
  };
  let backdropPress=false;
  dialog.addEventListener('pointerdown',event=>{backdropPress=outside(event);});
  dialog.addEventListener('click',event=>{
    if(backdropPress && outside(event))close();
    backdropPress=false;
  });
  dialog.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>switchPage(el.dataset.tab));
  fields.signal.onchange=explain;
  fields.industry.addEventListener('focus',()=>fields.industry.select());
  fields.city.addEventListener('focus',()=>fields.city.select());
  form.onsubmit=event=>{
    event.preventDefault();
    const target=market(),signal=fields.signal.value,product=fields.product.value;
    if(target.city.length<2||target.industry.length<2){setStatus('Enter an industry and city.',true);return;}
    if(page==='campaign'){
      submit.textContent='Writing…';
      void run('Preparing three drafts…',()=>createCampaign(target,product));return;
    }
    search(target,signal);
  };
  let stopping=false;
  const stop=q('#vg-stop');
  stop.onclick=()=>{stopping=true;stop.disabled=true;setStatus('Finishing the current batch…');};
  dialog.addEventListener('close',()=>{stopping=true;voice.stop();});
  function search(target,signal,more=false){
    const previous=more?lastSearch.rows:[];
    const limit=more?50:Number(fields.businessLimit.value);
    const unique=new Map(previous.map(row=>[key(row),row]));
    submit.textContent='Searching…';
    void run('Checking public sources…',async()=>{
      stopping=false;stop.hidden=false;stop.disabled=false;
      let warning='';
      try {
        for(let batch=0;batch<7 && unique.size<limit && !stopping && current() && dialog.open;batch++){
          setStatus('Searching public sources · '+unique.size+' of '+limit+' businesses found');
          const exclude=Array.from(unique.values(),row=>row.business);
          const {leads}=await invoke({action:'research',...target,signal,...(exclude.length?{exclude}:{})});
          if(!Array.isArray(leads))throw Error('No search response. Please try again.');
          const before=unique.size;
          for(const row of leads){
            if(!unique.has(key(row)))unique.set(key(row),row);
            if(unique.size>=limit)break;
          }
          if(unique.size===before)break;
          lastSearch={target,signal,rows:[...unique.values()]};
          drawResults();lock(true);
        }
      }catch(e){
        if(unique.size===previous.length)throw e;
        warning='Search interrupted. '+e.message;
      }finally{stop.hidden=true;}
      if(!current())return;
      if(more&&unique.size===previous.length){setStatus('No additional matches found. Try another city or search type.');reveal(status);return;}
      const rows=[...unique.values()];
      lastSearch={target,signal,rows};
      const stored=await db.from('vfc_growth_searches').insert({market:target,signal,matches:rows}).select('*').single();
      if(stored.data&&!stored.error){
        searches=[stored.data,...searches].slice(0,25);lastSearch.id=stored.data.id;historyList();
      }
      drawResults();
      setStatus(stored.error?'Could not save search history. Save individual leads now.':warning||((stopping?'Stopped. ':'')+rows.length+' unique businesses found.'),!!stored.error||!!warning);
      reveal(warning||stored.error?status:results);
    });
  }
  results.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||!lastSearch)return;
    if(button.hasAttribute('data-more')){
      setMarket(lastSearch.target);fields.signal.value=lastSearch.signal;explain();
      search(lastSearch.target,lastSearch.signal,true);return;
    }
    if(button.hasAttribute('data-use-market')){useMarket(lastSearch.target);return;}
    if(button.hasAttribute('data-batch')){
      void run('Saving new leads…',async()=>{
        const rows=lastSearch.rows.filter(r=>!library.some(item=>key(item)===key(r)));
        let count=0;
        for(const row of rows){
          if(!current())return;
          try{await saveLead(row,true);count++;}catch{break;}
        }
        drawResults();setStatus('Saved '+count+' of '+rows.length+' leads.',count!==rows.length);
      });
      return;
    }
    if(button.dataset.save!==undefined)void run('Saving lead…',()=>saveLead(lastSearch.rows[+button.dataset.save]));
    if(button.dataset.jump!==undefined){
      const found=library.find(row=>key(row)===key(lastSearch.rows[+button.dataset.jump]));
      if(found){filter.value=found.business;stage.value=found.stage;switchPage('saved');}
    }
  };
  q('.vg-refresh').onclick=()=>void run('Refreshing…',refresh);
  q('.vg-stats').onclick=event=>{
    const b=event.target.closest('[data-stage]');if(!b)return;
    filter.value='';stage.value=b.dataset.stage;drawSaved();setStatus();
  };
  q('.vg-export').onclick=()=>void run('Preparing file…',async()=>{
    const columns=['business','opportunity_score','business_phone','business_email','contact_source','city','province','industry','signal','event_date','evidence','source','website','stage','follow_up_on','note'];
    const cell=value=>{
      let s=String(value??'');
      if(/^\s*[=+@-]/.test(s))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    };
    const csv=[columns.join(','),...visible.map(r=>columns.map(k=>cell(({opportunity_score:priority(r).score,business_phone:r.contact?.phone,business_email:r.contact?.email,contact_source:r.contact?.url})[k]??r[k])).join(','))].join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='VFC-leads-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    setStatus('Exported saved values including private notes.');
  });
  filter.oninput=drawSaved;stage.onchange=drawSaved;
  saved.oninput=event=>{
    const edit=event.target.form,id=edit.dataset.id;
    unsaved.set(id,{follow_up_on:edit.elements.follow_up_on.value,note:edit.elements.note.value,stage:edit.elements.stage.value,
      revision:unsaved.get(id)?.revision||library.find(r=>r.id===id).revision});
  };
  saved.onsubmit=event=>{
    event.preventDefault();
    const id=event.target.dataset.id;
    const values=unsaved.get(id);
    if(!values){setStatus('No changes to save.');return;}
    void run('Updating lead…',()=>updateLead(id,values));
  };
  saved.onclick=event=>{
    const vb=event.target.closest('[data-voice]');if(vb){voiceId=vb.dataset.voice;switchPage('voice');return;}
    const deal=event.target.closest('[data-deal]');
    if(deal){
      const row=library.find(r=>r.id===deal.dataset.deal&&r.stage==='interested');
      if(row)void run('Preparing a new deal…',async()=>{
        if(unsaved.has(row.id))throw Error('Update the lead before starting a deal.');
        if(startDeal(row)!==false)close();setStatus();
      });
      return;
    }
    const button=event.target.closest('[data-market]');
    if(button)useMarket(library.find(r=>r.id===button.dataset.market));
  };
  history.onchange=()=>{
    selected=campaigns.find(c=>c.id===history.value);
    if(selected)setMarket(selected);
    drawCampaign();setStatus();
  };
  copy.oninput=event=>{
    if(!event.target.classList.contains('vg-post'))return;
    if(selected.id)postEdits.set(selected.id+':'+channel,event.target.value);
    else selected.content[channel]=event.target.value;
  };
  copy.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button||!selected)return;
    if(button.hasAttribute('data-download')){
      const canvas=q('.vg-visual canvas');
      if(!canvas.dataset.ready){setStatus('Wait for the photo to finish loading.');return;}
      const link=document.createElement('a');link.download='VFC-Campaign.png';link.href=canvas.toDataURL('image/png');link.click();return;
    }
    if(button.hasAttribute('data-photo')){
      await run('Creating campaign artwork…',async()=>{
        const issue=structuredClone(selected);await addPhoto(issue);
        if(issue.id){
          const reply=await db.from('vfc_growth_campaigns').update({content:issue.content}).eq('id',issue.id).select('id').single();
          if(reply.error||!reply.data)throw Error('Could not save the artwork.');
        }
        selected.content=issue.content;drawCampaign();setStatus('Photo added to graphic and newsletter.');
      });return;
    }
    if(button.dataset.channel){channel=button.dataset.channel;drawCampaign();setStatus();return;}
    if(button.hasAttribute('data-copy')){
      const area=q('.vg-post');
      try{await navigator.clipboard.writeText(area.value);setStatus('Post copied.');}
      catch{area.focus();area.select();setStatus('Text selected. Choose Copy on your device.');}
    }
    if(button.hasAttribute('data-newsletter')){
      if(!window.VFCMarketing){setStatus('Refresh the page to load Marketing.',true);return;}
      await run('Opening Marketing…',async()=>{
        close();openMarketing(selected.content.newsletter);setStatus();
      });
    }
  };
  return {
    async open(){
      if(!current()||dialog.open)return;
      dialog.showModal();
      if(!working){switchPage(page);await run('Loading your workspace…',refresh);}
    },
    destroy(){voice.stop();close();dialog.remove();library=[];campaigns=[];searches=[];visible=[];selected=lastSearch=null;unsaved.clear();postEdits.clear();}
  };
}
