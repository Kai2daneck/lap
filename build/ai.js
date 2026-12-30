// Runs Lap outside Claude: gives the page the same "sample" function, using the owner's own API key kept on this phone.
import Anthropic from '@anthropic-ai/sdk';
const K='lap-key', key=()=>{try{return localStorage.getItem(K)||''}catch{return ''}};
const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
const fail=e=>{
  if(e?.code)return e;
  if(e instanceof Anthropic.APIUserAbortError)return{code:'cancelled'};
  if(e instanceof Anthropic.AuthenticationError||e instanceof Anthropic.PermissionDeniedError)return{code:'bad_key'};
  if(e instanceof Anthropic.RateLimitError)return{code:'rate_limited'};
  if(e instanceof Anthropic.BadRequestError&&/credit|billing/i.test(e.message))return{code:'no_credit'};
  if(e instanceof Anthropic.APIConnectionError)return{code:'offline'};
  const t=e?.error?.error?.type||e?.type;
  if(e?.status===402||t==='billing_error')return{code:'no_credit'};
  if(e?.status===529||t==='overloaded_error')return{code:'overloaded'};
  if(e instanceof Anthropic.BadRequestError&&/image/i.test(e.message))return{code:'image_rejected'};
  return{code:'upstream_error'}};
async function ask(input,o={}){
  let text='';
  try{
    const client=new Anthropic({apiKey:key(),dangerouslyAllowBrowser:true});
    const messages=typeof input==='string'?[{role:'user',content:input}]:input.map(m=>({...m}));
    if(o.images?.length){const l=messages.at(-1),im=await Promise.all(o.images.map(async b=>({type:'image',source:{type:'base64',media_type:b.type,data:await b64(b)}})));l.content=[...im,{type:'text',text:l.content}]}
    const s=client.beta.messages.stream({model:'claude-opus-5-6',max_tokens:16000,output_config:{effort:'low'},betas:['server-side-fallback-2026-07-01'],fallbacks:'default',messages},{signal:o.signal});
    s.on('text',d=>{text+=d;o.onText?.({text,delta:d})});
    const m=await s.finalMessage();
    if(m.stop_reason==='refusal')throw{code:'refused'};
    text=m.content.filter(b=>b.type==='text').map(b=>b.text).join('');
    if(!text.trim())throw{code:'empty_completion'};
    return{text,truncated:m.stop_reason==='max_tokens'};
  }catch(e){const f=fail(e);if(text&&f.code!=='refused')f.text=text;throw f}
}
ask.json=async(i,o)=>{const{text}=await ask(i,o);const a=text.indexOf('{'),b=text.lastIndexOf('}');try{return JSON.parse(text.slice(a,b+1))}catch{throw{code:'invalid_json',text}}};
ask.limits=async()=>({images:{maxCount:4}});
window.LAP={hasKey:()=>!!key(),setKey:v=>v?localStorage.setItem(K,v):localStorage.removeItem(K)};
window.claude={use:async n=>n==='sample'&&key()?ask:null};
navigator.storage?.persist?.().catch(()=>{});
navigator.serviceWorker?.register('sw.js').catch(()=>{});
