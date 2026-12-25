const Cu=require('../core.js'),S=require('../solver.js');
let t=Date.now();S.buildTables(x=>console.log(x,Date.now()-t));
let tot=0,mx=0;
for(let i=0;i<20;i++){const c=Cu.rand();const t0=Date.now();const s=S.solve(c,{timeMs:1000});const r=Cu.applySeq(c,s);console.log(s.length,Cu.isSolved(r),Date.now()-t0,'ms');tot+=s.length;}
console.log('avg',tot/20);
t=Date.now();console.log('hist',S.hist2().join(','),Date.now()-t);
const c=S.random2(11);console.log(S.dist2(c),Cu.fmt(S.solve2(c)));
