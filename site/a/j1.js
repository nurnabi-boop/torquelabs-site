{
const A='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const sheet='<div class="sheet">'+'hhhhx..f.f....x.f..x'.split('').map(c=>'<span class="'+({h:'h',x:'x',f:'f'}[c]||'')+'"></span>').join('')+'</div>';
const TH={
 Software:'<div class="thumb t-sw"><div class="win"><b><span></span></b><i class="l"></i><i></i><i style="width:80%"></i><i style="width:55%"></i></div></div>',
 'Prompt packs':'<div class="thumb t-pr"><div class="ptxt">Write a product post for <u>[your product]</u> that speaks to <u>[your buyer]</u>…</div></div>',
 Prompts:'<div class="thumb t-pr"><div class="ptxt">Write a product post for <u>[your product]</u> that speaks to <u>[your buyer]</u>…</div></div>',
 Ebooks:'<div class="thumb t-eb"><div class="book">AI for your shop<em>E-commerce Series</em></div></div>',
 Guides:'<div class="thumb t-eb"><div class="book">Free AI tools<em>Guide</em></div></div>',
 Templates:'<div class="thumb t-tp">'+sheet+'</div>',
 Checklists:'<div class="thumb t-tp"><div class="pick" style="width:70%"><span class="on">Photos ready</span><span class="on">Prices set</span><span>Page live</span></div></div>',
 Setups:'<div class="thumb t-su"><div class="flow"><span>FB</span><i></i><span class="on">AI</span><i></i><span>✓</span></div></div>',
 'Free tools':'<div class="thumb t-sw"><div class="win"><b><span></span></b><i class="l" style="width:40%"></i><i></i><i style="width:70%"></i></div></div>'
};

/* ---------- data ---------- */
const ITEMS=[
 {c:'Software',n:'Torque Jobs',d:'Chrome extension that tailors your CV and cover letter to each job, then fills in the application.',m:['Chrome extension'],g:'Install',b:'Get Torque Jobs',h:'https://jobs.torquelabs.app/'},
 {c:'Software',n:'Muse AI Auto Allow',d:'Browser extension that clicks Allow on Muse AI permission prompts, so your automations keep running.',m:['Browser extension','Working name'],g:'Install',b:'Get it',h:'#resources'},
 {c:'Software',n:'Torque Comment',d:'Browser extension that writes social media comments for you with Claude or ChatGPT.',m:['Browser extension','Coming soon'],g:'Install',b:'Join the list',h:'#resources'},
 {c:'Software',n:'Torque Outreach',d:'Email outreach in one place: inbox, campaigns, leads and booking, with automatic customer profile finding.',m:['Web app','Coming soon'],g:'Sign in',b:'Join the list',h:'#resources'},
];
const CLEAN=`আমার Windows পিসি খুব স্লো। তুমি নিজে রিসার্চ করে আমার পিসি পরিষ্কার আর দ্রুত করে দাও। কোনো ক্লিনার সফটওয়্যার ইনস্টল করবে না, PowerShell দিয়ে নিজেই করবে। নিচের ধাপগুলো মেনে চলো:

১. প্রথমে শুধু পরীক্ষা করো, কিছু মুছবে না:
- প্রতিটা ড্রাইভে কত জায়গা খালি আছে
- RAM, CPU আর ডিস্ক কতটা ব্যবহার হচ্ছে, কোন প্রসেস সবচেয়ে বেশি রিসোর্স নিচ্ছে
- স্টার্টআপে কোন কোন অ্যাপ চালু হয়
- বড় ক্যাশ ফোল্ডার: npm, pip, pnpm, yarn, Temp, crash dump, shader cache, ব্রাউজার ক্যাশ, Docker
- কোডিং প্রজেক্টের node_modules, .next, dist, build, __pycache__, .venv ফোল্ডার: কোনটা কত বড়, আর প্রজেক্টটা শেষ কবে এডিট হয়েছে
- Recycle Bin-এ কত জায়গা আছে
- Windows Defender চালু আছে কিনা, ভাইরাস ডেটাবেস কতদিন পুরনো

২. নিরাপত্তা পরীক্ষা: Startup ফোল্ডার, রেজিস্ট্রির Run কী আর Scheduled Task-এ সন্দেহজনক কিছু আছে কিনা দেখো। যেমন: অচেনা .pyw/.vbs/.bat/.ps1 ফাইল, Windows-এর নাম নকল করা ফাইল, AppData থেকে চলা অচেনা exe, বা লুকানো (obfuscated) কোড। সন্দেহজনক কোনো ফাইল কখনো চালাবে না, শুধু পড়ে দেখবে। কিছু পেলে আমাকে জানাবে, নিজে থেকে মুছবে না।

৩. এগুলো অনুমতি ছাড়াই মুছতে পারো, কারণ এগুলো নিজে থেকে আবার তৈরি হয়:
- npm/pip/pnpm/yarn ক্যাশ (তাদের নিজস্ব কমান্ড দিয়ে, যেমন npm cache clean --force, pip cache purge)
- Temp ফোল্ডারের ৩ দিনের বেশি পুরনো ফাইল
- crash dump আর shader cache

৪. এগুলো মোছার আগে লিস্ট আর সাইজ দেখিয়ে আমার অনুমতি নেবে:
- প্রজেক্টের node_modules, build, .next ফোল্ডার
- Downloads বা অন্য যেকোনো ব্যক্তিগত ফোল্ডারের ফাইল
- Recycle Bin খালি করা
- Docker ডেটা, AI মডেল (HuggingFace ইত্যাদি)
- স্টার্টআপ অ্যাপ বন্ধ করা বা কোনো সেটিং পরিবর্তন করা

৫. কখনো করবে না: আমার ডকুমেন্ট, ছবি, ভিডিও, প্রজেক্টের সোর্স কোড, Windows/Program Files-এর সিস্টেম ফাইল, বা ব্রাউজারের পাসওয়ার্ড/প্রোফাইল ডেটায় হাত দেবে না।

৬. শেষে বাংলায় একটা রিপোর্ট দাও:
- কী কী মুছেছ আর মোট কত GB খালি হয়েছে
- পিসি স্লো হওয়ার আসল কারণ কী
- কোন স্টার্টআপ অ্যাপ বন্ধ করা উচিত
- কোনো নিরাপত্তা সমস্যা পেয়েছ কিনা
- আমাকে নিজে কী কী করতে হবে`;
const PROMPTS=[
 {id:'clean-your-pc',c:'Prompts',n:'Clean your PC',d:'Find what slows a Windows PC down and clean it safely with PowerShell.',m:['Productivity','Bangla','179 copies'],t:CLEAN},
