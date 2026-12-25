// patterns + lab briefs
(function(root){
const D={};
D.PATS=[
 {id:'checker',name:'Checkerboard',alg:"U2 D2 R2 L2 F2 B2",par:6,note:'Every face two colours in a chessboard. Six half-turns, one on each face.'},
 {id:'spots6',name:'Six spots',alg:"U D' R L' F B' U D'",par:8,note:'Each face is the colour of its opposite, with its own centre as a spot.'},
 {id:'pons',name:'Pons asinorum',alg:"F2 B2 U D' R2 L2 U D'",par:8,note:'The "asses\' bridge": an order-2 pattern of opposite stripes.'},
 {id:'tetris',name:'Tetris',alg:"L R' F B' U' D L' R",par:8,note:'Blocky coloured pieces, like falling tetrominoes.'},
 {id:'anaconda',name:'Anaconda',alg:"L U B' U' R L' B R' F B' D R D' F'",par:14,note:'A serpent of two-colour stripes winding round the faces.'},
 {id:'cic',name:'Cube in a cube',alg:"F L F U' R U F2 L2 U' L' B D' B' L2 U",par:15,note:'A 3×3 inside a 3×3: every face a ring around a 2×2 of another colour.'},
 {id:'superflip',name:'Superflip',alg:"U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",par:20,note:'Every piece in place, every edge flipped. Needs 20 moves, and no position needs more: the first one proved to be a "20".'}
];
const nm=a=>a.reduce((n,v,i)=>n+(v!==i),0);
const idc=c=>{for(let i=0;i<8;i++)if(c.cp[i]!==i||c.co[i])return false;return true};
const ide=c=>{for(let i=0;i<12;i++)if(c.ep[i]!==i||c.eo[i])return false;return true};
const sum=a=>a.reduce((x,y)=>x+y,0);
const cpid=c=>c.cp.every((v,i)=>v===i), epid=c=>c.ep.every((v,i)=>v===i);
D.PRED={
 corner3:c=>ide(c)&&nm(c.cp)===3&&c.cp.every((v,i)=>v!==i||!c.co[i]),
 corner3p:c=>ide(c)&&c.co.every(x=>!x)&&nm(c.cp)===3,
 edge3:c=>idc(c)&&c.eo.every(x=>!x)&&nm(c.ep)===3,
 flip2:c=>idc(c)&&epid(c)&&sum(c.eo)===2,
 twist2:c=>ide(c)&&cpid(c)&&c.co.filter(x=>x).length===2,
 swapCE:c=>c.co.every(x=>!x)&&c.eo.every(x=>!x)&&nm(c.cp)===2&&nm(c.ep)===2,
 edge22:c=>idc(c)&&c.eo.every(x=>!x)&&nm(c.ep)===4,
 twist3:c=>ide(c)&&cpid(c)&&c.co.filter(x=>x).length===3,
 flip4:c=>idc(c)&&epid(c)&&sum(c.eo)===4,
 corner22:c=>ide(c)&&c.co.every(x=>!x)&&nm(c.cp)===4,
};
D.BRIEFS=[
 {id:'edge22',name:'Two pairs of edges',pred:'edge22',par:6,text:'Swap two pairs of edges and move nothing else: every corner home and every edge the right way round.'},
 {id:'edge3',name:'Three edges',pred:'edge3',par:6,text:'Cycle exactly three edges. Nothing else moves, no edge is flipped.'},
 {id:'corner3',name:'Three corners',pred:'corner3',par:8,text:'Cycle exactly three corners and leave everything else solved. (The three may end up twisted.) This is what a commutator is for.'},
 {id:'corner3p',name:'Three corners, clean',pred:'corner3p',par:9,text:'Cycle exactly three corners with no twisting at all. Cleaner than the last one, and a move longer.'},
 {id:'flip2',name:'Flip two edges',pred:'flip2',par:13,text:'Flip exactly two edges in place. Everything else stays solved.'},
 {id:'twist2',name:'Twist two corners',pred:'twist2',par:13,text:'Twist two corners in place (one clockwise, one anticlockwise) and nothing else.'},
 {id:'swapCE',name:'A swap of each',pred:'swapCE',par:11,text:'Swap two corners and two edges, with no twists or flips. The two parities must match, so one cannot do it alone.'},
 {id:'corner22',name:'Two pairs of corners',pred:'corner22',par:10,text:'Swap two pairs of corners, leaving every edge solved and every corner untwisted.'},
 {id:'twist3',name:'Three twisted corners',pred:'twist3',par:14,text:'Twist exactly three corners the same direction, all else solved. (Three twists of +1 add up to 3: legal.)'},
 {id:'order',name:'Order 1260',pred:null,par:5,text:'Find the largest possible order: an algorithm you must repeat 1260 times to return home. Five moves are enough.'}
];
D.BRIEFS.forEach(b=>{if(b.pred)b.test=D.PRED[b.pred]});
root.CubeData=D;
if(typeof module!=='undefined')module.exports=D;
})(typeof window!=='undefined'?window:globalThis);
