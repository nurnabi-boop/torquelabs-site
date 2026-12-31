(()=>{
 'use strict';
 const SA=window.TLSocial,C=window.TLAIOffers,cfg=window.TL_CONFIG,$=id=>document.getElementById(id),esc=C.esc;
 const form=$('ai-form'),key='tl-free-ai-v2';
 let resource,source,config,followRequired=false,name='',email='',dispose=null,offers=[],category='',trackQueue=Promise.resolve();
 const headers={apikey:cfg.anonKey,Authorization:'Bearer '+cfg.anonKey,'Content-Type':'application/json'};
 const read=()=>{try{return JSON.parse(sessionStorage.getItem(key))||{}}catch{return {}}};
 const write=state=>{try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}};
 const stateFor=()=>{const s=read();return s.id===resource.id&&s.source===source&&s.profile===config.profile&&Date.now()-s.time<86400000?s:{}};
 const save=extra=>write({id:resource.id,source,profile:config.profile,time:Date.now(),...extra});
 const rpc=async(fn,body)=>{const res=await fetch(cfg.url+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(body)});if(!res.ok)throw Error('Request failed');return res.json().catch(()=>null)};
 const visitor=(()=>{try{const p=sessionStorage.getItem('tl-social-session');if(p)return p;const id=crypto.randomUUID();sessionStorage.setItem('tl-social-session',id);return id}catch{return crypto.randomUUID()}})();
 const track=event=>{trackQueue=trackQueue.then(()=>rpc('record_resource_social_event',{p_resource:resource.id,p_source:source,p_visitor:visitor,p_event:event})).catch(()=>{})};
 function showForm(step,html){dispose?.();dispose=null;form.innerHTML=SA.stepper(step,followRequired?3:2)+html;}
 function fieldStep(step,title,description,field,label,type,value,autocomplete,max){
   const submitLabel=step===2&&!followRequired?esc(resource.button_label||'Unlock AI offers'):'Continue';
   showForm(step,'<h2>'+title+'</h2><p class="lead">'+description+'</p><form id="ai-step-form"><label class="f" for="'+field+'">'+label+'<input id="'+field+'" name="'+field+'" type="'+type+'" autocomplete="'+autocomplete+'" value="'+esc(value)+'" maxlength="'+max+'" required></label><p role="alert" class="ai-form-error" id="ai-error"></p><button class="btn" type="submit">'+submitLabel+'<i aria-hidden="true">→</i></button>'+(step===2?'<button class="ai-back" type="button" id="ai-back">← Back</button>':'')+'</form><p class="privacy-note">Your name and email are recorded by Torque Labs when you unlock the directory. No social login is requested.</p>');
   return $('ai-step-form');
 }
 async function claim(){
   await Promise.race([trackQueue,new Promise(r=>setTimeout(r,1500))]);
   const result=await rpc('claim_resource_with_source',{p_resource:resource.id,p_name:name,p_email:email,p_source:source,p_visitor:visitor});
   const list=C.parse(result?.body);
   save({body:C.stringify(list)});name=email='';showDirectory(list,true);
 }
 function nameStep(focus=false){
   const f=fieldStep(1,'What is your name?','Start here to get free access to the AI directory.','ai-name','Your name','text',name,'name',200);
   f.onsubmit=e=>{e.preventDefault();const v=$('ai-name').value.trim();if(v.length<2){$('ai-error').textContent='Enter your name.';return;}name=v;save({step:2,email,name});emailStep(true)};
   if(focus)$('ai-name').focus({preventScroll:true});
 }
 function emailStep(focus=false){
   const f=fieldStep(2,'Enter your email','One more detail before opening the offers.','ai-email','Email address','email',email,'email',254);
   $('ai-back').onclick=()=>{save({step:1,email,name});nameStep(true)};
   f.onsubmit=async e=>{
     e.preventDefault();const v=$('ai-email').value.trim();
     if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){$('ai-error').textContent='Enter a valid email address.';return;}
     email=v;save({step:followRequired?3:2,email,name});
     if(followRequired){followStep();return;}
     const button=f.querySelector('button[type="submit"]'),back=$('ai-back');
     if(button.disabled)return;button.disabled=back.disabled=true;
     $('ai-error').textContent='';
     try{await claim()}catch{$('ai-error').textContent='That did not go through. Please try again in a moment.';button.disabled=back.disabled=false;}
   };
   if(focus)$('ai-email').focus({preventScroll:true});
 }
 function followStep(){
   showForm(3,'<h2>Follow to unlock</h2><div id="ai-social"></div>');
   dispose=SA.mount($('ai-social'),{id:resource.id,title:resource.title},source,config,{inline:true,onBack:()=>{save({step:2,email,name});emailStep(true)},buttonLabel:resource.button_label||'Unlock AI offers',onEvent:track,onGet:claim});
 }
 const label=type=>type==='Free tier'?'Free tier':type;
 function showDirectory(list,focus=false){
   dispose?.();dispose=null;offers=list;$('ai-gate').hidden=true;$('ai-directory').hidden=false;$('ai-total').textContent=offers.length;
   const cats=[...new Set(offers.map(o=>o.category))].sort();
   $('ai-categories').innerHTML=['',...cats].map(c=>'<button type="button" data-category="'+esc(c)+'" aria-pressed="'+(c===category)+'">'+esc(c||'All categories')+'</button>').join('');
   $('ai-categories').onclick=e=>{const b=e.target.closest('button');if(!b)return;category=b.dataset.category;$('ai-categories').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()};
   $('ai-search').oninput=render;$('ai-type').onchange=render;$('ai-clear').onclick=()=>{$('ai-search').value='';$('ai-type').value='';$('ai-categories').querySelector('button').click()};
   render();if(focus){$('ai-heading').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}
 }
 function offerMark(o){
   const initials=esc(o.provider.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase());
   const logo=C.logoFor(o);
   return '<span class="ai-offer-mark'+(logo?' has-logo':'')+'" aria-hidden="true">'+
     (logo?'<img src="/a/ai-logos/'+logo+'.svg" alt="" width="32" height="32" decoding="async"><span class="ai-logo-initials" hidden>'+initials+'</span>':initials)+'</span>';
 }
 function render(){
   const query=$('ai-search').value.trim().toLowerCase(),type=$('ai-type').value;
   const filtered=offers.filter(o=>(!category||o.category===category)&&(!type||type===o.type)&&(!query||[o.name,o.provider,o.category,o.type,o.duration,o.description,o.eligibility].join(' ').toLowerCase().includes(query)));
   $('ai-result-count').textContent=filtered.length+' of '+offers.length+' offers';
   $('ai-grid').innerHTML=filtered.map(o=>'<article class="ai-offer '+(o.type==='Special offer'?'special':'')+'"><div class="ai-offer-head">'+offerMark(o)+'<div class="ai-offer-name"><h2>'+esc(o.name)+'</h2><small>'+esc(o.provider)+'</small></div></div><div class="ai-offer-meta"><span>'+esc(label(o.type))+'</span><span>'+esc(o.duration)+'</span><span>'+esc(o.category)+'</span></div><p>'+esc(o.description)+'</p><details><summary>Eligibility &amp; renewal</summary><dl><dt>Who qualifies</dt><dd>'+esc(o.eligibility)+'</dd><dt>After the offer</dt><dd>'+esc(o.renewal)+'</dd></dl></details><a class="ai-apply" target="_blank" rel="noopener noreferrer" href="'+esc(o.url)+'">'+(o.type==='Free tier'?'View free plan':'Check eligibility')+' <span aria-hidden="true">↗</span></a></article>').join('');
   $('ai-grid').querySelectorAll('.ai-offer-mark img').forEach(img=>{
     const useInitials=()=>{img.hidden=true;img.nextElementSibling.hidden=false;img.parentElement.classList.remove('has-logo');};
     img.addEventListener('error',useInitials,{once:true});
     if(img.complete&&!img.naturalWidth)useInitials();
   });
   $('ai-empty').hidden=filtered.length!==0;
 }
 function unavailable(){form.innerHTML='<h2>Resource unavailable</h2><p class="lead">We could not load the AI offers. Please try again in a moment.</p><button class="btn" id="ai-retry">Try again<i aria-hidden="true">↻</i></button>';$('ai-retry').onclick=()=>location.reload();}
 async function load(){
   try{
     const u=new URL(cfg.url+'/rest/v1/resources');u.search=new URLSearchParams({select:'id,slug,title,delivery,price_type,button_label,social_access,image_url',slug:'eq.free-ai',published:'eq.true',limit:'1'});
     const res=await fetch(u,{headers});if(!res.ok)throw Error();const rows=await res.json();resource=rows[0];
     if(!resource||resource.slug!=='free-ai'||resource.delivery!=='text'||resource.price_type==='paid')throw Error();
     const cover=$('ai-cover');
     if(cover&&resource.image_url){
       try{
         const image=new URL(resource.image_url,location.origin),fallback=cover.src;
         if((image.protocol==='https:'||image.origin===location.origin)&&image.href!==fallback){
           cover.addEventListener('error',()=>{cover.src=fallback},{once:true});
           cover.src=image.href;
         }
       }catch{}
     }
     source=SA.documentRoute(location.href)?.source||'direct';
     config=SA.config(resource.social_access,source);
     followRequired=SA.isPlatform(source)&&SA.usable(config,source);
     track('visit');const saved=stateFor();
     if(saved.body){try{showDirectory(C.parse(saved.body));return}catch{}}
     email=typeof saved.email==='string'?saved.email:'';name=typeof saved.name==='string'?saved.name:'';
     if(saved.step===3&&email&&name&&followRequired)followStep();else if(saved.step>=2&&name)emailStep();else nameStep();
   }catch{unavailable()}
 }
 load();
})();
