importScripts('core.js','solver.js');
onmessage=e=>{const d=e.data;
 if(d.t==='warm'){Solver.buildTables();postMessage({id:d.id,ready:true});return}
 if(d.t==='solve'){Solver.buildTables();const s=Solver.solve(d.cubie,{timeMs:d.ms||1200,first:d.first});postMessage({id:d.id,sol:s});return}
};
