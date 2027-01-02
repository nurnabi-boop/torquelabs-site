const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const SA=require('../site/a/social-access.js');
const base=path.resolve(__dirname,'../site');
const posts={facebook:'https://www.facebook.com/demo/posts/123',x:'https://x.com/demo/status/123',instagram:'https://www.instagram.com/p/AbC123/'};
const profiles={facebook:'https://facebook.com/demo',x:'https://x.com/demo',instagram:'https://instagram.com/demo/'};
const slug='claude-ultra-free-for-6-months-open-source';
const fixture={id:'c7841ab4-758e-4b2a-a17f-2a2bcbec922b',title:'Claude Ultra Free for 6 Months (Open Source)',slug,category:'Software',summary:'Example resource description',tags:['Free'],image_url:'https://example.com/resource.jpg',delivery:'link',price_type:'free',currency:'BDT',download_count:0};
const settings=Object.fromEntries(Object.keys(posts).map(k=>[k,{enabled:true,post:'',profile:profiles[k],actions:SA.platforms[k].actions}]));
const kit={...fixture,id:'ae5806ff-b530-402b-b95a-3c74f1c2e58b',slug:'founder-s-kit-10-business-templates',title:"Founder's Kit: 10 Business Templates",delivery:'file',price_type:'paid',price:19,currency:'USD'};
const kitSession={id:'04a6480a-9649-4e0a-ad0b-114d71054880',token:'test-session-token',checkout_url:'https://buy.polar.sh/test-checkout'};
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
const alias=['claude','muse','pc'];
const resources=[fixture,{...fixture,id:'b7841ab4-758e-4b2a-a17f-2a2bcbec922b',slug:'muse-ai-auto-allow-2',title:'Muse AI Auto Allow',delivery:'file'},{...fixture,id:'a7841ab4-758e-4b2a-a17f-2a2bcbec922b',slug:'clean-your-pc',title:'Clean your PC',delivery:'text'},{...fixture,id:'d7841ab4-758e-4b2a-a17f-2a2bcbec922b',slug:'new-resource',title:'New admin resource'}].map(x=>({...x,social_access:settings}));
for(const key of Object.keys(posts)){assert(SA.profileOK(profiles[key],key));assert(SA.usable(settings[key],key));assert(!SA.profileOK('https://wrong.example/user',key));}
for(const [i,r] of resources.entries())for(const [source,suffix] of Object.entries({facebook:'-f',x:'-x',instagram:'-i',direct:''})){
 const url=SA.share(r.slug,source,'https://torquelabs.app',r.id);
 assert.equal(url,i<3?'https://torquelabs.app/r/'+alias[i]+suffix+'/':'https://torquelabs.app/r/?new-resource'+(suffix||'-d'));
 assert.deepEqual([SA.documentRoute(url).id,SA.documentRoute(url).source],[r.slug,source]);
}
assert.equal(SA.documentRoute('https://torquelabs.app/?f=claude').id,slug);
assert.equal(SA.documentRoute('https://torquelabs.app/?f='+SA.resourceCode(fixture.id)).byId,true);
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const suffix=u.pathname.endsWith('/')?'index.html':'';
 const f=path.join(base,u.searchParams.has('fallback')?'/index.html':u.pathname+suffix);
 if(!f.startsWith(base)){res.writeHead(403);return res.end();}
 fs.readFile(f,(err,data)=>{if(err){res.writeHead(404);return res.end('missing')}res.setHeader('Content-Type',({'html':'text/html','js':'application/javascript','css':'text/css','jpg':'image/jpeg'})[f.split('.').pop()]||'text/html');res.end(data);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try {
 async function setup(viewport,mutate=x=>x,fail=false,extra=[],kitState={status:'pending',calls:[]}){
  const context=await browser.newContext({viewport,permissions:['clipboard-read','clipboard-write']});const page=await context.newPage();const errors=[],events=[],claims=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin===origin)return route.continue();
    if(u.hostname.endsWith('supabase.co')){
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      if(u.pathname.endsWith('/founders-kit-checkout')){
        const data=route.request().postDataJSON();kitState.calls.push(data);
        return route.fulfill({headers,json:data.action==='availability'?{enabled:kitState.enabled!==false,secured:true}:data.action==='start'?kitSession:kitState.status==='paid'?{status:'paid',download_url:u.origin+'/storage/v1/object/sign/resource-paid-files/test.zip?token=mock'}:{status:kitState.status}});
      }
      if(u.pathname.endsWith('/resources')){
        if(fail)return route.fulfill({status:503,headers,json:{message:'Unavailable'}});
        const filter=(u.searchParams.get('slug')||u.searchParams.get('id')||'').slice(3);
        return route.fulfill({headers,json:resources.concat(extra).filter(r=>!filter||r.slug===filter||r.id===filter).map(mutate)});
      }
      if(u.pathname.endsWith('/record_resource_social_event')){events.push(route.request().postDataJSON());return route.fulfill({headers,json:null});}
      if(u.pathname.endsWith('/claim_resource_with_source')){const body=route.request().postDataJSON();claims.push(body);const r=resources.find(r=>r.id===body.p_resource);return route.fulfill({headers,json:{delivery:r.delivery,link_url:'https://example.com/claim',file_path:'folder/test.zip',file_name:'test.zip',body:'Text prompt'}});}
    }
    return route.fulfill({status:200,body:'',contentType:'text/plain'});
  });return {context,page,errors,events,claims};
 }
 async function nameEmail(page,total){
  await page.locator('#gn').waitFor();assert.equal(await page.locator('.tl-stepper').getAttribute('aria-label'),'Step 1 of '+total);
  assert.equal(await page.locator('.ov,.dlg,[role=dialog]').count(),0);
  await page.locator('#gn').fill('QA Visitor');await page.locator('#gf button[type=submit]').click();
  assert.equal(await page.locator('.tl-stepper').getAttribute('aria-label'),'Step 2 of '+total);
  await page.locator('#ge').fill('visitor@example.edu');await page.locator('#gs').click();
 }
 for(const viewport of [{width:1280,height:850},{width:375,height:667}])for(const key of Object.keys(posts)){
   const {context,page,errors,events,claims}=await setup(viewport);
   const url=SA.share(slug,key,origin,fixture.id);
   const response=await page.goto(url);assert.equal(response.status(),200);assert.equal(page.url(),url);
   await page.locator('#gn').waitFor();assert.equal(await page.locator('#rp-title').innerText(),fixture.title);
   assert.equal(await page.locator('#rp-image').evaluate(el=>getComputedStyle(el).maskImage),'none');
   assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),fixture.title);
   if(key==='facebook'&&viewport.width===1280&&process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT});
   await nameEmail(page,3);assert.equal(await page.locator('.tl-stepper').getAttribute('aria-label'),'Step 3 of 3');
   assert.equal(await page.locator('[data-sa-action]').count(),1);
   assert(await page.locator('[data-sa-get]').isDisabled());assert.equal(claims.length,0);
   await page.locator('[data-sa-back]').click();assert.equal(await page.locator('#ge').inputValue(),'visitor@example.edu');await page.locator('#gs').click();
   const a=page.locator('a[data-sa-action="follow"]');assert.equal(await a.getAttribute('href'),new URL(profiles[key]).href);
   const popupPromise=context.waitForEvent('page');await a.click();const popup=await popupPromise;await popup.close();
   await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await page.locator('[data-sa-get]:enabled').waitFor();await page.reload();await nameEmail(page,3);assert(await page.locator('[data-sa-get]').isEnabled());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator('[data-sa-get]').click();await page.getByRole('link',{name:/Open Claude/}).waitFor();
   assert.equal(claims.length,1);assert.equal(claims[0].p_source,key);assert(events.some(e=>e.p_event==='follow_click'));assert(!events.some(e=>e.p_event==='like_click'||e.p_event==='repost_click'));
   assert.equal(page.url(),url);assert.deepEqual(errors,[]);await context.close();console.log('PASS',key,viewport.width,'standalone page, stepper, return, reload, claim and attribution');
 }
 for(const r of resources){
  const {context,page,claims}=await setup({width:390,height:844});await page.goto(SA.share(r.slug,'direct',origin,r.id));await nameEmail(page,2);
  if(r.delivery==='link')await page.getByRole('link',{name:/Open /}).waitFor();if(r.delivery==='file')await page.getByRole('link',{name:/Download test.zip/}).waitFor();if(r.delivery==='text')await page.locator('#gc').waitFor();
  assert.equal(claims[0].p_source,'direct');await context.close();console.log('PASS',r.slug,'normal standalone page',r.delivery);
 }
 const legacy=[origin+'/?claude-f',origin+'/?f=claude',origin+'/?f='+SA.resourceCode(fixture.id),origin+'/?source=facebook#p-'+slug,origin+'/?r=claude&source=facebook',origin+'/s/claude-f',origin+'/s/claude-f.html',origin+'/s/claude-f?fallback=1',origin+'/r/claude-f/?fallback=1',origin+'/r/'+slug+'/index.html?source=facebook'];
 for(const url of legacy){
  const {context,page,errors}=await setup({width:390,height:844});await page.goto(url);await page.locator('#gn').waitFor();assert.equal(await page.locator('#rp-title').innerText(),fixture.title);assert.equal(await page.locator('.tl-stepper').getAttribute('aria-label'),'Step 1 of 3');assert.equal(await page.locator('.ov,.dlg,[role=dialog]').count(),0);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS previous root, UUID, hash, preview and static-host fallback routes');
 const fresh=await setup({width:390,height:844});await fresh.page.goto(SA.share(resources[3].slug,'facebook',origin,resources[3].id));await fresh.page.locator('#gn').waitFor();assert.equal(await fresh.page.locator('#rp-title').innerText(),'New admin resource');assert.equal(await fresh.page.locator('.tl-stepper').getAttribute('aria-label'),'Step 1 of 3');await fresh.context.close();
 const disabled=await setup({width:390,height:844},x=>({...x,social_access:{}}));await disabled.page.goto(SA.share(slug,'facebook',origin));await nameEmail(disabled.page,2);await disabled.page.getByRole('link',{name:/Open Claude/}).waitFor();await disabled.context.close();
 const failed=await setup({width:390,height:844},x=>x,true);await failed.page.goto(SA.share(slug,'facebook',origin));await failed.page.getByRole('heading',{name:'Resource unavailable'}).waitFor();await failed.page.getByRole('button',{name:'Try again'}).waitFor();assert.equal(await failed.page.locator('#gn').count(),0);await failed.context.close();
 console.log('PASS dynamic future resource, disabled platform, unavailable resource');
 {
  const state={enabled:false,status:'pending',calls:[]};
  const {context,page}=await setup({width:375,height:850},x=>x,false,[{...kit,social_access:settings}],state);
  await page.goto(SA.share(kit.slug,'facebook',origin,kit.id));
  await page.getByRole('heading',{name:'Payments temporarily unavailable'}).waitFor();
  assert.equal(await page.locator('#gn').count(),0);assert.equal(state.calls.length,1);
  await context.close();console.log('PASS payment-disabled state prevents a broken purchase');
 }
 for(const width of [1280,375]){
  const state={status:'pending',calls:[]};
  const {context,page,errors,claims}=await setup({width,height:850},x=>x,false,[{...kit,social_access:settings}],state);
  await page.goto(SA.share(kit.slug,'direct',origin,kit.id));await nameEmail(page,3);
  assert.equal(await page.locator('[data-sa-action]').count(),1);
  assert.equal(await page.locator('[data-sa-action]').getAttribute('href'),new URL(profiles.facebook).href);
  assert(await page.locator('[data-sa-get]').isDisabled());
  const popupPromise=context.waitForEvent('page');await page.locator('[data-sa-action]').click();const popup=await popupPromise;await popup.close();
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.locator('[data-sa-get]:enabled').waitFor();await page.locator('[data-sa-get]').click();
  await page.locator('#kit-pay').waitFor();assert.equal(await page.locator('#kit-pay').getAttribute('href'),kitSession.checkout_url);
  assert.equal(await page.locator('#kit-download').count(),0);assert.equal(claims.length,0);
  await page.waitForFunction(()=>document.querySelector('#kit-status')?.textContent.includes('not confirmed'));
  const start=state.calls.find(call=>call.action==='start');assert(start);assert.equal(start.resource_id,kit.id);
  state.status='paid';await page.locator('#kit-check').click();await page.locator('#kit-download').waitFor();assert.match(await page.locator('#kit-download').getAttribute('href'),/resource-paid-files/);
  await page.reload();await page.locator('#kit-download').waitFor();assert.deepEqual(errors,[]);
  await context.close();console.log('PASS paid Founder Kit Facebook-only name/email/follow, pending payment, verified download and reload',width);
 }
 for(const width of [1280,390]){
   const grid=await setup({width,height:850});await grid.page.goto(origin+'/#resources');
   for(const r of resources){
     const card=grid.page.locator('#grid-resources article').filter({hasText:r.title});
     await card.waitFor();
     assert.equal(await card.locator('a.btn').getAttribute('href'),SA.share(r.slug,'facebook',origin,r.id));
     for(const href of await card.locator('a').evaluateAll(links=>links.map(a=>a.href)))assert.equal(href,SA.share(r.slug,'facebook',origin,r.id));
   }
   const card=grid.page.locator('#grid-resources article').filter({hasText:fixture.title});
   await card.locator('a.btn').click();await grid.page.locator('#gn').waitFor();
   assert.equal(grid.page.url(),SA.share(slug,'facebook',origin,fixture.id));
   assert.equal(await grid.page.locator('.tl-stepper').getAttribute('aria-label'),'Step 1 of 3');
   await grid.context.close();console.log('PASS default Facebook resource links and follow flow',width);
 }
  for(const width of [1280,390]){
    const ai={...fixture,id:'e7841ab4-758e-4b2a-a17f-2a2bcbec922b',slug:'free-ai',title:'Free AI Plans & Offers',category:'Guides',delivery:'text',image_url:origin+'/a/free-ai-cover.jpg?v=2',social_access:settings};
    const {context,page}=await setup({width,height:850},x=>x,false,[ai]);
    await page.goto(origin+'/#resources');
    const card=page.locator('#grid-resources article').filter({hasText:ai.title}),img=card.locator('.thumb img');
    await img.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>{const i=document.querySelector('#grid-resources .thumb-full img');return i&&i.complete&&i.naturalWidth===1800});
    assert(await img.evaluate(i=>{const b=i.getBoundingClientRect();return getComputedStyle(i).objectFit==='contain'&&i.naturalHeight===1800&&Math.abs(b.width-b.height)<1&&b.width>240&&b.left>=0&&b.right<=innerWidth}));
    const other=page.locator('#grid-resources article').filter({hasText:fixture.title}).locator('.thumb img');
    assert.equal(await other.evaluate(i=>getComputedStyle(i).objectFit),'cover');
    assert.equal(await card.locator('a.btn').getAttribute('href'),SA.share(ai.slug,'facebook',origin,ai.id));
    await context.close();console.log('PASS full free AI thumbnail in resource grid',width);
  }
  // Exercise the actual admin page against a mocked Supabase client.
  const adminContext=await browser.newContext({viewport:{width:1280,height:850},permissions:['clipboard-read','clipboard-write']});
  const admin=await adminContext.newPage();let adminErrors=[];admin.on('pageerror',e=>adminErrors.push(e.message));
  const adminFixture={...fixture,sort_order:0,published:true,button_label:null,social_access:settings};
  await adminContext.route('**/*',async r=>{
    const u=new URL(r.request().url());if(u.origin===origin)return r.continue();
    if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase')){
      const code='window.__savedSocial=null; window.supabase={createClient(){const fixtures='+JSON.stringify({resources:[adminFixture],resource_content:[{resource_id:fixture.id,link_url:'https://example.com/claim'}],leads:[],admins:[{display_name:'QA Admin'}]})+';return {auth:{getSession:async()=>({data:{session:{user:{id:"admin-test",email:"admin@example.edu"}}}}),onAuthStateChange:()=>{}},rpc:async(fn)=>({data:fn==="is_admin"?true:[{source:"x",event:"visit",total:4}]}),from(name){let updated=null;const q={select(){return q},order(){return q},eq(){return q},range(){return q},limit(){return q},update(data){updated=data;window.__savedSocial=data.social_access;return q},maybeSingle:async()=>({data:fixtures[name][0]}),single:async()=>({data:{...fixtures[name][0],...updated}}),upsert:async()=>({data:[]}),then(resolve){return Promise.resolve({data:fixtures[name]||[]}).then(resolve)}};return q}}}};';
      return r.fulfill({body:code,contentType:'application/javascript'});
    }
    return r.fulfill({body:''});
  });
  await admin.goto(origin+'/admin/index.html#resources');await admin.getByRole('button',{name:'Copy link',exact:true}).click();
  await admin.locator('.share-link-dialog[open]').waitFor();assert.equal(await admin.locator('.share-link-row').count(),4);
  for(const k of ['facebook','x','instagram','direct']){
    const row=admin.locator('[data-share-key="'+k+'"]');
    assert.equal(await row.locator('.share-link-url').getAttribute('href'),SA.share(slug,k,origin,fixture.id));
    assert.equal(await row.getByText('Resource preview link (legacy)',{exact:true}).count(),0);
  }
  await admin.getByRole('button',{name:'Copy Facebook link'}).click();assert.equal(await admin.evaluate(()=>navigator.clipboard.readText()),SA.share(slug,'facebook',origin,fixture.id));
  await admin.locator('.share-link-dialog').getByRole('button',{name:'Close',exact:true}).click();
  await admin.route('**/verifier/labs-users',r=>r.fulfill({json:{users:[{name:'qa',active:1,batches:1}],rows:[{day:new Date().toISOString().slice(0,10),source:'verifier',verdict:'safe',n:7}],pending:0}}));
  await admin.goto(origin+'/admin/index.html#verifier');
  await admin.locator('#evRows td').first().waitFor();
  assert.equal(await admin.locator('#ev_totals .v').first().innerText(),'7');
  for(const width of [390,1280]){
    await admin.setViewportSize({width,height:850});
    await admin.locator('[data-view="resources"]').click();
    await admin.getByRole('button',{name:'Email Verifier',exact:true}).click();
    assert(await admin.locator('#v-verifier').isVisible());
  }
  console.log('PASS Email Verifier admin navigation and dashboard');
  await admin.locator('[data-view="resources"]').click();
  await admin.getByRole('button',{name:'Edit',exact:true}).click();
  await admin.locator('#sa-x-profile').waitFor();assert.equal(await admin.locator('#sa-x-profile').inputValue(),profiles.x);assert.equal(await admin.locator('#sa-x-post,#sa-x-like,#sa-x-repost').count(),0);assert(await admin.locator('#sa-x-enabled').isChecked());
  await admin.getByText('Follow clicks',{exact:true}).waitFor();
  await admin.locator('#sa-x-copy').click();await admin.getByText('Unlock link created and copied.',{exact:false}).waitFor();
  assert.equal(await admin.evaluate(()=>navigator.clipboard.readText()),SA.share(slug,'x',origin,fixture.id));
  await admin.locator('#sa-x-preview').click();await admin.locator('[data-sa-preview-name]').fill('QA Visitor');await admin.locator('.sa-preview form button[type=submit]').click();await admin.locator('[data-sa-preview-email]').fill('visitor@example.edu');await admin.locator('.sa-preview form button[type=submit]').click();await admin.locator('.sa-preview [data-sa-get]').waitFor();
  for(const action of SA.platforms.x.actions){const popupPromise=adminContext.waitForEvent('page');await admin.locator('.sa-preview a[data-sa-action="'+action+'"]').click();const popup=await popupPromise;await popup.close();await admin.evaluate(()=>window.dispatchEvent(new Event('focus')));}
  await admin.locator('.sa-preview [data-sa-get]').click();await admin.getByText(/Preview complete/).waitFor();
  await admin.locator('#sa-x-profile').fill('https://wrong.example/post');await admin.locator('#save').click();await admin.getByText(/enter a valid profile URL/).waitFor();
  await admin.locator('#sa-x-profile').fill('https://x.com/another');await admin.locator('#save').click();await admin.waitForFunction(()=>window.__savedSocial&&window.__savedSocial.x.profile==='https://x.com/another');assert.deepEqual(await admin.evaluate(()=>window.__savedSocial.x.actions),['follow']);
  await admin.locator('.share-link-dialog[open]').waitFor();assert.equal(await admin.locator('.share-link-row').count(),4);assert.deepEqual(adminErrors,[]);console.log('PASS admin: edit config, stats, copy share link, preview, validation, save');await adminContext.close();


 }finally{await browser.close();server.close()}
})().then(()=>require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'free-ai.test.cjs')],{stdio:'inherit'})).catch(e=>{console.error(e);server.close();process.exitCode=1});
