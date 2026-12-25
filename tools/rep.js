const Cu=require('../core.js'),S=require('../solver.js');
const I=()=>Cu.solvedCubie();
const reps={
 flip2:[()=>{const c=I();c.eo[1]=1;c.eo[0]=1;return c},()=>{const c=I();c.eo[1]=1;c.eo[3]=1;return c},()=>{const c=I();c.eo[1]=1;c.eo[5]=1;return c},()=>{const c=I();c.eo[0]=1;c.eo[8]=1;return c},()=>{const c=I();c.eo[8]=1;c.eo[9]=1;return c}],
 twist2:[()=>{const c=I();c.co[0]=1;c.co[1]=2;return c},()=>{const c=I();c.co[0]=1;c.co[2]=2;return c},()=>{const c=I();c.co[0]=1;c.co[4]=2;return c},()=>{const c=I();c.co[0]=1;c.co[6]=2;return c}],
 twist3:[()=>{const c=I();c.co[0]=1;c.co[1]=1;c.co[2]=1;c.co[3]=0;return c},()=>{const c=I();c.co[0]=1;c.co[2]=1;c.co[5]=1;return c},()=>{const c=I();c.co[0]=2;c.co[1]=2;c.co[2]=2;return c},()=>{const c=I();c.co[4]=1;c.co[5]=1;c.co[6]=1;return c}],
 swapCE:[()=>{const c=I();[c.cp[0],c.cp[1]]=[1,0];[c.ep[0],c.ep[1]]=[1,0];return c},()=>{const c=I();[c.cp[0],c.cp[3]]=[3,0];[c.ep[0],c.ep[3]]=[3,0];return c},()=>{const c=I();[c.cp[0],c.cp[2]]=[2,0];[c.ep[0],c.ep[2]]=[2,0];return c},()=>{const c=I();[c.cp[0],c.cp[2]]=[2,0];[c.ep[1],c.ep[3]]=[3,1];return c},()=>{const c=I();[c.cp[0],c.cp[1]]=[1,0];[c.ep[4],c.ep[5]]=[5,4];return c}],
 corner22:[()=>{const c=I();[c.cp[0],c.cp[1]]=[1,0];[c.cp[2],c.cp[3]]=[3,2];return c},()=>{const c=I();[c.cp[0],c.cp[2]]=[2,0];[c.cp[1],c.cp[3]]=[3,1];return c},()=>{const c=I();[c.cp[0],c.cp[7]]=[7,0];[c.cp[1],c.cp[6]]=[6,1];return c},()=>{const c=I();[c.cp[0],c.cp[1]]=[1,0];[c.cp[4],c.cp[5]]=[5,4];return c}],
};
for(const k in reps){let best=99,ba=null;for(const f of reps[k]){const c=f();const s=S.solve(c,{timeMs:4000});if(s&&s.length<best){best=s.length;ba=s}}console.log(k,best,Cu.fmt(Cu.inverse(ba)))}
