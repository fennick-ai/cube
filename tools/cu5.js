const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});const e=[];p.on('pageerror',x=>e.push('PE '+x.message));p.on('console',m=>{if(m.type()=='error')e.push(m.text())});
await p.goto('http://localhost:8971/?skip=1');await p.waitForTimeout(500);
// drag every direction from several stickers on the solved cube then check state consistency
const r=await p.evaluate(()=>{const v=__cube.v3;const cv=document.getElementById('cv3');const rc=cv.getBoundingClientRect();const k=cv.width/rc.width;
 return v.faces.filter(f=>f.st).map(f=>{const x=f.st.reduce((a,q)=>a+q[0],0)/4/k+rc.left,y=f.st.reduce((a,q)=>a+q[1],0)/4/k+rc.top;return {x,y,ci:f.ci}}).slice(-12)});
let n=0;
for(const f of r.slice(0,8)){for(const [dx,dy] of [[60,0],[0,60],[-60,10],[10,-60]]){await p.mouse.move(f.x,f.y);await p.mouse.down();await p.mouse.move(f.x+dx/2,f.y+dy/2);await p.mouse.move(f.x+dx,f.y+dy);await p.mouse.up();await p.waitForTimeout(80);n++}}
await p.waitForTimeout(1500);
const ok=await p.evaluate(()=>{const v=__cube.v3;const c=v.cubie();const h=document.getElementById('hist').textContent;return {hist:h.slice(0,200),valid:v.geo.length===26}});
console.log(n,ok);
// verify cubie model matches replay of history
const chk=await p.evaluate(()=>{const h=document.getElementById('hist').textContent;const ms=Cu.parseMoves(h);return Cu.cubieEq(__cube.v3.cubie(),Cu.applySeq(Cu.solvedCubie(),ms))});console.log('replay equal',chk);
await p.screenshot({path:'/tmp/cu_d.png'});
// phone
const q=await b.newPage({viewport:{width:390,height:800}});await q.goto('http://localhost:8971/?skip=1');await q.waitForTimeout(600);await q.screenshot({path:'/tmp/cu_m.png'});
console.log(e);await b.close()})();
