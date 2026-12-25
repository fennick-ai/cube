const Cu=require('../core.js');
const mvs=Cu.MV;
function id(c){return c;}
const idc=(c,sl)=>{for(let i=0;i<8;i++)if(c.cp[i]!==i||c.co[i])return false;return true};
const ide=c=>{for(let i=0;i<12;i++)if(c.ep[i]!==i||c.eo[i])return false;return true};
const nm=(a,id)=>a.reduce((n,v,i)=>n+(v!==i),0);
const P={
 corner3:c=>ide(c)&&c.co.every(x=>!x)&&nm(c.cp)===3,
 edge3:c=>idc(c)&&c.eo.every(x=>!x)&&nm(c.ep)===3,
 flip2:c=>idc(c)&&c.ep.every((v,i)=>v===i)&&c.eo.reduce((a,b)=>a+b,0)===2,
 twist2:c=>ide(c)&&c.cp.every((v,i)=>v===i)&&c.co.filter(x=>x).length===2,
 swapCE:c=>c.co.every(x=>!x)&&c.eo.every(x=>!x)&&nm(c.cp)===2&&nm(c.ep)===2,
 edge22:c=>idc(c)&&c.eo.every(x=>!x)&&nm(c.ep)===4,
 twist3:c=>ide(c)&&c.cp.every((v,i)=>v===i)&&c.co.filter(x=>x).length===3,
 flip4:c=>idc(c)&&c.ep.every((v,i)=>v===i)&&c.eo.reduce((a,b)=>a+b,0)===4,
 corner22:c=>ide(c)&&c.co.every(x=>!x)&&nm(c.cp)===4,
};
const maxD=+process.argv[2]||6;
const found={};
function dfs(c,d,path,prev,limit){
  for(const k in P){ if(!found[k]&&path.length>0&&P[k](c)){found[k]=path.slice();} }
  if(d===limit)return;
  for(let m=0;m<18;m++){const f=(m/3)|0;if(f===prev)continue;if(prev>=0&&f%3===prev%3&&f<prev)continue;path.push(m);dfs(Cu.mul(c,mvs[m]),d+1,path,f,limit);path.pop();}
}
for(let L=1;L<=maxD;L++){const t=Date.now();dfs(Cu.solvedCubie(),0,[],-1,L);console.log('depth',L,Date.now()-t,'ms',Object.keys(found).map(k=>k+':'+found[k].length).join(' '));}
for(const k in found)console.log(k,Cu.fmt(found[k]));
