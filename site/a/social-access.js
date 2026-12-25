(function(root) {
  'use strict';
  const platforms = {facebook:{name:'Facebook',icon:'f',actions:['like','follow']},x:{name:'X (Twitter)',icon:'𝕏',actions:['like','repost','follow']},instagram:{name:'Instagram',icon:'◎',actions:['like','repost','follow']}};
  const knownSharePages = new Set(['claude-ultra-free-for-6-months-open-source','muse-ai-auto-allow-2','clean-your-pc']);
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
  function usable(c,key) {return c.enabled&&!!postKey(c.post,key)&&(!c.actions.includes('follow')||profileOK(c.profile,key));}
  function share(slug,key,origin=location.origin) {
    const query=isPlatform(key)?'?source='+key:'';
    return knownSharePages.has(slug)?origin+'/r/'+encodeURIComponent(slug)+'/index.html'+query:origin+'/'+query+'#p-'+encodeURIComponent(slug);
  }
  function label(key,action) {
    if(action==='follow') return 'Follow my profile';
    if(action==='repost') return 'Repost the post';
    return key==='facebook'?'Like the Facebook post':key==='instagram'?'Like the Instagram post':'Like the post';
  }
  function mount(container, resource, key, c, options={}) {
    const platform=platforms[key];
    const signature=JSON.stringify([c.post,c.profile,c.actions]);
    const storageKey='tl-social-v1:'+resource.id+':'+key;
    const fresh=()=>({signature,validated:false,skipped:false,clicks:[],unlocked:c.actions.length===0});
    let state=fresh(),step=1, entered='',disposed=false;
    const read=()=>{
      if(options.preview)return;
      try {
        const s=JSON.parse(localStorage.getItem(storageKey));
        if(s?.signature===signature && Array.isArray(s.clicks)) {
          state={signature,validated:s.validated===true,skipped:s.skipped===true,clicks:c.actions.filter(a=>s.clicks.includes(a)),unlocked:s.unlocked===true||s.clicks.some(a=>c.actions.includes(a))||!c.actions.length};
        }
      }catch{}
    };
    const write=()=>{if(!options.preview)try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}};
    const event=e=>options.onEvent?.(e);
    const visible=()=>!disposed&&container.isConnected&&container.querySelector('.sa-flow');
    const refresh=()=>{
      if(!visible()){dispose();return;}
      read();
      if(step===2&&state.clicks.length){state.unlocked=true;write();}
      const get=container.querySelector('[data-sa-get]');
      if(get)get.disabled=!state.unlocked;
      const status=container.querySelector('[data-sa-status]');
      if(status)status.textContent=state.unlocked?'Resource access is ready.':'Open any optional action or choose Skip to continue.';
      container.querySelectorAll('[data-sa-action]').forEach(a=>{
        const mark=a.querySelector('.sa-mark');
        if(mark)mark.textContent=state.clicks.includes(a.dataset.saAction)?'Opened ↗':'Open ↗';
      });
    };
    function dispose() {
      disposed=true;
      window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',onVisibility);
      window.removeEventListener('storage',onStorage);
      container.removeEventListener('keydown',onKey);
    }
    function onVisibility(){if(document.visibilityState==='visible')refresh();}
    function onStorage(e){if(e.key===storageKey)refresh();}
    function onKey(e){if(e.key!=='Tab'||options.preview)return;const items=[...container.querySelectorAll('button:not([disabled]),a[href],input:not([disabled])')];if(!items.length)return;if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}}
    const openIcon='<span aria-hidden="true">↗</span>';
    const image=(()=>{try{const u=new URL(resource.image);return /^https?:$/.test(u.protocol)||u.protocol==='blob:'?u.href:'';}catch{return '';}})();
    const header=()=>'<div class="sa-header"><div class="sa-brand"><span class="sa-icon" aria-hidden="true">'+platform.icon+'</span><span>'+platform.name+'<small>Torque Labs · Free resource</small></span></div><button type="button" class="sa-close" aria-label="Close" data-sa-close>×</button></div>'
      +'<div class="sa-progress" aria-label="Step '+step+' of 2"><span class="sa-step '+(step===1?'current':'complete')+'" '+(step===1?'aria-current="step"':'')+'><b>1</b> Post link</span><span class="sa-step '+(step===2?'current':'')+'" '+(step===2?'aria-current="step"':'')+'><b>2</b> Get resource</span></div>'
      +'<div class="sa-resource">'+(image?'<img src="'+esc(image)+'" alt="">':'')+'<div><h3 id="dt">'+esc(resource.title)+'</h3><p>'+esc(resource.description)+'</p></div></div>';
    function render(focus=true) {
      if(disposed)return;
      const actionHTML=c.actions.map(a=>{
        const target=a==='follow'?url(c.profile,key):url(c.post,key);
        return target?'<a class="sa-action" data-sa-action="'+a+'" href="'+esc(target.href)+'" target="_blank" rel="noopener noreferrer"><span class="sa-action-icon" aria-hidden="true">'+({like:'♡',repost:'⇄',follow:'+'}[a])+'</span><span>'+esc(label(key,a))+'</span><span class="sa-mark">Open ↗</span></a>':'';
      }).join('');
      const body=step===1?'<div class="sa-content"><h4>Paste the '+platform.name+' post link</h4><p>Copy the link to the original post and paste it here.</p><form data-sa-form novalidate><label for="sa-post">Post URL</label><div class="sa-input"><input id="sa-post" name="post" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…" value="'+esc(entered)+'" aria-describedby="sa-error"><button type="button" class="sa-secondary" data-sa-paste>Paste</button></div><p id="sa-error" class="sa-error" role="alert"></p><button class="sa-primary" type="submit">Continue <span aria-hidden="true">→</span></button></form><button class="sa-text" type="button" data-sa-skip>Skip to resource access</button></div>'
        :'<div class="sa-content"><h4 tabindex="-1">Get your free resource</h4><p>'+(state.validated?'Post link matched. ':'')+'Support Torque Labs if you like. Social actions are optional.</p><div class="sa-actions">'+actionHTML+'</div><p class="sa-disclaimer">We record button clicks only. Likes, reposts and follows are not verified.</p><p data-sa-status class="sa-status" aria-live="polite"></p><button class="sa-primary" data-sa-get type="button">Get Free Resource <span aria-hidden="true">→</span></button><div class="sa-footer"><button class="sa-text" type="button" data-sa-back>Back</button><button class="sa-text" type="button" data-sa-skip>Continue / Skip</button></div><p class="sa-small">Next, enter your name and email to receive the resource.</p></div>';
      container.innerHTML='<section class="sa-flow">'+header()+body+'</section>';
      const q=s=>container.querySelector(s);
      q('[data-sa-close]').onclick=()=>{dispose();options.onClose?.();};
      if(step===1){
        q('[data-sa-paste]').onclick=async()=>{try{q('#sa-post').value=await navigator.clipboard.readText();q('#sa-error').textContent='';}catch{q('#sa-error').textContent='Clipboard unavailable. Paste the link manually.';}q('#sa-post')?.focus();};
        q('[data-sa-form]').onsubmit=e=>{
          e.preventDefault();entered=q('#sa-post').value.trim();
          const provided=postKey(entered,key),expected=postKey(c.post,key);
          if(!provided||provided!==expected){event('post_invalid');q('#sa-error').textContent=provided?'This is a different post. Paste the link to the configured original post.':'Enter a valid '+platform.name+' post URL.';q('#sa-post').setAttribute('aria-invalid','true');q('#sa-post').focus();return;}
          state.validated=true;write();event('post_valid');step=2;render();
        };
      }else{
        q('[data-sa-back]').onclick=()=>{step=1;render();};
        q('[data-sa-get]').onclick=()=>{if(state.unlocked){dispose();options.onGet?.();}};
        container.querySelectorAll('[data-sa-action]').forEach(a=>a.addEventListener('click',()=>{
          const type=a.dataset.saAction;
          if(!state.clicks.includes(type))state.clicks.push(type);
          state.unlocked=true;write();event(type+'_click');refresh();
        }));
      }
      q('[data-sa-skip]').onclick=()=>{state.unlocked=true;state.skipped=true;write();if(step===1){step=2;render();}else refresh();};
      refresh();
      if(focus)(q(step===1?'#sa-post':'h4')||q('[data-sa-get]'))?.focus({preventScroll:true});
    }
    read();if(state.validated||state.skipped||state.clicks.length)step=2;
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',onVisibility);window.addEventListener('storage',onStorage);container.addEventListener('keydown',onKey);
    render();return dispose;
  }
  const api={platforms,isPlatform,postKey,profileOK,config,usable,share,label,mount};
  root.TLSocial=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window==='undefined'?globalThis:window);
