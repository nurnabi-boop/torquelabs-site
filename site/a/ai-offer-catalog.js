(function(root){
  'use strict';
  const types=['Special offer','Education','Free tier'];
  const fields=['name','provider','category','type','duration','description','eligibility','renewal','url'];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function safeURL(raw){
    try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')?u.href:'';}catch{return '';}
  }
  function parse(raw){
    if(typeof raw!=='string'||raw.length>20000)throw Error('Offer list must be valid and under 20,000 characters.');
    let data;try{data=JSON.parse(raw)}catch{throw Error('Invalid offer list.')}
    if(data?.version!==1||!Array.isArray(data.offers)||!data.offers.length||data.offers.length>40)throw Error('Add 1–40 offers.');
    return data.offers.map((o,i)=>{
      const clean={};
      for(const key of fields){
        const max=key==='url'?2048:['description','eligibility','renewal'].includes(key)?700:100;
        if(typeof o?.[key]!=='string'||!o[key].trim()||o[key].trim().length>max)throw Error('Offer '+(i+1)+': check '+key+'.');
        clean[key]=o[key].trim();
      }
      if(!types.includes(clean.type))throw Error('Offer '+(i+1)+': choose a valid offer type.');
      if(!safeURL(clean.url))throw Error('Offer '+(i+1)+': enter an HTTPS provider link.');
      clean.url=safeURL(clean.url);
      return clean;
    });
  }
  // Local, allowlisted brand artwork; choose the product before the provider.
  function logoFor(offer){
    const name=String(offer?.name||'').toLowerCase();
    const provider=String(offer?.provider||'').trim().toLowerCase();
    if(/\bcodex\b/.test(name))return 'codex';
    if(/\bgithub copilot\b/.test(name))return 'github-copilot';
    if(/\bclaude\b/.test(name))return 'claude';
    if(/\bchatgpt\b/.test(name))return 'chatgpt';
    if(/\bazure\b/.test(name))return 'azure';
    if(/\b(?:gemini|google ai pro)\b/.test(name))return 'gemini';
    if(/\bcloudflare workers\b/.test(name))return 'cloudflare-workers';
    const known={ 'google gemini':'gemini','openai':'chatgpt','anthropic':'claude','notion':'notion','perplexity':'perplexity','canva':'canva','mistral ai':'mistral','deepseek':'deepseek','elevenlabs':'elevenlabs','openrouter':'openrouter' };
    return Object.prototype.hasOwnProperty.call(known,provider)?known[provider]:'';
  }
  const stringify=offers=>JSON.stringify({version:1,offers});
  const api={types,fields,esc,safeURL,parse,stringify,logoFor};
  root.TLAIOffers=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
