const Cu=require('../core.js');
let bad=0;
const g0=Cu.geoSolved();
console.log('facelets solved ok', Cu.geoFacelets(g0).every((c,i)=>c===Math.floor(i/9)));
for(let m=0;m<18;m++){const g=Cu.cloneGeo(g0);Cu.geoMove(g,m);const r=Cu.readCubie(g);if(!Cu.cubieEq(r,Cu.MV[m])){bad++;console.log('MISMATCH',Cu.moveName(m),JSON.stringify(r),JSON.stringify(Cu.MV[m]))}}
for(let t=0;t<200;t++){const ms=Cu.scrambleMoves(25);const g=Cu.geoSeq(Cu.cloneGeo(g0),ms);const a=Cu.readCubie(g),b=Cu.applySeq(Cu.solvedCubie(),ms);if(!Cu.cubieEq(a,b)){bad++;if(bad<4)console.log('seq mismatch',Cu.fmt(ms))}
 const g2=Cu.cubieToGeo(b);if(Cu.geoFacelets(g2).join()!==Cu.geoFacelets(g).join()){bad++;if(bad<6)console.log('cubieToGeo mismatch')}}
console.log('orders: RU',Cu.order(Cu.parseMoves("R U")),'sexy',Cu.order(Cu.parseMoves("R U R' U'")),'F',Cu.order([6]),'R U2 D\' B D\'',Cu.order(Cu.parseMoves("R U2 D' B D'")));
console.log('bad',bad);
const st=Cu.rand();console.log(Cu.isSolved(Cu.applySeq(st,[])));
