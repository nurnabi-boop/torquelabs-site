const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const bucket = "resource-paid-files";
const approvedOrigin = new Set(["https://torquelabs.app","https://www.torquelabs.app"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function api(path:string, method="GET", data?:unknown) {
  const response = await fetch(base+path,{method,headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"},...(data===undefined?{}:{body:JSON.stringify(data)})});
  if(!response.ok) throw new Error("Internal API failure: "+response.status);
  const body = await response.text(); return body?JSON.parse(body):null;
}
const rpc=(name:string,data:unknown={})=>api("/rest/v1/rpc/"+name,"POST",data);
const config=async()=>{const rows=await api("/rest/v1/kit_checkout_config?singleton=eq.true&select=*"); if(!rows?.[0])throw new Error("Missing configuration");return rows[0];};
async function secureFile(){
  let state=await rpc("kit_file_state");
  if(!state?.file_path||state.price_type!=="paid"||state.delivery!=="file"||Number(state.price)!==19||state.currency!=="USD")throw new Error("Unexpected resource");
  if(state.private_bucket===null){
    try{await api("/storage/v1/bucket","POST",{id:bucket,name:bucket,public:false});}catch{/* concurrent creation */}
    state=await rpc("kit_file_state");
  }
  if(state.private_bucket!==true) throw new Error("Private bucket unavailable");
  if(state.source_size!==null){
    const expected=Number(state.source_size),path=state.file_path;
    if(!(expected>0)) throw new Error("Invalid source object");
    if(state.private_size===null){
      try{await api("/storage/v1/object/copy","POST",{bucketId:"resource-files",sourceKey:path,destinationBucket:bucket,destinationKey:path,copyMetadata:true});}catch{/* check exact result after concurrent copy */}
    }
    state=await rpc("kit_file_state");
    if(state.file_path!==path||Number(state.private_size)!==expected)throw new Error("Private copy verification failed");
    if(state.source_size!==null)await api("/storage/v1/object/resource-files","DELETE",{prefixes:[path]});
    state=await rpc("kit_file_state");
  }
  if(state.source_size!==null||!(Number(state.private_size)>0)||state.private_bucket!==true)throw new Error("File not secured");
  return state;
}
async function hash(token:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),v=>v.toString(16).padStart(2,"0")).join("");}
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin")||"";
  const cors={"Access-Control-Allow-Origin":approvedOrigin.has(origin)?origin:"https://torquelabs.app","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type, apikey, authorization","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
  const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(req.method!=="POST")return reply({error:"Method not allowed"},405);
  try{
    const raw=await req.text();if(raw.length>200000)return reply({error:"Too large"},413);
    const eventId=req.headers.get("webhook-id");
    if(eventId||new URL(req.url).searchParams.get("webhook")==="1"){
      const result=await rpc("kit_apply_polar_event",{p_body:raw,p_id:eventId,p_ts:req.headers.get("webhook-timestamp"),p_sig:req.headers.get("webhook-signature")});
      if(result==="invalid")return reply({error:"Invalid signature"},403);
      if(result==="not_configured")return reply({error:"Webhook unavailable"},503);
      return reply({received:true});
    }
    if(origin&&!approvedOrigin.has(origin))return reply({error:"Origin not allowed"},403);
    const data=JSON.parse(raw),c=await config();
    if(data.action==="availability"){
      const f=await rpc("kit_file_state");
      const secured=f?.private_bucket===true&&f.source_size===null&&Number(f.private_size)>0;
      return reply({enabled:c.enabled===true&&f?.published===true&&secured,secured});
    }
    if(data.action==="start"){
      if(!c.enabled||data.resource_id!==c.resource_id)return reply({error:"Checkout not available"},503);
      const name=typeof data.name==="string"?data.name.trim():"",email=typeof data.email==="string"?data.email.trim():"";
      if(name.length<2||name.length>200||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:"Check your name and email"},400);
      const state=await secureFile();
      if(!state.published)return reply({error:"Resource unavailable"},404);
      const token=crypto.randomUUID()+crypto.randomUUID(),id=crypto.randomUUID();
      await api("/rest/v1/kit_checkout_attempts","POST",{id,token_hash:await hash(token),name,email});
      const checkout=new URL(c.checkout_link);
      if(checkout.origin!=="https://buy.polar.sh")throw new Error("Invalid checkout origin");
      checkout.searchParams.set("customer_name",name);checkout.searchParams.set("customer_email",email);checkout.searchParams.set("reference_id",id);checkout.searchParams.set("utm_source","facebook");
      return reply({id,token,checkout_url:checkout.href});
    }
    if(data.action==="status"){
      if(typeof data.id!=="string"||!uuid.test(data.id)||typeof data.token!=="string"||data.token.length!==72)return reply({error:"Invalid session"},403);
      const tokenHash=await hash(data.token);
      const rows=await api("/rest/v1/kit_checkout_attempts?id=eq."+data.id+"&token_hash=eq."+tokenHash+"&select=status");
      if(!rows?.[0])return reply({error:"Invalid session"},403);
      if(rows[0].status!=="paid")return reply({status:rows[0].status});
      const f=await secureFile();
      const path=f.file_path.split("/").map(encodeURIComponent).join("/");
      const result=await api("/storage/v1/object/sign/"+bucket+"/"+path,"POST",{expiresIn:300});
      const signed=result?.signedURL||result?.signedUrl;
      if(typeof signed!=="string")throw new Error("Signing failed");
      const url=new URL(signed.startsWith("/object/sign/")?"/storage/v1"+signed:signed,base);
      if(url.origin!==new URL(base).origin||!url.pathname.startsWith("/storage/v1/object/sign/"+bucket+"/"))throw new Error("Invalid signed URL");
      url.searchParams.set("download",f.file_name||"Founders Kit.zip");
      return reply({status:"paid",download_url:url.href});
    }
    return reply({error:"Invalid action"},400);
  }catch(e){console.error("Kit checkout failed",e instanceof Error?e.message:"unknown");return reply({error:"Checkout temporarily unavailable. Please try again."},503);}
});