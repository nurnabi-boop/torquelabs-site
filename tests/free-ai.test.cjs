const assert=require('node:assert/strict'),{chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const C=require('../site/a/ai-offer-catalog.js'),SA=require('../site/a/social-access.js');
const products=[
  ['Google AI Pro for Students','Google Gemini','gemini'],
  ['ChatGPT Pro for Open Source','OpenAI','chatgpt'],
  ['Codex for Students','OpenAI','codex'],
  ['Notion Business for Startups','Notion','notion'],
  ['Azure for Students','Microsoft','azure'],
  ['Claude Ultra for Open Source','Anthropic','claude'],
  ['GitHub Copilot Student','GitHub','github-copilot'],
  ['ChatGPT Free','OpenAI','chatgpt'],
  ['Claude Free','Anthropic','claude'],
  ['Perplexity Standard','Perplexity','perplexity'],
  ['Canva Free','Canva','canva'],
  ['GitHub Copilot Free','GitHub','github-copilot'],
  ['Mistral Vibe','Mistral AI','mistral'],
  ['DeepSeek','DeepSeek','deepseek'],
  ['ElevenLabs Free','ElevenLabs','elevenlabs'],
  ['OpenRouter Free Models','OpenRouter','openrouter'],
  ['Cloudflare Workers AI','Cloudflare','cloudflare-workers']
];
const raw=C.stringify(products.map(([name,provider],i)=>({name,provider,category:i===10?'Design':i===16?'API & models':'Developer',type:i===0?'Education':i===2?'Special offer':'Free tier',duration:'Sample duration',description:'Sample description',eligibility:'Sample requirement',renewal:'Sample renewal',url:'https://example.com/offer/'+i}))),catalog=C.parse(raw);
assert.equal(catalog.length,17);
for(let i=0;i<products.length;i++){
 const logo=C.logoFor(catalog[i]);assert.equal(logo,products[i][2]);
 assert(fs.existsSync(path.join(__dirname,'../site/a/ai-logos/'+logo+'.svg')));
}
assert.equal(C.logoFor({name:'Example AI',provider:'__proto__'}),'');
assert.throws(()=>C.parse(C.stringify([{...catalog[0],url:'javascript:alert(1)'}])));
assert.throws(()=>C.parse('{"version":1,"offers":[]}'));
const profile='https://www.facebook.com/profile.php?id=61578837823777',profiles={facebook:profile,x:'https://x.com/test_torque',instagram:'https://www.instagram.com/test.torque/'},id='e7841ab4-758e-4b2a-a17f-2a2bcbec922b';
const resource={id,slug:'free-ai',title:'Free AI Plans & Offers',delivery:'text',price_type:'free',button_label:'Unlock AI offers',social_access:Object.fromEntries(Object.entries(profiles).map(([k,url])=>[k,{enabled:true,profile:url,actions:['follow']}]))};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
const site=path.resolve(__dirname,'../site');
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');const f=path.join(site,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);if(!f.startsWith(site)){res.writeHead(403);return res.end();}fs.readFile(f,(err,data)=>{if(err){res.writeHead(404);return res.end();}res.setHeader('content-type',({'html':'text/html','js':'application/javascript','css':'text/css','jpg':'image/jpeg','svg':'image/svg+xml'})[f.split('.').pop()]||'text/plain');res.end(data);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 for(const [width,source,configured] of [[1280,'facebook',true],[375,'direct',false],[390,'x',true],[390,'instagram',true],[375,'x',false]]){
   const follow=configured&&source!=='direct';
   const context=await browser.newContext({viewport:{width,height:850}}),page=await context.newPage();let claims=[],events=[],errors=[],failClaim=true;page.on('pageerror',e=>errors.push(e.message));
   await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(u.hostname.endsWith('supabase.co')){
     if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
     if(u.pathname.endsWith('/resources'))return r.fulfill({headers:cors,json:[configured?resource:{...resource,social_access:{facebook:resource.social_access.facebook}}]});
     if(u.pathname.endsWith('/record_resource_social_event')){events.push(r.request().postDataJSON());return r.fulfill({headers:cors,json:null})}
     if(u.pathname.endsWith('/claim_resource_with_source')){claims.push(r.request().postDataJSON());if(failClaim){failClaim=false;return r.fulfill({status:503,headers:cors,json:{message:'failure'}})}return r.fulfill({headers:cors,json:{delivery:'text',body:raw}})}
   }if(['www.facebook.com','x.com','www.instagram.com'].includes(u.hostname))return r.fulfill({status:200,body:'Test profile (mock)'});
    return r.fulfill({status:200,body:''});});
   const link=SA.share('free-ai',source,origin,id);assert.equal(SA.documentRoute(link).id,'free-ai');assert.equal(SA.documentRoute(link).source,source);
   await page.goto(link);await page.locator('#ai-name').waitFor();assert.deepEqual(await page.locator('.tl-step-name').allTextContents(),follow?['Name','Email','Follow']:['Name','Email']);assert.equal(await page.locator('.ai-offer').count(),0);
   const cover=page.locator('#ai-cover');
   await cover.waitFor();
   await page.waitForFunction(()=>{const i=document.getElementById('ai-cover');return i.complete&&i.naturalWidth===1800&&i.naturalHeight===1800});
   assert(await cover.evaluate(i=>{const b=i.getBoundingClientRect();return getComputedStyle(i).objectFit==='contain'&&Math.abs(b.width-b.height)<1&&b.width>240&&b.left>=0&&b.right<=innerWidth}));
   assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),'https://torquelabs.app/a/free-ai-cover.jpg?v=2');
   await page.locator('#ai-name').fill('A');await page.getByRole('button',{name:'Continue'}).click();await page.getByText('Enter your name.',{exact:true}).waitFor();
   await page.locator('#ai-name').fill('QA Tester');await page.getByRole('button',{name:'Continue'}).click();await page.locator('#ai-email').waitFor();
   await page.reload();await page.locator('#ai-email').waitFor();
   const submit=page.locator('#ai-step-form button[type=submit]');
   await page.locator('#ai-email').fill('broken');await submit.click();assert.equal(await page.locator('#ai-email').count(),1);
   await page.locator('#ai-email').fill('qa@example.net');await submit.click();
   if(follow){
     await page.locator('[data-sa-get]').waitFor();assert(await page.locator('[data-sa-get]').isDisabled());assert.equal(claims.length,0);
     assert.equal(await page.locator('[data-sa-action="follow"]').getAttribute('href'),profiles[source]);
     const popup=context.waitForEvent('page');await page.locator('a[data-sa-action="follow"]').click();const external=await popup;await external.close();await page.bringToFront();await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
     if(await page.locator('[data-sa-return]').isVisible())await page.locator('[data-sa-return]').click();await page.locator('[data-sa-get]:not([disabled])').waitFor();
     await page.reload();await page.locator('[data-sa-get]:not([disabled])').waitFor();
     await page.locator('[data-sa-get]').click();await page.getByText('That did not go through. Please try again in a moment.',{exact:true}).waitFor();assert.equal(await page.locator('.ai-offer').count(),0);
     await page.locator('[data-sa-get]').click();
   }else{
     await page.getByText('That did not go through. Please try again in a moment.',{exact:true}).waitFor();assert.equal(await page.locator('[data-sa-get]').count(),0);
     await submit.click();
   }
   await page.locator('#ai-directory:not([hidden])').waitFor();assert.equal(await page.locator('.ai-offer').count(),17);
   // Every actual catalog card must show a correct, decodable local product logo.
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('.ai-offer-mark img')).length===17&&Array.from(document.querySelectorAll('.ai-offer-mark img')).every(img=>img.complete&&img.naturalWidth>0&&!img.hidden));
   assert.deepEqual(await page.locator('.ai-offer-mark img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src'))),products.map(p=>'/a/ai-logos/'+p[2]+'.svg'));
   assert(await page.locator('.ai-offer-mark img').evaluateAll(imgs=>imgs.every(img=>img.getBoundingClientRect().width===32&&img.getBoundingClientRect().height===32)));
   assert.equal(claims.at(-1).p_resource,id);assert.equal(claims.at(-1).p_name,'QA Tester');assert.equal(claims.at(-1).p_email,'qa@example.net');assert.equal(claims.at(-1).p_source,source);assert.equal(events.some(e=>e.p_event==='follow_click'),follow);
   const storage=await page.evaluate(()=>sessionStorage.getItem('tl-free-ai-v2'));assert(!storage.includes('qa@example.net'));await page.reload();await page.locator('#ai-directory:not([hidden])').waitFor();assert.equal(claims.length,2);
   await page.locator('#ai-search').fill('Cloudflare Workers AI');assert.equal(await page.locator('.ai-offer').count(),1);assert.equal(await page.locator('.ai-apply').getAttribute('href'),catalog.at(-1).url);
   await page.locator('.ai-offer summary').click();assert(await page.getByText('Who qualifies',{exact:true}).isVisible());
   await page.locator('#ai-search').fill('zzz-nothing');assert(await page.locator('#ai-empty').isVisible());await page.locator('#ai-clear').click();assert.equal(await page.locator('.ai-offer').count(),17);
   await page.locator('#ai-type').selectOption('Education');assert.equal(await page.locator('.ai-offer').count(),1);await page.locator('#ai-type').selectOption('');
   await page.getByRole('button',{name:'Design',exact:true}).click();assert.equal(await page.locator('.ai-offer').count(),1);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));assert.deepEqual(errors,[]);
   if(process.env.AI_SCREENSHOT&&source==='facebook'){await page.locator('#ai-categories button').first().click();await page.screenshot({path:process.env.AI_SCREENSHOT,fullPage:true})}
   await context.close();console.log('PASS free AI directory',width,source,configured?'configured':'no follow','uncropped full cover, gate, retry, reload, claim, search, filters, all 17 product logos and official link');
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
