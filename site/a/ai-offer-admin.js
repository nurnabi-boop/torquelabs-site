(()=>{
 'use strict';
 const C=window.TLAIOffers,$=id=>document.getElementById(id);
 const labels={name:'Offer name',provider:'Provider',category:'Category',type:'Offer type',duration:'Duration',description:'Description',eligibility:'Eligibility',renewal:'Renewal terms',url:'Official HTTPS link'};
 window.TLAIOfferEditor=function(active){
   const body=$('fBody'),panel=$('aiOfferEditor'),label=$('boxText').querySelector('label[for="fBody"]');
   body.hidden=false;label.hidden=false;panel.hidden=true;panel.replaceChildren();
   if(!active)return;
   let entries;
   try{entries=C.parse(body.value)}catch(e){panel.hidden=false;panel.textContent='The saved offer list is invalid. Correct the existing text before saving.';return;}
   panel.hidden=false;body.hidden=true;label.hidden=true;
   const heading=document.createElement('h3');heading.textContent='AI directory offers';panel.append(heading);
   const help=document.createElement('p');help.className='hint';help.textContent='Edit the offers below. Changes go live when you save this resource. Use official HTTPS provider links.';panel.append(help);
   const list=document.createElement('div');panel.append(list);
   const add=document.createElement('button');add.type='button';add.className='btn ghost';add.textContent='+ Add offer';panel.append(add);
   const sync=()=>{body.value=C.stringify(entries);};
   function render(){
     list.replaceChildren();add.disabled=entries.length>=40;
     entries.forEach((entry,i)=>{
       const detail=document.createElement('details');detail.className='ai-admin-card';const summary=document.createElement('summary');summary.textContent=entry.name||'New offer';detail.append(summary);
       C.fields.forEach(k=>{
         const wrapper=document.createElement('label');wrapper.className='ai-admin-field';wrapper.textContent=labels[k];
         let input;if(k==='type'){input=document.createElement('select');C.types.forEach(t=>input.add(new Option(t,t)));}else if(['description','eligibility','renewal'].includes(k)){input=document.createElement('textarea');input.rows=2;input.maxLength=700;}else{input=document.createElement('input');input.type=k==='url'?'url':'text';input.maxLength=k==='url'?2048:100;}
         input.value=entry[k]||'';input.setAttribute('aria-label',labels[k]+' '+(i+1));input.addEventListener('input',()=>{entry[k]=input.value;summary.textContent=entry.name||'New offer';sync()});wrapper.append(input);detail.append(wrapper);
       });
       const remove=document.createElement('button');remove.type='button';remove.className='btn danger';remove.textContent='Remove offer';remove.onclick=()=>{if(confirm('Remove this offer from the directory?')){entries.splice(i,1);sync();render();}};detail.append(remove);list.append(detail);
       if(!entry.name)detail.open=true;
     });
   }
   add.onclick=()=>{const entry=Object.fromEntries(C.fields.map(k=>[k,'']));entry.type='Free tier';entries.push(entry);sync();render();list.lastElementChild?.querySelector('input')?.focus();};
   render();
 };
})();
