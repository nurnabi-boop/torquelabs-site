
];
const st=$('st'),pv=$('pv');
st.innerHTML=HS.map((h,i)=>'<button type="button" role="tab" aria-selected="'+(i==0)+'"><span>'+h.i+'</span>'+h.k+'</button>').join('');
pv.innerHTML=HS.map((h,i)=>'<div class="'+(i?'off':'')+'">'+TH[h.k]+'<h3>'+h.n+'</h3><p>'+h.d+'</p><div class="row"><span class="price">'+h.p+'<small>'+h.u+'</small></span><a class="btn sm" href="'+h.h+'">'+h.b+'<i>'+A+'</i></a></div></div>').join('');
let hi=0,ht;
const showH=i=>{hi=i;[...st.children].forEach((b,j)=>b.setAttribute('aria-selected',j==i));[...pv.children].forEach((d,j)=>d.classList.toggle('off',j!=i))};
const runH=()=>{clearInterval(ht);ht=setInterval(()=>showH((hi+1)%HS.length),3800)};
st.addEventListener('click',e=>{const b=e.target.closest('button');if(b){showH([...st.children].indexOf(b));runH()}});
runH();

/* ---------- spotlight tabs ---------- */
const TS=[
 {n:'01 · Software you install',t:'Tools that do the work',p:'Browser extensions and apps that handle the repetitive parts: job applications, comments, outreach and approvals.'},
 {n:'02 · Prompts you copy',t:'Tested prompts, ready to paste',p:'Find one, copy it, fill in the brackets and paste it into ChatGPT, Claude or Gemini.'}
];
const tl=$('tl'),tp=$('tp'),tabs=$('tabs');
tl.innerHTML=TS.map((t,i)=>'<button type="button" class="tb" role="tab" aria-selected="'+(i==0)+'"><span class="n">'+t.n+'</span><h3>'+t.t+'</h3><div class="bd"><div><p>'+t.p+'</p></div></div><span class="bar2"></span></button>').join('');
[...tp.children].forEach((m,i)=>m.classList.toggle('off',i!=0));
let si=0;
const showS=i=>{si=i;[...tl.children].forEach((b,j)=>{b.setAttribute('aria-selected',j==i);const bar=b.querySelector('.bar2');bar.style.animation='none';void bar.offsetWidth;bar.style.animation=''});[...tp.children].forEach((m,j)=>m.classList.toggle('off',j!=i))};
tl.addEventListener('click',e=>{const b=e.target.closest('.tb');if(b)showS([...tl.children].indexOf(b))});
tl.addEventListener('animationend',e=>{if(e.animationName=='fill')showS((si+1)%TS.length)});
tabs.addEventListener('mouseenter',()=>tabs.classList.add('paused'));
tabs.addEventListener('mouseleave',()=>tabs.classList.remove('paused'));

/* ---------- faq ---------- */
const F=[
 ['What does Torque Labs make?','Software you install, ebooks you download, prompts you copy and templates you fill in. You find all of them in Resources.'],
 ['What is Store OS?','Store OS is our separate product for online shops: an AI system that handles your Facebook business page. It has its own page, linked from the menu.'],
 ['Which AI tools do the prompts work with?','ChatGPT, Claude and Gemini. Copy the prompt, fill in the brackets and paste it in.'],
 ['How do I get something after I pick it?','Software installs from its own page, prompts copy in one click, and ebooks and templates download right away.'],
 ['Are the resources in Bangla?','Some are. Prompts and guides come in English or Bangla, and each one says which.'],
 ['Who is behind Torque Labs?','The team behind Torque, a design and development agency, and Store OS, our AI system for online shops.']
]
$('qa').innerHTML=F.map((f,i)=>'<details'+(i==0?' open':'')+'><summary>'+f[0]+'<span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg></span></summary><p>'+f[1]+'</p></details>').join('');

/* ---------- big text ---------- */
const big=$('big');
big.innerHTML=big.textContent.split(' ').map(w=>'<span>'+w+'</span>').join(' ');
const ws=[...big.children];
const lit=()=>{const r=big.getBoundingClientRect(),vh=innerHeight;if(!r.height)return;const k=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));const n=Math.round(k*ws.length);ws.forEach((w,i)=>w.classList.toggle('lit',i<n))};

/* ---------- Store OS ---------- */
const SOQ=(id)=>document.getElementById(id);
// hero feed
const FEED=[
 {t:'Inbox',w:'9:05 am',h:'<span class="bub">দাম কত? ঢাকার বাইরে ডেলিভারি হবে?</span><span class="bub me"><em>Store OS</em>দাম ১,২৫০ টাকা। সারা দেশে ক্যাশ অন ডেলিভারি আছে।</span>'},
 {t:'Comment reply',w:'9:04 am',h:'<span class="bub">Price?</span><span class="bub me"><em>Store OS</em>Sent you the price and colours in the inbox.</span>'},
 {t:'New order',w:'9:07 am',h:'<div class="ord"><b>#212 Jute tote</b><span>৳1,250</span></div><div class="oks"><span>Confirmed by call</span><span>Saved to sheet</span></div>'},
 {t:'Delivery',w:'11:30 am',h:'<span class="bub me" style="margin:0"><em>Store OS</em>Sent to the courier. Rumana got her tracking link.</span>'}
];
const sofeed=SOQ('sofeed');let fi=0;
const drawFeed=()=>{const a=[FEED[fi%4],FEED[(fi+1)%4]];sofeed.innerHTML=a.map(e=>'<div class="ev"><div class="t"><b>'+e.t+'</b><span>'+e.w+'</span></div>'+e.h+'</div>').join('')};
drawFeed();setInterval(()=>{fi=(fi+1)%4;drawFeed()},3600);
SOQ('soflow').innerHTML=[['Content','Post scheduled'],['Comments','Price sent to inbox'],['Inbox','Replied in Bangla'],['Orders','Confirmed and saved'],['Delivery','Courier booked'],['Follow-up','Review request sent']].map(r=>'<div><b>'+r[0]+'</b><span>'+r[1]+'</span></div>').join('');
const PR=['50 AI Prompts','30 Days of Posts','24 Ready Replies','E-commerce AI Prompt Pack','90-Day Content Scheduler','E-commerce AI Playbook','AI Inbox Bot','Social Media Autopilot','Facebook Page Autopilot'];
SOQ('somq').innerHTML=PR.concat(PR).map(w=>'<span>'+w+'</span>').join('');
// day
const DAY=[['Inbox','64 unread messages, and most ask the same three things.','Every question answered in Bangla or English, even at 2am.'],['Orders','Calling every cash-on-delivery buyer. Some never pick up.','Buyers confirm by message or a quick automatic call.'],['Courier','Typing each address into the courier site, one by one.','Order details go to the courier on their own, where it connects.'],['Posting',"It's 9pm and today's post still isn't written.",'A month of posts, written in your voice and scheduled.'],['Follow-up','Happy buyers never hear from you again.','Buyers get a thank-you, a review request and a re-order offer.']];
