const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});const e=[];p.on('pageerror',x=>e.push('PE '+x.message));p.on('console',m=>{if(m.type()=='error')e.push(m.text())});
await p.goto('http://localhost:8971/?skip=1');await p.waitForTimeout(400);
await p.click('#tabs button[data-k=patterns]');await p.waitForTimeout(500);
for(let L=0;L<7;L++){
  await p.click(`#lvs button[data-i="${L}"]`);await p.waitForTimeout(150);
  const alg=await p.evaluate(i=>CubeData.PATS[i].alg,L);const ms=await p.evaluate(a=>Cu.parseMoves(a),alg);
  for(const m of ms){await p.click(`#pad button[data-m="${m}"]`);await p.waitForTimeout(260)}
  await p.waitForTimeout(200);console.log(L+1,(await p.textContent('#msg')).slice(0,50));
  if(L==5)await p.screenshot({path:'/tmp/cu_t5.png'});
}
await p.click('#tabs button[data-k=lab]');await p.waitForTimeout(400);
await p.fill('#alg',"R U R' D R U' R' D'");await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cu_l1.png'});
await p.click('#lvs button[data-i="2"]');await p.waitForTimeout(200);console.log(await p.textContent('#msg'));
await p.click('#tabs button[data-k=learn]');await p.waitForTimeout(400);await p.click('#tsolve');await p.waitForTimeout(9000);await p.screenshot({path:'/tmp/cu_learn.png',fullPage:true});
console.log(e);await b.close()})();
