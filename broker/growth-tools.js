export function priority(row,now=Date.now()){
  const age=row.event_date ? (now-Date.parse(row.event_date))/86400000 : Infinity;
  const parts=[
    [row.signal==='expansion'?40:row.signal==='opening'?30:10,'Business activity'],
    [age>=0&&age<=60?25:age>=0&&age<=180?15:0,'Recency'],
    [row.website?15:0,'Website'],
    [row.contact?.url && (row.contact.phone||row.contact.email)?20:0,'Contact page']
  ];
  return {score:parts.reduce((n,[value])=>n+value,0),reason:parts.map(([value,name])=>name+' +'+value).join(' · ')};
}

export function photoUrl(value){
  try{
    const url=new URL(value);
    if(url.origin==='https://wyejyzxecvvspdruryzh.supabase.co'&&
      /^\/storage\/v1\/object\/public\/vfc-newsletter-images\/[\w-]+\.jpg$/.test(url.pathname))return url.href;
  }catch{}
  return '';
}

export function drawGraphic(canvas,issue,onError){
  const ctx=canvas.getContext('2d');
  canvas.width=1080;canvas.height=1350;
  const mail=issue.content.newsletter;
  const paint=image=>{
    ctx.fillStyle='#fafaf7';ctx.fillRect(0,0,1080,1350);
    ctx.fillStyle='#202221';ctx.fillRect(0,0,1080,124);
    ctx.fillStyle='white';ctx.font='32px Georgia';ctx.textAlign='center';
    ctx.fillText('VANCOUVER FINANCE COMPANY INC.',540,74,970);
    ctx.textAlign='left';
    if(image){
      const scale=Math.max(1080/image.width,578/image.height);
      ctx.save();ctx.beginPath();ctx.rect(0,124,1080,578);ctx.clip();
      ctx.drawImage(image,(1080-image.width*scale)/2,124+(578-image.height*scale)/2,image.width*scale,image.height*scale);
      ctx.restore();
    }else{
      ctx.fillStyle='#202221';ctx.fillRect(0,124,1080,578);
      ctx.strokeStyle='#555953';ctx.lineWidth=2;
      for(let i=0;i<20;i++){ctx.beginPath();ctx.arc(1050,660,120+i*29,Math.PI,2*Math.PI);ctx.stroke();}
      ctx.fillStyle='white';ctx.font='74px Georgia';ctx.fillText(issue.product,62,340,940);
      ctx.font='36px Arial';ctx.fillText(issue.industry,65,423,890);
    }
    ctx.fillStyle='#444844';ctx.font='bold 27px Arial';
    ctx.fillText((issue.city+', '+issue.province+'   /   '+issue.product).toUpperCase(),62,782,956);
    ctx.fillStyle='#1c1e1d';
    let lines=[];
    for(let size=78;size>=40;size-=2){
      ctx.font=size+'px Georgia';lines=[''];
      for(const word of mail.title.split(/\s+/)){
        const n=lines.length-1,part=(lines[n]+' '+word).trim();
        if(lines[n]&&ctx.measureText(part).width>950)lines.push(word);else lines[n]=part;
      }
      if(lines.length<=3)break;
    }
    lines.slice(0,3).forEach((line,i)=>ctx.fillText(line,60,880+i*86,956));
    ctx.fillRect(62,1126,956,2);
    ctx.font='bold 34px Arial';ctx.fillText('Check Your Eligibility',62,1191);
    ctx.font='29px Arial';ctx.fillText('vancouverfinancecompany.com/eligibility/',62,1243);
    ctx.fillStyle='#555';ctx.font='22px Arial';ctx.fillText('All Approvals Are Subject To Lender’s Discretion & Due Diligence.',62,1308,950);
  };
  paint();
  const src=photoUrl(mail.heroImage);
  if(src){
    const img=new Image();img.crossOrigin='anonymous';
    img.onload=()=>{paint(img);canvas.dataset.ready='yes';};
    img.onerror=()=>{canvas.dataset.ready='yes';onError();};img.src=src;
  }else canvas.dataset.ready='yes';
}
