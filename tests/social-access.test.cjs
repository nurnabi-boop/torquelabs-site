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
assert.equal(SA.postKey('https://twitter.com/another/status/123?s=20','x'),SA.postKey(posts.x,'x'));
assert.equal(SA.postKey('https://m.facebook.com/demo/posts/123/?mibextid=q','facebook'),SA.postKey(posts.facebook,'facebook'));
assert.equal(SA.postKey('https://www.instagram.com/p/AbC123/?igsh=q','instagram'),SA.postKey(posts.instagram,'instagram'));
for(const k of Object.keys(posts)){assert.equal(SA.postKey('https://'+new URL(posts[k]).hostname+'.example.com/fake',k),null);assert(SA.profileOK(profiles[k],k));assert(SA.usable(settings[k],k));}
assert.equal(SA.postKey('javascript:alert(1)','x'),null);
assert.equal(SA.postKey('https://facebook.com/story.php?story_fbid=1&id=2','facebook'),'facebook:story:2:1');
assert.equal(SA.profileOK('https://x.com/demo/status/123','x'),false);
assert(SA.usable({enabled:true,post:'',profile:'https://www.facebook.com/profile.php?id=61578837823777',actions:['follow']},'facebook'));
for(const [key,suffix] of Object.entries({facebook:'-f',x:'-x',instagram:'-i',direct:''})){
  const expected='https://torquelabs.app/?claude'+suffix;
  assert.equal(SA.share(slug,key,'https://torquelabs.app',fixture.id),expected);
  assert.equal(SA.share(slug,key,'https://torquelabs.app'),expected);
  assert.equal(SA.compactRoute(new URL(expected).search).id,slug);
  assert.equal(SA.compactRoute(new URL(expected).search).source,key);
  assert.equal(SA.compactRoute(new URL(expected+'&fbclid=example').search).source,key);
  const oldPath=SA.cleanPathShare(slug,key,'https://torquelabs.app');
  assert.deepEqual(SA.shortPath(new URL(oldPath).pathname),{slug,source:key});
  assert.deepEqual(SA.shortPath(new URL(oldPath).pathname+'/'),{slug,source:key});
  assert.deepEqual(SA.shortPath(new URL(oldPath).pathname+'.html'),{slug,source:key});
}
assert.equal(SA.shortPath('/s/missing-f/'),null);
for(const [name,alias] of [[slug,'claude'],['muse-ai-auto-allow-2','muse'],['clean-your-pc','pc']]){
  for(const [key,suffix] of Object.entries({facebook:'-f',x:'-x',instagram:'-i',direct:''})){
    const clean=SA.cleanPathShare(name,key,'https://torquelabs.app');
    const old=alias+(suffix||'-d')+'.html';
    const local=path.join(base,new URL(clean).pathname);
    const oldlocal=path.join(base,'s',old);
    const html=fs.readFileSync(local,'utf8');
    const oldhtml=fs.readFileSync(oldlocal,'utf8');
    const legacy=SA.legacyPreviewShare(name,key,'https://torquelabs.app');
    assert.equal(legacy,'https://torquelabs.app/s/'+old);
    assert(oldhtml.includes('property="og:url" content="'+legacy+'"'));
    assert.equal(html,oldhtml.replaceAll(legacy,clean));
    assert(html.includes('property="og:url" content="'+clean+'"'));
    assert(html.includes('rel="canonical" href="'+clean+'"'));
    assert(html.includes('property="og:image"'));
  }
}
assert.equal(SA.legacyPreviewShare('new-resource','facebook','https://torquelabs.app'),null);
assert.equal(SA.share('new-resource','direct','https://torquelabs.app'),'https://torquelabs.app/?new-resource-d');
assert.equal(SA.compactRoute(new URL(SA.share('new-resource','facebook','https://torquelabs.app',fixture.id)).search).id,'new-resource');
assert.equal(SA.compactRoute('?f='+SA.resourceCode(fixture.id)).id,SA.resourceCode(fixture.id));
assert.equal(SA.compactRoute('?f=claude').id,slug);
assert.equal(SA.compactRoute('?resource-ending-f-d').id,'resource-ending-f');
assert.equal(SA.compactRoute('?utm_source=facebook'),null);
assert.equal(SA.compactRoute(new URL(SA.share('claude','facebook','https://torquelabs.app',fixture.id)).search).id,SA.resourceCode(fixture.id));
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),f=path.join(base,/^\/r\/[^/]+\/$/.test(u.pathname)||/^\/s\/[a-z0-9-]+\/$/.test(u.pathname)||(u.pathname.startsWith('/s/')&&u.searchParams.has('fallback'))?'/index.html':u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
 if(!f.startsWith(base)){res.writeHead(403);return res.end();}
 fs.readFile(f,(err,data)=>{if(err){res.writeHead(404);return res.end('missing')}const mime={'html':'text/html','js':'application/javascript','css':'text/css'}[f.split('.').pop()];if(mime)res.setHeader('Content-Type',mime);else if(path.extname(f))res.setHeader('Content-Type','application/octet-stream');res.end(data);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:1280,height:850},{width:375,height:667}]){
   for(const key of Object.keys(posts)){
    const context=await browser.newContext({viewport});const page=await context.newPage();let errors=[],events=[],claims=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin===origin)return route.continue();
      if(u.hostname.endsWith('supabase.co')){
        if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}});
        if(u.pathname.endsWith('/resources'))return route.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:[{...fixture,social_access:settings}]});
        if(u.pathname.endsWith('/record_resource_social_event')){events.push(route.request().postDataJSON());return route.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:null});}
        if(u.pathname.endsWith('/claim_resource_with_source')){claims.push(route.request().postDataJSON());return route.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:{delivery:'link',link_url:'https://example.com/claim'}});}
      }
      // Never click a real social post during tests.
      return route.fulfill({status:200,body:'',contentType:'text/plain'});
    });
    const share=SA.cleanPathShare(slug,key,origin);
    const response=await page.request.get(share);assert.equal(response.status(),200);assert.equal(response.headers()['content-type'],undefined);const metadata=await response.text();
    assert(metadata.includes('property="og:title" content="'+fixture.title+'"'));
    assert(metadata.indexOf('location.replace')<metadata.indexOf('</head>'));assert(!metadata.includes('setTimeout(function(){location.replace'));
    assert(metadata.includes('property="og:url" content="https://torquelabs.app/s/claude-'+({facebook:'f',x:'x',instagram:'i'}[key])+'"'));
    async function identity(){
      await page.locator('#gn').waitFor();
      assert.equal(await page.locator('#dlg .tl-stepper').getAttribute('aria-label'),'Step 1 of 3');assert.equal(await page.locator('#dlg [aria-current=step] .tl-step-name').innerText(),'Name');assert.equal(await page.locator('#dlg .tl-step.is-done').count(),0);
      await page.locator('#gn').fill('QA Visitor');await page.locator('#gf button[type=submit]').click();
      assert.equal(await page.locator('#dlg .tl-stepper').getAttribute('aria-label'),'Step 2 of 3');assert.equal(await page.locator('#dlg [aria-current=step] .tl-step-name').innerText(),'Email');assert.equal(await page.locator('#dlg .tl-step.is-done').count(),1);
      await page.locator('#ge').fill('not-an-email');await page.locator('#gs').click();assert(await page.locator('#ge').isVisible());
      await page.locator('#ge').fill('visitor@example.edu');await page.locator('#gs').click();
      await page.locator('[data-sa-get]').waitFor();assert.equal(await page.locator('#dlg .tl-stepper').getAttribute('aria-label'),'Step 3 of 3');assert.equal(await page.locator('#dlg [aria-current=step] .tl-step-name').innerText(),'Follow');assert.equal(await page.locator('#dlg .tl-step.is-done').count(),2);
      assert(await page.locator('#dlg').evaluate(x=>x.classList.contains('fx')));assert.equal(await page.locator('#dlg').evaluate(x=>getComputedStyle(x,'::after').display),'none');
      assert.equal(claims.length,0);
    }
    const legacy=share+'.html';
    await page.goto(legacy);await page.locator('#gn').waitFor();assert.equal(new URL(page.url()).searchParams.get('source'),key);
    // A deployment serving the SPA instead of a directory can still resolve the short path.
    await page.goto(share+'/');await page.locator('#gn').waitFor();assert.equal(new URL(page.url()).searchParams.get('source'),key);
    // Simulate the production symptom: the exact short URL returns the home-page HTML.
    await page.goto(share+'?fallback=1');await page.locator('#gn').waitFor();
    assert.equal(new URL(page.url()).hash,'#p-'+slug);assert.equal(new URL(page.url()).searchParams.get('source'),key);
    assert.equal(await page.locator('#dt').innerText(),fixture.title);
    // A stripped fragment is reconstructed from the redirect's query alias.
    await page.goto(origin+'/?r=claude&source='+key);await page.locator('#gn').waitFor();assert.equal(new URL(page.url()).hash,'#p-'+slug);
    assert.equal(await page.locator('#dt').innerText(),fixture.title);
    await page.locator('#dlg [data-close]').click();assert.equal(new URL(page.url()).searchParams.get('r'),null);
    // This is the primary admin-generated link. It bypasses /s/ completely.
    const compact=SA.share(slug,key,origin,fixture.id);
    assert.equal(new URL(compact).pathname,'/');assert.equal(SA.compactRoute(new URL(compact).search).source,key);
    await page.goto(share);await page.locator('#gn').waitFor();assert.equal(new URL(page.url()).searchParams.get('source'),key);
    const oldCode=({facebook:'f',x:'x',instagram:'i'})[key];
    await page.goto(origin+'/?'+oldCode+'='+SA.resourceCode(fixture.id));await page.locator('#gn').waitFor();
    assert.equal(await page.locator('#dt').innerText(),fixture.title);
    await page.goto(compact+'&fbclid=test');await identity();
    assert.equal(SA.compactRoute(new URL(page.url()).search).source,key);
    assert.equal(await page.locator('[data-sa-action]').count(),SA.platforms[key].actions.length);
    await page.locator('[data-sa-back]').click();assert.equal(await page.locator('#ge').inputValue(),'visitor@example.edu');await page.locator('#gs').click();
    for(const action of SA.platforms[key].actions){
      assert(await page.locator('[data-sa-get]').isDisabled());
      const a=page.locator('a[data-sa-action="'+action+'"]');assert.equal(await a.count(),1);
      assert.equal(await a.getAttribute('href'),new URL(action==='follow'?profiles[key]:posts[key]).href);
      const popupPromise=context.waitForEvent('page');await a.click();const popup=await popupPromise;await popup.close();
      await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));});
      assert((await page.locator('[data-sa-action="'+action+'"]').innerText()).includes('Done'));
    }
    assert(await page.locator('[data-sa-get]').isEnabled());
    await page.reload();await identity();assert(await page.locator('[data-sa-get]').isEnabled());
    if(viewport.width===375){const rect=await page.locator('.sa-flow').boundingBox();assert(rect.width<=375);assert(await page.locator('[data-sa-get]').isVisible());}
    await page.locator('[data-sa-get]').click();await page.getByRole('link',{name:/Open Claude/}).waitFor();
    assert.equal(claims.length,1);assert.equal(claims[0].p_source,key);assert(events.some(e=>e.p_event==='follow_click'));assert(!events.some(e=>e.p_event==='like_click'||e.p_event==='repost_click'));
    await page.locator('#dlg [data-close]').click();
    assert.equal(SA.compactRoute(new URL(page.url()).search),null);
    await page.reload();await page.locator('#ov').waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);await context.close();
    console.log('PASS',key,viewport.width,'ordered clicks, return, reload, claim, source, layout');
   }
  }
  for(const delivery of ['link','file','text']){
    const c=await browser.newContext({viewport:{width:390,height:844}}),p=await c.newPage(),data={...fixture,delivery,social_access:settings};
    await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}});if(u.pathname.endsWith('/resources'))return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:[data]});if(u.pathname.endsWith('/record_resource_social_event'))return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:null});if(u.pathname.endsWith('/claim_resource_with_source'))return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:{delivery,link_url:'https://example.com/claim',file_path:'folder/test.zip',file_name:'test.zip',body:'Text prompt'}});return r.fulfill({body:''});});
    // Unconfigured platform uses direct flow; source still attributed.
    data.social_access={};await p.goto(origin+'/?source=facebook#p-'+slug);await p.locator('[data-get]').last().waitFor();assert.equal(await p.locator('#dlg .rimg').evaluate(x=>getComputedStyle(x).maskImage),'none');assert.equal(await p.locator('[data-sa-get]').count(),0);await p.locator('#dlg [data-get]').click();await p.locator('#gn').fill('QA Visitor');await p.locator('#gf button[type=submit]').click();await p.locator('#ge').fill('visitor@example.edu');await p.locator('#gs').click();
    if(delivery==='link')await p.getByRole('link',{name:/Open Claude/}).waitFor();if(delivery==='file')await p.getByRole('link',{name:/Download test.zip/}).waitFor();if(delivery==='text')await p.locator('#gc').waitFor();
    data.social_access=settings;await p.goto(origin+'/r/'+slug+'/');await p.locator('#dlg [data-get]').waitFor();assert.equal(new URL(p.url()).hash,'#p-'+slug);
    for(const u of [origin+'/#p-'+slug,SA.cleanPathShare(slug,'direct',origin),SA.share(slug,'direct',origin,fixture.id),origin+'/?d='+SA.resourceCode(fixture.id),origin+'/s/claude/',origin+'/s/claude-d.html']){
      await p.goto(u);await p.locator('#dlg [data-get]').waitFor();assert.equal(await p.locator('[data-sa-get]').count(),0);
    }
    await p.goto(origin+'/?source=x#p-'+slug);await p.locator('#gn').fill('QA Visitor');await p.locator('#gf button[type=submit]').click();await p.locator('#ge').fill('visitor@example.edu');await p.locator('#gs').click();await p.locator('[data-sa-get]').waitFor();assert(await p.locator('[data-sa-get]').isDisabled());
    console.log('PASS',delivery,'delivery, missing config, direct link, gate remains locked');await c.close();
  }

  // A social crawler receives resource-specific metadata and still stays on the short share page.
  const crawler=await browser.newContext({userAgent:'facebookexternalhit/1.1'}),crawlPage=await crawler.newPage();await crawler.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.fulfill({body:''}));
  const short=SA.cleanPathShare(slug,'facebook',origin);await crawlPage.goto(short);await crawlPage.getByRole('heading',{name:fixture.title}).waitFor();assert.equal(crawlPage.url(),short);await crawler.close();
  console.log('PASS social crawler metadata remains available; normal browser redirects immediately');
  // A failed live resource request must show a clear recovery state, not the homepage.
  const failedContext=await browser.newContext(),failedPage=await failedContext.newPage();
  await failedContext.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.origin===origin)return r.continue();
    if(u.pathname.endsWith('/resources'))return r.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},json:{message:'Temporary failure'}});
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}});
    return r.fulfill({body:''});
  });
  await failedPage.goto(origin+'/s/claude-f?fallback=1');
  await failedPage.getByRole('heading',{name:'Resource unavailable'}).waitFor();
  await failedPage.getByRole('button',{name:'Try again'}).waitFor();
  assert.equal(new URL(failedPage.url()).hash,'#p-'+slug);
  await failedContext.close();console.log('PASS failed resource fetch shows retry state');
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
    assert.equal(await row.getByText('Resource preview link (legacy)',{exact:true}).getAttribute('href'),SA.legacyPreviewShare(slug,k,origin));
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

  const demoContext=await browser.newContext({viewport:{width:375,height:667}}),demo=await demoContext.newPage();
  await demo.goto(origin+'/test-unlock/index.html?s=f');assert.equal(await demo.locator('.tl-stepper').getAttribute('aria-label'),'Step 1 of 3');await demo.locator('[data-sa-preview-name]').fill('QA Visitor');await demo.locator('form button[type=submit]').click();await demo.locator('[data-sa-preview-email]').fill('visitor@example.edu');await demo.locator('form button[type=submit]').click();assert(await demo.locator('[data-sa-get]').isDisabled());
  for(const action of ['follow']){const popupPromise=demoContext.waitForEvent('page');await demo.locator('a[data-sa-action="'+action+'"]').click();const popup=await popupPromise;await popup.getByRole('button',{name:'Return to unlock'}).click();await demo.evaluate(()=>window.dispatchEvent(new Event('focus')));}
  await demo.locator('[data-sa-get]').click();await demo.getByRole('heading',{name:'✓ Resource unlocked'}).waitFor();
  await demo.getByRole('button',{name:'Test again'}).click();assert(await demo.locator('[data-sa-preview-name]').isVisible());
  await demoContext.close();console.log('PASS public demo: flow, simulation, result and reset');
 } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
