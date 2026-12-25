const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:760}});const e=[];p.on('pageerror',x=>e.push('PE '+x.message));p.on('console',m=>{if(m.type()=='error')e.push(m.text())});
await p.goto('http://localhost:8971/?skip=1');await p.waitForTimeout(600);
await p.screenshot({path:'/tmp/cu_a.png'});
await p.click('#bscr');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cu_b.png'});
await p.click('#bauto');await p.waitForTimeout(2500);
for(let i=0;i<30;i++){await p.waitForTimeout(500);if((await p.textContent('#msg')).includes('Solved!'))break}
console.log(await p.textContent('#msg'));await p.screenshot({path:'/tmp/cu_c.png'});
console.log(e);await b.close()})();
