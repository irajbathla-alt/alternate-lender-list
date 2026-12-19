(() => {
"use strict";
const $=id=>document.getElementById(id),root=$("app"),rail=$("vfcRailEligibility"),dialog=$("vfcEligibilityDialog");
if(!root||!rail||!dialog)return;
let filter="new",page=0,total=0,busy=false,activeEpoch=0,summaryPending=false;
const visible=()=>!root.hidden;
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
const money=v=>v!==""&&v!==null&&v!==undefined&&Number.isFinite(Number(v))?new Intl.NumberFormat("en-CA",{style:"currency",currency:"CAD",maximumFractionDigits:0}).format(Number(v)):"—";
const date=v=>v?new Date(v).toLocaleString("en-CA",{dateStyle:"medium",timeStyle:"short"}):"—";
const notice=(s)=>$("elgNotice").textContent=s;
const table="vfc_eligibility_inquiries";
function checked(result){if(result.error)throw Error(result.error.message);return result;}
async function request(path,body){
 if(path==="review")return checked(await db.rpc("vfc_review_eligibility",{p_id:body.id})).data;
 const countQuery=db.from(table).select("id",{count:"exact",head:true}).is("reviewed_at",null);
 if(path==="summary")return {new_count:checked(await countQuery).count};
 let query=db.from(table).select("id,created_at,business_name,client_name,email,phone,assessment,reviewed_at",{count:"exact"});
 if(filter==="new")query=query.is("reviewed_at",null);
 const [rows,summary]=await Promise.all([query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*40,page*40+39),countQuery]);
 return {rows:checked(rows).data.map(row=>({...row,status:row.reviewed_at?"reviewed":"new"})),total:rows.count,new_count:checked(summary).count};
}
function count(n){
 n=Number(n)||0;$("elgCount").textContent=n;$("elgBadge").textContent=n>99?"99+":String(n);$("elgBadge").hidden=n===0;
 rail.setAttribute("aria-label","Eligibility inquiries, "+n+" new");
}
function value(a,k){return a[k]||"—"}
function showRows(rows){
 const list=$("elgRows");list.replaceChildren();
 if(!rows.length){list.append(make("p",filter==="new"?"No new eligibility inquiries.":"No submitted eligibility inquiries yet."));return}
 for(const row of rows){
  const a=row.assessment||{},card=make("details",undefined,"elg-row"),summary=make("summary",undefined,"elg-summary");
  const left=make("div"),mid=make("div"),right=make("div");
  left.append(make("div",row.business_name||"Business inquiry","elg-title"),make("span",row.client_name+" · "+date(row.created_at),"elg-sub"));
  const range=money(a.prequalified_amount);
  mid.append(make("div",range,"elg-amount"),make("span","Preliminary estimate","elg-sub"));
  right.append(make("span",row.status==="new"?"New":"Reviewed","elg-status "+row.status),make("span","View details ▾","elg-sub"));summary.append(left,mid,right);card.append(summary);
  const dl=make("dl",undefined,"elg-detailgrid");
  const detail=(label,v)=>{const field=make("div");field.append(make("dt",label),make("dd",v||"—"));dl.append(field)};
  for(const [label,v] of [["Email",row.email],["Phone",row.phone],["Business industry",value(a,"industry")],["Time in business",value(a,"time_in_business")],["Monthly revenue",money(a.monthly_revenue)],["Estimated credit range",value(a,"credit_score")],["Recent NSFs",value(a,"nsf_last_3_months")],["Overdrawn balances",value(a,"overdrawn_balances")],["Existing financing",value(a,"active_financing")],["Sales trend",value(a,"sales_trend")]])detail(label,v);
  card.append(dl);
  const actions=make("div",undefined,"elg-detail-actions");actions.append(make("span",row.reviewed_at?"Reviewed "+date(row.reviewed_at):"Self-reported data. Advisor review required.","elg-sub"));
  if(row.status==="new"){const button=make("button","Mark Reviewed","btn secondary");button.type="button";button.addEventListener("click",async()=>{button.disabled=true;try{await request("review",{id:row.id});await load();}catch(e){notice(e.message);button.disabled=false;}});actions.append(button);}
  card.append(actions);list.append(card);
 }
}
function pages(){const first=total?page*40+1:0,last=Math.min((page+1)*40,total);$("elgPage").textContent=first+"–"+last+" of "+total;$("elgPrev").disabled=busy||page===0;$("elgNext").disabled=busy||last>=total;}
async function load(){
 if(!visible()||!dialog.open||busy)return;
 busy=true;const epoch=activeEpoch;notice("Loading inquiries…");pages();$("elgRefresh").disabled=true;
 try{const data=await request("list");if(epoch!==activeEpoch||!visible()||!dialog.open)return;
  total=data.total||0;if(page>0&&page*40>=total){page=Math.max(0,Math.ceil(total/40)-1);busy=false;await load();return}
  count(data.new_count);showRows(data.rows||[]);notice("");
 }catch(e){if(epoch===activeEpoch)notice(e.message);}
 finally{if(epoch===activeEpoch){busy=false;$("elgRefresh").disabled=false;pages()}}
}
async function refreshCount(){if(!visible()||summaryPending||dialog.open)return;summaryPending=true;const epoch=activeEpoch;try{const d=await request("summary");if(epoch===activeEpoch&&visible())count(d.new_count)}catch{/* do not interrupt application work */}finally{summaryPending=false}}
function close(){if(dialog.open)dialog.close()}
rail.addEventListener("click",()=>{if(!visible())return;if(!dialog.open)dialog.showModal();page=0;filter="new";for(const b of dialog.querySelectorAll("[data-elg-filter]"))b.setAttribute("aria-pressed",b.dataset.elgFilter===filter?"true":"false");load()});
$("vfcEligibilityClose").addEventListener("click",close);
dialog.addEventListener("close",()=>{activeEpoch++;busy=false;$("elgRefresh").disabled=false;$("elgRows").replaceChildren();notice("");});
$("elgRefresh").addEventListener("click",load);
for(const b of dialog.querySelectorAll("[data-elg-filter]"))b.addEventListener("click",()=>{if(busy)return;filter=b.dataset.elgFilter;page=0;for(const peer of dialog.querySelectorAll("[data-elg-filter]"))peer.setAttribute("aria-pressed",peer===b?"true":"false");load()});
$("elgPrev").addEventListener("click",()=>{if(!busy&&page>0){page--;load()}});
$("elgNext").addEventListener("click",()=>{if(!busy&&(page+1)*40<total){page++;load()}});
new MutationObserver(()=>{if(visible())refreshCount();else{activeEpoch++;close();count(0);$("elgRows").replaceChildren()}}).observe(root,{attributes:true,attributeFilter:["hidden"]});
$("logout")?.addEventListener("click",()=>{activeEpoch++;close();count(0);$("elgRows").replaceChildren()});
setInterval(()=>{if(visible()&&document.visibilityState==="visible"){if(dialog.open){}else refreshCount()}},45000);
if(visible())refreshCount();
})();