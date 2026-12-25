const Cu=require('../core.js'),S=require('../solver.js');
const P=[
['Checkerboard',"U2 D2 R2 L2 F2 B2"],
['Six spots',"U D' R L' F B' U D'"],
['Pons asinorum',"F2 B2 U D' R2 L2 U D'"],
['Cube in a cube',"F L F U' R U F2 L2 U' L' B D' B' L2 U"],
['Tetris',"L R' F B' U' D L' R"],
['Anaconda',"L U B' U' R L' B R' F B' D R D' F'"],
['Superflip',"U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2"],
['Four spots',"F2 B2 U D' R2 L2 U D'"],
['Superflip + checkerboard',"U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2 U2 D2 R2 L2 F2 B2"],
];
for(const [n,a] of P){const ms=Cu.parseMoves(a);const c=Cu.applySeq(Cu.solvedCubie(),ms);const t0=Date.now();const sol=S.solve(c,{timeMs:2500});console.log(n,ms.length,'order',Cu.order(ms),'solver',sol.length,JSON.stringify(Cu.cycles(c)).slice(0,160))}
