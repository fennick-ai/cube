const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});const e=[];p.on('pageerror',x=>e.push('PE '+x.message));
await p.goto('http://localhost:8971/?skip=1#lab');await p.waitForTimeout(500);
const A=["U2 R2 U2 R2 U2 R2","U R2 U' D B2 D'","U R2 U' L2 U R2 U' L2","R' F R' B2 R F' R' B2 R2","D' F2 U2 F U' F' U' F2 D R U R' U'","D' F2 U L2 U' L2 F U' F2 D F2 U F","L2 B2 U' B2 D L2 D' L2 U L2 U'","L2 B2 F2 R2 D' L2 B2 F2 R2 U'","L2 U L2 D2 R' B2 L R U' L' D L' D L","R U2 D' B D'"];
for(let i=0;i<A.length;i++){await p.click(`#lvs button[data-i="${i}"]`);await p.fill('#alg',A[i]);await p.waitForTimeout(100);console.log(i+1,(await p.textContent('#msg')).slice(0,60))}
console.log(e);await b.close()})();
