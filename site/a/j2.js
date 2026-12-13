];

/* ---------- grid ---------- */
const chips=p=>'<div class="meta"><span class="chip on">'+esc(p.c)+'</span>'+p.m.map(m=>'<span class="chip'+(m=='Working name'?' sample':'')+'">'+esc(m)+'</span>').join('')+(p.s?'<span class="chip sample">Sample</span>':'')+'</div>';
const card=p=>'<article class="card lift">'+TH[p.c]+chips(p)+'<h3>'+esc(p.n)+'</h3><p>'+esc(p.d)+'</p><div class="foot"><span class="how">'+esc(p.g)+'</span><a class="btn sm" href="'+esc(p.h)+'">'+esc(p.b)+'<i>'+A+'</i></a></div></article>';
const pcard=p=>'<article class="card lift"><div class="pt">'+esc(p.t)+'</div>'+chips(p)+'<h3>'+esc(p.n)+'</h3><p>'+esc(p.d)+'</p><div class="foot"><a href="#p-'+p.id+'" class="how" style="text-decoration:underline;text-underline-offset:3px">View full prompt</a><button type="button" class="btn sm" data-copy="'+p.id+'">Copy prompt<i>'+A+'</i></button></div></article>';
const ALL=[...ITEMS.filter(p=>p.c=='Software'),...ITEMS.filter(p=>p.c=='Ebooks'),...PROMPTS.map(p=>Object.assign({pr:1},p)),...ITEMS.filter(p=>p.c=='Prompts'),...ITEMS.filter(p=>p.c=='Templates')];
const G={};
const setup=(v,items,cats)=>{
 const st={cat:'All',q:''};G[v]=st;
 const grid=$('grid-'+v),ce=$('cats-'+v);
 ce.innerHTML=['All',...cats].map(c=>'<button type="button" data-c="'+esc(c)+'" aria-pressed="'+(c=='All')+'">'+esc(c)+' <em>'+(c=='All'?items.length:items.filter(p=>p.c==c).length)+'</em></button>').join('');
 st.draw=()=>{const t=st.q.trim().toLowerCase();const L=items.filter(p=>(st.cat=='All'||p.c==st.cat)&&(!t||(p.n+' '+p.d+' '+p.c+' '+p.m.join(' ')+' '+(p.t||'')).toLowerCase().includes(t)));grid.innerHTML=L.length?L.map(p=>p.pr?pcard(p):card(p)).join(''):'<p class="empty">Nothing matches that yet. Try another word.</p>'};
 st.set=c=>{st.cat=c;ce.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c==c));st.draw()};
 ce.addEventListener('click',e=>{const b=e.target.closest('button');if(b)st.set(b.dataset.c)});
 $('q-'+v).addEventListener('input',e=>{st.q=e.target.value;st.draw()});
 st.draw();
};
setup('resources',ALL,['Software','Ebooks','Prompts','Templates'].filter(c=>ALL.some(p=>p.c==c)));
document.querySelectorAll('a[data-c]').forEach(a=>a.addEventListener('click',()=>G.resources.set(a.dataset.c)));

/* ---------- prompt detail + copy gate ---------- */
const ov=$('ov'),dlg=$('dlg'),toast=$('toast');
let lastFocus=null,tt;
const say=h=>{toast.innerHTML=h;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),2600)};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const X='<button type="button" class="x" data-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
const open=html=>{lastFocus=document.activeElement;dlg.innerHTML=html;ov.hidden=false;document.body.style.overflow='hidden';(dlg.querySelector('input,button.btn')||dlg.querySelector('.x')).focus()};
const close=()=>{ov.hidden=true;document.body.style.overflow='';if(location.hash.startsWith('#p-'))history.replaceState?history.replaceState(null,'','#resources'):0;if(lastFocus)lastFocus.focus()};
ov.addEventListener('click',e=>{if(e.target==ov||e.target.closest('[data-close]'))close()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&!ov.hidden)close()});
const doCopy=async p=>{try{await navigator.clipboard.writeText(p.t);say('<b>Copied.</b> Paste it into ChatGPT, Claude or Gemini.')}catch(e){say('Copy did not work here. Select the text and copy it.');showPrompt(p)}};
const gate=p=>{open('<div class="dh"><div><h3 id="dt">Get the prompt</h3><p class="lead" style="margin-top:6px;font-size:16px">Add your name and email once, and every prompt copies in one click.</p></div>'+X+'</div><form id="gf" novalidate><label class="f">Name<input id="gn" autocomplete="name" required></label><label class="f">Email<input id="ge" type="email" autocomplete="email" required></label><p class="err" id="gerr"></p><button class="btn" type="submit">Copy prompt<i>'+A+'</i></button></form>');
 $('gf').addEventListener('submit',e=>{e.preventDefault();const n=$('gn').value.trim(),m=$('ge').value.trim();if(!n||!/^\S+@\S+\.\S+$/.test(m)){$('gerr').textContent='Please add your name and a working email.';return}store.set('tl-user',JSON.stringify({n,m}));close();doCopy(p)})};
const copy=p=>{if(store.get('tl-user'))doCopy(p);else gate(p)};
const showPrompt=p=>open('<div class="dh"><div><p class="crumb" style="margin-bottom:12px">torquelabs.app<b>/prompts/'+p.id+'</b></p><h3 id="dt">'+esc(p.n)+'</h3></div>'+X+'</div><div class="meta" style="padding:0;margin-top:12px"><span class="chip on">'+esc(p.c)+'</span>'+p.m.map(m=>'<span class="chip">'+esc(m)+'</span>').join('')+(p.s?'<span class="chip sample">Sample</span>':'')+'</div><pre>'+esc(p.t)+'</pre><button type="button" class="btn" data-copy="'+p.id+'">Copy prompt<i>'+A+'</i></button><p class="small">Fill in anything in brackets, then paste it into ChatGPT, Claude or Gemini.</p>');
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const p=PROMPTS.find(x=>x.id==b.dataset.copy);if(!p)return;if(!ov.hidden)close();copy(p)});

/* ---------- marquee ---------- */
const W=[['ChatGPT','chatgpt'],['Claude','claude'],['Gemini','gemini'],['Google Chrome','chrome'],['Facebook','facebook'],['Instagram','instagram'],['TikTok','tiktok'],['Excel','excel'],['Messenger','messenger']];
$('mq').innerHTML=W.concat(W).map(w=>'<span class="lg"><img src="/a/logos/'+w[1]+'.svg" alt="" width="26" height="26">'+w[0]+'</span>').join('');

/* ---------- hero tabs ---------- */
const HS=[
 {k:'Software',i:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8"/></svg>',n:'Torque Jobs',d:'Tailors your CV to every job, then fills in the form.',p:'Install',u:'Chrome extension',b:'Get it',h:'https://jobs.torquelabs.app/'},
 {k:'Prompts',i:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',n:'Clean your PC',d:'A tested prompt that cleans a slow Windows PC safely.',p:'Copy',u:'179 copies',b:'View',h:'#p-clean-your-pc'},
