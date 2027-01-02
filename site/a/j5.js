/* ---------- router ---------- */
const VIEWS=['home','resources'];
const ALIAS={store:'resources',prompts:'resources','store-os':'home'};
const HOMESEC=['spot','fk','fk-inside','how','faq'];
const nav=$('nav'),pill=$('pill'),hl=pill.querySelector('.hl'),links=[...pill.querySelectorAll('a[data-v]')];
let view='home';
const moveHl=key=>{const a=links.find(l=>l.dataset.v==key)||links[0];hl.style.left=a.offsetLeft+'px';hl.style.width=a.offsetWidth+'px'};
const show=v=>{view=v;document.querySelectorAll('.view').forEach(el=>el.hidden=el.dataset.view!=v)};
const route=()=>{
 const resource=TLSocial.documentRoute(location.href);
 if(resource){location.assign(TLSocial.documentUrl(resource));return}
 let h=location.hash.slice(1)||location.pathname.split('/').filter(Boolean)[0]||'home';
 h=ALIAS[h]||h;
 if(h.startsWith('p-')){if(view!='resources'){show('resources');scrollTo(0,0)}openRes(h.slice(2));onScroll();return}
 if(!ov.hidden)close();
 if(VIEWS.includes(h)){const was=view;show(h);if(h=='home'||was!=h)scrollTo(0,0)}
 else if(HOMESEC.includes(h)){show('home');requestAnimationFrame(()=>$(h).scrollIntoView())}
 else{show('home')}
 onScroll();
};
const onScroll=()=>{nav.classList.toggle('sc',scrollY>10);let key=view;if(view=='home'){['faq'].forEach(id=>{const el=$(id);if(el.getBoundingClientRect().top<160)key=id})}moveHl(key);if(view=='home')lit()};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
addEventListener('hashchange',route);
{const mb=$('mb'),mn=$('mnav');const setM=o=>{mn.hidden=!o;mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Close menu':'Open menu')};mb.addEventListener('click',()=>setM(mn.hidden));mn.addEventListener('click',e=>{if(e.target.closest('a'))setM(false)});addEventListener('keydown',e=>{if(e.key=='Escape')setM(false)});addEventListener('resize',()=>{if(innerWidth>1060)setM(false)})}
route();

/* ---------- reveal + counters ---------- */
const count=el=>{const n=+el.dataset.n;let t0=null;const f=t=>{if(t0===null)t0=t;const k=Math.min(1,Math.max(0,(t-t0)/1200));el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-n]').forEach(count);io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));
const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){count(e.target);io2.unobserve(e.target)}}));
document.querySelectorAll('.proof [data-n]').forEach(el=>io2.observe(el));
}
;(()=>{const b=document.createElement('div');b.id='pg';document.body.appendChild(b);let t=0;const u=()=>{t=0;const h=document.documentElement,m=h.scrollHeight-h.clientHeight;b.style.transform='scaleX('+(m>0?h.scrollTop/m:0)+')'};addEventListener('scroll',()=>{if(!t){t=1;requestAnimationFrame(u)}},{passive:true});u()})();

