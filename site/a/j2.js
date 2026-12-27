];

/* ---------- grid ---------- */
const chips=p=>'<div class="meta"><span class="chip on">'+esc(p.c)+'</span>'+p.m.map(m=>'<span class="chip'+(m=='Working name'?' sample':'')+'">'+esc(m)+'</span>').join('')+(p.s?'<span class="chip sample">Sample</span>':'')+'</div>';
const card=p=>'<article class="card lift">'+TH[p.c]+chips(p)+'<h3>'+esc(p.n)+'</h3><p>'+esc(p.d)+'</p><div class="foot"><span class="how">'+esc(p.g)+'</span><a class="btn sm" href="'+esc(p.h)+'">'+esc(p.b)+'<i>'+A+'</i></a></div></article>';
const pcard=p=>'<article class="card lift"><div class="pt">'+esc(p.t)+'</div>'+chips(p)+'<h3>'+esc(p.n)+'</h3><p>'+esc(p.d)+'</p><div class="foot"><a href="#p-'+p.id+'" class="how" style="text-decoration:underline;text-underline-offset:3px">View full prompt</a><button type="button" class="btn sm" data-copy="'+p.id+'">Copy prompt<i>'+A+'</i></button></div></article>';
const ALL=[...ITEMS.filter(p=>p.c=='Software'),...ITEMS.filter(p=>p.c=='Ebooks'),...PROMPTS.map(p=>Object.assign({pr:1},p)),...ITEMS.filter(p=>p.c=='Prompts'),...ITEMS.filter(p=>p.c=='Templates')];
const money=p=>p.pt=='paid'&&p.price!=null?(p.cur=='USD'?'$':'\u09f3')+Number(p.price).toLocaleString('en-US'):p.pt=='free'?'Free':'';
const rthumb=p=>p.img?'<div class="thumb"><img src="'+esc(p.img)+'" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></div>':(p.c=='Ebooks'||p.c=='Guides'||!TH[p.c])?'<div class="thumb t-eb"><div class="book">'+esc(p.n)+'<em>'+esc(p.c)+'</em></div></div>':TH[p.c];
const rlabel=p=>p.b||(p.pt=='paid'?'Order':p.del=='none'?'Join the list':p.del=='text'?'Get the prompt':p.del=='link'?'Get it':'Download');
const rcard=p=>{const pr=money(p);return '<article class="card lift">'+rthumb(p)+chips(p)+'<h3>'+esc(p.n)+'</h3><p>'+esc(p.d)+'</p><div class="foot">'+(pr?'<span class="price">'+esc(pr)+'</span>':'<a href="#p-'+esc(p.id)+'" class="how" style="text-decoration:underline;text-underline-offset:3px">Details</a>')+'<button type="button" class="btn sm" data-get="'+esc(p.id)+'">'+esc(rlabel(p))+'<i>'+(p.del=='file'?DL:A)+'</i></button></div></article>'};
const G={};
const setup=(v,items,cats)=>{
 const st={cat:'All',q:'',items,cats};G[v]=st;
 const grid=$('grid-'+v),ce=$('cats-'+v);
 st.chips=()=>{ce.innerHTML=['All',...st.cats].map(c=>'<button type="button" data-c="'+esc(c)+'" aria-pressed="'+(c==st.cat)+'">'+esc(c)+' <em>'+(c=='All'?st.items.length:st.items.filter(p=>p.c==c).length)+'</em></button>').join('')};
 st.draw=()=>{const t=st.q.trim().toLowerCase();const L=st.items.filter(p=>(st.cat=='All'||p.c==st.cat)&&(!t||(p.n+' '+p.d+' '+p.c+' '+p.m.join(' ')+' '+(p.t||'')).toLowerCase().includes(t)));grid.innerHTML=L.length?L.map(p=>p.db?rcard(p):p.pr?pcard(p):card(p)).join(''):'<p class="empty">Nothing matches that yet. Try another word.</p>'};
 st.set=c=>{st.cat=c;ce.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c==c));st.draw()};
 st.load=(items,cats)=>{st.items=items;st.cats=cats;if(st.cat!='All'&&!cats.includes(st.cat))st.cat='All';st.chips();st.draw()};
 ce.addEventListener('click',e=>{const b=e.target.closest('button');if(b)st.set(b.dataset.c)});
 $('q-'+v).addEventListener('input',e=>{st.q=e.target.value;st.draw()});
 st.chips();st.draw();
};
setup('resources',ALL,['Software','Ebooks','Prompts','Templates'].filter(c=>ALL.some(p=>p.c==c)));
document.querySelectorAll('a[data-c]').forEach(a=>a.addEventListener('click',()=>G.resources.set(a.dataset.c)));

/* ---------- prompt detail + copy gate ---------- */
const ov=$('ov'),dlg=$('dlg'),toast=$('toast');
let lastFocus=null,tt,socialDispose=null;
const stopSocial=()=>{if(socialDispose){socialDispose();socialDispose=null}dlg.classList.remove('sa-dialog')};
const say=h=>{toast.innerHTML=h;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),2600)};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const X='<button type="button" class="x" data-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
const open=html=>{stopSocial();lastFocus=document.activeElement;dlg.classList.remove('fx');dlg.innerHTML=html;ov.hidden=false;document.body.style.overflow='hidden';(dlg.querySelector('input,button.btn')||dlg.querySelector('.x')).focus()};
const close=()=>{pend=null;stopSocial();ov.hidden=true;document.body.style.overflow='';{const u=new URL(location.href);const shareKey=window.TLSocial?.compactRoute(u.search)?.param;if(shareKey)u.searchParams.delete(shareKey);['source','f','x','i','d','r'].forEach(k=>u.searchParams.delete(k));if(u.hash.startsWith('#p-'))u.hash='resources';if(u.href!==location.href)history.replaceState(null,'',u)}if(lastFocus)lastFocus.focus()};
ov.addEventListener('click',e=>{if(e.target==ov||e.target.closest('[data-close]'))close()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&!ov.hidden)close()});
const doCopy=async p=>{try{await navigator.clipboard.writeText(p.t);say('<b>Copied.</b> Paste it into ChatGPT, Claude or Gemini.')}catch(e){say('Copy did not work here. Select the text and copy it.');showPrompt(p)}};
const gate=p=>{open('<div class="dh"><div><h3 id="dt">Get the prompt</h3><p class="lead" style="margin-top:6px;font-size:16px">Add your name and email once, and every prompt copies in one click.</p></div>'+X+'</div><form id="gf" novalidate><label class="f">Name<input id="gn" autocomplete="name" required></label><label class="f">Email<input id="ge" type="email" autocomplete="email" required></label><p class="err" id="gerr"></p><button class="btn" type="submit">Copy prompt<i>'+A+'</i></button></form>');
 $('gf').addEventListener('submit',e=>{e.preventDefault();const n=$('gn').value.trim(),m=$('ge').value.trim();if(!n){$('gerr').textContent='Please add your name.';return}{const iss=emailIssue(m);if(iss){mailErr(iss);return}}store.set('tl-user',JSON.stringify({n,m}));close();doCopy(p)})};
const copy=p=>{if(store.get('tl-user'))doCopy(p);else gate(p)};
const showPrompt=p=>open('<div class="dh"><div><h3 id="dt">'+esc(p.n)+'</h3></div>'+X+'</div><div class="meta" style="padding:0;margin-top:12px"><span class="chip on">'+esc(p.c)+'</span>'+p.m.map(m=>'<span class="chip">'+esc(m)+'</span>').join('')+(p.s?'<span class="chip sample">Sample</span>':'')+'</div><pre>'+esc(p.t)+'</pre><button type="button" class="btn" data-copy="'+p.id+'">Copy prompt<i>'+A+'</i></button><p class="small">Fill in anything in brackets, then paste it into ChatGPT, Claude or Gemini.</p>');
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const p=PROMPTS.find(x=>x.id==b.dataset.copy);if(!p)return;if(!ov.hidden)close();copy(p)});

/* ---------- resources from the admin panel ---------- */
const SBU='https://goiyrsvtcjvqiyysvsew.supabase.co',SBK='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdvaXlyc3Z0Y2p2cWl5eXN2c2V3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NTE1NzAsImV4cCI6MjExMjUyNzU3MH0.Co7CzfJH77V8sUhT3vWgMyjIrB32FgsDpkK-7V223a0';
const SBH={apikey:SBK,Authorization:'Bearer '+SBK};
let RES=null,pend=null,resourceLoadFailed=false;
const fill=(html,p)=>{stopSocial();if(ov.hidden)open(html);else{dlg.innerHTML=html;(dlg.querySelector('input,.btn')||dlg.querySelector('.x')).focus()}const im=p&&p.img&&/^https:\/\//.test(p.img)?p.img:'';dlg.classList.toggle('fx',!!im);if(im)dlg.style.setProperty('--fx','url("'+im.replace(/["\\\n()\s]/g,encodeURIComponent)+'")');else dlg.style.removeProperty('--fx')};
const DL='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
const usr=()=>{try{return JSON.parse(store.get('tl-user'))||{}}catch(e){return {}}};
const rpc=(fn,body)=>fetch(SBU+'/rest/v1/rpc/'+fn,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},SBH),body:JSON.stringify(body)}).then(async r=>{const j=await r.json().catch(()=>null);if(!r.ok)throw new Error(j&&j.message||'');return j});
const rhead=(t,k)=>{const match=typeof k==="string"&&k.match(/^Step (\d) of (\d)$/);return '<div class="dh"><div>'+(match?window.TLSocial.stepper(+match[1],+match[2]):k?'<p class="crumb" style="margin-bottom:12px">'+esc(k)+'</p>':'')+'<h3 id="dt">'+esc(t)+'</h3></div>'+X+'</div>';};
const rmeta=p=>'<div class="meta" style="padding:0;margin-top:12px"><span class="chip on">'+esc(p.c)+'</span>'+p.m.map(m=>'<span class="chip">'+esc(m)+'</span>').join('')+'</div>';
const showRes=p=>{const pr=money(p);fill(rhead(p.n)+rmeta(p)+(p.img?'<img src="'+esc(p.img)+'" alt="" class="rimg">':'')+'<p class="lead rdesc">'+esc(p.d)+'</p>'+(pr?'<p class="price" style="font-size:28px;letter-spacing:-.03em;margin-top:16px">'+esc(pr)+'</p>':'')+'<button type="button" class="btn" data-get="'+esc(p.id)+'" style="margin-top:20px">'+esc(rlabel(p))+'<i>'+(p.del=='file'?DL:A)+'</i></button>')};
var EM_TYPO={"gmai.com":"gmail.com","gmali.com":"gmail.com","gmial.com":"gmail.com","gamil.com":"gmail.com","gnail.com":"gmail.com","gmal.com":"gmail.com","gmil.com":"gmail.com","gmaill.com":"gmail.com","gmaul.com":"gmail.com","gmeil.com":"gmail.com","gmsil.com":"gmail.com","gimail.com":"gmail.com","gemail.com":"gmail.com","gmailcom":"gmail.com","gmal.co":"gmail.com","yaho.com":"yahoo.com","yahooo.com":"yahoo.com","yhoo.com":"yahoo.com","yahho.com":"yahoo.com","yaoo.com":"yahoo.com","yhaoo.com":"yahoo.com","hotmial.com":"hotmail.com","hotmal.com":"hotmail.com","hotmai.com":"hotmail.com","homail.com":"hotmail.com","hotnail.com":"hotmail.com","hotmil.com":"hotmail.com","hotamil.com":"hotmail.com","htmail.com":"hotmail.com","outlok.com":"outlook.com","outllok.com":"outlook.com","oulook.com":"outlook.com","outook.com":"outlook.com","otlook.com":"outlook.com","outlool.com":"outlook.com","iclod.com":"icloud.com","icoud.com":"icloud.com","icluod.com":"icloud.com","iclould.com":"icloud.com","icloud.co":"icloud.com","yahoo.co":"yahoo.com","hotmail.co":"hotmail.com","outlook.co":"outlook.com"},EM_TLD={"con":"com","cmo":"com","ocm":"com","xom":"com","vom":"com","cpm":"com","comm":"com","coom":"com","cim":"com","cpom":"com","comn":"com","ckm":"com"},EM_CC="ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et eu fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st su sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw",EM_JD=" example.com example.org example.net test.com mailinator.com yopmail.com guerrillamail.com sharklasers.com 10minutemail.com tempmail.com tempmail.net temp-mail.org trashmail.com getnada.com maildrop.cc dispostable.com throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com burnermail.io ",EM_JL=" test testing asdf asdfg asdfgh qwerty fake noemail nomail none null abc abcd xyz example "; function emailIssue(m){var e=String(m||'').trim().toLowerCase();  if(!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e)||/\.\./.test(e)||/^\./.test(e)||/\.@/.test(e)||/@-/.test(e)||/-\./.test(e))return{bad:1};  var loc=e.split('@')[0],dom=e.split('@')[1],tld=dom.replace(/^.*\./,'');  if(EM_TYPO[dom])return{fix:loc+'@'+EM_TYPO[dom]};  if(/^gmail\./.test(dom)&&dom!=='gmail.com')return{fix:loc+'@gmail.com'};  if(EM_TLD[tld])return{fix:loc+'@'+dom.slice(0,dom.length-tld.length)+EM_TLD[tld]};  if(tld.length===2&&EM_CC.indexOf(tld)===-1)return{bad:1};  if(EM_JD.indexOf(' '+dom+' ')!==-1||EM_JL.indexOf(' '+loc+' ')!==-1)return{bad:1};  if((dom==='gmail.com'||dom==='googlemail.com')&&!/^[a-z0-9]{6,30}$/.test(loc.split('+')[0].replace(/\./g,'')))return{bad:1};  return null}
const mailErr=iss=>{const g=$('gerr');g.textContent='Please provide your correct email.';if(iss&&iss.fix){g.append(' Did you mean ');const a=document.createElement('button');a.type='button';a.className='sug';a.textContent=iss.fix;a.onclick=()=>{$('ge').value=iss.fix;g.textContent='';$('ge').focus()};g.append(a,'?')}$('ge').focus()};
const social=window.TLSocial;
const makeVisitor=()=>{let id;try{id=sessionStorage.getItem('tl-social-session');if(id)return id}catch{};id=crypto.randomUUID();try{sessionStorage.setItem('tl-social-session',id)}catch{}return id};
const socialVisitor=makeVisitor();
const track=(p,source,event)=>{if(p.rid)rpc('record_resource_social_event',{p_resource:p.rid,p_source:source,p_visitor:socialVisitor,p_event:event}).catch(()=>{})};
const sourceFromLink=()=>{const s=new URLSearchParams(location.search).get('source');return social?.compactRoute(location.search)?.source||(social?.isPlatform(s)?s:'direct')};
const getRes=(p,source='direct')=>{
 track(p,source,'visit');
 const u=usr(),kind=p.pt=='paid'?'order':p.del=='none'?'list':'get';
 const c=source!=='direct'&&kind==='get'?social.config(p.social,source):null;
 const locked=!!(c&&social.usable(c,source)),total=locked?3:2;
 const intro=kind=='order'?'Leave your name and email and we will get in touch about your order.':kind=='list'?'Leave your name and email and we will tell you when it is ready.':locked?'Add your name and email, then follow my profile to unlock.':'Add your name, then your email, and it is yours.';
 const last=kind=='order'?'Send order request':kind=='list'?'Join the list':p.del=='text'?'Get the prompt':p.del=='link'?'Get the link':'Download';
 let name=u.n||'',email=u.m||'';
 const claim=async()=>{const body={p_resource:p.rid,p_name:name,p_email:email};const r=kind==='get'?await rpc('claim_resource_with_source',Object.assign(body,{p_source:source,p_visitor:socialVisitor})):await rpc('request_resource',body);store.set('tl-user',JSON.stringify({n:name,m:email}));done(p,r,name,email)};
 const s1=()=>{fill(rhead(p.n,'Step 1 of '+total)+'<p class="lead" style="margin-top:6px;font-size:16px">'+intro+'</p><form id="gf" novalidate><label class="f">Your name<input id="gn" autocomplete="name" required value="'+esc(name)+'"></label><p class="err" id="gerr"></p><button class="btn" type="submit">Next<i>'+A+'</i></button></form>',p);
  $('gf').addEventListener('submit',e=>{e.preventDefault();const n=$('gn').value.trim();if(n.length<2){$('gerr').textContent='Please add your name.';return}name=n;s2()})};
 const s2=()=>{fill(rhead(p.n,'Step 2 of '+total)+'<p class="lead" style="margin-top:6px;font-size:16px">Thanks, '+esc(name)+'. Now add your email.</p><form id="gf" novalidate><label class="f">Your email<input id="ge" type="email" autocomplete="email" required value="'+esc(email)+'"></label><p class="err" id="gerr"></p><div class="acts2"><button class="btn" type="submit" id="gs">'+esc(locked?'Next':last)+'<i>'+(p.del=='file'&&kind=='get'&&!locked?DL:A)+'</i></button><button class="btn ghost" type="button" id="gb">Back</button></div></form>',p);
  $('gb').addEventListener('click',s1);
  $('gf').addEventListener('submit',async e=>{e.preventDefault();const m=$('ge').value.trim();const iss=emailIssue(m);if(iss){mailErr(iss);return}email=m;if(locked){s3();return}
   const b=$('gs');b.disabled=true;$('gerr').textContent='';
   try{await claim()}catch(err){b.disabled=false;if(/correct email/i.test(err.message||''))mailErr({bad:1});else $('gerr').textContent='That did not go through. Please try again in a moment.'}})};
 const s3=()=>{fill(rhead(p.n,'Step 3 of 3')+'<div id="sa-inline"></div>',p);
   socialDispose=social.mount($('sa-inline'),{id:p.rid,title:p.n},source,c,{inline:true,onBack:s2,onGet:claim,onEvent:e=>track(p,source,e),buttonLabel:'Unlock Resource'});};
 s1();
};
const done=(p,r,n,m)=>{
 const fill2=h=>fill(h,p);
 if(p.pt=='paid')return fill2(rhead('Thanks, '+n)+'<p class="lead" style="font-size:16px">We got your order request for <b>'+esc(p.n)+'</b> ('+esc(money(p))+'). We will email you at '+esc(m)+' with the next steps.</p><button type="button" class="btn" data-close style="margin-top:20px">Done<i>'+A+'</i></button>');
 if(p.del=='none')return fill2(rhead('You are on the list')+'<p class="lead" style="font-size:16px">We will email you at '+esc(m)+' when <b>'+esc(p.n)+'</b> is ready.</p><button type="button" class="btn" data-close style="margin-top:20px">Done<i>'+A+'</i></button>');
 const fu=(fp,fn)=>SBU+'/storage/v1/object/public/resource-files/'+fp.split('/').map(encodeURIComponent).join('/')+'?download='+encodeURIComponent(fn||'download');
 const guide=r.guide_path?'<div class="guide"><span class="gi" aria-hidden="true">PDF</span><div><b>How to install and use it</b><small>Step-by-step instructions for '+esc(p.n)+'.</small></div><a class="btn ghost" href="'+esc(fu(r.guide_path,r.guide_name||'Instructions.pdf'))+'">Download instructions<span class="di">'+DL+'</span></a></div>':'';
 if(r.delivery=='link'&&/^https?:\/\//i.test(r.link_url||''))return fill2(rhead(p.n)+'<p class="lead" style="font-size:16px">Thanks, '+esc(n)+'. Your link is ready.</p><a class="btn" href="'+esc(r.link_url)+'" target="_blank" rel="noopener" style="margin-top:20px">Open '+esc(p.n)+'<i>'+A+'</i></a>'+guide);
 if(r.delivery=='file'&&r.file_path){const url=fu(r.file_path,r.file_name);return fill2(rhead(p.n)+'<p class="lead" style="font-size:16px">Thanks, '+esc(n)+'. Your file is ready.</p><a class="btn" href="'+esc(url)+'" style="margin-top:20px">Download '+esc(r.file_name||'file')+'<i>'+DL+'</i></a>'+guide)}
 if(r.delivery=='text'){fill2(rhead(p.n)+'<pre id="gt">'+esc(r.body||'')+'</pre><button type="button" class="btn" id="gc">Copy prompt<i>'+A+'</i></button><p class="small">Fill in anything in brackets, then paste it into ChatGPT, Claude or Gemini.</p>');
  $('gc').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(r.body||'');say('<b>Copied.</b> Paste it into ChatGPT, Claude or Gemini.')}catch(e){say('Copy did not work here. Select the text and copy it.')}});return}
 fill(rhead('Thanks, '+n)+'<p class="lead" style="font-size:16px">We will email you at '+esc(m)+' about <b>'+esc(p.n)+'</b>.</p>');
};
const openRes=s=>{
 if(RES===null){pend=s;fill(rhead('Loading resource…')+'<p class="lead" role="status">Please wait while we open your resource.</p>');return}
 try{s=decodeURIComponent(s)}catch{}
 const p=RES.find(x=>x.id==s||social.resourceCode(x.rid)===s);
 if(p){
  const source=sourceFromLink();track(p,source,'visit');
  if(source!=='direct'&&p.pt!=='paid'&&p.del!=='none'){
   const c=social.config(p.social,source);
   if(social.usable(c,source))return getRes(p,source);
  }
  return showRes(p);
 }
 const q=PROMPTS.find(x=>x.id==s);if(q)return showPrompt(q);
 fill(rhead('Resource unavailable')+'<p class="lead" role="alert">'+(resourceLoadFailed?'We could not load the resource. Check your connection and try again.':'This resource may have been moved or unpublished.')+'</p><button type="button" class="btn" data-resource-retry>Try again<i>'+A+'</i></button>');
 dlg.querySelector('[data-resource-retry]').addEventListener('click',()=>location.reload());
};

document.addEventListener('click',e=>{const b=e.target.closest('[data-get]');if(!b||!RES)return;const p=RES.find(x=>x.id==b.dataset.get);if(p){const routeId=social.compactRoute(location.search)?.id;getRes(p,location.hash==='#p-'+encodeURIComponent(p.id)||routeId===p.id||routeId===social.resourceCode(p.rid)?sourceFromLink():'direct')}});
fetch(SBU+'/rest/v1/resources?select=id,title,slug,category,summary,tags,image_url,delivery,price_type,price,currency,button_label,download_count,social_access&published=eq.true&order=sort_order.asc,created_at.desc',{headers:SBH}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
 RES=d.map(r=>({db:1,id:r.slug,rid:r.id,c:r.category,n:r.title,d:r.summary||'',m:[...(r.tags||[]),...(r.download_count>=10?[r.download_count.toLocaleString('en-US')+(r.delivery=='text'?' copies':' downloads')]:[])],img:r.image_url,del:r.delivery,pt:r.price_type,price:r.price,cur:r.currency,b:r.button_label,dc:r.download_count,social:r.social_access}));
 const ord=['Software','Ebooks','Prompts','Templates'],cats=[...new Set(RES.map(p=>p.c))].sort((a,b)=>(ord.indexOf(a)+1||99)-(ord.indexOf(b)+1||99));
 G.resources.load(RES,cats);
}).catch(()=>{RES=[];resourceLoadFailed=true}).finally(()=>{if(pend){const s=pend;pend=null;openRes(s)}});

/* ---------- marquee ---------- */
const W=[['ChatGPT','chatgpt'],['Claude','claude'],['Gemini','gemini'],['Google Chrome','chrome'],['Facebook','facebook'],['Instagram','instagram'],['TikTok','tiktok'],['Excel','excel'],['Messenger','messenger']];
$('mq').innerHTML=W.concat(W).map(w=>'<span class="lg"><img src="/a/logos/'+w[1]+'.svg" alt="" width="26" height="26">'+w[0]+'</span>').join('');

/* ---------- hero tabs ---------- */
const HS=[
 {k:'Software',i:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8"/></svg>',n:'Torque Jobs',d:'Tailors your CV to every job, then fills in the form.',p:'Install',u:'Chrome extension',b:'Get it',h:'https://jobs.torquelabs.app/'},
 {k:'Prompts',i:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',n:'Clean your PC',d:'A tested prompt that cleans a slow Windows PC safely.',p:'Copy',u:'179 copies',b:'View',h:'#p-clean-your-pc'},

