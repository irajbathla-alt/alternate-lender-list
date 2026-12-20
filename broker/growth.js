// Loaded only after vfc_growth_access returns true. Database access and AI
// requests independently recheck the signed-in user on the server.
const styles = document.createElement('link');
styles.rel = 'stylesheet';
styles.href = new URL('./growth.css?v=1',import.meta.url).href;
document.head.append(styles);

const provinces = ['BC','AB','SK','MB','ON','QC','NB','NS','PE','NL','YT','NT','NU'];
const industries = ['Restaurants','Construction','Trucking','Cafés & bakeries','Retail','Automotive repair','Manufacturing','Dental clinics','Beauty salons','Cleaning services','Landscaping','Physiotherapy clinics'];
const signals = {opening:'New openings',expansion:'Expansions',operating:'All operating businesses'};
const stages = {saved:'Saved',reviewed:'Reviewed',contacted:'Contacted',interested:'Interested',archived:'Archived'};
const channels = {linkedin:'LinkedIn',instagram:'Instagram',newsletter:'Newsletter'};
const products = ['Business financing','Equipment financing','Business line of credit','Term loan','Flex Funds Advance'];
const esc = input => String(input ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options = (rows,selected) => Object.entries(rows).map(([key,label])=>
  '<option value="'+esc(key)+'"'+(selected===key?' selected':'')+'>'+esc(label)+'</option>').join('');
const choices = items => options(Object.fromEntries(items.map(item=>[item,item])));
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

const searchIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7.5 10.5h6m-3-3v6"/></svg>';
const empty = (heading,detail) => '<div class="vg-empty"><span>'+searchIcon+'</span><strong>'+esc(heading)+'</strong><p>'+esc(detail)+'</p></div>';

export function createGrowthPanel({db,current,permitted,openMarketing,revoked}) {
  const dialog = document.createElement('dialog');
  dialog.id='vfc-growth';
  dialog.setAttribute('aria-labelledby','vg-heading');
  dialog.innerHTML = `
    <header><div><small>Vancouver Finance Company Inc.</small>
      <h2 id="vg-heading">Leads &amp; marketing</h2></div>
      <button type="button" class="vg-close" aria-label="Close leads" autofocus>×</button>
    </header>
    <nav aria-label="Leads and marketing">
      <button data-tab="find" aria-pressed="true">Find leads</button>
      <button data-tab="saved" aria-pressed="false">Saved <span id="vg-count"></span></button>
      <button data-tab="campaign" aria-pressed="false">Marketing</button>
    </nav>
    <div class="vg-body">
      <form id="vg-market" autocomplete="off">
        <div class="vg-fields">
          <label class="vg-industry">Industry<input required minlength="2" maxlength="72" name="industry" list="vg-industries" placeholder="Type or select" value="Restaurants"></label>
          <datalist id="vg-industries">${choices(industries)}</datalist>
          <label>City<input name="city" required minlength="2" maxlength="72" value="Vancouver" placeholder="City"></label>
          <label>Province<select name="province">${choices(provinces)}</select></label>
          <label id="vg-signal">Search for<select name="signal">${options(signals)}</select></label>
          <label id="vg-product" hidden>Product<select name="product">${choices(products)}</select></label>
          <button type="submit" class="vg-primary">Find leads</button>
        </div>
        <p id="vg-hint"></p>
      </form>
      <div role="status" aria-live="polite" class="vg-status"></div>
      <section data-pane="find"><div id="vg-results"></div></section>
      <section data-pane="saved" hidden>
        <div class="vg-filter"><label>Search saved leads<input type="search" placeholder="Business, city or industry" maxlength="150"></label>
        <label>Stage<select><option value="all">All active leads</option>${options(stages)}</select></label>
        <button type="button" class="vg-refresh">Refresh</button></div>
        <div id="vg-saved"></div>
      </section>
      <section data-pane="campaign" hidden>
        <label class="vg-history" hidden>Recent drafts<select aria-label="Recent campaigns"></select></label>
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
  const unsaved = new Map(), postEdits = new Map();
  const setStatus=(message='',bad=false)=>{status.textContent=message;status.classList.toggle('vg-error',bad);};
  const market=()=>({city:fields.city.value.trim(),province:fields.province.value,industry:fields.industry.value.trim()});
  function setMarket(row) {
    for (const name of ['city','province','industry']) fields[name].value=row[name];
    if (products.includes(row.product)) fields.product.value=row.product;
  }
  function explain(){
    q('#vg-hint').textContent=page==='campaign'
      ? 'Create LinkedIn, Instagram and newsletter drafts for this market. No contact details are used.'
      : (fields.signal.value==='operating'?'Search public business pages.':'Search for recent openings or expansions within six months.')+' Review the linked evidence before outreach.';
  }
  function switchPage(name) {
    page=name;
    dialog.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===name)));
    dialog.querySelectorAll('[data-pane]').forEach(el=>el.hidden=el.dataset.pane!==name);
    form.hidden=name==='saved';
    q('#vg-signal').hidden=name!=='find';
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
    dialog.querySelectorAll('button:not(.vg-close),input,select,textarea').forEach(el=>el.disabled=value);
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
  function switchButton(){submit.textContent=page==='campaign'?'Create drafts':'Find leads';}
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
    const items=[];
    for(let start=0;;start+=250){
      const {data,error}=await db.from('vfc_growth_prospects').select('*').order('created_at',{ascending:false}).order('id').range(start,start+249);
      if(error||!Array.isArray(data))throw Error('Could not refresh saved leads. Try again.');
      items.push(...data);
      if(data.length<250)break;
    }
    const recent=await db.from('vfc_growth_campaigns').select('*').order('created_at',{ascending:false}).limit(25);
    if(!current())return;
    library=items;drawCount();drawSaved();drawResults();
    if(recent.error)throw Error('Could not load your recent drafts.');
    campaigns=recent.data||[];
    selected=(selected&&!selected.id?selected:campaigns.find(c=>c.id===selected?.id))||campaigns[0]||null;
    if(!lastSearch&&selected&&page==='campaign')setMarket(selected);
    drawCampaign();setStatus();
  }
  function drawCount() {
    const count=library.filter(l=>l.stage!=='archived').length;
    q('#vg-count').textContent=count?String(count):'';
  }
  function leadCard(row,controls) {
    const label={opening:'Opening',expansion:'Expansion',operating:'Operating'}[row.signal];
    return `<article class="vg-lead">
      <div class="vg-lead-head"><span>${esc(label)}${row.event_date?' · '+esc(eventTime(row.event_date)):''}</span><small>${esc(row.city)}, ${esc(row.province)}</small></div>
      <h3>${esc(row.business)}</h3><p class="vg-industry-label">${esc(row.industry)}</p>
      <p class="vg-evidence">${esc(row.evidence)}</p>
      <div class="vg-links">Source ${sourceLink(row.source)}${row.website&&row.website!==row.source?sourceLink(row.website,'Website'):''}</div>
      ${controls}
    </article>`;
  }
  function drawResults() {
    if(!lastSearch){
      results.innerHTML=empty('Find businesses in your market','Choose an industry and city to research up to eight businesses. Each result includes a public source.');
      return;
    }
    const {rows,target,signal}=lastSearch;
    const known=new Map(library.map(row=>[key(row),row]));
    results.innerHTML=`<div class="vg-summary"><div><strong>${esc(title(target))}</strong><p>${esc(signals[signal])} · ${rows.length} ${rows.length===1?'result':'results'}</p></div>
      <button data-use-market>Draft campaign</button></div>`+
      (rows.length?'<div class="vg-grid">'+rows.map((row,index)=>{
        const existing=known.get(key(row));
        return leadCard(row,`<div class="vg-actions">${existing?
          '<button data-jump="'+index+'">'+esc(stages[existing.stage])+' · View</button>':
          '<button data-save="'+index+'" class="vg-primary">Save lead</button>'}</div>`);
      }).join('')+'</div>':empty('No matching sources found','Try another industry, a nearby city or all operating businesses.'));
  }
  async function saveLead(row) {
    const {business,city,province,industry,signal,event_date,evidence,source,website}=row;
    const {data,error}=await db.from('vfc_growth_prospects').insert({business,city,province,industry,signal,event_date,evidence,source,website}).select('*').single();
    if(error?.code==='23505'){
      await refresh();setStatus('This business is already saved.');return;
    }
    if(error||!data)throw Error('Could not save this business. Try again.');
    library.unshift(data);drawCount();drawResults();setStatus('Saved '+data.business+'.');
  }
  function drawSaved(){
    const query=filter.value.trim().toLowerCase();
    const rows=library.filter(r=>(stage.value==='all'?r.stage!=='archived':r.stage===stage.value)&&
      (r.business+' '+title(r)).toLowerCase().includes(query));
    saved.innerHTML=rows.length?'<div class="vg-grid">'+rows.map(row=>{
      const note=unsaved.get(row.id)||row;
      return leadCard(row,`<form class="vg-tracker" data-id="${esc(row.id)}">
        <label>Stage<select name="stage">${options(stages,note.stage)}</select></label>
        <label>Private note<textarea name="note" maxlength="500" rows="2" placeholder="Add a next step">${esc(note.note)}</textarea></label>
        <div class="vg-actions"><button type="submit" class="vg-primary">Update</button>
        <button type="button" data-market="${esc(row.id)}">Draft campaign</button></div></form>`);
    }).join('')+'</div>':empty(library.length?'No matching leads':'Your saved leads will appear here',library.length?'Change the search or stage.':'Save a business from Find leads to track it here.');
  }
  async function updateLead(id,values) {
    const row=library.find(r=>r.id===id);
    if(!row||!values)return;
    const {data,error}=await db.from('vfc_growth_prospects')
      .update({stage:values.stage,note:values.note.trim(),revision:values.revision+1})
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
      copy.innerHTML=empty('Create a local campaign','Choose a market and product. You can edit the posts or open the email in Marketing for review.');return;
    }
    const content=selected.content, n=content.newsletter;
    const post=postEdits.get(selected.id+':'+channel) ?? content[channel];
    const social=channel!=='newsletter';
    copy.innerHTML=`<div class="vg-campaign">
      <div class="vg-summary"><div><strong>${esc(title(selected))}</strong><p>${esc(selected.product)} · Draft</p></div></div>
      <div class="vg-channels">${Object.entries(channels).map(([key,label])=>'<button data-channel="'+key+'" aria-pressed="'+(key===channel)+'">'+label+'</button>').join('')}</div>
      ${social?`<textarea rows="10" class="vg-post" aria-label="${channels[channel]} draft">${esc(post)}</textarea>
      <div class="vg-actions"><button class="vg-primary" data-copy>Copy post</button><p>Your edits stay here until you close this page.</p></div>`:
      `<div class="vg-email"><small>Subject</small><strong>${esc(n.subject)}</strong><p>${esc(n.preheader)}</p>
        <h3>${esc(n.title)}</h3><p>${esc(n.intro)}</p><strong>${esc(n.firstTitle)}</strong><p>${esc(n.firstBody)}</p>
        <strong>${esc(n.secondTitle)}</strong><p>${esc(n.secondBody)}</p></div>
        <div class="vg-actions"><button data-newsletter class="vg-primary">Open in Marketing</button><p>Review and save a new draft. No recipients are selected.</p></div>`}
      </div>`;
  }
  function useMarket(row) {
    setMarket(row);switchPage('campaign');selected=null;drawCampaign();
    setStatus('Choose a product to draft for '+title(row)+'.');
    fields.product.focus({preventScroll:true});
  }
  async function createCampaign(target,product) {
    const {campaign}=await invoke({action:'campaign',...target,product});
    if(!campaign?.content?.newsletter?.subject)throw Error('Could not prepare this campaign.');
    selected=campaign;channel='linkedin';
    const {data,error}=await db.from('vfc_growth_campaigns').insert(campaign).select('*').single();
    if(data&&!error){campaigns=[data,...campaigns].slice(0,25);selected=data;}
    drawCampaign();
    setStatus(error||!data?'Drafts created, but history could not be saved. Copy them before leaving.':'Drafts saved. Nothing has been sent or posted.',!!error||!data);
    reveal(status);
  }
  function reveal(target) {
    if (dialog.open && window.matchMedia('(max-width: 680px)').matches) {
      target.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function close(){if(dialog.open)dialog.close();}
  q('.vg-close').onclick=close;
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
    submit.textContent='Searching…';
    void run('Checking public sources. This can take a minute.',async()=>{
      const {leads}=await invoke({action:'research',...target,signal});
      if(!Array.isArray(leads))throw Error('No search response. Please try again.');
      lastSearch={target,signal,rows:leads};drawResults();setStatus();reveal(results);
    });
  };
  results.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||!lastSearch)return;
    if(button.hasAttribute('data-use-market')){useMarket(lastSearch.target);return;}
    if(button.dataset.save!==undefined)void run('Saving lead…',()=>saveLead(lastSearch.rows[+button.dataset.save]));
    if(button.dataset.jump!==undefined){
      const found=library.find(row=>key(row)===key(lastSearch.rows[+button.dataset.jump]));
      if(found){filter.value=found.business;stage.value=found.stage;switchPage('saved');}
    }
  };
  q('.vg-refresh').onclick=()=>void run('Refreshing…',refresh);
  filter.oninput=drawSaved;stage.onchange=drawSaved;
  saved.oninput=event=>{
    const edit=event.target.form,id=edit.dataset.id;
    unsaved.set(id,{note:edit.elements.note.value,stage:edit.elements.stage.value,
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
    destroy(){close();dialog.remove();library=[];campaigns=[];selected=lastSearch=null;unsaved.clear();postEdits.clear();}
  };
}
