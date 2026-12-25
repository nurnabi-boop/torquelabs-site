(function(root) {
  'use strict';
  const platforms = {facebook:{name:'Facebook',icon:'f',actions:['follow']},x:{name:'X (Twitter)',icon:'𝕏',actions:['follow','like','repost']},instagram:{name:'Instagram',icon:'◎',actions:['follow','like','repost']}};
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
    return {enabled:c?.enabled===true,post:typeof c?.post==='string'?c.post:'',profile:typeof c?.profile==='string'?c.profile:'',actions:platforms[key].actions.filter(a=>!Array.isArray(c?.actions)||c.actions.includes(a))};
  }
  function usable(c,key) {return c.enabled&&c.actions.length>0&&(!c.actions.some(a=>a!=='follow')||!!postKey(c.post,key))&&(!c.actions.includes('follow')||profileOK(c.profile,key));}
  function resourceCode(id) {
    const hex=String(id||'').replace(/-/g,'');
    if(!/^[0-9a-f]{32}$/i.test(hex))return '';
    return btoa(hex.match(/../g).map(h=>String.fromCharCode(parseInt(h,16))).join('')).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  }
  function share(slug,key,origin=location.origin,id) {
    const code=sourceCodes[key]||'d';
    if(Object.prototype.hasOwnProperty.call(knownSharePages,slug))return origin+'/s/'+knownSharePages[slug]+'-'+code+'.html';
    const rid=resourceCode(id);
    return rid?origin+'/?'+code+'='+rid:origin+'/'+(isPlatform(key)?'?source='+key:'')+'#p-'+encodeURIComponent(slug);
  }
  function compactRoute(search) {
    const query=new URLSearchParams(search);
    for(const [source,code] of Object.entries(sourceCodes)){
      const id=query.get(code);
      if(id&&/^[A-Za-z0-9_-]{22}$/.test(id))return {source,id};
    }
    return null;
  }
  function label(key,action) {
    if(action==='follow') return 'Follow my profile';
    if(action==='repost') return 'Repost the post';
    return key==='facebook'?'Like the Facebook post':key==='instagram'?'Like the Instagram post':'Like the post';
  }
  function mount(container, resource, key, c, options={}) {
    const platform=platforms[key], actions=c.actions;
    const signature=JSON.stringify([c.post,c.profile,actions]);
    const storageKey='tl-social-v2:'+resource.id+':'+key;
    let done=[],pending=null,disposed=false;
    const unlocked=()=>actions.every(a=>done.includes(a));
    const read=()=>{
      if(options.preview)return;
      try{
        const state=JSON.parse(localStorage.getItem(storageKey));
        if(state?.signature===signature&&Array.isArray(state.done)){
          done=[];
          for(const action of actions){if(!state.done.includes(action))break;done.push(action);}
          pending=state.pending===actions[done.length]?state.pending:null;
        }
      }catch{}
    };
    const write=()=>{if(!options.preview)try{localStorage.setItem(storageKey,JSON.stringify({signature,done,pending}));}catch{}};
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
    function onKey(e){if(e.key!=='Tab'||options.preview)return;const items=[...container.querySelectorAll('button:not([disabled]),a[href]')];if(!items.length)return;if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}}
    const image=(()=>{try{const u=new URL(resource.image);return /^https?:$/.test(u.protocol)||u.protocol==='blob:'?u.href:'';}catch{return '';}})();
    function render(focus=true){
      if(disposed)return;
      const current=actions[done.length], ready=unlocked();
      const html=actions.map((action,i)=>{
        const complete=done.includes(action), active=action===current, waiting=pending===action;
        const target=action==='follow'?url(c.profile,key):url(c.post,key);
        const href=options.demoTarget?options.demoTarget(action):target?.href;
        const content='<span class="sa-action-icon" aria-hidden="true">'+(complete?'✓':i+1)+'</span><span>'+esc(label(key,action))+'</span><span class="sa-mark">'+(complete?'Done':waiting?'Waiting for return':active?'Open ↗':'Locked')+'</span>';
        return active&&href?'<a class="sa-action active" data-sa-action="'+action+'" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+content+'</a>':'<div class="sa-action '+(complete?'done':'locked')+'" data-sa-action="'+action+'" aria-disabled="true">'+content+'</div>';
      }).join('');
      container.innerHTML='<section class="sa-flow"><div class="sa-header"><div class="sa-brand"><span class="sa-icon" aria-hidden="true">'+platform.icon+'</span><span>'+platform.name+'<small>Torque Labs · Free resource</small></span></div><button type="button" class="sa-close" aria-label="Close" data-sa-close>×</button></div>'
       +'<div class="sa-resource">'+(image?'<img src="'+esc(image)+'" alt="">':'')+'<div><h3 id="dt">'+esc(resource.title)+'</h3><p>'+esc(resource.description)+'</p></div></div>'
       +'<div class="sa-content"><h4 tabindex="-1">'+(ready?'Resource unlocked!':'Unlock your free resource')+'</h4><p>Open each '+platform.name+' step in order, then return here.</p><div class="sa-meter"><div class="sa-meter-track"><span style="width:'+Math.round(done.length/Math.max(1,actions.length)*100)+'%"></span></div><span>'+done.length+' / '+actions.length+'</span></div><div class="sa-actions">'+html+'</div>'
       +(pending?'<button class="sa-secondary sa-return" type="button" data-sa-return>I’ve returned — continue</button>':'')
       +'<p class="sa-disclaimer">Only opening each link is tracked. We cannot verify actual social activity.</p><p data-sa-status class="sa-status" aria-live="polite">'+(ready?'All steps opened. You can now get the resource.':pending?'Return here after visiting the link.':'Complete the next step to continue.')+'</p><button class="sa-primary" data-sa-get type="button" '+(ready?'':'disabled')+'>Unlock Resource →</button></div></section>';
      const q=s=>container.querySelector(s);
      q('[data-sa-close]').onclick=()=>{dispose();options.onClose?.();};
      q('[data-sa-get]').onclick=()=>{if(unlocked()){dispose();options.onGet?.();}};
      if(q('[data-sa-return]'))q('[data-sa-return]').onclick=completePending;
      const link=q('a[data-sa-action]');
      if(link)link.onclick=()=>{
        const action=link.dataset.saAction;
        if(action!==actions[done.length])return;
        pending=action;write();event(action+'_click');
        // Preserve the live anchor for the browser's native navigation, then refresh.
        setTimeout(()=>{if(!disposed&&pending===action)render(false);},0);
      };
      if(focus)q('h4')?.focus({preventScroll:true});
    }
    read();
    window.addEventListener('focus',onReturn);document.addEventListener('visibilitychange',onVisibility);window.addEventListener('storage',onStorage);container.addEventListener('keydown',onKey);
    render();return dispose;
  }
  const api={platforms,isPlatform,postKey,profileOK,config,usable,share,resourceCode,compactRoute,label,mount};
  root.TLSocial=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window==='undefined'?globalThis:window);
