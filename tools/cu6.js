const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});const e=[];p.on('pageerror',x=>e.push('PE '+x.message));
await p.goto('http://localhost:8971/');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cu_title.png'});await p.click('#go');
await p.click('#bscr');await p.click('#bhint');await p.waitForTimeout(2500);await p.screenshot({path:'/tmp/cu_h.png'});
console.log(e);await b.close()})();
