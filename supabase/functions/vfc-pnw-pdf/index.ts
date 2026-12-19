import {createClient} from "https://esm.sh/@supabase/supabase-js@2.49.4";
import {PDFDocument,StandardFonts,rgb} from "npm:pdf-lib@1.17.1";
import {pdflibAddPlaceholder} from "npm:@signpdf/placeholder-pdf-lib@3.2.4";
import {P12Signer} from "npm:@signpdf/signer-p12@3.2.4";
import signpdf from "npm:@signpdf/signpdf@3.2.4";
import forge from "npm:node-forge@1.3.3";
import {Buffer} from "node:buffer";

const sb=createClient(Deno.env.get("SUPABASE_URL")||"",Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",{auth:{persistSession:false,autoRefreshToken:false}});
const origins=["https://www.vancouverfinancecompany.com","https://vancouverfinancecompany.com"];
const cors=(o:string)=>({"Access-Control-Allow-Origin":origins.includes(o)?o:origins[0],"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
const result=(v:unknown,status=200,o="")=>new Response(JSON.stringify(v),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...cors(o)}});
const sha=async(x:string|Uint8Array)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",typeof x==="string"?new TextEncoder().encode(x):x))].map(y=>y.toString(16).padStart(2,"0")).join("");
import {buildPdf} from "./render.js";
async function appendSeal(pdf:PDFDocument,rec:any,signedAt:string){
 const pair=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
 const priv=forge.pki.privateKeyFromAsn1(forge.asn1.fromDer(Buffer.from(await crypto.subtle.exportKey("pkcs8",pair.privateKey)).toString("binary")));
 const pub=forge.pki.publicKeyFromAsn1(forge.asn1.fromDer(Buffer.from(await crypto.subtle.exportKey("spki",pair.publicKey)).toString("binary")));
 const cert=forge.pki.createCertificate();cert.publicKey=pub;cert.serialNumber="01"+crypto.randomUUID().replaceAll("-","");
 cert.validity.notBefore=new Date(Date.now()-60000);cert.validity.notAfter=new Date(Date.now()+3650*86400000);
 const attrs=[{name:"commonName",value:"VFC Sign"},{name:"organizationName",value:"Vancouver Finance Company Inc."},{name:"countryName",value:"CA"}];
 cert.setSubject(attrs);cert.setIssuer(attrs);cert.setExtensions([{name:"basicConstraints",cA:false},{name:"keyUsage",digitalSignature:true,nonRepudiation:true}]);cert.sign(priv,forge.md.sha256.create());
 const password=crypto.randomUUID();const p12=forge.pkcs12.toPkcs12Asn1(priv,[cert],password,{algorithm:"3des"});
 const signer=new P12Signer(Buffer.from(forge.asn1.toDer(p12).getBytes(),"binary"),{passphrase:password});
 const page=pdf.addPage([612,792]);const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const ink=rgb(.12,.12,.12),muted=rgb(.38,.38,.38),rule=rgb(.85,.85,.85);const w=(t:string,x:number,y:number,size=10,f=font,color=ink)=>page.drawText(t,{x,y,size,font:f,color});const center=(t:string,y:number,size=10,f=font,color=ink)=>w(t,(612-f.widthOfTextAtSize(t,size))/2,y,size,f,color);const line=(y:number)=>page.drawLine({start:{x:42,y},end:{x:570,y},thickness:.65,color:rule});const row=(k:string,v:string,y:number)=>{w(k,44,y,10,font,muted);w(v,568-font.widthOfTextAtSize(v,10),y,10);};
 center("Vancouver Finance Company Inc.",751,21,bold);center("VFC Sign | Electronic Signature Services",730,10);line(710);
 center("Certificate Of Completion",681,22,bold);
 for(const radius of [43,40,29])page.drawCircle({x:306,y:622,size:radius,borderColor:ink,borderWidth:radius===43?1.5:.8});
 const pts=[[306,642],[323,635],[323,621],[319,611],[306,602],[293,611],[289,621],[289,635],[306,642]];for(let i=1;i<pts.length;i++)page.drawLine({start:{x:pts[i-1][0],y:pts[i-1][1]},end:{x:pts[i][0],y:pts[i][1]},thickness:1.5,color:ink});
 page.drawLine({start:{x:297,y:622},end:{x:304,y:615},thickness:2.2,color:ink});page.drawLine({start:{x:304,y:615},end:{x:316,y:629},thickness:2.2,color:ink});
 center("Electronically Signed & Sealed",562,17,bold);center("VFC Electronic Document Seal",545,10,font,muted);line(529);
 w("Document Information",44,510,11,bold);
 const id="VFC-"+String(rec.application_snapshot.application_number).padStart(4,"0"),time=signedAt;
 const rows=[["Application ID",id],["Document","Personal Net Worth Statement"],["Transaction ID",String(rec.id)],["Certificate Issuer","Vancouver Finance Company Inc."],["Certificate Type","X.509"]];rows.forEach(([k,v],i)=>row(k,v,490-i*16));line(414);
 w("Electronic Signature Audit Trail",44,396,11,bold);const utc=(v:any)=>v&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():"Not recorded";const events=[["Signing request created (UTC)",utc(rec.created_at)],["Invitation send status",rec.send_state==="sent"?"Sent":"Not confirmed"],["Consent accepted / signed (UTC)",time],["Signature method",Array.isArray(rec.signature_strokes)?"Drawn signature":"Typed signature"],["Signer IP (request header)",String(rec.signature_ip||"Not recorded")],["Certificate generated (UTC)",new Date().toISOString()],["Cryptographic seal","Embedded PDF signature"]];events.forEach(([k,v],i)=>{row(k,v,376-i*18);line(369-i*18);});line(253);
 w("Document Integrity",44,239,11,bold);page.drawRectangle({x:44,y:178,width:524,height:46,color:rgb(.96,.96,.96)});w("SHA-256 Document Fingerprint",54,207,10,font,muted);w("Final Sealed PDF SHA-256 Recorded In VFC Audit Log.",54,191,10);line(164);
 center("Vancouver Finance Company Inc.",138,10,bold);center("Small Business Financing",123,9,font,muted);
 pdflibAddPlaceholder({pdfDoc:pdf,pdfPage:page,reason:"VFC signed Personal Net Worth Statement integrity",contactInfo:"Vancouver Finance Company Inc.",name:"VFC Sign",location:"British Columbia, Canada",signatureLength:16384});
 const bytes=Buffer.from(await pdf.save({useObjectStreams:false}));const engine=(signpdf as any).sign?signpdf:(signpdf as any).default;
 const signed=await engine.sign(bytes,signer);

 return new Uint8Array(signed);
}

const uuid=/^[a-f0-9-]{36}$/i;
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response(null,{headers:cors(origin)});
 if(req.method!=="POST")return result({error:"Method not allowed"},405,origin);
 try{
  const input=await req.json();
  const id=String(input.id||"");
  if(!uuid.test(id))return result({error:"Unavailable"},404,origin);
  let query=sb.from("vfc_pnw_requests").select("*").eq("id",id).not("signed_at","is",null);
  if(typeof input.token==="string"&&/^[a-f0-9]{64}$/.test(input.token)){
   query=query.eq("token_hash",await sha(input.token)).gt("signed_at",new Date(Date.now()-30*60*1000).toISOString());
  }else{
   const bearer=(req.headers.get("Authorization")||"").replace(/^Bearer /i,"");
   const {data:{user}}=await sb.auth.getUser(bearer);
   if(!user)return result({error:"Sign in to open this statement."},401,origin);
   const {data:profile}=await sb.from("profiles").select("role,active").eq("id",user.id).maybeSingle();
   if(!profile?.active||!["admin","broker"].includes(profile.role))return result({error:"Unavailable"},404,origin);
   if(profile.role==="broker")query=query.eq("broker_id",user.id);
   else{
    const {data:record}=await sb.from("vfc_pnw_requests").select("application_id").eq("id",id).maybeSingle();
    const {data:app}=record?await sb.from("applications").select("submitted_at").eq("id",record.application_id).maybeSingle():{data:null};
    if(!app?.submitted_at)return result({error:"Unavailable"},404,origin);
   }
  }
  const {data:rec}=await query.maybeSingle();
  if(!rec)return result({error:"Unavailable"},404,origin);
  const bucket=sb.storage.from("application-documents");
  const path="pnw-seals/"+rec.application_id+"/"+rec.id+"-v2.pdf";
  let {data:file}=await bucket.download(path);
  if(!file){
   const [{data:receipt},{data:app}]=await Promise.all([
    sb.rpc("vfc_pnw_receipt_for",{p_row:rec}),
    sb.from("applications").select("application_number").eq("id",rec.application_id).single()
   ]);
   if(!receipt||!app)throw Error("Signing record unavailable");
   const pdf=await PDFDocument.load(buildPdf(rec.signed_values,{...receipt,consent:rec.consent_text,signature_strokes:rec.signature_strokes}).output("arraybuffer"));
   const bytes=await appendSeal(pdf,{...rec,application_snapshot:app},new Date(rec.signed_at).toISOString());
   const {error}=await bucket.upload(path,bytes,{contentType:"application/pdf",upsert:false});
   if(error){
    ({data:file}=await bucket.download(path));
    if(!file)throw error;
   }else{
    const digest=await sha(bytes);
    const audit=await sb.from("audit_logs").insert({application_id:rec.application_id,entity_type:"application",entity_id:rec.application_id,action:"pnw_pdf_sealed",metadata:{pnw_id:rec.id,pdf_sha256:digest}});
    if(audit.error)console.warn("PNW seal audit write failed",audit.error.code);
    file=new Blob([bytes],{type:"application/pdf"});
   }
  }
  return new Response(file,{headers:{...cors(origin),"Content-Type":"application/pdf","Cache-Control":"no-store","Content-Disposition":"attachment; filename=VFC-Personal-Net-Worth-Signed.pdf"}});
 }catch(error){console.error("PNW PDF generation failed",error instanceof Error?error.name:"error");return result({error:"The sealed copy could not be prepared."},503,origin);}
});
