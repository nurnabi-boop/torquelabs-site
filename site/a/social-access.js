(function(root) {
  'use strict';
  const platforms = {facebook:{name:'Facebook',icon:'f',actions:['follow']},x:{name:'X (Twitter)',icon:'𝕏',actions:['follow']},instagram:{name:'Instagram',icon:'◎',actions:['follow']}};
  const knownSharePages = {'claude-ultra-free-for-6-months-open-source':'claude','muse-ai-auto-allow-2':'muse','clean-your-pc':'pc'};
  const sourceCodes={facebook:'f',x:'x',instagram:'i',direct:'d'};
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isPlatform = key => Object.prototype.hasOwnProperty.call(platforms,key);
  const url = (raw, key) => {
    try {
      if (typeof raw !== 'string' || raw.length > 2048) return null;
      const u = new URL(raw.trim());
      if(u.protocol !== 'https:' || u.username || u.password || u.port) return null;
      const allowed = {facebook:['facebook.com','www.facebook.com','m.facebook.com','web.facebook.com','fb.watch','fb.com'],x:['x.com','www.x.com','twitter.com','www.twitter.com','mobile.twitter.com'],instagram:['instagram.com','www.instagram.com','m.instagram.com']};
      return isPlatform(key) && allowed[key].includes(u.hostname) ? u : null;
    } catch { return null; }
  };
  function postKey(raw, key) {
    const u=url(raw,key); if(!u) return null;
    const path=u.pathname.replace(/\/+$/,'');
    if(key==='x') {
      const m=path.match(/^\/(?:[A-Za-z0-9_]+|i\/web)\/status\/(\d+)(?:\/(?:photo|video)\/\d+)?$/);
      return m?'x:'+m[1]:null;
    }
    if(key==='instagram') {
      const m=path.match(/^\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)$/);
      return m?'instagram:'+m[1]:null;
    }
    if(u.hostname==='fb.watch') return /^\/[A-Za-z0-9_-]+$/.test(path)?'fb.watch:'+path:null;
    if(/^\/(?:story|permalink)\.php$/.test(path)){
      const f=u.searchParams.get('story_fbid'),id=u.searchParams.get('id');
      return f&&id?'facebook:story:'+id+':'+f:null;
    }
    if(/^\/(?:photo|photo\.php)$/.test(path)&&u.searchParams.get('fbid')) return 'facebook:photo:'+u.searchParams.get('fbid');
    if(path==='/watch'&&u.searchParams.get('v')) return 'facebook:video:'+u.searchParams.get('v');
    if(/^\/(?:share\/(?:p\/|r\/|v\/)?|reel\/)[A-Za-z0-9_-]+$/.test(path) ||
       /^\/(?:[A-Za-z0-9_.-]+\/|groups\/[A-Za-z0-9_.-]+\/)(?:posts|permalink|videos)\/[A-Za-z0-9_.-]+$/.test(path)) return 'facebook:'+path;
    return null;
  }
  function profileOK(raw,key) {
    const u=url(raw,key); if(!u)return false;
    const p=u.pathname.replace(/\/+$/,'');
    if(key==='facebook'&&/^\/share\/[A-Za-z0-9_-]+$/.test(p))return true;
    if(postKey(raw,key))return false;
    if(key==='facebook') return p==='/profile.php'?!!u.searchParams.get('id'):/^\/[A-Za-z0-9_.-]+$/.test(p)&&!/^\/(?:share|watch|reel|login|settings|help|home\.php)$/i.test(p);
    return /^\/[A-Za-z0-9_.]+$/.test(p)&&!/^\/(?:home|i|explore|search|intent|settings|login|accounts|p|reel|tv)$/i.test(p);
  }
  function config(raw,key) {
    const c=raw && typeof raw==='object' ? raw[key] : null;
    return {enabled:c?.enabled===true,post:'',profile:typeof c?.profile==='string'?c.profile:'',actions:['follow']};
  }
  function usable(c,key) {return c.enabled&&c.actions.length>0&&(!c.actions.some(a=>a!=='follow')||!!postKey(c.post,key))&&(!c.actions.includes('follow')||profileOK(c.profile,key));}
  function resourceCode(id) {
    const hex=String(id||'').replace(/-/g,'');
    if(!/^[0-9a-f]{32}$/i.test(hex))return '';
    return btoa(hex.match(/../g).map(h=>String.fromCharCode(parseInt(h,16))).join('')).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  }
  const readableSlug = value => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(value||'')) && String(value).length<=160;
  const aliasSlug = alias => Object.keys(knownSharePages).find(slug=>knownSharePages[slug]===alias);
  function share(slug,key,origin=location.origin,id) {
    const code=sourceCodes[key]||'d';
    if(slug==='free-ai')return origin+'/r/free-ai'+(code==='d'?'':'-'+code)+'/';
    const alias=Object.prototype.hasOwnProperty.call(knownSharePages,slug)?knownSharePages[slug]:null;
    if(alias)return origin+'/r/'+alias+(code==='d'?'':'-'+code)+'/';
    // All future resources use the same independent resource document.
    if(readableSlug(slug)&&!aliasSlug(slug))return origin+'/r/?'+slug+'-'+code;
    const rid=resourceCode(id);
    return rid?origin+'/r/?'+code+'='+rid:origin+'/r/?resource='+encodeURIComponent(slug)+'&source='+encodeURIComponent(key||'direct');
  }
  function documentRoute(href) {
    const u=new URL(href), path=u.pathname, q=u.searchParams;
    const ai=path.match(/^\/r\/free-ai(?:-([fxi]))?(?:\/index\.html)?\/?$/);
    if(ai)return {id:'free-ai',source:ai[1]?Object.keys(sourceCodes).find(k=>sourceCodes[k]===ai[1]):'direct'};
    const explicit=q.get('resource');
    const source=isPlatform(q.get('source'))?q.get('source'):'direct';
    if(explicit)return {id:explicit,source};
    const compact=compactRoute(u.search);
    if(compact)return {id:compact.id,source:compact.source,byId:/^[fxid]$/.test(compact.param)&&/^[A-Za-z0-9_-]{22}$/.test(compact.id)};
    const old=shortPath(path);
    if(old)return {id:old.slug,source:old.source};
    if(u.hash.startsWith('#p-'))return {id:decodeSafe(u.hash.slice(3)),source};
    const alias=q.get('r');
    if(alias&&aliasSlug(alias))return {id:aliasSlug(alias),source};
    const m=path.match(/^\/(?:r|prompts)\/([^/]+)(?:\/index\.html)?\/?$/);
    if(m&&m[1]!=='index.html'){
      const parts=m[1].match(/^([a-z0-9]+)(?:-([fxid]))?$/);
      const known=parts&&aliasSlug(parts[1]);
      if(known)return {id:known,source:parts[2]?Object.keys(sourceCodes).find(k=>sourceCodes[k]===parts[2]):source};
      return {id:decodeSafe(m[1]),source};
    }
    return null;
  }
  function decodeSafe(x){try{return decodeURIComponent(x)}catch{return x}}
  function documentUrl(route,origin=location.origin){
    if(route.byId)return origin+'/r/?'+(sourceCodes[route.source]||'d')+'='+encodeURIComponent(route.id);
    return share(route.id,route.source,origin);
  }
  function cleanPathShare(slug,key,origin=location.origin) {
    const alias=Object.prototype.hasOwnProperty.call(knownSharePages,slug)?knownSharePages[slug]:null;
    const code=sourceCodes[key]||'d';
    return alias?origin+'/s/'+alias+(code==='d'?'':'-'+code):null;
  }
  function legacyPreviewShare(slug,key,origin=location.origin) {
    const alias=knownSharePages[slug];
    return Object.prototype.hasOwnProperty.call(knownSharePages,slug)?origin+'/s/'+alias+'-'+(sourceCodes[key]||'d')+'.html':null;
  }
  function shortPath(pathname) {
    const m=String(pathname).match(/^\/s\/([a-z0-9]+)(?:-([fxid]))?(?:\.html)?\/?$/);
    if(!m)return null;
    const slug=Object.keys(knownSharePages).find(k=>knownSharePages[k]===m[1]);
    const source=Object.keys(sourceCodes).find(k=>sourceCodes[k]===(m[2]||'d'));
    return slug&&source?{slug,source}:null;
  }
  function compactRoute(search) {
    const query=new URLSearchParams(search);
    // Retain every previously generated UUID-based link, and accept f=claude as an alias.
    for(const [source,code] of Object.entries(sourceCodes)){
      const value=query.get(code);
      if(!value)continue;
      const alias=aliasSlug(value);
      if(alias)return {source,id:alias,param:code};
      if(/^[A-Za-z0-9_-]{22}$/.test(value))return {source,id:value,param:code};
    }
    for(const [param,value] of query){
      if(value!=='')continue;
      const direct=aliasSlug(param);
      if(direct)return {source:'direct',id:direct,param};
      const m=param.match(/^(.+)-([fxid])$/);
      if(!m||!readableSlug(m[1]))continue;
      const source=Object.keys(sourceCodes).find(k=>sourceCodes[k]===m[2]);
      return {source,id:aliasSlug(m[1])||m[1],param};
    }
    return null;
  }
  function label(key,action) {
    if(action==='follow') return 'Follow on '+platforms[key].name;
    if(action==='repost') return 'Repost the post';
    return key==='facebook'?'Like the Facebook post':key==='instagram'?'Like the Instagram post':'Like the post';
  }
  function mount(container, resource, key, c, options={}) {
    const platform=platforms[key], actions=c.actions;
    const signature=JSON.stringify([c.post,c.profile,actions]);
    const storageKey=(options.inline?'tl-social-v3:':'tl-social-v2:')+resource.id+':'+key;
    let done=[],pending=null,disposed=false,busy=false;
    const unlocked=()=>actions.every(a=>done.includes(a));
    const read=()=>{
      if(options.preview)return;
      try{
        const state=JSON.parse((options.inline?sessionStorage:localStorage).getItem(storageKey));
        if(state?.signature===signature&&Array.isArray(state.done)){
          done=[];
          for(const action of actions){if(!state.done.includes(action))break;done.push(action);}
          pending=state.pending===actions[done.length]?state.pending:null;
        }
      }catch{}
    };
    const write=()=>{if(!options.preview)try{(options.inline?sessionStorage:localStorage).setItem(storageKey,JSON.stringify({signature,done,pending}));}catch{}};
    const event=e=>options.onEvent?.(e);
    const visible=()=>!disposed&&container.isConnected&&container.querySelector('.sa-flow');
    const refresh=()=>{
      if(!visible()){dispose();return;}
      read();render(false);
    };
    function completePending(){
      if(!pending||pending!==actions[done.length])return;
      done.push(pending);pending=null;write();render(false);
    }
    function onReturn(){if(visible()&&pending&&document.visibilityState==='visible')completePending();}
    function onVisibility(){if(document.visibilityState==='visible')onReturn();}
    function onStorage(e){if(e.key===storageKey)refresh();}
    function dispose(){
      disposed=true;
      window.removeEventListener('focus',onReturn);
      document.removeEventListener('visibilitychange',onVisibility);
      window.removeEventListener('storage',onStorage);
      container.removeEventListener('keydown',onKey);
    }
    function onKey(e){if(e.key!=='Tab'||options.preview||options.inline)return;const items=[...container.querySelectorAll('button:not([disabled]),a[href]')];if(!items.length)return;if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}}
    const image=(()=>{try{const u=new URL(resource.image);return /^https?:$/.test(u.protocol)||u.protocol==='blob:'?u.href:'';}catch{return '';}})();
    function render(focus=true){
      if(disposed||busy)return;
      const current=actions[done.length], ready=unlocked();
      const html=actions.map((action,i)=>{
        const complete=done.includes(action), active=action===current, waiting=pending===action;
        const target=action==='follow'?url(c.profile,key):url(c.post,key);
        const href=options.demoTarget?options.demoTarget(action):target?.href;
        const content='<span class="sa-action-icon" aria-hidden="true">'+(complete?'✓':i+1)+'</span><span>'+esc(label(key,action))+'</span><span class="sa-mark">'+(complete?'Done':waiting?'Waiting for return':active?'Open ↗':'Locked')+'</span>';
        return active&&href?'<a class="sa-action active" data-sa-action="'+action+'" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+content+'</a>':'<div class="sa-action '+(complete?'done':'locked')+'" data-sa-action="'+action+'" aria-disabled="true">'+content+'</div>';
      }).join('');
      const actionsText='Follow my '+platform.name+' profile and come back here to unlock the resource.';
      const progress=actions.length>1?'<div class="sa-meter"><div class="sa-meter-track"><span style="width:'+Math.round(done.length/actions.length*100)+'%"></span></div><span>'+done.length+' / '+actions.length+'</span></div>':'';
      const details='<p class="sa-inline-intro">'+actionsText+'</p>'+progress+'<div class="sa-actions">'+html+'</div>'
        +(pending?'<button class="sa-secondary sa-return" type="button" data-sa-return>I’ve returned — continue</button>':'')
        +'<p class="sa-disclaimer">Link visits are recorded; actual follows are not verified.</p><p data-sa-status class="sa-status" aria-live="polite">'+(ready?'Ready to unlock.':pending?'Return here after visiting the link.':'Visit the link to continue.')+'</p>'
        +'<div class="sa-inline-buttons"><button class="sa-primary" data-sa-get type="button" '+(ready?'':'disabled')+'>'+esc(options.buttonLabel||'Unlock Resource')+' <span aria-hidden="true">→</span></button>'+(options.onBack?'<button class="sa-secondary sa-back" type="button" data-sa-back>Back</button>':'')+'</div><p class="sa-error" data-sa-error role="alert"></p>';
      container.innerHTML=options.inline?'<section class="sa-flow sa-inline">'+details+'</section>':'<section class="sa-flow"><div class="sa-header"><div class="sa-brand"><span class="sa-icon" aria-hidden="true">'+platform.icon+'</span><span>'+platform.name+'<small>Torque Labs · Free resource</small></span></div><button type="button" class="sa-close" aria-label="Close" data-sa-close>×</button></div><div class="sa-resource">'+(image?'<img src="'+esc(image)+'" alt="">':'')+'<div><h3 id="dt">'+esc(resource.title)+'</h3><p>'+esc(resource.description)+'</p></div></div><div class="sa-content">'+details+'</div></section>';
      const q=s=>container.querySelector(s);
      if(q('[data-sa-close]'))q('[data-sa-close]').onclick=()=>{dispose();options.onClose?.();};
      if(q('[data-sa-back]'))q('[data-sa-back]').onclick=()=>{if(!busy){dispose();options.onBack?.();}};
      q('[data-sa-get]').onclick=async()=>{
        if(!unlocked()||busy)return;
        busy=true;const b=q('[data-sa-get]');b.disabled=true;b.textContent='Unlocking…';const back=q('[data-sa-back]');if(back)back.disabled=true;
        try{await options.onGet?.();dispose();}
        catch(err){busy=false;render(false);const error=q('[data-sa-error]');if(error)error.textContent='That did not go through. Please try again in a moment.';}
      };
      if(q('[data-sa-return]'))q('[data-sa-return]').onclick=completePending;
      const link=q('a[data-sa-action]');
      if(link)link.onclick=()=>{
        const action=link.dataset.saAction;
        if(action!==actions[done.length])return;
        pending=action;write();event(action+'_click');
        // Preserve the live anchor for the browser's native navigation, then refresh.
        setTimeout(()=>{if(!disposed&&pending===action)render(false);},0);
      };
      if(focus)(q('a[data-sa-action]')||q('[data-sa-get]'))?.focus({preventScroll:true});
    }
    read();
    window.addEventListener('focus',onReturn);document.addEventListener('visibilitychange',onVisibility);window.addEventListener('storage',onStorage);container.addEventListener('keydown',onKey);
    render();return dispose;
  }
  function stepper(step,total=3,emailFirst=false){
    const names=emailFirst?['Email','Name','Follow']:total===2?['Name','Email']:['Name','Email','Follow'];
    return '<ol class="tl-stepper" aria-label="Step '+step+' of '+total+'">'+names.map((name,i)=>{
      const n=i+1,done=n<step,current=n===step;
      return '<li class="tl-step '+(done?'is-done':current?'is-current':'is-next')+'" '+(current?'aria-current="step"':'')+'><span class="tl-step-dot" aria-hidden="true">'+(done?'✓':n)+'</span><span class="tl-step-name">'+name+'</span></li>';
    }).join('')+'</ol>';
  }
  function mountPreview(container,resource,key,c,options={}){
    let name='',email='',disposeSocial=null,disposed=false;
    const dispose=()=>{disposed=true;disposeSocial?.();};
    function shell(step,body){
      if(disposed)return;
      let img='';try{const u=new URL(resource.image);if(['http:','https:','blob:'].includes(u.protocol))img=u.href;}catch{}
      container.innerHTML='<section class="sa-preview-frame '+(img?'has-image':'')+'"><div class="sa-preview-art" aria-hidden="true"></div><div class="sa-preview-body"><div class="sa-preview-top">'+stepper(step,3,options.emailFirst)+'<button class="sa-preview-x" aria-label="Close preview" type="button">×</button></div><h3>'+esc(resource.title)+'</h3>'+body+'</div></section>';
      if(img)container.querySelector('.sa-preview-art').style.backgroundImage='url('+JSON.stringify(img)+')';
      container.querySelector('.sa-preview-x').onclick=()=>{dispose();options.onClose?.();};
    }
    function step1(){shell(1,'<p>Add your name and email, then follow my profile to unlock.</p><form><label>Your name<input data-sa-preview-name required autocomplete="off" value="'+esc(name)+'"></label><p class="sa-error" role="alert"></p><button class="sa-primary" type="submit">Next →</button></form>');const f=container.querySelector('form');f.onsubmit=e=>{e.preventDefault();name=f.querySelector('input').value.trim();if(name.length<2){f.querySelector('.sa-error').textContent='Please add your name.';return;}step2();};}
    function step2(){shell(2,'<p>Thanks, '+esc(name)+'. Now add your email.</p><form><label>Your email<input data-sa-preview-email type="email" required autocomplete="off" value="'+esc(email)+'"></label><p class="sa-error" role="alert"></p><div class="sa-inline-buttons"><button class="sa-primary" type="submit">Next →</button><button class="sa-secondary" data-preview-back type="button">Back</button></div></form>');const f=container.querySelector('form');f.querySelector('[data-preview-back]').onclick=step1;f.onsubmit=e=>{e.preventDefault();email=f.querySelector('input').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){f.querySelector('.sa-error').textContent='Enter a valid email.';return;}step3();};}
    function step3(){shell(3,'<div data-preview-gate></div>');disposeSocial=mount(container.querySelector('[data-preview-gate]'),resource,key,c,{preview:true,inline:true,demoTarget:options.demoTarget,onBack:()=>{disposeSocial?.();step2();},onGet:()=>{dispose();options.onGet?.();}});}
    if(options.emailFirst){
      function first(){shell(1,'<p>Enter your email to start.</p><form><label>Your email<input type="email" required autocomplete="off" value="'+esc(email)+'"></label><p class="sa-error" role="alert"></p><button class="sa-primary" type="submit">Next →</button></form>');const f=container.querySelector('form');f.onsubmit=e=>{e.preventDefault();email=f.querySelector('input').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){f.querySelector('.sa-error').textContent='Enter a valid email.';return;}second();};}
      function second(){shell(2,'<p>Enter your name to continue.</p><form><label>Your name<input required autocomplete="off" value="'+esc(name)+'"></label><p class="sa-error" role="alert"></p><div class="sa-inline-buttons"><button class="sa-primary" type="submit">Next →</button><button class="sa-secondary" data-preview-back type="button">Back</button></div></form>');const f=container.querySelector('form');f.querySelector('[data-preview-back]').onclick=first;f.onsubmit=e=>{e.preventDefault();name=f.querySelector('input').value.trim();if(name.length<2){f.querySelector('.sa-error').textContent='Please add your name.';return;}third();};}
      function third(){shell(3,'<div data-preview-gate></div>');disposeSocial=mount(container.querySelector('[data-preview-gate]'),resource,key,c,{preview:true,inline:true,demoTarget:options.demoTarget,onBack:()=>{disposeSocial?.();second();},onGet:()=>{dispose();options.onGet?.();}});}
      first();
    }else step1();return dispose;
  }
  const api={platforms,isPlatform,postKey,profileOK,config,usable,share,resourceCode,compactRoute,documentRoute,documentUrl,shortPath,cleanPathShare,legacyPreviewShare,label,mount,mountPreview,stepper};
  root.TLSocial=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window==='undefined'?globalThis:window);
