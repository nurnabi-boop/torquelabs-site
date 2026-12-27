 ['Core kit','Playbook, kits, bundle','Everything you need to run the shop with AI yourself.',[['E-commerce AI Playbook','What to sell and how to start','January'],['Ramadan and Eid Campaign Kit','Ready before Ramadan','January'],['The remaining core kits and the bundle','Content, support, branding, photos and ads','February']]],
 ['Done for you','Inbox bot, auto-posting setup','We set it up on your page and show you how it works. This is where most of your time comes back.',[['AI Inbox Bot','Messenger and WhatsApp bot that answers and takes orders','January'],['Social Media Autopilot',"AI writes the month's posts and schedules them",'January'],['Order Confirmation Automation','For cash-on-delivery orders','Coming soon'],['AI Product Photo Pack','20 lifestyle photos of your products','Coming soon']]],
 ['Software','Monthly tools','Software that keeps the whole page running for you.',[['Facebook Page Autopilot','Posts, replies, orders and follow-up joined up','February'],['Store OS software','Beta announced in February','February']]]];
const lad=SOQ('lad');
lad.innerHTML=LD.map((l,i)=>'<button type="button" class="ls" aria-pressed="'+(i==3)+'" data-i="'+i+'"><span class="n">Step '+(i+1)+'</span><b>'+esc(l[0])+'</b><span>'+esc(l[1])+'</span></button>').join('');
const setL=i=>{lad.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.i==i));SOQ('lbar').style.width=((i+1)/LD.length*100)+'%';const l=LD[i];SOQ('ld').innerHTML='<div><p class="k">Step '+(i+1)+' of 5</p><h3>'+esc(l[0])+'</h3><p>'+esc(l[2])+'</p></div><ul>'+l[3].map((x,j)=>'<li style="animation-delay:'+(j*.06)+'s"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span><em>'+esc(x[2])+'</em></li>').join('')+'</ul>'};
lad.addEventListener('click',e=>{const b=e.target.closest('.ls');if(b)setL(+b.dataset.i)});setL(3);
// faq
const SF=[['Who is Store OS for?','People who run their own online shop: Facebook page sellers in Bangladesh, small Shopify and WooCommerce stores anywhere, and people who are about to start.'],["I'm not technical. Will I manage?","Yes. Every kit comes with step-by-step guides and short videos. If you'd rather not touch the setup at all, we can do it for you."],['Can the bot reply in Bangla?','Yes. The AI Inbox Bot answers in Bangla and English, and it can take an order right in the chat.'],["I don't have time for a call. Can I still get help?","Of course. Start with the free starter kit and the one-minute explainer, no call needed. If you get stuck, message us on WhatsApp and we'll reply in writing."],['Is it safe for my Facebook page?',"We only use Meta's official tools and approved Messenger and WhatsApp platforms. We never send spam."],["I haven't started selling yet. Where do I begin?",'Start with the free starter kit, then the E-commerce AI Playbook. It covers what to sell and how to start without buying lots of stock.'],['How do I pay?','In taka with bKash or Nagad, or in US dollars by card.']];
SOQ('soqa').innerHTML=SF.map((f,i)=>'<details'+(i==0?' open':'')+'><summary>'+esc(f[0])+'<span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg></span></summary><p>'+esc(f[1])+'</p></details>').join('');
// form
SOQ('sof').addEventListener('submit',e=>{e.preventDefault();const n=SOQ('sofn').value.trim(),c=SOQ('sofc').value.trim();if(!n||!(/^\S+@\S+\.\S+$/.test(c)||/^[+\d][\d\s-]{6,}$/.test(c))){SOQ('soferr').textContent='Please add your name and a WhatsApp number or email.';return}SOQ('soferr').textContent='';SOQ('sofok').innerHTML='<p class="ok">Thanks, '+esc(n)+'. This page is a preview, so nothing was sent yet.</p>'});

/* ---------- router ---------- */
const VIEWS=['home','storeos','resources'];
const ALIAS={store:'resources',prompts:'resources','store-os':'storeos'};
const HOMESEC=['site','spot','how','faq'];
const nav=$('nav'),pill=$('pill'),hl=pill.querySelector('.hl'),links=[...pill.querySelectorAll('a[data-v]')];
let view='home';
const moveHl=key=>{const a=links.find(l=>l.dataset.v==key)||links[0];hl.style.left=a.offsetLeft+'px';hl.style.width=a.offsetWidth+'px'};
const show=v=>{view=v;document.querySelectorAll('.view').forEach(el=>el.hidden=el.dataset.view!=v)};
const route=()=>{
 let h=location.hash.slice(1);
 if(!h&&window.TLSocial){const short=TLSocial.compactRoute(location.search);if(short)h='p-'+short.id;else {const share=TLSocial.shortPath(location.pathname);if(share){h='p-'+share.slug;const u=new URL('/',location.origin);u.search=location.search;u.searchParams.set('v','8');if(share.source!=='direct')u.searchParams.set('source',share.source);else u.searchParams.delete('source');u.hash=h;history.replaceState(null,'',u.href)}}}
 if(!h){const seg=location.pathname.split('/').filter(Boolean);if((seg[0]=='r'||seg[0]=='prompts')&&seg[1]){h='p-'+seg[1];if(seg[0]=='r')history.replaceState(null,'','/'+location.search+'#'+h)}else h=seg[0]||'home'}
 h=ALIAS[h]||h;
 if(h.startsWith('p-')){if(view!='resources'){show('resources');scrollTo(0,0)}openRes(h.slice(2));onScroll();return}
 if(!ov.hidden)close();
 if(VIEWS.includes(h)){const was=view;show(h);if(h=='home'||was!=h)scrollTo(0,0)}
 else if(HOMESEC.includes(h)){show('home');requestAnimationFrame(()=>$(h).scrollIntoView())}
 else if(h.startsWith('so-')&&$(h)){show('storeos');requestAnimationFrame(()=>$(h).scrollIntoView())}
 else{show('home')}
 onScroll();
};
const onScroll=()=>{nav.classList.toggle('sc',scrollY>10);let key=view;if(view=='home'){['faq'].forEach(id=>{const el=$(id);if(el.getBoundingClientRect().top<160)key=id})}moveHl(key);if(view=='home')lit()};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
addEventListener('hashchange',route);
route();

/* ---------- reveal + counters ---------- */
const count=el=>{const n=+el.dataset.n;let t0=null;const f=t=>{if(t0===null)t0=t;const k=Math.min(1,Math.max(0,(t-t0)/1200));el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-n]').forEach(count);io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));
const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){count(e.target);io2.unobserve(e.target)}}));
document.querySelectorAll('.proof [data-n]').forEach(el=>io2.observe(el));
}
;(()=>{const b=document.createElement('div');b.id='pg';document.body.appendChild(b);let t=0;const u=()=>{t=0;const h=document.documentElement,m=h.scrollHeight-h.clientHeight;b.style.transform='scaleX('+(m>0?h.scrollTop/m:0)+')'};addEventListener('scroll',()=>{if(!t){t=1;requestAnimationFrame(u)}},{passive:true});u()})();

