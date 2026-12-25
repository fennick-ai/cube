const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});const e=[];p.on('pageerror',x=>e.push('PE '+x.message));p.on('console',m=>{if(m.type()=='error')e.push(m.text())});
await p.goto('http://localhost:8971/?skip=1');await p.waitForTimeout(400);
await p.click('#tabs button[data-k=pocket]');await p.waitForTimeout(800);
// play all 12 levels
for(let L=0;L<12;L++){
  await p.click(`#lvs button[data-i="${L}"]`);await p.waitForTimeout(150);
  const sol=await p.evaluate(()=>{const c=__cube.v2.cubie();return __cube.S.solve2(c)});
  for(const m of sol){await p.click(`#pad button[data-m="${m}"]`);await p.waitForTimeout(330)}
  const msg=await p.textContent('#msg');console.log(L+1,sol.length,msg.slice(0,60));
  if(L==5||L==0)await p.screenshot({path:'/tmp/cu_p'+L+'.png'});
}
await p.click('#orc');await p.click('#prestart');await p.waitForTimeout(300);await p.click('#phint');await p.screenshot({path:'/tmp/cu_p9.png'});
console.log(e);await b.close()})();
