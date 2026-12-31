Promise.all([1,2,3,4,5].map(i=>fetch('/a/j'+i+'.js?v=13').then(r=>r.text()))).then(p=>{const s=document.createElement('script');s.textContent=p.join('');document.body.appendChild(s)});
