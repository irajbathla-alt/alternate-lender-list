/* Product-defined traditional/functional screening. Not classical validated weights. */
(function(root){
const criteria=[
 ['entrance','Entrance direction','traditional','VASTU-135','Gobhila: E/N/S; west/back unresolved'],
 ['kitchen','Kitchen direction','traditional','VASTU-024','BS 52.116: SE; Mānasāra 36.26: N/NE or Parjanya (named plot not evaluated)'],
 ['drainage','Direction of site runoff','traditional','VASTU-133','Gobhila IV.7.3: E/N; measured runoff only'],
 ['sleep','Bed head direction','traditional','VASTU-094','South shared; west disputed; actual head bearing only'],
 ['connection','Kitchen–dining access','functional','VASTU-034','Actual convenient access; no distance threshold'],
 ['site','Observed site condition','functional','VASTU-001','Independent site inspection; no symbolic soil tests'],
 ['masonry','Observed masonry condition','functional','VASTU-037','Independent inspection; no structural certification'],
 ['timber','Observed timber condition','functional','VASTU-038','Independent inspection; no ritual remedies'],
 ['comfort','Sleeping thermal comfort','functional','VASTU-095','Observed excessive heat/cold only'],
 ['daylight','Dining air and daylight','functional','VASTU-096','Actual admission of air and sunlight'],
 ['circulation','Privacy and circulation','functional','VASTU-039','Observed functional use; no directional inference'],
 ['door','Entrance condition','functional','VASTU-104','Observed condition; no modern code inference']
].map(([id,label,group,rule,source])=>({id,label,group,rule,source}));
const bases={
 entrance:['plan_geometry'],kitchen:['plan_geometry'],connection:['plan_geometry'],drainage:['grading_survey','measured_site_runoff'],sleep:['observed_furnishing'],
 site:['inspection'],masonry:['inspection'],timber:['inspection'],comfort:['actual_observation','occupant_report'],daylight:['actual_observation','measured_observation'],
 circulation:['actual_observation','occupant_report'],door:['inspection','condition_photo']
};
const hasText=s=>typeof s==='string'&&s.trim().length>0&&s.length<=2000;
const directional=new Set(['entrance','kitchen','sleep','drainage']);
function supported(id,v){
 if(!v||!hasText(v.evidence)||!bases[id].includes(v.basis)||!hasText(v.sourceRef))return false;
 if(id==='kitchen'&&v.coverage!=='traced_room_boundary')return false;
 if(!directional.has(id))return true;
 if(v.north?.status==='survey_verified')return hasText(v.north.sourceRef);
 if(!['entrance','kitchen'].includes(id)||v.north?.status!=='plan_corroborated')return false;
 return hasText(v.north.sourceRef)&&Number.isFinite(v.north.differenceDeg)&&v.north.differenceDeg>=0&&v.north.differenceDeg<=8;
}

function evaluate(observations,profile='bs'){
 if(!['bs','manasara'].includes(profile))throw Error('Unknown source profile');
 const o=observations&&typeof observations==='object'?observations:{};
 const rows=criteria.map(c=>{let s='unknown',v=o[c.id];if(supported(c.id,v)){
 const val=v.value;
 if(c.id==='entrance')s=['N','E','S'].includes(val)?'align':val==='W'?'conflict':'unknown';
 else if(c.id==='kitchen'){const allowed=profile==='bs'?['SE']:['N','NE'];if(['N','NE','E','SE','S','SW','W','NW','centre'].includes(val)){const alternate=v.alternate;if(v.referenceUncertain===true||alternate&&allowed.includes(val)!==allowed.includes(alternate))s='conflict';else s=allowed.includes(val)?'align':profile==='manasara'?'conflict':'review';}}
 else if(c.id==='drainage')s=['N','E'].includes(val)?'align':['NE','NW','SE','SW','S','W'].includes(val)?'review':'unknown';
 else if(c.id==='sleep')s=val==='S'?'align':val==='W'?'conflict':['N','E'].includes(val)?'review':'unknown';
 else if(c.id==='connection')s=val==='direct'?'align':val==='inconvenient'?'review':'unknown';
 else s=val==='satisfactory'?'align':val==='concern'?'review':'unknown';
 if(v.conflict===true)s='conflict';
 }
 return {...c,status:s,evidence:s==='unknown'?null:v.evidence,observation:s==='unknown'?null:v.value,sourceRef:s==='unknown'?null:v.sourceRef};});
 const summarize=rr=>{const matches=rr.filter(x=>x.status==='align').length,review=rr.filter(x=>x.status==='review').length,n=matches+review,total=rr.length;return {matches,review,assessed:n,total,coverage:Math.round(100*n/total),observedScore:n?Math.round(100*matches/n):null,range:[Math.round(100*matches/total),Math.round(100*(total-review)/total)]};};
 const all=summarize(rows),traditional=summarize(rows.filter(x=>x.group==='traditional')),functional=summarize(rows.filter(x=>x.group==='functional'));
 return {version:'master-screen-v2',profile,rows,...all,traditional,functional,wholeScore:all.assessed===all.total?all.observedScore:null,qualification:'Equal-weight product-defined screening of observed traditional and functional criteria. Not a validated Vastu scale, safety assessment, purchase verdict or investment forecast.'};
}
function pointInPolygon(poly,p){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
function gridPoint(poly,p,north){if(!Array.isArray(poly)||poly.length<4||!p||!north||!poly.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y))||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!pointInPolygon(poly,p))return null;const dx=north.head?.x-north.tail?.x,dy=north.head?.y-north.tail?.y,d=Math.hypot(dx,dy);if(!Number.isFinite(d)||d===0)return null;const t=q=>({e:(-dy*q.x+dx*q.y)/d,n:(dx*q.x+dy*q.y)/d});const q=poly.map(t),z=t(p),lo=Math.min(...q.map(x=>x.e)),hi=Math.max(...q.map(x=>x.e)),bottom=Math.min(...q.map(x=>x.n)),top=Math.max(...q.map(x=>x.n));if(hi<=lo||top<=bottom)return null;const x=(z.e-lo)/(hi-lo),y=(top-z.n)/(top-bottom);if([x,y].some(v=>v<=0||v>=1||Math.abs(v*9-Math.round(v*9))<1e-8))return null;return {row:Math.floor(y*9)+1,col:Math.floor(x*9)+1,sector:(y<1/3?'N':y>2/3?'S':'')+(x<1/3?'W':x>2/3?'E':'')||'centre',reference:'north-aligned bounding rectangle of traced polygon; not deity polygons'};}
const api={criteria,evaluate,gridPoint};if(typeof module!=='undefined')module.exports=api;else root.VastuMaster=api;
})(typeof globalThis!=='undefined'?globalThis:this);
