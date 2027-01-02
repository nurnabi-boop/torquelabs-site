/* Paid resource pages: richer layout. Visual only; the checkout in resource-page.js is untouched. */
(function(){
var $=function(i){return document.getElementById(i)};
var KIT=/founder-s-kit/.test(location.search+location.pathname);
var G=[
 ['01','Win the client','Pitch and propose',[['Pitch Deck','17 slides'],['Project Proposal','5 pages'],['Studio Profile','7 slides']]],
 ['02','Get paid','Sign, invoice, deliver',[['Project Contract','4 pages'],['Invoice','1 page'],['Project Tracker','4 pages']]],
 ['03','Grow the brand','Plan and post',[['Brand Story Book','10 pages'],['Content Calendar','4 pages'],['The Founder Series','6 posts'],['Warm & Cold Leads','5 pages']]]
];
var FAQ=[
 ['What do I get?','Ten templates for founders, freelancers and small agencies, as PDF and Notion files in one ZIP download.'],
 ['How do I get the files?','Pay once through the secure checkout. Your ZIP is ready on this page as soon as the payment is verified.'],
 ['Can I edit them?','Yes. Duplicate the Notion files into your workspace and change anything. The PDFs are ready to send or print.'],
 ['Who makes it?','Torque Labs, the team behind Torque Agency. We use these templates in our own client work.']
];
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
var CHECK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>';
function apply(){
 var price=$('rp-price');
 if(!price||price.hidden||!/^[$৳]/.test(price.textContent.trim()))return;
 document.body.classList.add('rp-paid');
 var info=document.querySelector('.rp-info');
 var trust=el('ul','rp-trust');
 (KIT?['10 templates','PDF + Notion files','One-time payment']:['One-time payment','Secure checkout']).forEach(function(t){trust.appendChild(el('li','',CHECK+'<span>'+t+'</span>'))});
 if(KIT){
  price.innerHTML='<strong>$19</strong><s>$49</s><span class="rp-save">Save $30</span>';
  var ins=el('section','rp-inside');
  ins.appendChild(el('h2','','What\u2019s inside'));
  var grid=el('div','rp-groups');
  G.forEach(function(g){
   var rows=g[3].map(function(r){return '<li><span>'+r[0].replace('&','&amp;')+'</span><small>'+r[1]+'</small></li>'}).join('');
   grid.appendChild(el('div','rp-group','<p class="k">'+g[0]+' · '+g[1]+'</p><h3>'+g[2]+'</h3><ul>'+rows+'</ul>'));
  });
  ins.appendChild(grid);
  var faq=el('section','rp-faq','<h2>Questions</h2>'+FAQ.map(function(f,i){return '<details'+(i?'':' open')+'><summary>'+f[0]+'</summary><p>'+f[1]+'</p></details>'}).join(''));
  var body=info.querySelector('.rp-info-body');
  price.insertAdjacentElement('afterend',trust);
  body.appendChild(ins);body.appendChild(faq);
 } else price.insertAdjacentElement('afterend',trust);
 var un=document.querySelector('.rp-unlock');
 if(un&&!un.querySelector('.rp-sum')){
  var sum=el('div','rp-sum','<div><b>'+$('rp-title').textContent.replace(/[<&]/g,'')+'</b><small>'+(KIT?'10 templates · PDF + Notion':'Digital product')+'</small></div><strong>'+(KIT?'$19':price.textContent)+'</strong>');
  un.insertBefore(sum,un.firstChild);
 }
 var foot=document.querySelector('.rp-foot');if(foot)foot.innerHTML='© 2027 Torque Labs · <a href="/privacy/">Privacy policy</a>';
}
var n=0,t=setInterval(function(){var h=$('rp-title');if(h&&h.textContent.trim()&&h.textContent!=='Resource'){clearInterval(t);setTimeout(apply,50)}else if(++n>100)clearInterval(t)},100);
})();
