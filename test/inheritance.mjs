import {normalize,transfer,exactGrid,start,validateState,advance,lineage,bootstrap,studyD} from "../src/inheritance.mjs";
import {physicsStep} from "../src/physics.mjs";
import {makeRule} from "../src/core.mjs";
import {saveCheckpoint,loadCheckpoint,encodeCheckpoint,decodeCheckpoint} from "../src/checkpoint.mjs";
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
function qualifyD(stepper,makeRule){let checks=0;const assert=(x,m)=>{if(!x)throw new Error(m);checks++;};const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const rejects=f=>{try{f();return false;}catch(e){return e instanceof RangeError;}};for(let mask=0;mask<256;mask++){const p=Uint8Array.from({length:8},(_,i)=>(mask>>i)&1),occupied=p.reduce((a,b)=>a+b,0);for(let k=0;k<=8;k++)for(let seed=0;seed<4;seed++){const a=transfer(p,occupied,k,seed,"spatial"),b=transfer(p,occupied,k,seed,"shuffled"),c=transfer(p,occupied,k,seed,"reset");assert([a,b,c].every(x=>x.grid.reduce((s,v)=>s+v,0)===occupied),"exact density");assert(a.mask.length===k&&new Set(a.mask).size===k&&eq(a.mask,b.mask)&&eq(b.mask,c.mask),"public mask");assert(a.mask.every(i=>a.grid[i]===p[i]),"exact spatial bits");assert(a.transmittedBits===k&&b.transmittedBits===k&&c.transmittedBits===0&&a.onesTransferred===b.onesTransferred,"budget and selected ones");if(k===0)assert(eq(a.grid,b.grid)&&eq(b.grid,c.grid),"zero null");if(k===8)assert(eq(a.grid,p),"full spatial copy");}}for(let seed=1;seed<=12;seed++){const c={size:8,occupied:16,budget:seed,steps:5,cycles:5,seed,ruleSeed:seed};const complete=lineage(c,stepper,makeRule);let s=start(c),prefix=[];for(let i=0;i<2;i++){const a=advance(s,stepper,makeRule);s=a.state;prefix.push(...a.rows);}const resumed=lineage(c,stepper,makeRule,JSON.parse(JSON.stringify(s)));assert(eq(complete.state,resumed.state)&&eq(complete.rows,[...prefix,...resumed.rows]),"resume exact");assert(rejects(()=>lineage({...c,budget:0},stepper,makeRule,s)),"config mismatch");assert(rejects(()=>advance(complete.state,stepper,makeRule)),"complete guard");}const z=lineage({budget:0},stepper,makeRule);assert(z.state.parents.spatial===z.state.parents.shuffled&&z.state.parents.shuffled===z.state.parents.reset,"zero lineage null");const bad=start({});assert(rejects(()=>validateState({...bad,schema:2})),"schema");assert(rejects(()=>validateState({...bad,parents:{...bad.parents,reset:"1"}})),"shape");assert(rejects(()=>normalize({budget:257})),"budget rejection");assert(rejects(()=>normalize({steps:Infinity})),"finite bounds");assert(rejects(()=>transfer(Uint8Array.of(0,1),2,1,0,"spatial")),"density mismatch");assert(rejects(()=>normalize({unknown:1})),"unknown key");assert(eq(bootstrap([0,0,0],7),{mean:0,lower:0,upper:0,clusters:3,draws:2000}),"bootstrap null");assert(bootstrap([2,2,2],7).lower===2,"constant bootstrap");return checks;}
let checks=qualifyD(physicsStep,makeRule);
const evidence=JSON.parse(readFileSync(new URL("../evidence/inheritance.json",import.meta.url),"utf8"));
assert.deepEqual(studyD(physicsStep,makeRule),evidence.report);checks++;
const dir=mkdtempSync(join(tmpdir(),"genesis-d-"));
try {
 const file=join(dir,"lineage.json"),config={size:8,occupied:16,budget:16,cycles:4,steps:4};
 const initial=start(config),mid=advance(initial,physicsStep,makeRule).state;
 saveCheckpoint(file,initial);assert.deepEqual(loadCheckpoint(file),initial);checks++;
 saveCheckpoint(file,mid);assert.deepEqual(loadCheckpoint(file),mid);checks++;
 assert.deepEqual(lineage(config,physicsStep,makeRule,loadCheckpoint(file)).state,lineage(config,physicsStep,makeRule).state);checks++;
 const bad=JSON.parse(encodeCheckpoint(mid));bad.payload=bad.payload.replace('"completed":1','"completed":2');assert.throws(()=>decodeCheckpoint(JSON.stringify(bad)),/checksum/);checks++;
 writeFileSync(file,"{");assert.throws(()=>loadCheckpoint(file));checks++;
 writeFileSync(file,"x".repeat(262145));assert.throws(()=>loadCheckpoint(file),/size/);checks++;
}finally{rmSync(dir,{recursive:true,force:true});}
console.log(JSON.stringify({inheritanceChecks:checks}));
