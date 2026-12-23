(()=>{'use strict';
const URL='https://wyejyzxecvvspdruryzh.supabase.co';
const KEY='sb_publishable_JAC4bzslO4RRdlgmGdD_Gg_ywwkuXGC';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
const fmtDate=d=>d?new Date(d).toLocaleDateString('en-CA'):'—';
const errText=e=>e?.message||'Please try again.';
const googleStorageKey='vfc-broker-oauth-v1';
const googleVerifierKey=googleStorageKey+'-code-verifier';
const googleSendIntentKey=googleStorageKey+'-gmail-consent';
const googleStorage={
 getItem:key=>key===googleVerifierKey?(localStorage.getItem(key)??sessionStorage.getItem(key)):null,
 setItem:(key,value)=>{if(key===googleVerifierKey)localStorage.setItem(key,value);},
 removeItem:key=>{
  if(key!==googleVerifierKey)return;
  localStorage.removeItem(key);
  sessionStorage.removeItem(key);
 },
};
const entryUrl=new window.URL(location.href);
const googleCallback=entryUrl.searchParams.has('code')&&Boolean(googleStorage.getItem(googleVerifierKey));
const db=window.supabase.createClient(URL,KEY,{auth:{storageKey:'vfc-broker-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:!googleCallback}});
let user=null,profile=null,apps=[],selected=null,detailData=null,working=false,listSort='newest',statusFilter='all',productFilter='all';
function notice(text,bad=false,auth=false){const el=$(auth?'loginNotice':'notice');if(!el)return;el.textContent=text;el.className=bad?'portal-alert error':'portal-alert';el.hidden=!text;}
function authorized(){return Boolean(!recoveryOwner&&user&&profile?.role==='broker'&&profile?.active&&!profile?.archived_at)}
$('openMcaCalculator')?.addEventListener('click',event=>{
 const button=event.currentTarget;
 delete button.dataset.brokerName;
 delete button.dataset.brokerEmail;
 delete button.dataset.brokerPhone;
 delete button.dataset.brokerId;
 if(!authorized())return;
 button.dataset.brokerId=user.id;
 button.dataset.brokerName=String(profile.full_name||user.user_metadata?.full_name||user.email||'').trim();
 button.dataset.brokerEmail=String(user.email||'').trim();
 button.dataset.brokerPhone=String(user.phone||user.user_metadata?.phone||'').trim();
},true);
$('openBrokerMarketing')?.addEventListener('click',()=>openBrokerMarketing());
function openBrokerMarketing(initialCopy=null){
 if(!authorized())return;
 if(!window.VFCMarketing){notice('Marketing is unavailable. Refresh the portal and try again.',true);return;}
 const name=String(profile.full_name||user.user_metadata?.full_name||user.user_metadata?.name||user.email||'').trim();
 const email=String(user.email||'').trim();
 if(!name||!email){notice('Your broker profile needs a name and email to open Marketing.',true);return;}
 const approvalFiles=apps.filter(a=>!a.qa_test&&a.submitted_at&&['approved','conditional_approval'].includes(a.status));
 const phone=String(user.phone||user.user_metadata?.business_phone||user.user_metadata?.phone||'').trim();
 window.VFCMarketing.open({id:user.id,broker:{name,email,phone},initialCopy,
 approvalDeals:approvalFiles.map(a=>({id:a.id,label:[a.application_number,a.business_name].filter(Boolean).join(' · ')})),
 loadApprovals:async id=>{
  const file=approvalFiles.find(a=>a.id===id);
  if(!file)return [];
  const {data,error}=await db.rpc('vfc_deal_decision_history',{p_application:id});
  if(error)throw error;
  const decision=data?.[0];
  return decision?.status===file.status?[{label:'Published client decision',status:decision.status,amount:decision.amount}]:[];
 },delivery:async body=>{
  const {data,error}=await db.functions.invoke('vfc-marketing-send',{body});
  if(error){
   const detail=await error.context?.json?.().catch(()=>null);
   throw Error(detail?.error||'Newsletter delivery is currently unavailable.');
  }
  return data;
 },ai:async body=>{
  const {data,error}=await db.functions.invoke('vfc-marketing-ai',{body});
  if(error){
   const detail=await error.context?.json?.().catch(()=>null);
   throw Error(detail?.error||'AI drafting is currently unavailable.');
  }
  return data;
 }});
}
let growthEntry=null,growthPanel=null,growthEpoch=0;
function removeGrowth(){
 growthEpoch++;
 growthEntry?.remove();growthEntry=null;
 growthPanel?.destroy();growthPanel=null;
}
async function registerGrowth(){
 removeGrowth();
 const owner=user?.id,epoch=growthEpoch;
 const current=()=>authorized()&&user.id===owner&&epoch===growthEpoch;
 async function permitted(){
  if(!current())return false;
  const {data,error}=await db.rpc('vfc_growth_access');
  if(error)throw Error('Could not check private access. Please retry.');
  return data===true&&current();
 }
 // A denied or unavailable optional capability never blocks the broker workspace.
 if(!await permitted())return;
 const button=document.createElement('button');
 button.type='button';button.id='openBrokerLeads';button.setAttribute('aria-haspopup','dialog');
 button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6M7 10h6m-3-3v6"/></svg><span>Leads</span>';
 button.onclick=async()=>{
  if(!current()||button.disabled)return;
  button.disabled=true;
  try{
   if(!await permitted()){if(current())removeGrowth();return;}
   if(!growthPanel){
    const {createGrowthPanel}=await import('./growth.js?v=20261222.newest');
    if(!current())return;
    growthPanel=createGrowthPanel({db,current,permitted,openMarketing:openBrokerMarketing,revoked:removeGrowth,
      startDeal:row=>{
        if(!current()||working||restoringWorkspace||isEditingInfo())throw Error('Finish your current work before starting a new deal.');
        const form=$('application');
        if(Array.from(form.elements).some(el=>el.matches('input,textarea,select')&&
          (el.type==='checkbox'||el.type==='radio'?el.checked!==el.defaultChecked:
           el.tagName==='SELECT'?el.selectedIndex>0:el.value!==el.defaultValue))){
          throw Error('The New Deal form has unsaved information. Finish it first.');
        }
        const canonical=name=>String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'');
        if(apps.some(a=>canonical(a.business_name)===canonical(row.business))&&!confirm('A deal already has this name. Open a new form anyway?'))return false;
        navigateWorkspace('new');
        form.elements.namedItem('business').value=row.business;
        form.elements.namedItem('nature').value=row.industry;
        notice('Confirm the registered legal name with the client. Nothing has been submitted.');
      }});
   }
   await growthPanel.open();
  }catch{if(current())notice('Could not open Leads. Refresh the portal and try again.',true);}
  finally{button.disabled=false;}
 };
 growthEntry=button;
 $('openBrokerMarketing').before(button);
}
const settingsDialog=$('brokerSettings');
const gmailButton=$('brokerGmailAction');
const gmailStatus=$('brokerGmailStatus');
let connectedGmail=null,googleLoginGrant=null,gmailSetupRevision=0;
async function gmail(action,params={}){
 const {data,error}=await db.functions.invoke('vfc-gmail',{body:{action,...params}});
 if(error)throw error;
 if(data?.error)throw Error(data.error);
 return data;
}
async function startGmailConnection(){
 const {url}=await gmail('connect');
 const destination=new window.URL(url);
 if(destination.origin!==URL||destination.pathname!=='/functions/v1/vfc-gmail/authorize')throw Error('Invalid Gmail connection address.');
 location.assign(destination.href);
}
function showSigningGmailStatus(status, message, connectLabel){
 if(!status?.isConnected)return;
 status.textContent=message;
 const button=$('signingGmailConnect');
 if(button){
  button.hidden=!connectLabel;
  button.textContent=connectLabel||'Connect Gmail';
 }
}
async function refreshSigningGmailStatus(){
 const status=$('signingGmailStatus');
 if(!status)return;
 try{
  const {email}=await gmail('status');
  showSigningGmailStatus(status,email?'Gmail connected as '+email:'Gmail is not connected.',email?null:'Connect Gmail');
 }catch{
  showSigningGmailStatus(status,'Gmail status is unavailable. Email drafts are available.');
 }
}
function gmailPromptKey(id){return 'vfc-gmail-setup-dismissed:'+id;}
function gmailPromptDismissed(id){try{return sessionStorage.getItem(gmailPromptKey(id))==='1';}catch{return false;}}
function dismissGmailPrompt(){
 if(user)try{sessionStorage.setItem(gmailPromptKey(user.id),'1');}catch{}
 $('brokerGmailSetupPending').hidden=true;$('brokerGmailSetupActive').hidden=true;
}
async function setupGmailAfterLogin(pending=false){
 const uid=user?.id, revision=++gmailSetupRevision;
 const grant=googleLoginGrant?.uid===uid?googleLoginGrant:null;
 if(grant)googleLoginGrant=null;
 const root=$(pending?'brokerGmailSetupPending':'brokerGmailSetupActive');
 const other=$(pending?'brokerGmailSetupActive':'brokerGmailSetupPending');
 other.hidden=true;root.hidden=true;
 if(!uid||recoveryOwner)return;
 const live=()=>user?.id===uid&&revision===gmailSetupRevision&&!recoveryOwner&&(pending?!authorized():authorized());
 try{
  let {email}=await gmail('status');
  if(!live())return;
  if(!email&&grant?.refresh){
   const result=await gmail('connect_from_google_login',{provider_refresh_token:grant.refresh}).catch(()=>null);
   if(!live())return;
   email=result?.email||null;
   grant.refresh=null;
  }
  if(email){
   if(authorized()&&settingsDialog.open)showGmailStatus(email);
   if(grant&&authorized())notice('Gmail connected. Invitations and newsletters will use your own Google account.');
   if(pending)notice('Gmail connected. Your broker request is pending admin approval.',false,true);
   return;
  }
  if(!gmailPromptDismissed(uid))root.hidden=false;
 }catch{
  if(live()&&!gmailPromptDismissed(uid))root.hidden=false;
 }finally{if(grant)grant.refresh=null;}
}
for(const id of ['brokerGmailConnectPending','brokerGmailConnectActive']){
 $(id).onclick=e=>busyRun(e.currentTarget,()=>startGmailConnection());
}
for(const id of ['brokerGmailLaterPending','brokerGmailLaterActive'])$(id).onclick=dismissGmailPrompt;
function showGmailStatus(email){
 connectedGmail=email;
 gmailStatus.textContent=email?'Connected as '+email:'Connect Gmail to send signing invitations and newsletters from your Google account.';
 gmailButton.textContent=email?'Disconnect Gmail':'Connect Gmail';
 gmailButton.setAttribute('aria-checked',String(Boolean(email)));
 gmailButton.hidden=false;
}
$('openBrokerSettings').onclick=async()=>{
 if(!authorized()||settingsDialog.open)return;
 gmailButton.hidden=true;
 gmailStatus.textContent='Checking Gmail connection…';
 settingsDialog.showModal();
 try{const {email}=await gmail('status');showGmailStatus(email);}
 catch(error){gmailStatus.textContent='Could not check Gmail. Close Settings and try again.';}
};
gmailButton.onclick=()=>busyRun(null,async()=>{
 if(!authorized())return;
 gmailButton.disabled=true;
 try{
  if(connectedGmail){
   if(!confirm('Disconnect '+connectedGmail+' for signing invitations and newsletters?'))return;
   await gmail('disconnect');
   showGmailStatus(null);
   dismissGmailPrompt();
   await refreshSigningGmailStatus();
   return;
  }
  if(isEditingInfo()){gmailStatus.textContent='Save or cancel your application changes before connecting Gmail.';return;}
  await startGmailConnection();
 }catch(error){gmailStatus.textContent=errText(error);}
 finally{gmailButton.disabled=false;}
});
let recoveryOwner=null,brokerSigningOut=false;
function clearBrokerSession(){
 googleLoginGrant=null;gmailSetupRevision++;
 removeGrowth();
 if(user)clearWorkspace(user.id);
 fileRequest++;user=null;profile=null;recoveryOwner=null;
 document.documentElement.style.display='none';document.body.inert=true;
 location.replace(location.pathname);
}
db.auth.onAuthStateChange?.((event,session)=>{
 const id=session?.user?.id,active=recoveryOwner||user?.id;
 if(active&&!brokerSigningOut&&(event==='SIGNED_OUT'||(event==='SIGNED_IN'&&id&&id!==active))){
  clearBrokerSession();return;
 }
 if(event!=='PASSWORD_RECOVERY'||!id)return;
 // The auth client has accepted the recovery link. Keep the workspace closed until it is resolved.
 recoveryOwner=id;user=null;profile=null;
 $('loginPanel').dataset.mode='recovery';
 $('brokerRecovery').hidden=false;
 gate();notice('',false,true);
});
function gate(){if(!authorized()){removeGrowth();clearLenderDirectory();}if(!authorized()&&settingsDialog.open)settingsDialog.close(); $('loginPanel').hidden=authorized();$('appView').hidden=!authorized();$('logout').hidden=!authorized();$('brokerBell').hidden=!authorized();if(!authorized())$('brokerBellPanel').hidden=true; }
async function loadIdentity(){
 const {data,error}=await db.auth.getUser();
 if(recoveryOwner)return;
 user=error?null:data.user;profile=null;
 if(user){const r=await db.from('profiles').select('id,role,active,full_name,archived_at').eq('id',user.id).maybeSingle();if(r.error)throw r.error;if(recoveryOwner)return;profile=r.data;}
 gate();
 if(user&&!authorized())notice('Your Supabase account is not an active Broker account. Please contact VFC Admin.',true,true);
 if(authorized()){
  void registerGrowth().catch(()=>{});
  $('welcome').textContent='Welcome, '+(profile.full_name||user.email?.split('@')[0]||'Broker')+'.';$('accountEmail').textContent=user.email||'';
  const saved=readWorkspace();restoringWorkspace=true;
  try{
   showWorkspace(saved?.view==='file'?'deals':saved?.view||'dashboard',false);
   await refresh(false);
   if(saved?.view==='file'){
    if(apps.some(a=>a.id===saved.deal)){
     selected=saved.deal;activeFileTab=saved.tab==='decision'?'activity':saved.tab;
     try{await openFile(saved.deal,false);}catch(e){selected=null;fileRequest++;$('detail').innerHTML='';showWorkspace('deals',false);notice('Unable to reopen the previous file: '+errText(e),true);}
    }else{notice('The previously opened file is no longer available.',true);}
   }else if(saved?.view==='sample'){renderSampleDecision();}
  }finally{restoringWorkspace=false;}
  const y=saved?.view===workspaceView?saved.scroll:0;rememberWorkspace(y);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{window.scrollTo({top:y,behavior:'auto'});}));
 }
}
let brokerRevision=0,chatRevision=0;
let chatCounts=new Map(),chatPolling=false,dashboardUpdates=[],notificationBusy=false,unreadOnly=false,metricFilter='all';
const metricGroups={all:null,review:['under_review'],approved:['approved','conditional_approval'],action:['additional_documents_required','pending_client_info'],funded:['funded']};
function needsAction(a){return metricGroups.action.includes(a.status)||Number(chatCounts.get(a.id)?.unread||0)>0||dashboardUpdates.some(n=>n.application_id===a.id&&!n.read_at&&n.event_type==='message_received');}
function metricMatch(a,key){return key==='action'?needsAction(a):!metricGroups[key]||metricGroups[key].includes(a.status);}
const financingUpdateTypes=new Set(['decision_published','status_changed','status_updated','application_status_updated','application_status_changed','lender_update','lender_status_updated','lender_response_received']);
function isFinancingUpdate(n){return financingUpdateTypes.has(n.event_type);}
function notificationBucket(n,a){
 if(!a)return 'general';
 if(metricMatch(a,'approved')&&isFinancingUpdate(n))return 'approved';
 if(needsAction(a))return 'action';
 return 'general';
}
function notificationRow(n,a){
 const deal=a?'VFC-'+String(a.application_number).padStart(4,'0')+' · '+a.business_name:'General update';
 return '<article class="dashboard-notification-row '+(!n.read_at?'is-unread':'')+(isFinancingUpdate(n)?' financing-update':'')+'"><span class="notification-dot" aria-label="'+(n.read_at?'Read':'Unread')+'"></span><div class="notification-copy">'+(isFinancingUpdate(n)?'<span class="financing-update-label">Financing update · via Admin</span>':'')+'<b>'+esc(n.title)+'</b><p>'+esc(n.body)+'</p><small>'+esc(deal)+' · '+esc(new Date(n.created_at).toLocaleString('en-CA'))+'</small></div>'+(a?'<button type="button" class="btn secondary notification-open" data-notification="'+esc(n.id)+'">Open File</button>':(!n.read_at?'<button type="button" class="btn secondary notification-open" data-notification="'+esc(n.id)+'">Mark Read</button>':''))+'</article>';
}
function renderDashboardNotifications(){
 const root=$('dashboardNotifications');if(!root)return;const own=new Map(apps.map(a=>[a.id,a]));const rows=dashboardUpdates.filter(n=>!n.application_id||own.has(n.application_id)),unread=rows.filter(n=>!n.read_at).length;
 const general=rows,visibleRows=unreadOnly?general.filter(n=>!n.read_at):general;
 const count=$('notificationCount');count.textContent=String(unread);count.hidden=!unread;
 const bellRows=[...rows.filter(n=>!n.read_at),...rows.filter(n=>n.read_at)];$('brokerBellCount').textContent=unread||'';const bellContent=bellRows.slice(0,10).map(n=>{const a=own.get(n.application_id);return '<button type="button" data-bell-id="'+esc(n.id)+'"><b>'+esc(a?'VFC-'+String(a.application_number).padStart(4,'0')+' · '+(a.clients?.full_name||a.business_name):'Deal message')+'</b><small>'+esc(a?.business_name||'')+' · '+(n.event_type==='message_received'?(n.read_at?'Message':'New message'):n.title+(n.read_at?'':' · New'))+'</small></button>'}).join('')||'<p>No updates</p>';
 const panel=$('brokerBellPanel');if(panel.dataset.content!==bellContent){panel.innerHTML=bellContent;panel.dataset.content=bellContent;}
 const rail=$('railUnread');if(rail){rail.textContent=String(unread);rail.hidden=!unread;}
 $('generalUpdates').hidden=!general.length;
 const html=visibleRows.map(n=>notificationRow(n,own.get(n.application_id))).join('');
 const content=html||'<p class="subtle">No unread updates.</p>';if(root.dataset.content!==content){root.innerHTML=content;root.dataset.content=content;}
}
async function refreshDashboardNotifications(poll=false){
 if(!authorized()||notificationBusy)return;notificationBusy=true;const uid=user.id;
 try{const r=await db.from('notifications').select('id,application_id,event_type,title,body,read_at,created_at,applications!notifications_application_id_fkey!inner(id)').eq('recipient_id',uid).eq('applications.broker_id',uid).is('applications.archived_at',null).not('event_type','in','(test_fixture_created,application_submitted,broker_signup_requested,intelligence_candidate,intelligence_dismissed,intelligence_unmatched)').order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;if(!authorized()||user.id!==uid)return;if(poll&&$('dashboardNotifications').dataset.content&&JSON.stringify(dashboardUpdates)===JSON.stringify(r.data||[]))return;
 dashboardUpdates=r.data||[];renderDashboardNotifications();if(workspaceView==='deals'||workspaceView==='dashboard')render();}
 catch(e){if(!poll&&authorized()&&user.id===uid){$('generalUpdates').hidden=false;$('dashboardNotifications').textContent='Unable to load updates. Use the refresh icon to try again.';delete $('dashboardNotifications').dataset.content;}throw e;}finally{notificationBusy=false;}
}

function updateDealMessageIndicator(){
 const n=Number(chatCounts.get(selected)?.unread||0),count=$('dealUnread'),dot=$('dealMenuUnread'),menu=$('dealMenuToggle');
 if(count){count.textContent=n?String(n):'';count.hidden=!n;}if(dot)dot.hidden=!n;
 if(menu)menu.setAttribute('aria-label',n?'Open deal navigation · '+n+' unread messages':'Open deal navigation');
}
async function refreshChatCounts(poll=false){if(!authorized())return;const uid=user.id,revision=++chatRevision;const r=await db.rpc('vfc_deal_chat_list');if(r.error)throw r.error;if(!authorized()||user.id!==uid||revision!==chatRevision)return;
 if(poll&&JSON.stringify([...chatCounts.values()])===JSON.stringify(r.data||[]))return;
 chatCounts=new Map((r.data||[]).map(x=>[x.application_id,x]));if(workspaceView==='dashboard'||workspaceView==='deals')render();updateDealMessageIndicator();}
async function refreshDealChat(id){if(!authorized()||selected!==id||activeFileTab!=='activity'||document.hidden)return;const r=await db.rpc('vfc_deal_chat_messages',{p_application:id});if(r.error)throw r.error;if(!authorized()||selected!==id||activeFileTab!=='activity'||document.hidden||!$('dealChatList'))return;const rows=(r.data||[]).slice().reverse();const list=$('dealChatList'),nearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<70;const sig=rows.map(m=>m.id).join(',');if(list.dataset.signature!==sig){list.innerHTML=rows.map(m=>'<div class="broker-chat '+(m.actor_role==='broker'?'chat-own':'chat-other')+'"><b>'+esc(m.sender_id===user.id?'You · Broker':m.actor_role==='admin'?'VFC Admin':'Broker')+'</b><p>'+esc(m.body)+'</p><small>'+esc(new Date(m.created_at).toLocaleString('en-CA'))+'</small></div>').join('')||'<p class="subtle">No messages yet. Send a message to start the conversation.</p>';list.dataset.signature=sig;if(nearBottom)list.scrollTop=list.scrollHeight;}const ids=rows.filter(m=>m.sender_id!==user.id).map(m=>m.id);if(ids.length&&list.dataset.readSignature!==sig){const mark=await db.rpc('vfc_deal_chat_read',{p_application:id,p_messages:ids});if(mark.error)throw mark.error;list.dataset.readSignature=sig;}await refreshChatCounts();}
function groupDealDocs(){
 const list=$('docList'),grid=$('docFolderGrid'),content=$('docFolderView'),dialog=$('docFolderDialog');if(!list||!grid||!content||!dialog)return;
 const categories=[['bank_statements','Bank Statements'],['identification','Identification'],['business_registration','Business Registration'],['financial_statements','Financial Statements'],['tax_documents','Tax Documents'],['property_documents','Property Documents'],['application','Applications'],['signed_application','Signed Applications'],['other','Other Documents']];
 const rows=[...list.querySelectorAll('.file-document-row')],buckets=new Map(categories.map(([k,n])=>[k,{name:n,rows:[]}]));
 rows.forEach(row=>{const key=row.dataset.category||'other';if(!buckets.has(key))buckets.set(key,{name:label(key),rows:[]});buckets.get(key).rows.push(row);});
 const folderIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h7l2 2h9v12H3z"/></svg>';
 let active=null;
 function resetFolder(){active=null;grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded','false'));content.replaceChildren();}
 function showFolder(key){
  if(working||dialog.open||!buckets.has(key))return;active=key;const group=buckets.get(key);
  grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.folder===key)));
  $('docFolderTitle').textContent=group.name;$('docFolderCount').textContent=group.rows.length+' '+(group.rows.length===1?'file':'files');content.replaceChildren();
  if(!group.rows.length){const p=document.createElement('p');p.className='file-empty';p.textContent='No documents in this folder.';content.append(p);}
  else group.rows.forEach(row=>{const copy=row.cloneNode(true);copy.classList.add('folder-preview-row');copy.querySelectorAll('.doc-pick').forEach(x=>x.remove());const originals=[...row.querySelectorAll('.doc-row-actions button')];copy.querySelectorAll('.doc-row-actions button').forEach((button,i)=>{button.onclick=()=>{if(!working&&!originals[i].disabled)originals[i].click();};});content.append(copy);});
  if(key==='signed_application'){
   const upload=document.createElement('button');
   upload.type='button';upload.className='btn secondary';upload.textContent='Upload signed application';
   upload.onclick=()=>{
    const form=$('uploadForm');
    if(!form||working)return;
    dialog.close();
    $('uploadDisclosure').open=true;
    form.elements.namedItem('category').value='signed_application';
    form.elements.namedItem('file').focus();
   };
   content.prepend(upload);
  }
  dialog.showModal();
 }
 $('closeDocFolder').onclick=()=>dialog.close();
 dialog.addEventListener('close',resetFolder);
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
 grid.replaceChildren();for(const [key,b] of buckets){const button=document.createElement('button');button.type='button';button.className='doc-folder-card';button.dataset.folder=key;button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','docFolderDialog');button.innerHTML='<span class="doc-folder-card-top">'+folderIcon+'<b>'+b.rows.length+'</b></span><span class="doc-folder-card-name">'+esc(b.name)+'</span>';button.onclick=()=>showFolder(key);grid.append(button);}
}
async function fetchBrokerApps(owner){
 const r=await db.from('applications').select('id,application_number,business_name,financing_product,requested_amount,status,submitted_at,created_at,qa_test,deal_summary,clients(id,full_name,email,phone)').eq('broker_id',owner).is('archived_at',null).order('created_at',{ascending:false}).limit(250);
 if(r.error)throw r.error;
 return r.data||[];
}
async function refresh(scroll=true){
 if(!authorized())return;
 const owner=user.id,revision=++brokerRevision,rows=await fetchBrokerApps(owner);
 if(!authorized()||user.id!==owner||revision!==brokerRevision)return;
 apps=rows;
 await Promise.allSettled([refreshChatCounts(),refreshDashboardNotifications()]);
 if(!authorized()||user.id!==owner||revision!==brokerRevision)return;
 render();
 if(selected){const exists=apps.find(a=>a.id===selected);if(exists)await openFile(selected,scroll);else{$('detail').innerHTML='';selected=null;showWorkspace('deals',false);}}
}
function signingStatus(x){if(!x)return 'Not sent';if(x.status==='signed')return 'Signed';if(x.status==='pending'&&new Date(x.expires_at).getTime()<Date.now())return 'Link expired';if(x.status==='pending')return 'Awaiting signature';return label(x.status);}
function signingProgress(x){
 const signed=x?.status==='signed',pending=x?.status==='pending'&&new Date(x.expires_at).getTime()>Date.now();
 const rows=[['Signing request',x?'Created':'Not sent'],['Client signature',signed?'Received':pending?'Awaiting signature':x?'Not received':'Not started'],['Signed PDF',signed?'Available in Signed Applications':'Pending'],['PDF email',signed?label(x.email_status||'unconfirmed'):'Pending']];
 return '<div class="signing-progress">'+rows.map(([k,v])=>'<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>';
}
function signingRows(rows){return rows.map(x=>'<div class="broker-mini broker-sign-row"><span><b>'+esc('V'+(x.application_version??'?')+' · '+signingStatus(x)+(x.current_version?' · Current':' · Previous'))+'</b><small>Created: '+new Date(x.created_at).toLocaleString('en-CA')+(x.signed_at?' · Signed: '+new Date(x.signed_at).toLocaleString('en-CA'):'')+(x.status==='signed'&&x.email_status?' · PDF email: '+esc(label(x.email_status)):'')+'</small></span>'+(x.status==='signed'?'<button type="button" class="btn secondary signed-copy" data-id="'+esc(x.id)+'">Download Signed PDF</button>':'')+'</div>').join('')||'<p class="subtle">No signing requests created.</p>';}
function label(s){return String(s||'draft').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());}
const dealBellIcon='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/><circle cx="19" cy="4" r="2.5" fill="currentColor" stroke="#fff" stroke-width="1"/></svg>';
function dealUnreadUpdate(id){return dashboardUpdates.find(n=>n.application_id===id&&!n.read_at);}
function renderDealRow(a){
 const hasUnread=Boolean(dealUnreadUpdate(a.id)||Number(chatCounts.get(a.id)?.unread||0)),docs=Number(chatCounts.get(a.id)?.document_count||0);
 const id=esc(a.id),file='VFC-'+String(a.application_number).padStart(4,'0'),name=esc(a.clients?.full_name||'Client'),business=esc(a.business_name);
 return '<article class="broker-list-row" role="listitem"><div class="broker-list-client"><div class="deal-list-meta"><span class="eyebrow">'+file+'</span>'+(docs?'<span class="deal-list-docs"> · '+docs+' '+(docs===1?'doc':'docs')+'</span>':'')+'</div><strong title="'+name+'">'+name+'</strong><small class="deal-business-name" title="'+business+'">'+business+'</small></div><div class="broker-list-financing"><strong>'+fmt(a.requested_amount)+'</strong><small>'+esc(a.financing_product||'')+'</small></div><div class="broker-list-status"><div class="deal-status-line"><span class="broker-status-chip decision-status" data-status="'+esc(a.status)+'">'+esc(label(a.status))+'</span>'+(hasUnread?'<button type="button" class="deal-notification-bell" data-deal-bell="'+id+'" title="Unread updates" aria-label="View unread updates for '+file+'">'+dealBellIcon+'</button>':'')+'</div><small class="deal-list-date">'+fmtDate(a.created_at)+'</small></div><div class="deal-list-actions"><button type="button" class="btn secondary open-deal" data-id="'+id+'" aria-label="Open file '+file+'">Open</button></div></article>';
}
let modalMetric=null;
const metricTitles={all:'My Applications',review:'Under Review',approved:'Approvals',action:'Action Required',funded:'Funded'};
function renderMetricPreview(){
 const dialog=$('metricDealDialog');if(!dialog?.open||!modalMetric)return;
 const rows=apps.filter(a=>metricMatch(a,modalMetric)).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 $('openSampleDecision').hidden=modalMetric!=='approved';
 $('metricDialogTitle').textContent=metricTitles[modalMetric];$('metricDialogCount').textContent=rows.length+' '+(rows.length===1?'deal':'deals');
 const list=$('metricDealList'),html=rows.map(renderDealRow).join('')||'<p class="subtle metric-empty">No deals in this category yet.</p>';
 if(list.dataset.content!==html){list.innerHTML=html;list.dataset.content=html;}
 const updates=$('metricUpdates'),own=new Map(rows.map(a=>[a.id,a]));
 const notices=['approved','action'].includes(modalMetric)?dashboardUpdates.filter(n=>own.has(n.application_id)&&notificationBucket(n,own.get(n.application_id))===modalMetric):[];
 updates.hidden=!notices.length;const body=notices.length?'<h3>Recent Updates</h3>'+notices.map(n=>notificationRow(n,own.get(n.application_id))).join(''):'';
 if(updates.dataset.content!==body){updates.innerHTML=body;updates.dataset.content=body;}
}
function openMetricPreview(key){
 if(working||workspaceView!=='dashboard'||!Object.hasOwn(metricTitles,key))return;
 const dialog=$('metricDealDialog');modalMetric=key;dialog.showModal();renderMetricPreview();
}
function closeMetricPreview(){
 const dialog=$('metricDealDialog');modalMetric=null;if(dialog?.open)dialog.close();
 metricFilter='all';
}
function render(){
 const mine=apps;
 const metrics=[['My Applications','all'],['Under Review','review'],['Approvals','approved'],['Action Required','action'],['Funded','funded']].map(([k,key])=>'<button type="button" class="metric card metric-link" data-metric="'+key+'" title="View '+esc(k)+'"><span>'+esc(k)+'</span><strong>'+mine.filter(a=>metricMatch(a,key)).length+'</strong></button>').join('');if($('metrics').dataset.content!==metrics){$('metrics').innerHTML=metrics;$('metrics').dataset.content=metrics;}renderDashboardNotifications();renderMetricPreview();
 const term=$('search').value.trim().toLowerCase();
 const rows=mine.filter(a=>{
   const haystack=[a.business_name,a.clients?.full_name,a.clients?.email,a.clients?.phone,a.financing_product,a.status,'VFC-'+String(a.application_number).padStart(4,'0')].join(' ').toLowerCase();
   return haystack.includes(term)&&metricMatch(a,metricFilter)&&(statusFilter==='all'||a.status===statusFilter)&&(productFilter==='all'||a.financing_product===productFilter);
 }).sort((a,b)=>listSort==='amount-desc'?Number(b.requested_amount)-Number(a.requested_amount):listSort==='amount-asc'?Number(a.requested_amount)-Number(b.requested_amount):listSort==='oldest'?new Date(a.created_at)-new Date(b.created_at):new Date(b.created_at)-new Date(a.created_at));
 $('resultsCount').textContent=rows.length+' of '+mine.length+' applications';
 const metricNames={review:'Under Review',approved:'Approvals',action:'Action Required',funded:'Funded'};const mc=$('metricFilterChip');mc.hidden=metricFilter==='all';mc.textContent=metricNames[metricFilter]||'';const activeFilters=Number(statusFilter!=='all')+Number(productFilter!=='all')+Number(listSort!=='newest')+Number(metricFilter!=='all');const filterCount=$('filterCount');if(filterCount){filterCount.textContent=String(activeFilters);filterCount.hidden=!activeFilters;$('dealsFilters').classList.toggle('has-filters',activeFilters>0);}
 const dealHtml=rows.map(renderDealRow).join('')||'<p class="subtle">No applications match your search.</p>';if($('cards').dataset.content!==dealHtml){$('cards').innerHTML=dealHtml;$('cards').dataset.content=dealHtml;}
}
async function busyRun(button,func){
 if(working)return;working=true;const text=button?.textContent;if(button){button.disabled=true;button.textContent='Working…';}
 try{await func();}catch(e){notice(errText(e),true,!authorized());}finally{working=false;if(button){button.disabled=false;button.textContent=button.dataset.pending==='true'?'Reissue Signing Link':text;}}
}
let fileRequest=0,activeFileTab='information',workspaceView='dashboard';

let lenderDirectoryRequest=0,lenderDirectoryData=[],lenderDirectoryFilter='all';
const lenderBrand={"afnbcc":["#2b4d77","#edf3fa","https://businesscreditandcapital.com/wp-content/uploads/2025/01/main_bcc_logo.png"],"icapital":["#146a4a","#edf8f1","./icapital.png"],"elect":["#0052b4","#edf5ff","https://electcapital.com/images/logo-dark.svg"],"journey":["#445bb9","#f1f3ff","https://assets.grenier.qc.ca/uploads/images/01-JourneyCapital-351177.jpg"],"km":["#087e80","#eaf9f6","https://www.kmcapital.ca/images/KM-Capital-Logo-Anniversary-Transparent.png"],"merchant":["#176e60","#eaf7f2","https://s3-eu-west-1.amazonaws.com/tpd/logos/5cedcbc17383ae000100fd13/0x0.png"],"nexus":["#2455b8","#eef4ff","https://imagedelivery.net/xaKlCos5cTg_1RWzIu_h-A/804c4cb7-30b9-4783-a56e-94228cc42e00/public"],"sheaves":["#246b50","#edf8ef","https://d2q79iu7y748jz.cloudfront.net/s/_logo/853c6b502bd47a08c841c32b0f84bdbf"],"xuper":["#c83c27","#fff2eb","https://s3.amazonaws.com/gotcapital.co.uk/wp-content/uploads/2025/05/28162404/Xuper-Funding-Logo-GMyBiz.png"]};
const lenderNode=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=String(value);return n;};
function clearLenderDirectory(){
 lenderDirectoryRequest++;lenderDirectoryData=[];lenderDirectoryFilter='all';
 if($('brokerLenderCards')){$('brokerLenderCards').replaceChildren();$('brokerLenderStatus').textContent='';$('brokerLenderSearch').value='';$('brokerLenderProduct').value='all';}
}
function lenderDisclosure(title,sections,source){
 const details=lenderNode('details','vfc-lender-details'),summary=lenderNode('summary','vfc-lender-disclosure-title');
 summary.append(lenderNode('span',null,title),lenderNode('span','vfc-lender-chevron',''));details.append(summary);
 const body=lenderNode('div','vfc-lender-detail-body');
 for(const [heading,items] of sections){if(!items?.length)continue;const section=lenderNode('section','vfc-lender-detail-section');if(heading)section.append(lenderNode('h4',null,heading));const list=lenderNode('ul');for(const item of items)list.append(lenderNode('li',null,item));section.append(list);body.append(section);}
 if(source)body.append(lenderNode('p','vfc-lender-source','Source: '+source));details.append(body);return details;
}
const bizcapLenderGuidelines = {
  "amount": "Up to $1 million per product",
  "revenue": "LOC $100K+ average monthly · RBF $30K+ monthly ($50K+ construction)",
  "time": "1+ year",
  "credit": "550+",
  "summary": "A reusable Line of Capital for ongoing cash needs, or Revenue-Based Financing for working capital.",
  "criteria": [
    "Line of Capital (LOC): $100,000+ average monthly revenue and an active Business Number. Estimated term 6–12 months. Availability is restored as payments are made.",
    "Revenue-Based Financing (RBF): $30,000+ monthly revenue, or $50,000+ for construction. Estimated term 4–12 months. Eligible for renewal after 50% has been paid.",
    "Both products: 550+ credit score, at least one year in business, at least four deposits per month, maximum five NSFs per month, a business checking account and no open bankruptcy.",
    "Both products: daily or weekly payments, up to fourth position and an available early payoff discount."
  ],
  "docs": [
    "Business bank statements via Flinks or upload.",
    "Void cheque.",
    "Contracts are signed through DocuSign after approval."
  ],
  "pricing": [
    "The partner guides list buy rates from 1.27 for terms up to 12 months. Confirm file-specific pricing with Bizcap."
  ],
  "source": "Bizcap Canadian ISO Line of Capital and Revenue-Based Financing guides, pp. 1–2."
};

function renderLenderDirectory(){
 if(!authorized()||workspaceView!=='lenders'||!$('brokerLenderCards'))return;
 const root=$('brokerLenderCards'),q=$('brokerLenderSearch').value.trim().toLowerCase(),tag=$('brokerLenderProduct').value;
 const matches=lenderDirectoryData.filter(l=>(tag==='all'||l.tags.includes(tag))&&(!q||[l.name,...l.products,l.summary,...l.criteria,...l.restrictions].join(' ').toLowerCase().includes(q)));
 root.replaceChildren();$('brokerLenderStatus').textContent=matches.length+' of '+lenderDirectoryData.length+' lenders';
 for(const l of matches){
 const card=lenderNode('article','vfc-lender-card'),brand=lenderBrand[l.key]||['#42546d','#f0f4f8',''];card.style.setProperty('--lender-accent',brand[0]);card.style.setProperty('--lender-tint',brand[1]);
 const head=lenderNode('div','vfc-lender-card-head'),logo=lenderNode('div','vfc-lender-logo'),fallback=lenderNode('span','vfc-lender-logo-fallback',l.name);logo.append(fallback);
 if(brand[2]){const img=lenderNode('img','vfc-lender-logo-img');img.alt=l.name+' logo';img.referrerPolicy='no-referrer';img.loading='lazy';img.decoding='async';img.onload=()=>{fallback.hidden=true;img.hidden=false;};img.onerror=()=>{img.hidden=true;fallback.hidden=false;};img.hidden=false;fallback.hidden=true;logo.append(img);img.src=brand[2];}
 const heading=lenderNode('div','vfc-lender-heading');heading.append(lenderNode('h3',null,l.name));
 const tags=lenderNode('div','vfc-lender-tags');for(const product of l.products)tags.append(lenderNode('span','vfc-lender-tag',product.replace('Business financing (product type not specified in guide)','Business financing').replace('Alternative revenue-based business financing referral','Revenue-based financing referral')));heading.append(tags);head.append(logo,heading);card.append(head);
 const funding=lenderNode('div','vfc-lender-funding');funding.append(lenderNode('span','vfc-lender-funding-label','Funding amount'),lenderNode('strong','vfc-lender-funding-value',l.amount));card.append(funding);
 const facts=lenderNode('dl','vfc-lender-facts');for(const [k,v] of [['Revenue',l.revenue],['Time in business',l.time],['Credit score',l.credit]]){const box=lenderNode('div','vfc-lender-fact');box.append(lenderNode('dt',null,k),lenderNode('dd',null,v));facts.append(box);}card.append(facts);
 const disclosures=lenderNode('div','vfc-lender-disclosures');
 disclosures.append(lenderDisclosure('Eligibility & terms',[['Eligibility',l.criteria],['Indicative pricing',l.pricing],['Restrictions & exceptions',l.restrictions]],l.source),lenderDisclosure('Required documents',[['',l.docs]],null));card.append(disclosures);root.append(card);
 }
 if(!matches.length)root.append(lenderNode('p','vfc-lender-empty','No matching lenders. Change the product filter or search.'));
}
async function loadLenderDirectory(){
 if(!authorized()||workspaceView!=='lenders'||!$('brokerLenderCards'))return;
 const uid=user.id,req=++lenderDirectoryRequest,live=()=>authorized()&&user.id===uid&&workspaceView==='lenders'&&req===lenderDirectoryRequest;
 lenderDirectoryData=[];$('brokerLenderCards').replaceChildren();$('brokerLenderStatus').textContent='Loading lender guidelines…';$('brokerLenderRefresh').disabled=true;
 try{const {data,error}=await db.rpc('vfc_broker_lender_directory');if(!live())return;if(error||!Array.isArray(data?.lenders))throw Error('Lender guidelines could not be loaded. Confirm broker access and try again.');lenderDirectoryData=data.lenders.map(lender=>lender.key==='bizcap'?{...lender,...bizcapLenderGuidelines}:lender);renderLenderDirectory();}
 catch(e){if(live())$('brokerLenderStatus').textContent=e.message;}
 finally{if(live())$('brokerLenderRefresh').disabled=false;}
}
if($('brokerLenderCards')){
 $('brokerLenderSearch').oninput=()=>{if(lenderDirectoryData.length)renderLenderDirectory();};
 $('brokerLenderProduct').onchange=()=>{if(lenderDirectoryData.length)renderLenderDirectory();};
 $('brokerLenderRefresh').onclick=()=>loadLenderDirectory();
 $('brokerLenderClear').onclick=()=>{$('brokerLenderSearch').value='';$('brokerLenderProduct').value='all';if(lenderDirectoryData.length)renderLenderDirectory();};
 if($('brokerLenderNew'))$('brokerLenderNew').onclick=()=>navigateWorkspace('new');
}

const sectionNames={information:'Client & Business',documents:'Documents',signing:'Application & Signing',activity:'Messages & Activity'};
let restoringWorkspace=false;
const workspaceKey=uid=>'vfc.broker.workspace.v1.'+uid;
function readWorkspace(){
 if(!authorized())return null;
 try{
  const s=JSON.parse(sessionStorage.getItem(workspaceKey(user.id))||'null');
  if(!s||!['dashboard','deals','new','file','sample','lenders'].includes(s.view))return null;
  if(s.view==='file'&&(typeof s.deal!=='string'||!s.deal||s.deal.length>80))return null;
  return {view:s.view,deal:s.view==='file'?s.deal:null,tab:s.tab==='decision'?'activity':Object.prototype.hasOwnProperty.call(sectionNames,s.tab)?s.tab:'information',scroll:Number.isFinite(s.scroll)?Math.max(0,Math.min(100000,s.scroll)):0};
 }catch{return null;}
}
function rememberWorkspace(scroll=window.scrollY){
 if(restoringWorkspace||!authorized())return;
 try{sessionStorage.setItem(workspaceKey(user.id),JSON.stringify({view:workspaceView,deal:workspaceView==='file'?selected:null,tab:workspaceView==='file'?activeFileTab:null,scroll:Math.max(0,Number(scroll)||0)}));}catch{}
}
function clearWorkspace(uid){try{sessionStorage.removeItem(workspaceKey(uid));}catch{}}
window.addEventListener('pagehide',()=>rememberWorkspace());
document.addEventListener('visibilitychange',()=>{if(document.hidden)rememberWorkspace();});
try{history.scrollRestoration='manual';}catch{}

function showWorkspace(view,scroll=true){if(view!=='dashboard'&&$('metricDealDialog')?.open)closeMetricPreview();if(view!=='lenders')clearLenderDirectory();workspaceView=view;$('appView').classList.toggle('deal-open',view==='file');$('appView').classList.remove('deal-drawer-open');['dashboard','deals','new','file','sample','lenders'].forEach(name=>{const el=$('view-'+name);if(el)el.hidden=name!==view;});document.querySelectorAll('[data-workspace]').forEach(b=>{const active=b.dataset.workspace===(view==='file'?'deals':view==='sample'?'dashboard':view);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(view==='dashboard'||view==='deals')render();if(view==='lenders')void loadLenderDirectory();if(scroll)window.scrollTo({top:0,behavior:'auto'});rememberWorkspace(scroll?0:window.scrollY);}
function navigateWorkspace(view){if(working||restoringWorkspace)return;if(isEditingInfo()){notice('Save or cancel your changes before leaving the file.',true);return;}selected=null;fileRequest++;$('detail').innerHTML='';showWorkspace(view);notice('');}
function isEditingInfo(){return Boolean(document.querySelector('#editClientForm.is-editing,#brokerFinancingForm.is-editing'));}
function setDealDrawer(open,focus=false){const drawer=$('dealDrawer'),toggle=$('dealMenuToggle'),backdrop=$('dealDrawerBackdrop');if(!drawer||!toggle||!backdrop)return;drawer.hidden=!open;backdrop.hidden=!open;toggle.setAttribute('aria-expanded',String(open));$('appView').classList.toggle('deal-drawer-open',open);if(focus){if(open)$('dealDrawerClose').focus({preventScroll:true});else toggle.focus({preventScroll:true});}}
function selectFileTab(name){if(name==='decision')name='activity';if(!sectionNames[name])return false;if(name!=='information'&&isEditingInfo()){notice('Save or cancel your changes before switching sections.',true);return false;}activeFileTab=name;document.querySelectorAll('#openedFile [data-file-tab]').forEach(b=>{if(b.dataset.fileTab===name)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});document.querySelectorAll('#openedFile [data-file-panel]').forEach(p=>p.hidden=p.dataset.filePanel!==name);$('fileSectionTitle').textContent=sectionNames[name];setDealDrawer(false);if(name==='activity')refreshDealChat(selected).catch(e=>notice(errText(e),true));if(name==='activity')refreshDecision(selected).catch(e=>notice(errText(e),true));rememberWorkspace();return true;}
function openSampleDecision(){
 if(!authorized()||working||restoringWorkspace||isEditingInfo())return;
 navigateWorkspace('sample');renderSampleDecision();
}
function renderSampleDecision(){
 const sample={status:'conditional_approval',amount:75000,product:'Business Term Loan',conditions:'Term: 24 months\nInterest rate: 12.99% per annum\nRepayment: Monthly\nOutstanding: October and November bank statements; signed financing agreement.',note:'Conditional approval received. Please provide the outstanding documents for final review. No funds have been disbursed.',published_at:'2026-11-26T18:00:00Z'};
 $('sampleDecisionCurrent').innerHTML=decisionRecord(sample);
}
function decisionRecord(d){return '<div class="decision-record"><div class="decision-record-top"><span class="decision-status" data-status="'+esc(d.status)+'">'+esc(label(d.status))+'</span><small>'+esc(new Date(d.published_at).toLocaleString('en-CA'))+'</small></div>'+(d.amount!=null?'<div class="decision-amount-label">Approved Amount (CAD)</div><div class="decision-amount">'+fmt(d.amount)+'</div><p class="decision-product">'+esc(d.product||'')+'</p>':'')+(d.conditions?'<div class="decision-detail"><b>Conditions / Terms</b><p>'+esc(d.conditions)+'</p></div>':'')+(d.note?'<div class="decision-detail"><b>Admin Comments</b><p>'+esc(d.note)+'</p></div>':'')+'</div>';}
function financingProgress(status){const stages=[['submitted','Submitted'],['under_review','Under Review'],['approved','Approved'],['funded','Funded']];const map={draft:-1,pending_client_info:-1,submitted:0,under_review:1,additional_documents_required:1,conditional_approval:1,approved:2,funded:3};const index=map[status]??-1;return '<div class="finance-track" aria-label="Financing progress: '+esc(label(status))+'">'+stages.map(([key,name],i)=>'<div class="finance-step '+(i<=index?'reached':'')+(i===index?' current':'')+'"><span class="finance-dot"></span><span>'+name+'</span></div>').join('')+'</div>'+(status==='declined'||status==='closed'||status==='withdrawn'||status==='additional_documents_required'||status==='conditional_approval'?'<p class="finance-exception" data-status="'+esc(status)+'">'+esc(label(status))+'</p>':'');}
async function refreshDecision(id){
 if(!authorized()||selected!==id||activeFileTab!=='activity')return;const uid=user.id,req=fileRequest;
 const r=await db.rpc('vfc_deal_decision_history',{p_application:id});if(r.error)throw r.error;if(!authorized()||user.id!==uid||selected!==id||fileRequest!==req||activeFileTab!=='activity')return;
 const fresh=await db.from('applications').select('status,submitted_at').eq('id',id).single();if(fresh.error)throw fresh.error;if(!authorized()||user.id!==uid||selected!==id||fileRequest!==req||activeFileTab!=='activity')return;const a=apps.find(x=>x.id===id),rows=r.data||[],latest=rows[0];if(!a)return;Object.assign(a,fresh.data);
 const current=$('decisionCurrent');if(!current)return;
 const matches=latest&&latest.status===a.status;
 const currentHtml=financingProgress(a.status)+(matches?decisionRecord(latest):'<p class="subtle decision-empty">'+(a.submitted_at?'No published decision details for the current status.':'Official decisions become available after submitting the application to Admin.')+'</p>');
 if(current.dataset.rendered!==currentHtml){current.innerHTML=currentHtml;current.dataset.rendered=currentHtml;}
}
function infoRow(k,v){return '<div class="broker-kv"><span>'+esc(k)+'</span><b>'+esc(v==null||v===''?'—':v)+'</b></div>';}
function editableInfoRow(k,name,value,options={}){
 const shown=options.display??value,raw=esc(value??''),id='inline-'+name;
 const attrs=' id="'+id+'" name="'+name+'" disabled'+(options.required?' required':'');
 let control;
 if(options.choices){const choices=[...new Set([...options.choices,...(value?[String(value)]:[])])];control='<select'+attrs+'>'+choices.map(p=>'<option value="'+esc(p)+'"'+(String(value)===p?' selected':'')+'>'+esc(options.choiceLabels?.[p]??p)+'</option>').join('')+'</select>';}
 else if(options.type==='textarea'){control='<textarea'+attrs+' rows="3">'+raw+'</textarea>';}
 else{control='<input'+attrs+' type="'+(options.type||'text')+'" value="'+raw+'"'+(options.min!=null?' min="'+options.min+'"':'')+(options.max!=null?' max="'+options.max+'"':'')+(options.step?' step="'+options.step+'"':'')+'>';}
 const display=esc(shown==null||shown===''?'—':shown);
 return '<div class="broker-kv inline-info-row'+(options.type==='textarea'?' inline-summary-row':'')+'"><label for="'+id+'" title="'+esc(k)+'">'+esc(k)+'</label><b class="inline-read" title="'+display+'" tabindex="0">'+display+'</b><div class="inline-field" hidden>'+control+'</div></div>';
}
const submitDealDialog=$('submitDealDialog');
const preferredLenders=$('preferredLenders');
const preferredLenderOptions=$('preferredLenderOptions');
const preferredLenderField=$('preferredLenderField');
const preferredLenderValue=$('preferredLenderValue');
const defaultLenderChoice=preferredLenderValue.textContent;
const submitDealStatus=$('submitDealStatus');
const confirmDealSubmit=$('confirmDealSubmit');
let pendingDealSubmission=null;
const lenderSelectionEnabled=false;

async function submitDeal(button,id,documents){
 if(lenderSelectionEnabled)return openDealSubmission(id,documents);
 return busyRun(button,async()=>{
  const {error}=await db.rpc('vfc_submit_with_lenders',{
   p_application:id,p_lender_keys:[],p_documents:documents,
  });
  if(error)throw error;
  notice('Submitted');
  await refresh(false);
 });
}
async function openDealSubmission(id,documents){
 if(working||submitDealDialog.open)return;
 const submission={id,documents};
 pendingDealSubmission=submission;
 preferredLenderField.hidden=true;
 preferredLenders.open=false;
 preferredLenderOptions.replaceChildren();
 preferredLenderOptions.disabled=false;
 preferredLenderValue.textContent=defaultLenderChoice;
 confirmDealSubmit.disabled=true;
 submitDealStatus.textContent='Loading lenders…';
 submitDealDialog.showModal();
 try{
  const {data,error}=await db.rpc('vfc_broker_lender_directory');
  if(pendingDealSubmission!==submission||!submitDealDialog.open)return;
  if(error||!Array.isArray(data?.lenders))throw Error('Lender list unavailable.');
  const lenders=[...data.lenders].sort((a,b)=>a.name.localeCompare(b.name,'en-CA'));
  for(const lender of lenders){
   const label=document.createElement('label');
   const checkbox=document.createElement('input');
   checkbox.type='checkbox';
   checkbox.value=lender.key;
   label.append(checkbox,' '+lender.name);
   preferredLenderOptions.append(label);
  }
  preferredLenderField.hidden=lenders.length===0;
  submitDealStatus.textContent=lenders.length?'':'No lenders available to select. You can still submit.';
 }catch{
  if(pendingDealSubmission!==submission||!submitDealDialog.open)return;
  submitDealStatus.textContent='Lender list unavailable. You can still submit.';
 }finally{
  if(pendingDealSubmission===submission&&submitDealDialog.open)confirmDealSubmit.disabled=false;
 }
}
preferredLenderOptions.onchange=()=>{
 const checked=preferredLenderOptions.querySelectorAll('input:checked');
 preferredLenderValue.textContent=checked.length===1?checked[0].labels[0].textContent.trim():checked.length?checked.length+' lenders selected':defaultLenderChoice;
};
$('cancelDealSubmit').onclick=()=>{if(!working)submitDealDialog.close();};
submitDealDialog.addEventListener('cancel',e=>{if(working)e.preventDefault();});
submitDealDialog.addEventListener('close',()=>{pendingDealSubmission=null;});
$('submitDealForm').onsubmit=e=>{
 e.preventDefault();
 const submission=pendingDealSubmission;
 if(!submission||confirmDealSubmit.disabled)return;
 return busyRun(confirmDealSubmit,async()=>{
  const lenderKeys=[...preferredLenderOptions.querySelectorAll('input:checked')].map(input=>input.value);
  preferredLenderOptions.disabled=true;
  try{
   const {error}=await db.rpc('vfc_submit_with_lenders',{
    p_application:submission.id,p_lender_keys:lenderKeys,p_documents:submission.documents,
   });
   if(error)throw error;
  }catch(error){
   preferredLenderOptions.disabled=false;
   submitDealStatus.textContent=errText(error);
   return;
  }
  submitDealDialog.close();
  notice('Submitted');
  await refresh(false);
 });
};
async function openFile(id,scroll=true){
 if(!authorized()||!apps.some(a=>a.id===id))return;const preserveDisclosure=selected===id&&!scroll;const libraryOpen=preserveDisclosure?($('uploadedDocsDisclosure')?.open??false):false;const uploadOpen=preserveDisclosure?($('uploadDisclosure')?.open??false):false;const foldersOpen=preserveDisclosure?($('docFoldersDisclosure')?.open??false):false;if(selected!==id)activeFileTab='information';selected=id;const request=++fileRequest;const a=apps.find(x=>x.id===id);
 const [details,tasks,docs,activity,signing,shared,financingNotes,pnwResult]=await Promise.all([
 db.from('application_details').select('*').eq('application_id',id).maybeSingle(),
 db.from('checklist_items').select('id,title,description,status,item_type,required,created_at').eq('application_id',id).order('created_at',{ascending:false}),
 db.from('documents').select('id,original_filename,category,storage_path,scan_status,mime_type,created_at').eq('application_id',id).order('created_at',{ascending:false}),
 db.rpc('vfc_application_activity',{p_application:id}),
 db.rpc('vfc_broker_signing_history',{p_application:id}),db.rpc('vfc_shared_doc_ids',{p_application:id}),
 db.from('vfc_broker_financing_notes').select('product,requested_amount,notes').eq('application_id',id).maybeSingle(),
 db.rpc('vfc_pnw_latest_signed',{p_application:id})
 ]);
 if(request!==fileRequest||selected!==id||!authorized())return;
 for(const r of [details,tasks,docs,activity,signing,shared])if(r.error)throw r.error;
 detailData={details:details.data,tasks:tasks.data||[],docs:docs.data||[],activity:activity.data||[],signing:signing.data||[]};
 const brokerFinancing=financingNotes.data||{product:/equipment/i.test(a.financing_product||'')?'Equipment':'Business Financing',requested_amount:a.requested_amount,notes:a.deal_summary||''};
 const signedPnw=pnwResult.data;
 const sharedIds=new Set((shared.data||[]).map(x=>x.document_id));
 const signed=detailData.signing.find(x=>x.status==='signed'&&x.current_version),pending=detailData.signing.find(x=>x.current_version&&x.status==='pending'&&new Date(x.expires_at).getTime()>Date.now());
 const signedApplications=detailData.signing.filter(record=>record.status==='signed');
 const cleanTest=a.business_name.startsWith('TEST - ')&&String(a.clients?.email||'').endsWith('@example.invalid');
 const d=details.data||{},canEdit=['draft','submitted','under_review','additional_documents_required','conditional_approval','approved'].includes(a.status);
 const tab=(key,name,count,side=false)=>'<button type="button" id="'+(side?'deal-side-':'file-tab-')+key+'" aria-controls="file-panel-'+key+'" data-file-tab="'+key+'">'+name+(count==null?'':' <span class="file-tab-count">'+count+'</span>')+(side&&key==='activity'?' <span class="unread-chip deal-menu-message-count" id="dealUnread" hidden></span>':'')+'</button>';
 const panel=(key)=>'<div role="region" id="file-panel-'+key+'" aria-labelledby="fileSectionTitle" data-file-panel="'+key+'" hidden>';
 const fileNav=(side=false)=>tab('information','Client &amp; Business',null,side)+tab('documents','Documents',detailData.docs.length+signedApplications.length+(signedPnw?1:0),side)+tab('signing','Application &amp; Signing',null,side)+tab('activity','Messages &amp; Activity',null,side);
 $('detail').innerHTML='<section class="card broker-form" id="openedFile"><button type="button" id="dealDrawerBackdrop" class="deal-drawer-backdrop" aria-label="Close deal navigation" tabindex="-1" hidden></button><aside class="deal-sidebar" id="dealDrawer" aria-label="Current deal navigation" hidden><div class="deal-drawer-top"><button type="button" class="deal-side-back" id="dealSideBack">&#8592; Back to Deals</button><button type="button" id="dealDrawerClose" class="deal-drawer-close" aria-label="Close deal navigation">&#215;</button></div><div class="deal-side-identity"><span>VFC-'+String(a.application_number).padStart(4,'0')+'</span><strong>'+esc(a.business_name)+'</strong><small>'+esc(label(a.status))+' · '+fmt(a.requested_amount)+'</small></div><nav class="deal-side-links" aria-label="Deal sections">'+fileNav(true)+'</nav></aside><div class="deal-header-compact"><div class="deal-header-line"><button type="button" class="file-back" id="closeFile" aria-label="Back to Deals">&#8592; Deals</button><span class="eyebrow deal-header-id">VFC-'+String(a.application_number).padStart(4,'0')+'</span></div><div class="deal-header-main"><h2 title="'+esc(a.business_name)+'">'+esc(a.business_name)+'</h2></div></div>'+
 '<div class="file-section-nav"><div class="file-section-nav-title"><button type="button" id="dealMenuToggle" class="deal-menu-toggle" aria-label="Open deal navigation" aria-controls="dealDrawer" aria-expanded="false"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span id="dealMenuUnread" class="deal-menu-unread-dot" aria-hidden="true" hidden></span></button><h3 id="fileSectionTitle">Client &amp; Business</h3></div></div>'+
 panel('information')+'<form id="editClientForm" class="file-inline-form"><div class="file-info-toolbar"><span class="sign-state '+(signed?'is-signed':pending?'is-pending':'')+'">'+esc(signingStatus(signed||pending||detailData.signing.find(x=>x.current_version)))+'</span>'+(brokerFinancing.product==='Equipment'?'<div class="client-form-tabs" role="group" aria-label="Client forms"><button type="button" class="sign-state" id="businessFormTab" aria-pressed="true">Business</button><button type="button" class="sign-state" id="personalFormTab" aria-pressed="false" aria-controls="personalPnwPanel">Personal</button></div>':'')+(canEdit?'<div class="inline-edit-actions"><button type="button" class="btn secondary" id="editClientInfo" aria-label="Edit client information" title="Edit client information" style="align-items:center;justify-content:center;width:34px;height:34px;padding:0;color:#292929;background:#fff;border:1px solid #ccc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5L9 20l-6 1 1-6L16 3Z"/><path d="m13 6 5 5"/></svg></button><button type="button" class="btn secondary" id="cancelClientEdit" hidden>Cancel</button><button type="submit" class="btn" id="saveClientEdit" hidden>Save</button></div>':'')+'</div><div class="file-info-grid"><section class="file-section"><h3>Business Information</h3>'+editableInfoRow('Legal Business Name','business',a.business_name,{required:true})+editableInfoRow('Nature of Business','nature',d.nature_of_business)+editableInfoRow('Annual Revenue','revenue',d.annual_revenue,{type:'number',min:0,step:'.01',display:d.annual_revenue==null?null:fmt(d.annual_revenue)})+editableInfoRow('Employees','employees',d.employee_count,{type:'number',min:0,step:'1'})+editableInfoRow('Business Address','businessAddress',d.business_address)+editableInfoRow('Registration Year','registrationYear',d.registration_year,{type:'number',min:1800,max:new Date().getUTCFullYear(),step:'1'})+editableInfoRow('Business Bank','bank',d.business_bank)+'</section><section class="file-section"><h3>Client Information</h3>'+editableInfoRow('Full Name','name',a.clients?.full_name,{required:true})+editableInfoRow('Email Address','email',a.clients?.email,{type:'email',required:true})+editableInfoRow('Phone Number','phone',a.clients?.phone,{type:'tel'})+editableInfoRow('Date of Birth','dob',d.owner_date_of_birth,{type:'date'})+editableInfoRow('Residential Address','ownerAddress',d.owner_address)+'</section></div><p class="inline-edit-hint subtle" hidden>Saving creates a new revision. Previous signed PDFs remain unchanged; send the revision for a fresh signature.</p></form>'+
 '<form id="brokerFinancingForm" class="file-inline-form"><section class="file-section file-financing"><div class="file-section-heading"><div><h3>Financing Information</h3><p class="subtle">Broker use only</p></div><div class="inline-edit-actions"><button type="button" class="btn secondary" id="editBrokerFinancing" aria-label="Edit broker notes" title="Edit broker notes" style="align-items:center;justify-content:center;width:34px;height:34px;padding:0;color:#292929;background:#fff;border:1px solid #ccc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5L9 20l-6 1 1-6L16 3Z"/><path d="m13 6 5 5"/></svg></button><button type="button" class="btn secondary" id="cancelBrokerFinancing" hidden>Cancel</button><button type="submit" class="btn" id="saveBrokerFinancing" hidden>Save Broker Notes</button></div></div>'+
 (financingNotes.error?'<p class="subtle" role="status">Broker notes could not be loaded. Refresh the file to try again.</p>':editableInfoRow('Product','brokerProduct',brokerFinancing.product,{choices:['Business Financing','Equipment'],choiceLabels:{Equipment:'Business/Equipment'},display:brokerFinancing.product==='Equipment'?'Business/Equipment':brokerFinancing.product})+editableInfoRow('Requested Amount','brokerAmount',brokerFinancing.requested_amount,{type:'number',min:0.01,step:'.01',display:brokerFinancing.requested_amount==null?'Not provided':fmt(brokerFinancing.requested_amount)})+editableInfoRow('Broker Notes','brokerNotes',brokerFinancing.notes,{type:'textarea'}))+'</section></form>'+(brokerFinancing.product==='Equipment'?'<section class="file-section" id="personalPnwPanel" aria-labelledby="personalFormTab" hidden></section>':'')+'</div>'+
 panel('documents')+
 '<section class="file-section doc-upload-card"><details class="file-disclosure" id="uploadDisclosure"><summary class="uploaded-docs-summary"><span class="uploaded-docs-title">Upload Document</span></summary><p class="subtle">PDF, JPG or PNG · up to 20 MB per file · select up to 10 files.</p><form id="uploadForm"><label>Category<select name="category">'+['bank_statements','identification','financial_statements','business_registration','tax_documents','property_documents','application','signed_application','other'].map(s=>'<option value="'+s+'">'+esc(s==='signed_application'?'Signed Application (manual upload)':label(s))+'</option>').join('')+'</select></label><label>Files<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple required></label><button class="btn" type="submit">Upload</button></form></details></section><section class="file-section document-library"><details id="uploadedDocsDisclosure"><summary class="uploaded-docs-summary"><span class="uploaded-docs-title">Uploaded Documents</span><span class="file-count">'+(detailData.docs.length+signedApplications.length+(signedPnw?1:0))+'</span></summary><div class="document-actions-bar"><label class="doc-select-all"><input type="checkbox" id="selectAllDocs"> Select all</label></div>'+'<div id="docList">'+signedApplications.map(record=>'<div class="file-document-row signed-library-row" data-category="signed_application"><span class="file-type-icon">PDF</span><div class="file-document-name"><b>Signed Application · '+esc('V'+(record.application_version??'?'))+'.pdf</b><small>'+(record.current_version?'Current version':'Previous version')+' · Electronically signed · '+fmtDate(record.signed_at)+'</small></div><div class="doc-row-actions"><button type="button" class="btn secondary signed-preview" data-id="'+esc(record.id)+'">Preview</button><button type="button" class="btn secondary signed-copy" data-id="'+esc(record.id)+'">Download</button></div></div>').join('')+(signedPnw?'<div class="file-document-row signed-library-row" data-category="signed_application"><span class="file-type-icon">PDF</span><div class="file-document-name"><b>Signed Personal Net Worth Statement.pdf</b><small>Electronically signed · '+fmtDate(signedPnw.signed_at)+'</small></div><div class="doc-row-actions"><button type="button" class="btn secondary" id="previewSignedPnw">Preview</button><button type="button" class="btn secondary" id="downloadSignedPnw">Download</button></div></div>':'')+(detailData.docs.map(d=>{const sent=sharedIds.has(d.id),allowed=['pending','clean'].includes(d.scan_status);return '<div class="file-document-row" data-category="'+esc(d.category)+'"><input class="doc-pick" type="checkbox" aria-label="Select '+esc(d.original_filename)+'" value="'+esc(d.id)+'" '+(sent||!allowed?'disabled':'')+'><span class="file-type-icon" aria-hidden="true">'+esc((d.original_filename.split('.').pop()||'FILE').toUpperCase().slice(0,5))+'</span><div class="file-document-name"><b title="'+esc(d.original_filename)+'">'+esc(d.original_filename)+'</b><small>'+esc(label(d.category))+' · '+esc(label(d.scan_status))+(sent?' · <span class="doc-shared">Sent to Admin</span>':'')+'</small></div><div class="doc-row-actions"><button type="button" class="btn secondary doc-preview" data-id="'+esc(d.id)+'" '+(!allowed?'disabled':'')+'>Preview</button><button type="button" class="btn secondary doc-download" data-id="'+esc(d.id)+'" '+(!allowed?'disabled':'')+'>Download</button></div></div>'}).join('')||(signed?'':'<p class="file-empty">No documents uploaded yet.</p>'))+'</div><div class="document-send-footer"><p class="subtle doc-share-hint">Pending files require verification before Admin can download.</p><button type="button" class="btn" id="shareDocs" disabled>'+(a.submitted_at?'Share Documents':'Submit')+' <span id="selectedDocCount">0</span></button></div></details></section><section class="file-section document-folders"><details id="docFoldersDisclosure"><summary class="uploaded-docs-summary"><span class="uploaded-docs-title">Document Folders</span><span class="file-count">'+(detailData.docs.length+signedApplications.length+(signedPnw?1:0))+'</span></summary><p class="subtle" style="margin:4px 0 10px">Select a folder to view or download documents.</p><div id="docFolderGrid" class="doc-folder-grid"></div></details><p class="subtle doc-folders-hint" style="margin:4px 0 0">Expand to browse document folders if needed.</p></section><dialog id="docFolderDialog" class="metric-deal-dialog doc-folder-dialog" aria-labelledby="docFolderTitle"><div class="metric-dialog-head"><div><h2 id="docFolderTitle">Documents</h2><p id="docFolderCount" class="subtle"></p></div><button type="button" id="closeDocFolder" class="doc-folder-close" aria-label="Close folder" autofocus>×</button></div><div id="docFolderView" class="doc-folder-view"></div></dialog><dialog id="docPreviewDialog" class="doc-preview-dialog" aria-labelledby="docPreviewTitle"><div class="doc-preview-header"><h3 id="docPreviewTitle">Document preview</h3><button type="button" id="closeDocPreview" aria-label="Close preview">×</button></div><div id="docPreviewBody"></div><div class="doc-preview-footer"><a id="openDocPreview" class="btn secondary" target="_blank" rel="noopener noreferrer">Open in New Tab</a></div></dialog>'+

 '</div>'+
 panel('signing')+
 '<section class="broker-workflow-panel"><div class="broker-workflow-title"><div><h3>Client Application &amp; Signing</h3><p class="subtle">Select the forms to email to your client.</p></div></div>'+
 ((canEdit&&!signed)||brokerFinancing.product==='Equipment'?'<fieldset class="signing-form-picker"><legend>Forms to Send</legend>'+
  (canEdit&&!signed?'<label><input type="checkbox" id="signPickApplication" checked><span><b>Financing Application</b><small>Review and sign the application.</small></span></label>':'')+
  (brokerFinancing.product==='Equipment'?'<label><input type="checkbox" id="signPickPnw" '+(canEdit&&!signed?'':'checked')+'><span><b>Personal Net Worth Statement</b><small>Complete and sign online.</small></span></label>':'')+
 '</fieldset><div class="broker-actions"><button type="button" class="btn" id="sendForSignature">Send Selected Forms</button><span class="subtle" id="signingGmailStatus" role="status">Checking Gmail connection…</span><button type="button" class="btn secondary" id="signingGmailConnect" hidden>Connect Gmail</button></div>':'')+'<div id="signingEmailPanel"></div><div class="broker-sign-summary"><span class="sign-state '+(signed?'is-signed':pending?'is-pending':'')+'">'+esc(signingStatus(signed||pending||detailData.signing.find(x=>x.current_version)))+'</span><button type="button" class="btn secondary" id="refreshSignature">Refresh Status</button></div><div id="signingProgress">'+signingProgress(signed||pending||detailData.signing.find(x=>x.current_version))+'</div><div id="signingHistory">'+signingRows(detailData.signing)+'</div></section>'+

 '<div class="broker-actions"><button class="btn secondary" id="downloadPdf">Download Draft PDF</button><button class="btn" id="submitAdmin" '+(a.submitted_at?'disabled':'')+'>'+(a.submitted_at?'Submitted':'Submit')+'</button>'+(cleanTest&&!a.submitted_at?'<button class="btn secondary" id="testSubmit">Submit Fictional TEST File</button>':'')+'</div><p class="subtle">You can submit now and send for signature or upload a signed application later.</p>'+

 '</div>'+
 panel('activity')+'<section class="decision-section"><div class="decision-heading"><div><h3>Financing Decision</h3><p class="subtle">Official updates from VFC Admin.</p></div><button type="button" class="btn secondary" id="refreshDecision">Refresh</button></div><div id="decisionCurrent" aria-live="polite"></div></section>'+
 '<section class="file-section deal-chat-section"><div class="file-section-heading"><h3>Deal Conversation</h3><button type="button" id="refreshChat" class="btn secondary">Refresh</button></div><p class="subtle">Private conversation with VFC Admin. Your first message makes this conversation visible to Admin, not your entire draft.</p><div class="broker-chat-list" id="dealChatList" role="log" aria-live="polite"></div><form id="messageForm" class="deal-chat-form"><textarea name="body" aria-label="Message to Admin" placeholder="Type a message or request…" required maxlength="10000" rows="2"></textarea><button class="btn" type="submit">Send</button></form></section><section class="file-section"><details><summary style="cursor:pointer;font-weight:600;padding:8px 0">Document Activity</summary><button type="button" class="btn secondary" id="refreshActivity">Refresh Activity</button><p class="subtle">Supabase records the upload, broker identity, filename, category and time for each document.</p><div class="broker-activity">'+(detailData.activity.map(ev=>'<div class="broker-mini"><b>'+esc(label(ev.action))+'</b><small>'+new Date(ev.created_at).toLocaleString('en-CA')+' · '+esc(ev.actor_role)+(ev.filename?' · '+esc(ev.filename):'')+'</small></div>').join('')||'<p class="subtle">No activity recorded.</p>')+'</div></details></section></div></section>';
 showWorkspace('file',scroll);selectFileTab(activeFileTab);
 $('dealMenuToggle').onclick=()=>setDealDrawer($('dealDrawer').hidden,true);
 $('dealDrawerClose').onclick=$('dealDrawerBackdrop').onclick=()=>setDealDrawer(false,true);
 document.querySelectorAll('#openedFile [data-file-tab]').forEach(b=>{b.onclick=()=>{if(selectFileTab(b.dataset.fileTab))$('dealMenuToggle').focus({preventScroll:true});};});
 $('closeFile').onclick=$('dealSideBack').onclick=()=>navigateWorkspace('deals');
 function pnwValues(){
  const panel=$('personalPnwPanel');
  if(!panel.firstElementChild)renderPersonalNetWorth(a,d,panel);
  return [...panel.querySelectorAll('fieldset input')].map(input=>input.value);
 }
 const personalTab=$('personalFormTab');
 if(personalTab){
  const businessTab=$('businessFormTab'),personalPanel=$('personalPnwPanel');
  const clientForm=$('editClientForm'),financingForm=$('brokerFinancingForm');
  function selectClientForm(personal){
   if(personal&&isEditingInfo()){notice('Save or cancel your changes before switching forms.',true);return;}
   if(personal&&!personalPanel.firstElementChild)renderPersonalNetWorth(a,d,personalPanel);
   personalPanel.hidden=!personal;
   financingForm.hidden=personal;
   clientForm.classList.toggle('show-personal-pnw',personal);
   businessTab.setAttribute('aria-pressed',String(!personal));
   personalTab.setAttribute('aria-pressed',String(personal));
  }
  businessTab.onclick=()=>selectClientForm(false);
  personalTab.onclick=()=>selectClientForm(true);
 }
 $('refreshSignature').onclick=e=>busyRun(e.currentTarget,async()=>{await openFile(id,false);notice('Signing status refreshed.')});
 if($('editClientInfo')){
 const form=$('editClientForm');
 configureClientFields(form);
 const setEditing=(enabled)=>{
 form.classList.toggle('is-editing',enabled);
 form.querySelectorAll('.inline-read').forEach(el=>el.hidden=enabled);
 form.querySelectorAll('.inline-field').forEach(el=>{el.hidden=!enabled;el.querySelector('input,select,textarea').disabled=!enabled;});
 form.querySelector('.inline-edit-hint').hidden=!enabled;
 $('editClientInfo').hidden=enabled;$('cancelClientEdit').hidden=!enabled;$('saveClientEdit').hidden=!enabled;
 };
 $('editClientInfo').onclick=()=>{if(working||isEditingInfo())return;setEditing(true);form.querySelector('input:not(:disabled)')?.focus({preventScroll:true});};
 $('cancelClientEdit').onclick=()=>{if(working)return;form.reset();setEditing(false);$('editClientInfo').focus({preventScroll:true});notice('');};
 form.onsubmit=e=>{e.preventDefault();if(!form.classList.contains('is-editing'))return;busyRun(e.submitter||$('saveClientEdit'),async()=>{
 if(['approved','conditional_approval'].includes(a.status)&&!confirm('Saving this revision returns the application to Under Review. Previous approval and signed documents remain in history. Continue?'))return;
 const p=Object.fromEntries(new FormData(form).entries());
 const {error}=await db.rpc('vfc_broker_edit_application',{p_application:id,p_payload:p});
 if(error)throw error;
 setEditing(false);await refresh(false);notice('Information saved with an audit entry.');
 })};
 }
 const brokerForm=$('brokerFinancingForm'),brokerEdit=$('editBrokerFinancing');
 const setBrokerEditing=enabled=>{
  brokerForm.classList.toggle('is-editing',enabled);
  brokerForm.querySelectorAll('.inline-read').forEach(el=>el.hidden=enabled);
  brokerForm.querySelectorAll('.inline-field').forEach(el=>{el.hidden=!enabled;el.querySelector('input,select,textarea').disabled=!enabled;});
  brokerEdit.hidden=enabled;
  $('cancelBrokerFinancing').hidden=!enabled;
  $('saveBrokerFinancing').hidden=!enabled;
 };
 brokerEdit.disabled=Boolean(financingNotes.error);
 brokerEdit.onclick=()=>{
  if(working||isEditingInfo())return;
  setBrokerEditing(true);
  brokerForm.elements.brokerProduct.focus({preventScroll:true});
 };
 $('cancelBrokerFinancing').onclick=()=>{
  if(working)return;
  brokerForm.reset();setBrokerEditing(false);brokerEdit.focus({preventScroll:true});
 };
 brokerForm.onsubmit=e=>{
  e.preventDefault();
  if(!brokerForm.classList.contains('is-editing'))return;
  return busyRun(e.submitter,async()=>{
   const f=new FormData(brokerForm);
   const notes=String(f.get('brokerNotes')||'').trim();
   if(notes.length>4000)throw Error('Broker notes are limited to 4,000 characters.');
   const amount=f.get('brokerAmount');
   const {error}=await db.from('vfc_broker_financing_notes').upsert({
    application_id:id,product:f.get('brokerProduct'),requested_amount:amount===''?null:Number(amount),notes
   },{onConflict:'application_id'});
   if(error)throw error;
   setBrokerEditing(false);
   await openFile(id,false);
   notice('Private broker notes saved.');
  });
 };
 const signingGmailButton=$('signingGmailConnect');
 if(signingGmailButton){
  signingGmailButton.onclick=()=>busyRun(signingGmailButton,async()=>{
   if(isEditingInfo()){notice('Save or cancel your application changes before connecting Gmail.',true);return;}
   await startGmailConnection();
  });
  void refreshSigningGmailStatus();
 }
 if($('sendForSignature')){
 const sendButton=$('sendForSignature'),applicationPick=$('signPickApplication'),pnwPick=$('signPickPnw');
 const updateSendButton=()=>{sendButton.disabled=!applicationPick?.checked&&!pnwPick?.checked;};
 if(applicationPick)applicationPick.onchange=updateSendButton;
 if(pnwPick)pnwPick.onchange=updateSendButton;
 sendButton.onclick=e=>{
  if(isEditingInfo()){notice('Save or cancel your changes before sending forms.',true);return;}
  const sendApplication=Boolean(applicationPick?.checked),sendPnw=Boolean(pnwPick?.checked);
  if(!sendApplication&&!sendPnw)return;
  const resending=sendApplication&&(pending||sendButton.dataset.pending==='true');
  if((sendPnw||resending)&&!confirm((resending?'This replaces the previous application signing link. ':'')+'Send the selected forms to '+(a.clients?.email||'the client')+'?'))return;
  return busyRun(e.currentTarget,async()=>{
 const connection=await gmail('status').catch(()=>null);
 let pnwRequest;
 if(sendPnw){
  if(!connection?.email)throw Error('Connect Gmail to send the Personal Net Worth Statement.');
  const {data,error}=await db.rpc('vfc_pnw_create',{p_application:id,p_values:pnwValues()});
  if(error||!data)throw error||Error('Unable to create the net worth statement link.');
  pnwRequest=data;
  if(!sendApplication){
   const mailed=await gmail('send_pnw_invitation',{request_id:data.id,token:data.token});
   if(mailed.email_status!=='sent')throw Error('Delivery could not be confirmed. Check Gmail Sent before retrying.');
   if(selected===id)notice('Personal Net Worth Statement sent.');
   return;
  }
 }
 const {data:token,error}=await db.rpc('vfc_broker_create_signing_link',{p_application:id});
 if(error||!token)throw error||Error('Unable to create signing request.');
 const link=location.origin+'/sign/?token='+token;
 const subject='Please Sign Your Financing Application — Vancouver Finance Company';
 const body='Hello '+(a.clients?.full_name||'')+',\n\nPlease review and electronically sign your Vancouver Finance Company financing application using the secure link below:\n\n'+link+'\n\nNo login is required. Your link expires in 72 hours.\n\nThank you,\nVancouver Finance Company Inc.';
 const draft='mailto:'+encodeURIComponent(a.clients?.email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 if(selected!==id)return;
 const trigger=$('sendForSignature');if(trigger)trigger.dataset.pending='true';
 const panel=$('signingEmailPanel');panel.innerHTML=pnwRequest?'<div class="broker-link-ready"><p>Sending both forms through Gmail…</p></div>':'<div class="broker-link-ready"><p><b>Secure signing link created.</b> Automatic email is not confirmed. Open the email draft and press Send, or copy the confidential link.</p><div class="broker-actions"><a class="btn" href="'+esc(draft)+'" id="signingMailDraft">Open Email Draft</a><button type="button" class="btn secondary" id="copySigningLink">Copy Signing Link</button></div></div>';
 if($('copySigningLink'))$('copySigningLink').onclick=async()=>{await navigator.clipboard.writeText(link);notice('Signing link copied. Treat it as confidential.')};
 const active=await db.rpc('vfc_broker_signing_history',{p_application:id});
 if(selected!==id)return;
 if(pnwRequest&&(active.error||!active.data?.length)){
  panel.textContent='The application signing link could not be confirmed. The email was not sent.';
  return;
 }
 if(!active.error&&active.data?.length){const record=active.data[0];$('signingHistory').innerHTML=signingRows(active.data);$('signingProgress').innerHTML=signingProgress(record);document.querySelectorAll('#openedFile span.sign-state').forEach(badge=>{badge.textContent='Awaiting signature';badge.className='sign-state is-pending';});const trigger=$('sendForSignature');if(trigger){trigger.dataset.pending='true';trigger.textContent='Resend Invitation';}
 if(!connection){notice('Gmail status is unavailable. Open the email draft to send the signing link.',true);return;}
 if(connection.email){
  try{
   const mailed=await gmail('send_invitation',{signing_id:record.id,token,...(pnwRequest?{pnw_request_id:pnwRequest.id,pnw_token:pnwRequest.token}:{})});
   if(selected!==id)return;
   if(mailed.email_status!=='sent')throw Error('Gmail delivery was not confirmed. Check Sent before resending.');
   $('signingEmailPanel').innerHTML='<div class="broker-link-ready"><b>'+(pnwRequest?'Both forms sent in one email.':'Signing invitation sent through Gmail.')+'</b></div>';
   notice(mailed.audit_recorded?'Signing email sent and logged.':'Gmail sent the signing email. The audit entry could not be confirmed.',!mailed.audit_recorded);
  }catch(error){
   if(selected!==id)return;
   const message=$('signingEmailPanel').querySelector('p');
   const reason=errText(error);
   const reconnect=reason.includes('Reconnect Gmail');
   if(reconnect)showSigningGmailStatus($('signingGmailStatus'),'Gmail authorization expired or was revoked.','Reconnect Gmail');
   if(message)message.textContent=pnwRequest?'The links were not confirmed as emailed together. Check Gmail Sent before retrying.':reconnect?'The signing link is ready. Open the email draft to send it now.':'The signing link is ready. Check Gmail Sent before sending another copy.';
   notice(reason,true);
  }
  return;
 }
 notice('Gmail is not connected. The invitation has NOT been sent. Connect Gmail or send the email draft from your own mailbox.',true);
 }
 }).finally(()=>{sendButton.textContent='Send Selected Forms';updateSendButton();});
 };
 }
 document.querySelectorAll('.signed-copy').forEach(button=>button.onclick=e=>busyRun(e.currentTarget,async()=>{
 const {data,error}=await db.functions.invoke('vfc-sign',{body:{action:'broker_download',signing_id:button.dataset.id}});
 if(error||!data?.url)throw error||Error(data?.error||'Unable to download signed PDF');
 const anchor=document.createElement('a');anchor.href=data.url;anchor.rel='noopener noreferrer';anchor.click();
 }));


 $('refreshActivity').onclick=e=>busyRun(e.currentTarget,async()=>{await openFile(id,false);notice('Activity history refreshed.');});
 $('downloadPdf').onclick=()=>{try{window.downloadVFCApplication({...a,...(details.data||{}),id:'VFC-'+String(a.application_number).padStart(4,'0'),business:a.business_name,name:a.clients?.full_name,email:a.clients?.email,phone:a.clients?.phone,requestedAmount:a.requested_amount,product:a.financing_product,summary:a.deal_summary,brokerName:profile.full_name,brokerId:profile.id,brokerEmail:user.email,brokerPhone:user.phone||'Not provided'})}catch(e){notice(errText(e),true)}};
 $('submitAdmin').onclick=e=>submitDeal(e.currentTarget,id,[]);
 if($('testSubmit'))$('testSubmit').onclick=e=>busyRun(e.currentTarget,async()=>{if(!confirm('Submit fictional TEST application to Admin?'))return;const {error}=await db.rpc('broker_submit_test_application',{p_application:id});if(error)throw error;notice('Fictional test application submitted.');await refresh()});


 $('refreshDecision').onclick=e=>busyRun(e.currentTarget,async()=>{await refreshChatCounts();await refreshDecision(id);});
 $('refreshChat').onclick=()=>refreshDealChat(id).catch(e=>notice(errText(e),true));
 $('messageForm').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,body=String(new FormData(form).get('body')).trim();if(!body)return;busyRun(e.submitter||form.querySelector('button'),async()=>{const identity=await db.auth.getUser();if(identity.error||identity.data.user?.id!==user.id)throw Error('Broker session changed. Please sign in again.');const r=await db.rpc('vfc_deal_chat_send',{p_application:id,p_body:body});if(r.error)throw r.error;
 if(form.elements.body.value.trim()===body)form.reset();
 try{await refreshDealChat(id)}catch{notice('Message saved. Refresh the conversation to see it.',true);}
 })};
 $('uploadedDocsDisclosure').open=libraryOpen;$('uploadDisclosure').open=uploadOpen;$('docFoldersDisclosure').open=foldersOpen;
 groupDealDocs();updateDealMessageIndicator();
 $('uploadForm').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,button=e.submitter||form.querySelector('button');busyRun(button,async()=>{
 const f=new FormData(form),files=f.getAll('file');if(!files.length||files.length>10)throw Error('Select 1–10 files at a time.');if(files.some(file=>!(file instanceof File)||!file.size||file.size>20*1024*1024))throw Error('Each file must be non-empty and no larger than 20 MB.');
 const signatures={'application/pdf':b=>[37,80,68,70,45].every((x,i)=>b[i]===x),'image/png':b=>[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x),'image/jpeg':b=>b[0]===255&&b[1]===216&&b[2]===255};
 const extensions={'application/pdf':'pdf','image/png':'png','image/jpeg':'jpg'};
 let completed=0,failures=[];
 for(let i=0;i<files.length;i++){const file=files[i];button.textContent='Uploading '+(i+1)+'/'+files.length+'…';try{
 const ext=extensions[file.type];if(!ext)throw Error('Unsupported file type');const header=new Uint8Array(await file.slice(0,8).arrayBuffer());if(!signatures[file.type](header))throw Error('Invalid file format');
 const buffer=await file.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',buffer),sha=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');const app=apps.find(a=>a.id===id);if(!app||!app.application_number)throw Error('Application number unavailable');const category=String(f.get('category'));const safeName=file.name.replace(/\.[^.]+$/,'').replace(/[^A-Za-z0-9_-]/g,'_').slice(0,80)||'document';const brokerFolder=(String(profile.full_name||'broker').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'broker')+'-'+user.id;const path=brokerFolder+'/VFC-'+String(app.application_number).padStart(4,'0')+'/'+category+'/'+user.id+'_'+crypto.randomUUID()+'_'+safeName+'.'+ext;
 const uploaded=await db.storage.from('application-documents').upload(path,file,{contentType:file.type,upsert:false});if(uploaded.error)throw uploaded.error;
 const {error}=await db.rpc('register_document',{p_application:id,p_storage_path:path,p_filename:file.name.slice(0,180),p_mime:file.type,p_size:file.size,p_sha256:sha,p_category:String(f.get('category')),p_visibility:'broker_admin'});if(error)throw Error('Stored but registration failed; contact support before retrying');
 completed++;
 }catch(err){failures.push(file.name+': '+errText(err));}}
 if(completed)await openFile(id,false);
 notice(completed+' of '+files.length+' document(s) uploaded.'+(failures.length?' '+failures.join(' · '):' Pending verification.'),failures.length>0);
 if(!completed&&!failures.some(x=>x.includes('registration failed')))return;
 if(form.isConnected)form.reset();
 })};
 const picks=()=>[...document.querySelectorAll('#docList .doc-pick:not(:disabled)')];
 const updatePicks=()=>{const all=picks(),n=all.filter(x=>x.checked).length;$('selectedDocCount').textContent=n?String(n):'';$('shareDocs').disabled=n===0&&Boolean(a.submitted_at);$('selectAllDocs').disabled=all.length===0;$('selectAllDocs').checked=all.length>0&&n===all.length;$('selectAllDocs').indeterminate=n>0&&n<all.length;};
 picks().forEach(x=>x.onchange=updatePicks);$('selectAllDocs').onchange=e=>{picks().forEach(x=>x.checked=e.target.checked);updatePicks()};updatePicks();
 $('shareDocs').onclick=e=>{
  const ids=picks().filter(x=>x.checked).map(x=>x.value);
  if(!ids.length&&a.submitted_at)return;
  if(!a.submitted_at)return submitDeal(e.currentTarget,id,ids);
  if(!confirm('Share the selected documents with Admin?'))return;
  const button=e.currentTarget;
  return busyRun(null,async()=>{
   button.disabled=true;
   try{
    const result=await db.rpc('vfc_share_documents',{p_application:id,p_documents:ids});
    if(result.error)throw result.error;
    await refresh(false);
    notice(result.data+' new document(s) sent to Admin.');
   }finally{if(button.isConnected)updatePicks();}
  });
 };
 const dialog=$('docPreviewDialog'),previewBody=$('docPreviewBody'),previewOpen=$('openDocPreview');
 let previewGeneration=0,previewTask=null;
 let pnwPreviewUrl;
 function clearPreview(){
  if(pnwPreviewUrl){window.URL.revokeObjectURL(pnwPreviewUrl);pnwPreviewUrl=null;}
  previewGeneration++;
  if(previewTask){Promise.resolve(previewTask.destroy()).catch(()=>{});previewTask=null;}
  previewBody.replaceChildren();previewBody.classList.remove('is-pdf');
  previewOpen.removeAttribute('href');
 }
 $('closeDocPreview').onclick=()=>dialog.close();
 dialog.addEventListener('close',clearPreview);
 async function renderBrokerPdf(lib,base,url,isCurrent){
   lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
   const task=lib.getDocument({url,isEvalSupported:false,enableXfa:false,withCredentials:false});
   previewTask=task;
   const doc=await task.promise;
   if(!isCurrent())return;
   previewBody.replaceChildren();
   for(let n=1;n<=Math.min(doc.numPages,30);n++){
    if(!isCurrent())return;
    const page=await doc.getPage(n);
    if(!isCurrent())return;
    const viewport=page.getViewport({scale:1});
    const width=Math.max(100,previewBody.clientWidth-20);
    const scale=Math.min(2,Math.max(.5,width/viewport.width)*Math.min(window.devicePixelRatio||1,1.5));
    const vp=page.getViewport({scale});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    canvas.style.width=Math.min(viewport.width,width)+'px';
    canvas.setAttribute('aria-label','PDF page '+n);
    previewBody.append(canvas);
    await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
    page.cleanup();
   }
   if(doc.numPages>30&&isCurrent()){
    const note=document.createElement('p');
    note.textContent='First 30 pages shown. Open / Download for the full document.';
    previewBody.append(note);
   }
 }
 async function previewUrl(getUrl,name,mime){
  if(!dialog.isConnected)return;
  clearPreview();
  const generation=previewGeneration;
  const isCurrent=()=>previewGeneration===generation&&dialog.open&&dialog.isConnected;
  $('docPreviewTitle').textContent=name;
  const pdf=mime==='application/pdf'||/\.pdf$/i.test(name);
  previewBody.classList.toggle('is-pdf',pdf);
  previewBody.textContent=pdf?'Loading PDF…':'Loading document…';
  if(!dialog.open)dialog.showModal();
  const base='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.7.284/legacy/build/';
  const pdfLibrary=pdf?import(base+'pdf.min.mjs').catch(()=>null):null;
  try{
   const url=await getUrl();
   if(!isCurrent())return;
   previewOpen.href=url;
   if(pdf){
    const lib=await pdfLibrary;
    if(!isCurrent())return;
    if(!lib)throw Error('PDF viewer unavailable');
    await renderBrokerPdf(lib,base,url,isCurrent);
    return;
   }
   const image=document.createElement('img');
   image.src=url;image.alt=name;image.referrerPolicy='no-referrer';
   previewBody.replaceChildren(image);
  }catch{
   if(isCurrent())previewBody.textContent=previewOpen.hasAttribute('href')?'Preview could not load. Use Open / Download to view the document.':'Document unavailable. Close the preview and try again.';
  }
 }
 async function docUrl(doc,download=false){if(!doc||!['pending','clean'].includes(doc.scan_status))throw Error('Document unavailable');const r=await db.storage.from('application-documents').createSignedUrl(doc.storage_path,120,download?{download:doc.original_filename}:{});if(r.error)throw r.error;return r.data.signedUrl;}
 document.querySelectorAll('.doc-preview').forEach(button=>button.onclick=()=>busyRun(button,async()=>{const doc=detailData.docs.find(x=>x.id===button.dataset.id);void previewUrl(()=>docUrl(doc),doc.original_filename,doc.mime_type)}));
 document.querySelectorAll('.doc-download').forEach(button=>button.onclick=()=>busyRun(button,async()=>{const doc=detailData.docs.find(x=>x.id===button.dataset.id);const link=document.createElement('a');link.href=await docUrl(doc,true);link.rel='noopener noreferrer';link.click()}));
 document.querySelectorAll('.signed-preview').forEach(button=>button.onclick=()=>previewUrl(async()=>{const {data,error}=await db.functions.invoke('vfc-sign',{body:{action:'broker_download',signing_id:button.dataset.id}});if(error||!data?.url)throw error||Error('Signed PDF unavailable');return data.url;},'Signed Application.pdf','application/pdf'));

 if(signedPnw){
  $('downloadSignedPnw').onclick=()=>busyRun(null,()=>saveSealedPnw(signedPnw.id));
  $('previewSignedPnw').onclick=()=>previewUrl(async()=>{
   const file=await sealedPnwFile(signedPnw.id);
   if(request!==fileRequest||!dialog.open)return '';
   pnwPreviewUrl=window.URL.createObjectURL(file);
   return pnwPreviewUrl;
  },'Signed Personal Net Worth Statement.pdf','application/pdf');
 }
 // File opens in its own workspace; no scrolling below the Deals list.
}
let googleClient;
function googleAuth(){
 if(!googleClient)googleClient=window.supabase.createClient(URL,KEY,{auth:{
  storageKey:googleStorageKey,storage:googleStorage,flowType:'pkce',persistSession:true,
  autoRefreshToken:false,detectSessionInUrl:false
 }});
 return googleClient;
}
async function onboarding(action,params={}){
 const {data,error}=await db.rpc('vfc_broker_onboarding',{p_action:action,p_data:params});
 if(error)throw error;
 return data;
}
function setBrokerEmailSignup(open){
 $('loginPanel').dataset.mode=open?'email-signup':'login';
 $('brokerEmailSignupTitle').hidden=!open;
 $('brokerEmailSignupForm').hidden=!open;
 $('backToBrokerLogin').hidden=!open;
 $('loginForm').hidden=open;
 $('resetPassword').hidden=open;
 if(open)$('brokerEmailSignupForm').elements.email.focus();
}
$('openBrokerEmailSignup').onclick=()=>{
 notice('',false,true);
 setBrokerEmailSignup(true);
};
$('backToBrokerLogin').onclick=()=>{
 $('brokerEmailSignupForm').reset();
 notice('',false,true);
 setBrokerEmailSignup(false);
 $('brokerEmailLogin').open=true;
 $('loginEmail').focus();
};
$('brokerEmailSignupForm').onsubmit=e=>{
 e.preventDefault();
 const form=e.currentTarget;
 return busyRun(e.submitter,async()=>{
  const {email,password}=Object.fromEntries(new FormData(form));
  const {data,error}=await db.auth.signUp({
   email:String(email).trim(),password:String(password),
   options:{emailRedirectTo:location.origin+'/broker/',data:{vfc_broker_signup:true}},
  });
  if(error)throw error;
  form.reset();
  setBrokerEmailSignup(false);
  $('brokerEmailLogin').open=true;
  $('loginEmail').value=String(email).trim();
  if(data.session){await loadBrokerEntry();return;}
  notice('Check your inbox for a verification link. If you already have an account, sign in or reset your password.',false,true);
 });
};
function renderBrokerSignup(result){
 const archived=Boolean(user&&profile?.archived_at);const candidate=Boolean(user&&(archived||result?.eligible||result?.google)&&!authorized()&&profile?.role!=='admin');
 if(candidate)setBrokerEmailSignup(false);
 $('loginForm').hidden=candidate;
 $('resetPassword').hidden=candidate;
 $('brokerGoogleSignup').hidden=candidate;
 $('brokerGoogleConsent').hidden=candidate;
 $('brokerGmailSetupPending').hidden=true;
 $('brokerGoogleSwitch').hidden=!candidate;
 $('brokerAccessRequest').hidden=!candidate||archived||Boolean(result?.status);
 if(!candidate)return;
 if(archived){notice('This account was archived during the workspace reset. Choose Use Another Account to sign in or register with a different email. New broker accounts require Admin approval.',false,true);return;}
 if(!result?.status){
  $('brokerRequestName').value=user.user_metadata?.full_name||user.user_metadata?.name||'';
  notice('Enter your details to request broker access.',false,true);
  return;
 }
 const statusMessage={
  pending:'Your broker request is pending admin approval.',
  rejected:'Your broker request was declined. Contact VFC for help.',
  inactive:'Your broker access is inactive. Contact VFC for help.',
  approved:'This account has an earlier approval record, but broker access is currently inactive. Contact VFC Admin or use another account.',
 };
 notice(statusMessage[result.status]||'Contact VFC about your broker access.',false,true);
}
async function loadBrokerEntry(){
 await loadIdentity();
 if(recoveryOwner)return;
 if(!user||authorized()||profile?.role==='admin'){renderBrokerSignup(null);if(authorized())void setupGmailAfterLogin();else googleLoginGrant=null;return;}
 if(profile?.archived_at){googleLoginGrant=null;renderBrokerSignup(null);return;}
 const result=await onboarding('mine').catch(()=>null);
 renderBrokerSignup(result);
 if(result?.status==='pending')void setupGmailAfterLogin(true);
 else if(result?.status||!result?.google)googleLoginGrant=null;
}
async function finishGoogleSignup(){
 if(!googleCallback)return;
 const {data,error}=await googleAuth().auth.exchangeCodeForSession(entryUrl.searchParams.get('code'));
 entryUrl.searchParams.delete('code');
 history.replaceState(history.state,'',entryUrl.pathname+entryUrl.search+entryUrl.hash);
 if(error||!data.session)throw error||Error('Google sign-in could not be completed.');
 const {access_token,refresh_token,provider_refresh_token}=data.session;
 const response=await db.auth.setSession({access_token,refresh_token});
 if(response.error)throw response.error;
 let optedIn=false;try{optedIn=sessionStorage.getItem(googleSendIntentKey)==='yes';sessionStorage.removeItem(googleSendIntentKey);}catch{}
 if(optedIn&&typeof provider_refresh_token==='string'&&data.session.user?.id)googleLoginGrant={uid:data.session.user.id,refresh:provider_refresh_token};
}
$('brokerGoogleSignup').onclick=e=>busyRun(e.currentTarget,async()=>{
 const includeGmail=$('brokerGoogleSend').checked;
 try{sessionStorage.setItem(googleSendIntentKey,includeGmail?'yes':'no');}catch{}
 const {error}=await googleAuth().auth.signInWithOAuth({provider:'google',options:{
  redirectTo:location.origin+'/broker/',
  ...(includeGmail?{scopes:'https://www.googleapis.com/auth/gmail.send'}:{}),
  queryParams:includeGmail?{prompt:'select_account',access_type:'offline'}:{prompt:'select_account'},
 }});
 if(error){googleStorage.removeItem(googleVerifierKey);try{sessionStorage.removeItem(googleSendIntentKey);}catch{}throw error;}
});
$('brokerAccessRequest').onsubmit=e=>{
 e.preventDefault();
 const form=e.currentTarget;
 return busyRun(e.submitter,async()=>{
  const {name,phone}=Object.fromEntries(new FormData(form));
  const result=await onboarding('request',{name,phone});
  renderBrokerSignup(result);
  if(result.status==='pending')await setupGmailAfterLogin(true);
 });
};
$('brokerGoogleSwitch').onclick=e=>busyRun(e.currentTarget,async()=>{
 const {error}=await brokerSignOut({scope:'local'});
 if(error)throw error;
 await loadBrokerEntry();
 notice('',false,true);
});
async function brokerSignOut(options){
 googleLoginGrant=null;gmailSetupRevision++;
 if(user)try{sessionStorage.removeItem(gmailPromptKey(user.id));}catch{}
 brokerSigningOut=true;
 try{return await db.auth.signOut(options)}finally{brokerSigningOut=false}
}
$('brokerRecovery').onsubmit=e=>{
 e.preventDefault();
 const form=e.currentTarget;
 busyRun(e.submitter,async()=>{
  const password=form.elements.password.value;
  if(password.length<8||password!==form.elements.confirmation.value)throw Error('Enter two matching passwords of at least 8 characters.');
  const owner=recoveryOwner;
  const current=await db.auth.getUser();
  if(!owner||owner!==recoveryOwner||current.error||current.data?.user?.id!==owner)throw Error('This link has expired. Cancel and request a new reset link.');
  const {error}=await db.auth.updateUser({password});
  if(error)throw error;
  form.reset();form.hidden=true;recoveryOwner=null;setBrokerEmailSignup(false);
  await loadBrokerEntry();
  if(authorized())notice('Your password has been updated.');
 });
};
$('cancelRecovery').onclick=e=>busyRun(e.currentTarget,async()=>{
 const {error}=await brokerSignOut({scope:'local'});
 if(error)throw error;
 clearBrokerSession();
});
$('loginForm').onsubmit=async e=>{e.preventDefault();const button=e.submitter;await busyRun(button,async()=>{const {email,password}=Object.fromEntries(new FormData(e.currentTarget));const {error}=await db.auth.signInWithPassword({email:String(email).trim(),password:String(password)});if(error)throw error;$('loginForm').elements.password.value='';notice('',false,true);await loadBrokerEntry()})};
$('resetPassword').onclick=e=>busyRun(e.currentTarget,async()=>{const email=$('loginEmail').value.trim();if(!email||!$('loginEmail').checkValidity())throw Error('Enter a valid account email first.');const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/broker/'});if(error)throw error;notice('If the email belongs to an account, password reset instructions have been sent.',false,true)});
$('logout').onclick=e=>busyRun(e.currentTarget,async()=>{if(isEditingInfo()&&!confirm('Discard unsaved changes and log out?'))return;const {error}=await brokerSignOut();if(error)throw error;clearBrokerSession()});

function openMetric(key){if(working)return;metricFilter=key;statusFilter='all';productFilter='all';listSort='newest';$('search').value='';$('statusFilter').value='all';$('productFilter').value='all';$('sortFilter').value='newest';navigateWorkspace('deals');}

$('openSampleDecision').onclick=openSampleDecision;
$('closeSampleDecision').onclick=()=>navigateWorkspace('dashboard');
$('metrics').onclick=e=>{const b=e.target.closest('[data-metric]');if(b)openMetricPreview(b.dataset.metric);};
$('metricDialogClose').onclick=()=>closeMetricPreview();
$('metricDealDialog').addEventListener('close',()=>{modalMetric=null;metricFilter='all';render();});
$('metricDealDialog').addEventListener('click',e=>{if(e.target===$('metricDealDialog')){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMetricPreview();}});
$('metricDealList').onclick=e=>{
 const bell=e.target.closest('[data-deal-bell]'),b=e.target.closest('[data-id]');if((!bell&&!b)||working)return;
 const id=bell?bell.dataset.dealBell:b.dataset.id,category=modalMetric;closeMetricPreview();busyRun(null,async()=>{try{const a=apps.find(x=>x.id===id);const n=dashboardUpdates.find(x=>x.application_id===id&&!x.read_at&&notificationBucket(x,a)===category)||(bell?dealUnreadUpdate(id):null);if(n)await openNotification(n);else{await openFile(id);if(selected===id){if(category==='approved')selectFileTab('decision');else if(bell||category==='action'&&Number(chatCounts.get(id)?.unread||0)>0)selectFileTab('activity');else if(category==='action')selectFileTab('decision');}}}catch(err){selected=null;fileRequest++;$('detail').innerHTML='';showWorkspace('dashboard',false);throw err;}});
};
$('metricFilterChip').onclick=()=>{metricFilter='all';render();};
$('unreadOnly').onchange=e=>{unreadOnly=e.target.checked;renderDashboardNotifications();};

$('refreshNotifications').onclick=e=>{if(working)return;const b=e.currentTarget;busyRun(null,async()=>{b.disabled=true;b.setAttribute('aria-busy','true');try{await refresh(false);}finally{b.disabled=false;b.removeAttribute('aria-busy');}});};
$('metricUpdates').onclick=e=>{const b=e.target.closest('[data-notification]');if(!b||working)return;const n=dashboardUpdates.find(x=>x.id===b.dataset.notification);if(n){closeMetricPreview();busyRun(null,()=>openNotification(n));}};
async function openNotification(n){
 if(n.application_id){await openFile(n.application_id);if(selected!==n.application_id)return;if(n.event_type==='message_received')selectFileTab('activity');else if(isFinancingUpdate(n))selectFileTab('decision');}
 if(!n.read_at){const r=await db.rpc('mark_notification_read',{p_notification:n.id});if(r.error)throw r.error;n.read_at=new Date().toISOString();renderDashboardNotifications();}
 await refreshDashboardNotifications();
}
$('brokerBell').onclick=()=>{$('brokerBellPanel').hidden=!$('brokerBellPanel').hidden;};$('brokerBellPanel').onclick=e=>{const b=e.target.closest('[data-bell-id]');if(!b||working)return;const n=dashboardUpdates.find(x=>x.id===b.dataset.bellId);if(n){$('brokerBellPanel').hidden=true;busyRun(b,()=>openNotification(n));}};
$('dashboardNotifications').onclick=e=>{const b=e.target.closest('[data-notification]');if(!b||working)return;const n=dashboardUpdates.find(x=>x.id===b.dataset.notification);if(n)busyRun(b,()=>openNotification(n));};

$('newDealFromList').onclick=()=>navigateWorkspace('new');
const topHeader=document.querySelector('header.tfc-top');const fitRail=()=>{if(topHeader)$('appView').style.setProperty('--broker-header-height',Math.ceil(topHeader.getBoundingClientRect().height)+'px');};fitRail();if(window.ResizeObserver&&topHeader)new ResizeObserver(fitRail).observe(topHeader);else window.addEventListener('resize',fitRail);
$('cancelNew').onclick=()=>navigateWorkspace('deals');

document.querySelectorAll('[data-workspace]').forEach(b=>b.onclick=()=>navigateWorkspace(b.dataset.workspace));
document.addEventListener('keydown',e=>{const drawer=$('dealDrawer');if(e.key==='Escape'&&drawer&&!drawer.hidden){e.preventDefault();setDealDrawer(false,true);}});
const filterMenu=$('dealsFilters');
if(filterMenu){
 const closeFilters=()=>{filterMenu.open=false;filterMenu.querySelector('summary').focus({preventScroll:true});};
 $('applyFilters').onclick=closeFilters;
 document.addEventListener('click',e=>{if(filterMenu.open&&!filterMenu.contains(e.target))filterMenu.open=false;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&filterMenu.open){e.preventDefault();closeFilters();}});
}
$('search').oninput=render;
$('statusFilter').onchange=e=>{metricFilter='all';statusFilter=e.target.value;render()};
$('productFilter').onchange=e=>{productFilter=e.target.value;render()};
$('sortFilter').onchange=e=>{listSort=e.target.value;render()};
$('clearFilters').onclick=()=>{$('search').value='';$('statusFilter').value='all';$('productFilter').value='all';$('sortFilter').value='newest';metricFilter='all';statusFilter='all';productFilter='all';listSort='newest';render()};
$('refreshList').onclick=e=>{if(isEditingInfo()){notice('Save or cancel your changes before refreshing.',true);return;}return busyRun(e.currentTarget,async()=>{await refresh(false);notice('Application list updated.')});};
$('cards').onclick=e=>{const bell=e.target.closest('[data-deal-bell]');if(bell){if(working||isEditingInfo())return;const id=bell.dataset.dealBell;busyRun(null,async()=>{bell.disabled=true;try{const n=dealUnreadUpdate(id);if(n)await openNotification(n);else{await openFile(id);if(selected===id)selectFileTab('activity');}}catch(err){selected=null;fileRequest++;$('detail').innerHTML='';showWorkspace('deals',false);throw err;}finally{bell.disabled=false;}});return;}const b=e.target.closest('[data-id]');if(b&&isEditingInfo()){notice('Save or cancel your changes before opening another file.',true);return;}if(b&&!working)busyRun(b,async()=>{try{await openFile(b.dataset.id)}catch(err){selected=null;fileRequest++;$('detail').innerHTML='';showWorkspace('deals',false);throw err;}})};
function configureClientFields(form){
 const field=name=>form.elements.namedItem(name);
 field('business').maxLength=180;field('name').maxLength=150;
 field('employees').max=100000;field('revenue').max=10000000000;
 field('registrationYear').max=new Date().getUTCFullYear();
 if(field('requestedAmount'))field('requestedAmount').max=100000000;
 // Run before the submit handler. Native required checks alone accept whitespace.
 form.addEventListener('submit',event=>{
  const checks=[
   ['business',v=>v.length>=2,'Enter the legal business name using at least two characters.'],
   ['name',v=>v.length>=2,'Enter the client’s full name.'],
   ['email',v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v),'Enter a complete client email address.']
  ];
  for(const [key,valid,message] of checks){
   const input=field(key);
   if(input.disabled)continue;
   input.value=input.value.trim();
   if(!valid(input.value)){
    event.preventDefault();event.stopImmediatePropagation();
    input.setCustomValidity(message);input.reportValidity();input.setCustomValidity('');
    return;
   }
  }
 },true);
}
configureClientFields($('application'));
$('application').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;busyRun(e.submitter,async()=>{const f=new FormData(form);if(!f.get('email'))throw Error('Client email is required for secure intake.');const payload=Object.fromEntries(f.entries());payload.amount=payload.requestedAmount;delete payload.requestedAmount;const {data,error}=await db.rpc('broker_create_full_application',{p_payload:payload});if(error)throw error;notice('Application saved securely to your broker account.');form.reset();await refresh();await openFile(data)})};
let lastBrokerPoll=0,lastBrokerActivity=Date.now();
function brokerActivity(){lastBrokerActivity=Date.now()}
for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,brokerActivity,{passive:true});
async function syncPortal(force=false){
 const chatting=selected&&activeFileTab==='activity';
 const interval=chatting?5000:Date.now()-lastBrokerActivity<60000?15000:45000;
 if(document.hidden||!navigator.onLine||!authorized()||working||restoringWorkspace||chatPolling||Date.now()-lastBrokerPoll<(force?1500:interval))return;
 lastBrokerPoll=Date.now();chatPolling=true;
 const owner=user.id,revision=brokerRevision;
 const current=()=>authorized()&&user.id===owner&&revision===brokerRevision&&!working;
 try{
 const r=await db.from('applications').select('id,status,submitted_at').eq('broker_id',owner).is('archived_at',null).order('created_at',{ascending:false}).limit(250);
 if(r.error)throw r.error;
 if(!current())return;
 const rows=r.data||[],byId=new Map(apps.map(a=>[a.id,a]));
 let changed=false;
 if(rows.length!==apps.length||rows.some(row=>!byId.has(row.id))){
  const latest=await fetchBrokerApps(owner);
  if(!current())return;
  apps=latest;changed=true;
 }else for(const row of rows){
  const a=byId.get(row.id);
  if(a.status!==row.status||a.submitted_at!==row.submitted_at){Object.assign(a,row);changed=true;}
 }
 if(selected&&!apps.some(a=>a.id===selected)&&!isEditingInfo()&&!document.querySelector('dialog[open]')&&!$('messageForm')?.elements.body?.value.trim()&&!$('uploadForm')?.elements.file?.files?.length){
  selected=null;fileRequest++;$('detail').replaceChildren();showWorkspace('deals',false);
  notice('The previously opened file is no longer available.',true);
 }
 if(changed){renderDashboardNotifications();if(workspaceView==='dashboard'||workspaceView==='deals')render();}
 const opened=apps.find(a=>a.id===selected);if(opened&&$('openedFile')&&!isEditingInfo()&&!working){const editable=['draft','submitted','under_review','additional_documents_required','conditional_approval','approved'].includes(opened.status);const safeToRefresh=!document.querySelector('dialog[open]')&&!$('messageForm')?.elements.body?.value.trim()&&!$('uploadForm')?.elements.file?.files?.length&&!document.querySelector('#docList .doc-pick:checked')&&!$('copySigningLink')&&!isEditingInfo();
 if(safeToRefresh&&editable!==!!$('editClientInfo'))await openFile(opened.id,false);
 else if(safeToRefresh&&activeFileTab==='signing'){
 const request=fileRequest,id=opened.id;const result=await db.rpc('vfc_broker_signing_history',{p_application:id});if(!result.error&&authorized()&&user.id===owner&&selected===id&&fileRequest===request&&!working&&!isEditingInfo()&&!document.querySelector('dialog[open]')&&!$('copySigningLink')&&JSON.stringify(result.data||[])!==JSON.stringify(detailData?.signing||[]))await openFile(id,false);
 }
 }
 }catch(e){console.warn('Status sync failed',e.message);}
 finally{
  try{
   if(current())await Promise.allSettled([refreshDashboardNotifications(true),selected&&activeFileTab==='activity'?refreshDealChat(selected):refreshChatCounts(true),selected&&activeFileTab==='activity'?refreshDecision(selected):Promise.resolve()]);
  }finally{chatPolling=false;}
 }
}
function resumeBroker(){brokerActivity();void syncPortal(true)}
setInterval(syncPortal,5000);window.addEventListener('focus',resumeBroker);window.addEventListener('online',resumeBroker);document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeBroker()});
(async()=>{try{let googleError=null;try{await finishGoogleSignup();}catch(error){googleError=error;}await loadBrokerEntry();if(googleError&&!authorized()){$('brokerGoogleSend').checked=false;notice('Google sign-in could not be completed. Try again without Gmail permission, or use email sign-in.',true,true);}
 if(!authorized()&&!recoveryOwner&&!googleCallback&&(entryUrl.searchParams.has('error')||new URLSearchParams(entryUrl.hash.slice(1)).get('error'))){
  $('brokerGoogleSend').checked=false;
  history.replaceState(null,'',location.pathname);
  notice('Google authorization was not completed. You can sign in without Gmail and connect it later.',true,true);
 }
 if(!authorized()&&!recoveryOwner&&new URLSearchParams(entryUrl.hash.slice(1)).get('error_code')==='otp_expired'){
  history.replaceState(null,'',location.pathname+location.search);
  $('brokerEmailLogin').open=true;
  notice('This link has expired or was already used. Request a new link to continue.',true,true);
 }if(user&&['#gmail=connected','#gmail=failed'].includes(location.hash)){
 const connected=location.hash==='#gmail=connected';
 history.replaceState(null,'',location.pathname+location.search);
 if(authorized())notice(connected?'Gmail connected. Signing invitations will use your connected Google account.':'Gmail could not be connected. Try again from Settings.',!connected);
 else if(!$('brokerGoogleSwitch').hidden){
  const result=await onboarding('mine');
  if(result.status==='pending')notice(connected?'Gmail connected. Your broker request is pending admin approval.':'Your broker request is pending admin approval. You can connect Gmail from Settings after approval.',!connected,true);
 }
 }}catch(e){gate();notice('Unable to connect: '+errText(e),true,true)}finally{document.body.classList.remove('broker-starting');}})();
async function sealedPnwFile(id){
 const {data}=await db.auth.getSession();
 const token=data.session?.access_token;
 if(!token)throw Error('Sign in to open this statement.');
 const response=await fetch(URL+'/functions/v1/vfc-pnw-pdf',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id})});
 if(!response.ok)throw Error('The sealed statement could not be prepared. Please try again.');
 return response.blob();
}
async function saveSealedPnw(id){
 const url=window.URL.createObjectURL(await sealedPnwFile(id));
 const anchor=document.createElement('a');
 anchor.href=url;anchor.download='VFC-Personal-Net-Worth-Signed.pdf';anchor.click();
 setTimeout(()=>window.URL.revokeObjectURL(url),30000);
}
function renderPersonalNetWorth(app, details, panel) {
 const sections=[
  ['Personal Information',['Full Name','Statement Date','Date of Birth','Phone','Residential Address','Residence Status','Time at Address','Previous Address','Employer','Position','Time with Employer','Previous Employer','Primary Financial Institution','Number of Dependents']],
  ['Monthly Income & Expenses (CAD)',['Employment Income','Other Income','Housing Costs','Other Monthly Expenses']],
  ['Assets (CAD)',['Cash and Deposits','Investments and Registered Savings','Vehicles','Real Estate (Ownership Share)','Other Assets','Total Assets']],
  ['Liabilities (CAD)',['Credit Card Balances','Lines of Credit','Personal Loans','Vehicle Loans or Leases','Mortgages (Ownership Share)','Other Liabilities','Total Liabilities','Total Monthly Debt Payments','Net Worth (Assets Less Liabilities)']],
  ['Canadian Real Estate',['Property 1: Address','Property 1: Estimated market value ($)','Legacy property 1 payment (not collected)','Property 2: Address','Property 2: Estimated market value ($)','Legacy property 2 payment (not collected)']],
  ['Declarations (Enter Yes or No and Details)',['Bankruptcy','Outstanding Income Taxes','Claims or Lawsuits','Deferred Property Taxes','Repossession','Guarantees or Other Contingent Liabilities','Additional Details']]
 ];
 const form=document.createElement('form');
 form.className='file-inline-form';
 form.addEventListener('submit',event=>event.preventDefault());
 const grid=document.createElement('div');
 grid.className='file-info-grid';
 const fields=sections.map(([title,labels],groupIndex)=>{
  const group=document.createElement('fieldset');
  group.className='file-section';
  group.innerHTML='<h3>'+esc(title)+'</h3>';
  const entries=labels.map((label,index)=>{
   const row=document.createElement('div');
   const initial={'Full Name':app.clients?.full_name,'Phone':app.clients?.phone,'Date of Birth':details.owner_date_of_birth,'Residential Address':details.owner_address,'Statement Date':new Date().toLocaleDateString('en-CA')}[label]||'';
   row.innerHTML=editableInfoRow(label,'pnw-'+groupIndex+'-'+index,initial);
   const fieldRow=row.firstElementChild,input=fieldRow.querySelector('input');
   input.maxLength=180;
   input.autocomplete='off';
   if(groupIndex===4&&(index===2||index===5)){fieldRow.hidden=true;fieldRow.style.display='none';input.value='';}
   group.append(fieldRow);
   return {label,input,read:fieldRow.querySelector('.inline-read'),field:fieldRow.querySelector('.inline-field')};
  });
  grid.append(group);
  return entries;
 });
 form.append(grid);
 const actions=document.createElement('div');
 actions.className='broker-actions pnw-form-actions';
 actions.innerHTML='<button type="button" class="btn" aria-label="Download Fillable PDF">Download Fillable PDF</button>';
 const send=document.createElement('button');
 send.type='button';
 send.className='btn secondary';
 send.textContent='Send to Client to Fill & Sign';send.setAttribute('aria-label','Send to Client to Fill & Sign');
 const signedCopy=document.createElement('button');
 signedCopy.type='button';
 signedCopy.className='btn secondary';
 signedCopy.textContent='Download Signed Statement';signedCopy.setAttribute('aria-label','Download Signed Statement');
 signedCopy.hidden=true;
 actions.append(send,signedCopy);
 const status=document.createElement('p');
 status.setAttribute('role','status');
 form.append(actions,status);
 panel.append(form);
 $('editClientForm').querySelector('.file-info-toolbar').insertAdjacentHTML('beforeend','<div class="inline-edit-actions pnw-toolbar-actions"><button type="button" class="btn secondary" id="editPnw" aria-label="Edit personal net worth statement" title="Edit personal net worth statement" style="align-items:center;justify-content:center;width:34px;height:34px;padding:0;color:#292929;background:#fff;border:1px solid #ccc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5L9 20l-6 1 1-6L16 3Z"/><path d="m13 6 5 5"/></svg></button><button type="button" class="btn secondary" id="cancelPnwEdit" hidden>Cancel</button><button type="button" class="btn" id="donePnwEdit" hidden>Save</button></div>');
 const edit=$('editPnw'),cancel=$('cancelPnwEdit'),done=$('donePnwEdit');
 const inputs=fields.flat().map(({input})=>input);
 let previousValues=[];
 function setPnwEditing(editing){
  form.classList.toggle('is-editing',editing);
  fields.flat().forEach(({input,read,field})=>{
   input.disabled=!editing;read.hidden=editing;field.hidden=!editing;
   read.textContent=input.value||'—';
   read.title=read.textContent;
  });
  edit.hidden=editing;
  cancel.hidden=!editing;
  done.hidden=!editing;
 }
 setPnwEditing(false);
 edit.onclick=()=>{
  previousValues=inputs.map(input=>input.value);
  setPnwEditing(true);
  inputs[0]?.focus();
 };
 cancel.onclick=()=>{
  inputs.forEach((input,index)=>{input.value=previousValues[index];});
  setPnwEditing(false);
  edit.focus();
 };
 done.onclick=()=>{
  setPnwEditing(false);
  edit.focus();
 };
 let signedRecord=null;
 db.rpc('vfc_pnw_latest_signed',{p_application:app.id}).then(({data,error})=>{
  if(!error&&data){signedRecord=data;signedCopy.hidden=false;}
 });
 send.onclick=async()=>{
  if(!app.clients?.email){status.textContent='Add a client email address before sending.';return;}
  if(!confirm('Send the Personal Net Worth link to '+app.clients.email+'?'))return;
  send.disabled=true;
  status.textContent='Sending the link…';
  try{
   const connection=await gmail('status');
   if(!connection.email)throw Error('Connect Gmail in Settings before sending.');
   const {data,error}=await db.rpc('vfc_pnw_create',{p_application:app.id,p_values:inputs.map(input=>input.value)});
   if(error)throw error;
   const result=await gmail('send_pnw_invitation',{request_id:data.id,token:data.token});
   if(result.email_status!=='sent')throw Error('Delivery could not be confirmed. Check Gmail Sent before retrying.');
   status.textContent='Sent to '+app.clients.email+'. The link expires in 72 hours.';
  }catch(error){status.textContent=errText(error);}
  finally{send.disabled=false;}
 };
 actions.querySelector('button').onclick=()=>downloadPnw();
 signedCopy.onclick=()=>busyRun(null,()=>saveSealedPnw(signedRecord.id));
 function downloadPnw(signed){
  try{
   if(window.vfcPnwTemplate&&(!signed||signed.values.length===183)){
    window.vfcPnwTemplate.download(signed?.values||inputs.map(input=>input.value),signed);
    status.textContent='PDF downloaded.';
    return;
   }
   const {jsPDF}=window.jspdf;
   const doc=new jsPDF({unit:'pt',format:'letter'});
   const width=doc.internal.pageSize.getWidth();
   let y;
   function startPage(){
    doc.setTextColor(38);
    doc.setFontSize(10);
    doc.text('VANCOUVER FINANCE COMPANY INC.',38,42);
    doc.setFont('times','normal');
    doc.setFontSize(24);
    doc.text('Personal Net Worth Statement',38,69);
    doc.setFont('helvetica','normal');
    y=100;
   }
   function field(name,label,value,x,w){
    doc.setFontSize(9);
    doc.text(label,x,y);
    doc.setDrawColor(170);
    doc.rect(x,y+5,w,23);
    const field=new doc.AcroFormTextField();
    field.fieldName=name;
    field.Rect=[x+1,y+6,w-2,21];
    field.fontSize=9;
    field.maxLength=180;
    field.value=value;
    if(signed)field.readOnly=true;
    doc.addField(field);
   }
   let signedIndex=0;
   const gap=14, half=(width-76-gap)/2;
   function drawSection(sectionIndex,x,w,columns=1,lineHeight=39){
    doc.setFont('helvetica','bold');
    doc.setFontSize(12);
    doc.text(sections[sectionIndex][0],x,y);
    doc.setFont('helvetica','normal');
    y+=21;
    const fieldWidth=(w-(columns-1)*gap)/columns;
    fields[sectionIndex].forEach(({label,input},index,entries)=>{
     field('pnw_'+sectionIndex+'_'+index,label,signed?signed.values[signedIndex++]:input.value,x+(index%columns)*(fieldWidth+gap),fieldWidth);
     if(index%columns===columns-1||index===entries.length-1)y+=lineHeight;
    });
    y+=9;
   }
   startPage();
   drawSection(0,38,width-76,2);
   drawSection(1,38,width-76,2);
   doc.addPage();
   startPage();
   const netWorthTop=y;
   drawSection(2,38,half);
   const assetsEnd=y;
   y=netWorthTop;
   drawSection(3,38+half+gap,half);
   y=Math.max(assetsEnd,y);
   drawSection(4,38,width-76,2);
   doc.addPage();
   startPage();
   drawSection(5,38,width-76,2);
   doc.setFontSize(12);
   doc.setFont('helvetica','bold');
   doc.text('Consent and Signature',38,y);
   y+=19;
   doc.setFontSize(9);
   doc.setFont('helvetica','normal');
   const consentText=signed?.consent||"I certify that this statement is true, correct, and complete. I agree to sign it electronically.\n\nEach person signing below declares that all information provided in this Business Financing Application is true, accurate, and complete.\nI/We authorize Vancouver Finance Company Inc., its affiliated companies, partner lenders, funding providers, Authorized Agents, and designated representatives — including, but not limited to, Merchant Growth, Sheaves Capital, KM Capital, Canacap Funding, Journey Capital, iCapital, Vancity, and Xuper Funding — to obtain, verify, exchange, and disclose personal, business, financial, banking, and credit information as reasonably required to assess, arrange, obtain, or service financing or other financial products on my/our behalf.\nI/We authorize Vancouver Finance Company Inc. and its designated representatives to obtain credit bureau reports and, where reasonably required in connection with my/our financing request, additional credit reports or credit-monitoring information for up to 12 months from the date of this consent. I/We also consent to being contacted by Vancouver Finance Company Inc. by email, telephone, text message, or other electronic means regarding my/our application, financing opportunities, products, services, renewals, updates, and related financial information. Marketing consent may be withdrawn at any time, subject to communications otherwise permitted or required by law. I/We agree that an electronic or photocopied version of this consent shall have the same validity as the original.\nI/We acknowledge and authorize Vancouver Finance Company Inc. to use the information and documents provided for AI-assisted financial assessment and the development, testing, and improvement of its artificial intelligence models using appropriately anonymized information, subject to applicable privacy laws and data protection safeguards.\nI/We consent to the collection, use, and disclosure of my/our personal and business information in accordance with Vancouver Finance Company Inc.’s Privacy & Consent Policy, available at https://vancouverfinancecompany.com/privacy-and-consent";
   for(const paragraph of consentText.split(/\n+/)){
    const lines=doc.splitTextToSize(paragraph,width-76);
    doc.text(lines,38,y,{lineHeightFactor:1.28});
    y+=lines.length*11.52+7;
   }
   y+=8;
   if(signed){
    const signature=doc.splitTextToSize('Electronically signed by '+signed.signature,width-76);
    doc.text(signature,38,y);
    doc.text('Signed at '+new Date(signed.signed_at).toISOString(),38,y+signature.length*12+3);
   }else doc.text('Signature: _______________________________________     Date: __________________',38,y);
   doc.save(signed?'VFC-Personal-Net-Worth-Signed.pdf':'VFC-Personal-Net-Worth.pdf');
   status.textContent='PDF downloaded.';
  }catch(error){status.textContent='Could not generate the PDF. '+errText(error);}
 };
}
})();
