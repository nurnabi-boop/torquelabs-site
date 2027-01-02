(() => {
'use strict';
const social=window.TLSocial, cfg=window.TL_CONFIG, SBU=cfg.url;
const SBH={apikey:cfg.anonKey,Authorization:'Bearer '+cfg.anonKey};
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A='→',DL='↓';
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const usr=()=>{try{return JSON.parse(store.get('tl-user'))||{}}catch{return {}}};
const money=p=>p.pt==='paid'&&p.price!=null?(p.cur==='USD'?'$':'৳')+Number(p.price).toLocaleString('en-US'):p.pt==='free'?'Free':'';
let socialDispose=null;
function fill(html){socialDispose?.();socialDispose=null;$('rp-form').innerHTML=html;$('rp-form').removeAttribute('aria-busy');}
function rhead(t,step){const m=typeof step==='string'&&step.match(/^Step (\d) of (\d)$/);return (m?social.stepper(+m[1],+m[2]):'')+'<h2 id="dt">'+esc(m?['','Enter your name','Enter your email',t==='Follow before checkout'?'Follow before checkout':'Follow to unlock'][+m[1]]:t)+'</h2>'}
function say(msg){$('rp-toast').textContent=msg.replace(/<[^>]+>/g,'');}
const rpc=(fn,body)=>fetch(SBU+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',...SBH},body:JSON.stringify(body)}).then(async r=>{const j=await r.json().catch(()=>null);if(!r.ok)throw new Error(j?.message||'Request failed');return j});
const socialVisitor=(()=>{try{const prev=sessionStorage.getItem('tl-social-session');if(prev)return prev;const id=crypto.randomUUID();sessionStorage.setItem('tl-social-session',id);return id}catch{return crypto.randomUUID()}})();
let pendingTrack=Promise.resolve();
const track=(p,source,event)=>{if(p.rid)pendingTrack=pendingTrack.then(()=>rpc('record_resource_social_event',{p_resource:p.rid,p_source:source,p_visitor:socialVisitor,p_event:event})).catch(()=>{});};
var EM_TYPO={"gmai.com":"gmail.com","gmali.com":"gmail.com","gmial.com":"gmail.com","gamil.com":"gmail.com","gnail.com":"gmail.com","gmal.com":"gmail.com","gmil.com":"gmail.com","gmaill.com":"gmail.com","gmaul.com":"gmail.com","gmeil.com":"gmail.com","gmsil.com":"gmail.com","gimail.com":"gmail.com","gemail.com":"gmail.com","gmailcom":"gmail.com","gmal.co":"gmail.com","yaho.com":"yahoo.com","yahooo.com":"yahoo.com","yhoo.com":"yahoo.com","yahho.com":"yahoo.com","yaoo.com":"yahoo.com","yhaoo.com":"yahoo.com","hotmial.com":"hotmail.com","hotmal.com":"hotmail.com","hotmai.com":"hotmail.com","homail.com":"hotmail.com","hotnail.com":"hotmail.com","hotmil.com":"hotmail.com","hotamil.com":"hotmail.com","htmail.com":"hotmail.com","outlok.com":"outlook.com","outllok.com":"outlook.com","oulook.com":"outlook.com","outook.com":"outlook.com","otlook.com":"outlook.com","outlool.com":"outlook.com","iclod.com":"icloud.com","icoud.com":"icloud.com","icluod.com":"icloud.com","iclould.com":"icloud.com","icloud.co":"icloud.com","yahoo.co":"yahoo.com","hotmail.co":"hotmail.com","outlook.co":"outlook.com"},EM_TLD={"con":"com","cmo":"com","ocm":"com","xom":"com","vom":"com","cpm":"com","comm":"com","coom":"com","cim":"com","cpom":"com","comn":"com","ckm":"com"},EM_CC="ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et eu fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st su sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw",EM_JD=" example.com example.org example.net test.com mailinator.com yopmail.com guerrillamail.com sharklasers.com 10minutemail.com tempmail.com tempmail.net temp-mail.org trashmail.com getnada.com maildrop.cc dispostable.com throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com burnermail.io ",EM_JL=" test testing asdf asdfg asdfgh qwerty fake noemail nomail none null abc abcd xyz example "; function emailIssue(m){var e=String(m||'').trim().toLowerCase();  if(!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e)||/\.\./.test(e)||/^\./.test(e)||/\.@/.test(e)||/@-/.test(e)||/-\./.test(e))return{bad:1};  var loc=e.split('@')[0],dom=e.split('@')[1],tld=dom.replace(/^.*\./,'');  if(EM_TYPO[dom])return{fix:loc+'@'+EM_TYPO[dom]};  if(/^gmail\./.test(dom)&&dom!=='gmail.com')return{fix:loc+'@gmail.com'};  if(EM_TLD[tld])return{fix:loc+'@'+dom.slice(0,dom.length-tld.length)+EM_TLD[tld]};  if(tld.length===2&&EM_CC.indexOf(tld)===-1)return{bad:1};  if(EM_JD.indexOf(' '+dom+' ')!==-1||EM_JL.indexOf(' '+loc+' ')!==-1)return{bad:1};  if((dom==='gmail.com'||dom==='googlemail.com')&&!/^[a-z0-9]{6,30}$/.test(loc.split('+')[0].replace(/\./g,'')))return{bad:1};  return null}
const mailErr=iss=>{const g=$('gerr');g.textContent='Please provide your correct email.';if(iss&&iss.fix){g.append(' Did you mean ');const a=document.createElement('button');a.type='button';a.className='sug';a.textContent=iss.fix;a.onclick=()=>{$('ge').value=iss.fix;g.textContent='';$('ge').focus()};g.append(a,'?')}$('ge').focus()};
const KIT_ID='ae5806ff-b530-402b-b95a-3c74f1c2e58b';
const isKit=p=>p.rid===KIT_ID&&p.pt==='paid'&&p.del==='file'&&Number(p.price)===19&&p.cur==='USD';
const kitStore='tl-founders-kit-checkout';
const kitRequest=async body=>{
 const r=await fetch(SBU+'/functions/v1/founders-kit-checkout',{method:'POST',headers:{'Content-Type':'application/json',...SBH},body:JSON.stringify(body)});
 const data=await r.json().catch(()=>null);
 if(!r.ok||!data)throw new Error('Checkout is temporarily unavailable. Please try again.');
 return data;
};
function priorKit(){try{return JSON.parse(store.get(kitStore))||null}catch{return null}}
function showKitPayment(p,session,checkoutUrl){
 let polling=false;
 const label=checkoutUrl?'Open secure Polar checkout':'Check payment status';
 const link=checkoutUrl?'<a id="kit-pay" class="btn" href="'+esc(checkoutUrl)+'" target="_blank" rel="noopener noreferrer">Pay $19 with Polar<i>'+A+'</i></a>':'';
 fill(rhead('Complete your purchase')+'<p class="lead">Pay $19 USD one time. Polar handles the secure checkout. Your ZIP will be ready here after payment is verified.</p>'+link+'<button id="kit-check" class="btn ghost" type="button" style="margin-top:12px">'+(checkoutUrl?'I have paid — check status':label)+'</button><p class="small" id="kit-status" role="status">Keep this page open while you pay. If you return later, use the same browser.</p><button id="kit-new" class="btn ghost" type="button" style="margin-top:12px">Start a new checkout</button>');
 const status=$('kit-status');
 const check=async()=>{
  if(polling)return;polling=true;const b=$('kit-check');if(b)b.disabled=true;
  try{
   const result=await kitRequest({action:'status',id:session.id,token:session.token});
   if(result.status==='paid'){
    const u=new URL(result.download_url);
    if(u.origin!==new URL(SBU).origin||!u.pathname.startsWith('/storage/v1/object/sign/resource-paid-files/'))throw new Error('Invalid download');
    fill(rhead('Payment confirmed')+'<p class="lead">Your Founder’s Kit is ready. Download your 10 business templates below.</p><a class="btn" id="kit-download" href="'+esc(u.href)+'">Download Founder’s Kit ZIP<i>'+DL+'</i></a><button id="kit-refresh" class="btn ghost" style="margin-top:12px" type="button">Refresh download link</button>');
    $('kit-refresh').onclick=()=>showKitPayment(p,session,'');
    return;
   }
   status.textContent=result.status==='refunded'?'This order has been refunded. Download access is unavailable.':'Payment is not confirmed yet. Complete checkout, then check again. Confirmation can take a moment.';
  }catch(err){status.textContent=err.message||'Could not check the payment. Please retry.'}
  finally{polling=false;if(b)b.disabled=false;}
 };
 $('kit-check').onclick=check;
 if($('kit-pay'))$('kit-pay').onclick=()=>{status.textContent='Checkout opened in another tab. Return here after paying.';};
 $('kit-new').onclick=()=>{if(confirm('Only start another checkout if you have not paid for this one. Continue?')){store.set(kitStore,'');getRes(p,'facebook');}};
 check();
}
async function startKit(p,name,email){
 const session=await kitRequest({action:'start',resource_id:p.rid,name,email});
 const u=new URL(session.checkout_url);
 if(u.origin!=='https://buy.polar.sh'||!session.id||!session.token)throw new Error('Invalid checkout');
 store.set(kitStore,JSON.stringify({id:session.id,token:session.token,checkout_url:u.href}));
 if(!priorKit()?.token)throw new Error('Enable browser storage before starting checkout.');
 store.set('tl-user',JSON.stringify({n:name,m:email}));
 showKitPayment(p,session,u.href);
}
const getRes=(p,source='direct')=>{
 const kit=isKit(p);if(kit){source='facebook';const previous=priorKit();if(previous?.id&&previous?.token){let checkout='';try{if(new URL(previous.checkout_url).origin==='https://buy.polar.sh')checkout=previous.checkout_url}catch{}showKitPayment(p,previous,new URL(location.href).searchParams.get('payment')==='return'?'':checkout);return;}}
 track(p,source,'visit');
 const u=usr(),kind=p.pt=='paid'?'order':p.del=='none'?'list':'get';
 const c=source!=='direct'&&(kind==='get'||kit)?social.config(p.social,source):null;
 if(kit&&!social.usable(c,source)){fill(rhead('Checkout unavailable')+'<p class="lead">Facebook access is being configured. Please try again later.</p>');return;}
 const locked=!!(c&&social.usable(c,source)),total=locked?3:2;
 const intro=kit?'Enter your name and email, then follow on Facebook before continuing to secure payment.':kind=='order'?'Leave your name and email and we will get in touch about your order.':kind=='list'?'Leave your name and email and we will tell you when it is ready.':locked?'Add your name and email, then follow my profile to unlock.':'Add your name, then your email, and it is yours.';
 const last=p.b||(kind=='order'?'Send order request':kind=='list'?'Join the list':p.del=='text'?'Get the prompt':p.del=='link'?'Get the link':'Download');
 let name=u.n||'',email=u.m||'';
 const claim=async()=>{if(kit)return startKit(p,name,email);await Promise.race([pendingTrack,new Promise(resolve=>setTimeout(resolve,1500))]);const body={p_resource:p.rid,p_name:name,p_email:email};const r=kind==='get'?await rpc('claim_resource_with_source',Object.assign(body,{p_source:source,p_visitor:socialVisitor})):await rpc('request_resource',body);store.set('tl-user',JSON.stringify({n:name,m:email}));done(p,r,name,email)};
 const s1=()=>{fill(rhead(p.n,'Step 1 of '+total)+'<p class="lead" style="margin-top:6px;font-size:16px">'+intro+'</p><form id="gf" novalidate><label class="f">Your name<input id="gn" autocomplete="name" maxlength="200" required value="'+esc(name)+'"></label><p class="err" id="gerr"></p><button class="btn" type="submit">Next<i>'+A+'</i></button></form>',p);
  $('gf').addEventListener('submit',e=>{e.preventDefault();const n=$('gn').value.trim();if(n.length<2||n.length>200){$('gerr').textContent='Please add your name.';return}name=n;s2();$('ge').focus({preventScroll:true})})};
 const s2=()=>{fill(rhead(p.n,'Step 2 of '+total)+'<p class="lead" style="margin-top:6px;font-size:16px">Thanks, '+esc(name)+'. Now add your email.</p><form id="gf" novalidate><label class="f">Your email<input id="ge" type="email" autocomplete="email" maxlength="254" required value="'+esc(email)+'"></label><p class="err" id="gerr"></p><div class="acts2"><button class="btn" type="submit" id="gs">'+esc(locked?'Next':last)+'<i>'+(p.del=='file'&&kind=='get'&&!locked?DL:A)+'</i></button><button class="btn ghost" type="button" id="gb">Back</button></div></form>',p);
  $('gb').addEventListener('click',s1);
  $('gf').addEventListener('submit',async e=>{e.preventDefault();const m=$('ge').value.trim();const iss=m.length>254?{bad:1}:emailIssue(m);if(iss){mailErr(iss);return}email=m;if(locked){s3();return}
   const b=$('gs');b.disabled=true;$('gerr').textContent='';
   try{await claim()}catch(err){b.disabled=false;if(/correct email/i.test(err.message||''))mailErr({bad:1});else $('gerr').textContent='That did not go through. Please try again in a moment.'}})};
 const s3=()=>{fill(rhead(kit?'Follow before checkout':p.n,'Step 3 of 3')+'<div id="sa-inline"></div>',p);
   socialDispose=social.mount($('sa-inline'),{id:p.rid,title:p.n},source,c,{inline:true,onBack:s2,onGet:claim,onEvent:e=>track(p,source,e),buttonLabel:kit?'Continue to payment — $19':p.b||'Unlock Resource'});};
 s1();
};
const done=(p,r,n,m)=>{
 const fill2=h=>fill(h,p);
 if(p.pt=='paid')return fill2(rhead('Thanks, '+n)+'<p class="lead" style="font-size:16px">We got your order request for <b>'+esc(p.n)+'</b> ('+esc(money(p))+'). We will email you at '+esc(m)+' with the next steps.</p><a href="/#resources" class="btn" style="margin-top:20px">Done<i>'+A+'</i></a>');
 if(p.del=='none')return fill2(rhead('You are on the list')+'<p class="lead" style="font-size:16px">We will email you at '+esc(m)+' when <b>'+esc(p.n)+'</b> is ready.</p><a href="/#resources" class="btn" style="margin-top:20px">Done<i>'+A+'</i></a>');
 const fu=(fp,fn)=>SBU+'/storage/v1/object/public/resource-files/'+fp.split('/').map(encodeURIComponent).join('/')+'?download='+encodeURIComponent(fn||'download');
 const guide=r.guide_path?'<div class="guide"><span class="gi" aria-hidden="true">PDF</span><div><b>How to install and use it</b><small>Step-by-step instructions for '+esc(p.n)+'.</small></div><a class="btn ghost" href="'+esc(fu(r.guide_path,r.guide_name||'Instructions.pdf'))+'">Download instructions<span class="di">'+DL+'</span></a></div>':'';
 if(r.delivery=='link'&&/^https?:\/\//i.test(r.link_url||''))return fill2(rhead(p.n)+'<p class="lead" style="font-size:16px">Thanks, '+esc(n)+'. Your link is ready.</p><a class="btn" href="'+esc(r.link_url)+'" target="_blank" rel="noopener" style="margin-top:20px">Open '+esc(p.n)+'<i>'+A+'</i></a>'+guide);
 if(r.delivery=='file'&&r.file_path){const url=fu(r.file_path,r.file_name);return fill2(rhead(p.n)+'<p class="lead" style="font-size:16px">Thanks, '+esc(n)+'. Your file is ready.</p><a class="btn" href="'+esc(url)+'" style="margin-top:20px">Download '+esc(r.file_name||'file')+'<i>'+DL+'</i></a>'+guide)}
 if(r.delivery=='text'){fill2(rhead(p.n)+'<pre id="gt">'+esc(r.body||'')+'</pre><button type="button" class="btn" id="gc">Copy prompt<i>'+A+'</i></button><p class="small">Fill in anything in brackets, then paste it into ChatGPT, Claude or Gemini.</p>');
  $('gc').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(r.body||'');say('<b>Copied.</b> Paste it into ChatGPT, Claude or Gemini.')}catch(e){say('Copy did not work here. Select the text and copy it.')}});return}
 fill(rhead('Thanks, '+n)+'<p class="lead" style="font-size:16px">We will email you at '+esc(m)+' about <b>'+esc(p.n)+'</b>.</p>');
};

function safeImage(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
function uuidFromCode(code){try{const hex=Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');if(hex.length!==32)return '';return hex.replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5')}catch{return ''}}
const fixed=document.body.dataset;
const parsed=social.documentRoute(location.href);
const forced= fixed.resourceSlug ? {id:fixed.resourceSlug,source:fixed.resourceSource==='auto'?(parsed?.source||'direct'):fixed.resourceSource} : parsed;
function unavailable(msg){$('rp-title').textContent='Resource unavailable';$('rp-description').textContent=msg;$('rp-image').hidden=true;fill('<h2>Unable to open this resource</h2><p class="lead">'+esc(msg)+'</p><button type="button" class="btn" id="rp-retry">Try again</button>');$('rp-retry').onclick=()=>location.reload();}
async function load(){
 if(!forced?.id)return unavailable('Choose a resource from the Resources library.');
 const u=new URL(SBU+'/rest/v1/resources');
 u.searchParams.set('select','id,title,slug,category,summary,tags,image_url,delivery,price_type,price,currency,button_label,download_count,social_access');
 u.searchParams.set('published','eq.true');
 if(forced.byId){const id=uuidFromCode(forced.id);if(!id)return unavailable('This link is invalid.');u.searchParams.set('id','eq.'+id)}
 else u.searchParams.set('slug','eq.'+forced.id);
 u.searchParams.set('limit','1');
 try{
  const resp=await fetch(u,{headers:SBH});if(!resp.ok)throw new Error('Unable to load');
  const rows=await resp.json();const r=rows[0];if(!r||(!forced.byId&&r.slug!==forced.id)||(forced.byId&&social.resourceCode(r.id)!==forced.id))return unavailable('This resource may have been moved or unpublished.');
  const p={id:r.slug,rid:r.id,n:r.title,c:r.category,d:r.summary||'',img:r.image_url,del:r.delivery,pt:r.price_type,price:r.price,cur:r.currency,b:r.button_label,social:r.social_access};
  document.title=p.n+' | Torque Labs Resources';
  $('rp-title').textContent=p.n;$('rp-description').textContent=p.d;$('rp-category').textContent=p.c||'Resource';
  $('rp-price').textContent=money(p);$('rp-price').hidden=!money(p);
  const image=safeImage(p.img);if(image){$('rp-image').src=image;$('rp-image').alt=p.n;$('rp-image').hidden=false;}
  else $('rp-image').hidden=true;
  const count=Number(r.download_count);if(count>=10){$('rp-count').textContent=count.toLocaleString('en-US')+(p.del==='text'?' copies':' downloads');$('rp-count').hidden=false;}
  const displaySource=isKit(p)?'facebook':forced.source;
  if(social.isPlatform(displaySource)){$('rp-source').textContent=({facebook:'Facebook',x:'X',instagram:'Instagram'})[displaySource]+' resource';$('rp-source').hidden=false;}
  if(isKit(p)&&!priorKit()?.token){
   const availability=await kitRequest({action:'availability'});
   if(!availability.enabled){fill(rhead('Payments temporarily unavailable')+'<p class="lead">We are getting our secure payment service ready. Please check back soon to purchase the Founder’s Kit for $19.</p><button id="kit-retry" type="button" class="btn ghost" style="margin-top:12px">Try again</button>');$('kit-retry').onclick=()=>location.reload();return;}
  }
  getRes(p,forced.source);
 }catch{unavailable('Check your connection and try again. Your resource has not been unlocked.')}
}
load();
})();
