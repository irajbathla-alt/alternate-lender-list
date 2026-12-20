import {conversationPractice} from './conversation.js?v=train1';
export function voicePanel(root,db,esc,leads,current){
 let state,selected='',demo={},busy=false;
 const get=s=>root.querySelector(s);
 const format=d=>new Date(d).toLocaleString('en-CA',{timeZone:'America/Vancouver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' PT';
 async function invoke(body){
  const {data,error}=await db.functions.invoke('vfc-voice',{body});
  if(error)throw Error((await error.context?.json?.().catch(()=>null))?.error||'Voice service unavailable.');
  if(!current()||!data)throw Error('Please sign in again.');
  return data;
 }
 const mic=conversationPractice(root,invoke,current);
 function render(){
  const list=leads().filter(r=>r.stage!=='archived');
  const s=state;
  root.innerHTML=`<div class="vv-card"><div class="vv-line"><strong>AI Receptionist</strong><button data-v="refresh">Refresh</button></div>
  <p>${s.live?'Inbound Enabled':'Phone Line Off'} · ${s.outbound?'Callbacks Enabled':'Callbacks Off'} · ${s.transfer&&s.live?'Transfer Configured':'Transfer Off'}</p>
  ${s.live?'':'<p>Connect a Twilio voice number to take calls. Practice works while the line is off.</p>'}
  <div style="display:grid;gap:10px;min-width:0"><strong>Voice Training</strong>
  <p>You’re the advisor. The AI plays a restaurant owner. Speak Punjabi, English or both. Use fictional details only.</p>
  <p>Both modes send audio to OpenAI and use paid API time for up to three minutes. Train Voice also transcribes your lines. VFC saves only examples you approve. No calls or lead updates.</p>
  <div class="vg-actions"><button class="vg-primary" data-v="talk" data-mic="start">Train Voice</button><button data-v="test" data-mic="test">Test AI</button><button data-v="end" data-mic="end" hidden>End Session</button></div>
  <p role="status" data-mic="status">Choose Test AI to play the customer and hear your saved lessons.</p>
  <details data-mic="review"><summary>Review Your Lines</summary>
  <div style="display:grid;gap:10px">
  <p>Choose a line or type one. Correct the wording and remove personal details before saving. Unsaved lines clear when you leave or start again.</p>
  <div data-mic="lines" style="display:grid;gap:6px;max-height:180px;overflow:auto"></div>
  <label>Topic<select data-mic="topic">${['Opening','Business History','Revenue','Credit','Funding Needs','Objections','Next Steps'].map(t=>'<option>'+t+'</option>').join('')}</select></label>
  <label>Your Example<textarea maxlength="320" rows="3" data-mic="example" placeholder="How would you ask this question?"></textarea></label>
  <button data-v="saveLesson" class="vg-primary">Approve &amp; Save Lesson</button></div></details>
  <p role="status" data-mic="notice"></p>
  <details><summary>Saved Lessons (<span data-mic="count"></span>)</summary><div data-mic="saved"></div></details></div>
  <details><summary>Practice a Call</summary>
  <p>Use the keypad or type a fictional reply. No calls, bookings or changes to leads. Speech classification may use OpenAI.</p>
  <p class="vv-response" aria-live="polite"></p>
  <div class="vg-actions"><button data-v="hear">Listen</button><button data-v="reset">Restart</button></div>
  <form data-vform="practice"><label>Your Reply<input name="answer" required maxlength="200" placeholder="Enter 1 to begin or 2 for Punjabi"></label><button>Reply</button></form></details></div>
  <div class="vv-card"><strong>Advisor Appointments</strong><p>Offer a 30-minute phone appointment. Enter your device’s local time. Saved times display in Vancouver time. This calendar is separate from your personal calendar.</p>
  <form data-vform="slot"><label>Available Time<input type="datetime-local" name="starts" step="1800" required></label><button>Add Time</button></form>
  ${s.times.map(t=>`<div class="vv-line">${format(t.starts)} ${t.booked?esc(t.vfc_voice_calls?.phone)+' · Booked':'<button data-v="remove" data-time="'+esc(t.starts)+'">Remove</button>'}</div>`).join('')}
  </div>
  <div class="vv-card"><strong>Lead Callbacks</strong>
  <p>One confirmed call per permission record. Weekdays from 10 AM to 2 PM Vancouver time. Check local calling hours and consent first.</p>
  <label>Saved Business<select id="vv-lead"><option value="">Choose a Business</option>${list.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.business)+' · '+esc(r.city)+'</option>').join('')}</select></label>
  <div id="vv-records"></div>
  <details><summary>Record Express Permission</summary>
  <form data-vform="consent">
  <label>Authorized Canadian Number<input type="tel" required name="phone" placeholder="+1"></label>
  <label>Date Granted<input type="date" name="granted" required></label>
  <label>Evidence Reference<input name="evidence" required minlength="12" maxlength="400" placeholder="Source and reference to saved authorization"></label>
  <label class="vv-check"><input required type="checkbox" name="express">I verified express permission for Vancouver Finance Company Inc. to make automated AI marketing calls to this specific number. A public listing or newsletter opt-in is insufficient.</label>
  <button>Save Permission</button></form></details>
  <details><summary>Do Not Call</summary><form data-vform="block"><label>Block Number Across Voice Callbacks<input name="phone" type="tel" required placeholder="+1"></label><button>Block Number</button></form></details></div>
  <div class="vv-card"><strong>Recent Calls</strong>
  ${s.calls.map(c=>`<div class="vv-row"><b>${esc(leads().find(l=>l.id===c.lead)?.business||c.phone)}</b> · ${format(c.created_at)}<p>${c.inbound?'Inbound':'Outbound'} · ${esc(c.phone)} · ${esc(c.status)}</p><p>${esc([c.topic,c.outcome,s.blocks.some(x=>x.phone===c.phone)?'Blocked':''].filter(Boolean).join(' · '))}</p>${!s.blocks.some(x=>x.phone===c.phone)?'<button data-v="block" data-phone="'+esc(c.phone)+'">Do Not Call</button>':''}</div>`).join('')||'<p>No calls yet.</p>'}</div>
  <p class="vv-msg" role="status"></p>`;
  get('#vv-lead').value=selected;
  get('#vv-lead').onchange=e=>{selected=e.target.value;get('[data-vform=consent]').reset();records();};
  records();reset();showLessons();
 }
 const part=k=>get('[data-mic="'+k+'"]');
 function showLessons(){
  const list=state.lessons||[];
  part('count').textContent=list.length;
  part('saved').innerHTML=list.map((l,i)=>`<div style="overflow-wrap:anywhere"><b>${esc(l.topic)}</b><p>${esc(l.example)}</p><div class="vg-actions"><button data-v="editLesson" data-i="${i}">Edit</button><button data-v="forgetLesson" data-i="${i}">Remove</button></div></div>`).join('')||'<p>Save one example for each topic. Test AI uses your saved wording as a guide.</p>';
 }
 async function lesson(action,i){
  if(busy||!current())return;
  const old=state.lessons?.[i];
  if(action==='editLesson'){
   part('review').open=true;part('topic').value=old.topic;part('example').value=old.example;part('example').focus();return;
  }
  const saving=action==='saveLesson',topic=saving?part('topic').value:old.topic;
  const example=saving?part('example').value.trim():undefined;
  if(saving&&example.length<3){part('notice').textContent='Choose or enter a line first.';return;}
  if(!saving&&!confirm('Remove the saved '+topic+' example?'))return;
  if(saving&&state.lessons?.some(l=>l.topic===topic)&&!confirm('Replace the saved '+topic+' example?'))return;
  busy=true;root.inert=true;
  try{
   const result=await invoke({action,topic,example,confirm:true});
   if(!Array.isArray(result.lessons))throw Error('Could not verify your changes.');
   state.lessons=result.lessons;showLessons();
   if(saving)part('example').value='';
   part('notice').textContent=saving?topic+' saved. Choose Test AI to try it.':topic+' removed.';
  }catch(e){if(part('notice'))part('notice').textContent=e.message;}
  finally{busy=false;root.inert=false;}

 }
 function records(){
  get('#vv-records').innerHTML=state.permissions.filter(r=>r.lead===selected).map(r=>{
   const label=state.blocks.some(b=>b.phone===r.phone)?'Blocked':state.calls.some(c=>c.permission===r.id)?'Used':!state.outbound?'Calling Off':!state.open?'Outside Hours':'';
   return '<div class="vv-line">'+esc(r.phone)+' · '+esc(r.granted)+' '+(label||'<button data-v="dial" data-id="'+esc(r.id)+'">Call Now</button>')+'</div>';
  }).join('');
 }
 function reset(){demo={lang:'en',phase:'welcome',text:state.welcome};get('.vv-response').textContent=demo.text;get('[data-vform=practice]').hidden=false;}
 function stop(){mic.stop();if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel();}
 async function perform(body){
  if(busy||!current())return;
  busy=true;root.setAttribute('aria-busy','true');root.inert=true;
  try{
   if(body.action==='practice'){
    const r=await invoke(body);
    demo={...demo,...r};get('.vv-response').textContent=demo.text;
    get('[data-vform=practice]').reset();get('[data-vform=practice]').hidden=r.phase==='end';
    return;
   }
   if(body.action!=='refresh')await invoke(body);
   state=await invoke({action:'status'});render();
   if(body.action!=='refresh')get('.vv-msg').textContent=body.action==='dial'?'Call requested. Refresh to check the outcome.':'Saved.';
  }catch(e){
   if(!get('.vv-msg'))root.innerHTML='<button data-v="refresh">Retry</button><p class="vv-msg"></p>';
   get('.vv-msg').textContent=e.message;
  }finally{root.inert=false;root.removeAttribute('aria-busy');busy=false;}
 }
 root.onsubmit=e=>{
  e.preventDefault();stop();
  const action=e.target.dataset.vform, b=Object.fromEntries(new FormData(e.target));
  if(action==='practice')return perform({action,lang:demo.lang,phase:demo.phase,key:/^[0-9]$/.test(b.answer)?b.answer:'',speech:b.answer});
  if(action==='slot')return perform({action,starts:new Date(b.starts).toISOString()});
  const phone='+1'+b.phone.replace(/\D/g,'').replace(/^1/,'');
  if(action==='block'&&!confirm('Block all voice callbacks to '+phone+'?'))return;
  if(action==='consent'&&!selected){get('.vv-msg').textContent='Choose a saved business first.';return;}
  perform({...b,action,lead:selected,phone,express:b.express==='on'});
 };
 root.onclick=e=>{
  const button=e.target.closest('[data-v]');if(!button)return;
  stop();const {v:action,id,time,phone}=button.dataset;
  if(action.endsWith('Lesson'))return lesson(action,button.dataset.i);
  if(action==='talk'||action==='test')return mic.start(action==='talk');
  if(action==='end')return;
  if(action==='reset')return reset();
  if(action==='hear'){
   if(!window.speechSynthesis){get('.vv-msg').textContent='Speech unavailable on this device.';return;}
   const u=new SpeechSynthesisUtterance(demo.text);u.lang=demo.lang==='pa'?'pa-IN':'en-CA';speechSynthesis.speak(u);return;
  }
  if(action==='dial'){
   const r=state.permissions.find(p=>p.id===id&&p.lead===selected);
   if(!r||!confirm('Place a live AI financing call now to '+r.phone+'? Confirm current consent, Canadian location and local calling hours. Carrier charges apply.'))return;
   return perform({action,phone:r.phone,lead:selected,permission:id,confirm:true});
  }
  if(action==='block'&&!confirm('Block all voice callbacks to '+phone+'?'))return;
  perform({action,starts:time,phone});
 };
 return {stop,open(id=''){if(busy)return;selected=id;root.textContent='Loading Voice…';return perform({action:'refresh'});}};
}
