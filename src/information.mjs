import {exactGrid} from "./inheritance.mjs";
import {physicsStep} from "./physics.mjs";
import {rng} from "./core.mjs";
function integer(x,a,b){if(!Number.isSafeInteger(x)||x<a||x>b)throw new RangeError("integer bounds");return x;}

function mix(...xs){let h=0x9e3779b9;for(const x of xs){h=Math.imul(h^x,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;}return h>>>0;}

function blocks(n,phase,boundary){integer(n,2,128);if(n%2||![0,1].includes(phase)||!["periodic","closed"].includes(boundary))throw new RangeError("partition");const b=[],end=boundary==="periodic"?n+phase:n-1;for(let y=phase;y<end;y+=2)for(let x=phase;x<end;x+=2)b.push([(y%n)*n+x%n,(y%n)*n+(x+1)%n,((y+1)%n)*n+x%n,((y+1)%n)*n+(x+1)%n]);return b;}

function environment(e){if(!e||!["periodic","closed"].includes(e.boundary))throw new RangeError("environment");integer(e.size,12,32);if(e.size%2)throw new RangeError("even size");integer(e.occupied,1,e.size*e.size-1);return e;}

function windows(n){const x=Math.floor(n/2)-1,y=x,at=(a,b)=>b*n+a;return {source:[at(x,y),at(x+1,y)],local:[at(x,y),at(x+1,y),at(x,y+1),at(x+1,y+1)],remote:[at((x+4)%n,y),at((x+5)%n,y),at((x+4)%n,y+1),at((x+5)%n,y+1)]};}

function pair(e,seed,makeGrid){environment(e);const n=e.size,N=n*n,[i,j]=windows(n).source,bg=makeGrid(N-2,e.occupied-1,seed),a=new Uint8Array(N);let k=0;for(let u=0;u<N;u++)if(u!==i&&u!==j)a[u]=bg[k++];a[i]=1;const b=a.slice();b[i]=0;b[j]=1;return [a,b];}

function expand(mask,n,phase,boundary){const out=mask.slice();for(const ids of blocks(n,phase,boundary))if(ids.some(i=>mask[i]))for(const i of ids)out[i]=1;return out;}

function same(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i]);}

function inverse(r){const out=Array(16);r.forEach((v,i)=>out[v]=i);return out;}

function validateLaw(r){const w=x=>(x&1)+((x>>1)&1)+((x>>2)&1)+((x>>3)&1);if(!Array.isArray(r)||r.length!==16||new Set(r).size!==16||r.some((v,i)=>!Number.isInteger(v)||v<0||v>15||w(v)!==w(i)))throw new RangeError("law");return r;}

function trace(e,r,seed,deps,steps=8){environment(e);validateLaw(r);integer(steps,0,32);const n=e.size,N=n*n,[a,b]=pair(e,seed,deps.makeGrid),A=[a],B=[b],stats=[];let cone=new Uint8Array(N);for(const i of windows(n).source)cone[i]=1;for(let t=0;t<=steps;t++){const u=A[t],v=B[t];if(u.reduce((s,x)=>s+x,0)!==e.occupied||v.reduce((s,x)=>s+x,0)!==e.occupied)throw new Error("density");let changed=0,local=0,remote=0;const w=windows(n);for(let i=0;i<N;i++)if(u[i]!==v[i]){changed++;if(!cone[i])throw new Error("causal cone violated");if(w.local.includes(i))local++;if(w.remote.includes(i))remote++;}if(changed===0)throw new Error("reversibility violated");stats.push({changed,local,remote,cone:cone.reduce((s,x)=>s+x,0)});if(t<steps){A.push(deps.stepper(u,n,r,t%2,e.boundary));B.push(deps.stepper(v,n,r,t%2,e.boundary));cone=expand(cone,n,t%2,e.boundary);}}const inv=inverse(r);for(const seq of [A,B]){let g=seq.at(-1);for(let t=steps-1;t>=0;t--)g=deps.stepper(g,n,inv,t%2,e.boundary);if(!same(g,seq[0]))throw new Error("inverse failed");}return {A,B,stats};}

function fitReadout(traces,t,sites,flips){const plus=sites.map(()=>0),minus=sites.map(()=>0);for(let k=0;k<traces.length;k++){const a=traces[k].A[t],b=traces[k].B[t],swap=flips?.[k]===1;sites.forEach((i,j)=>{plus[j]+=(swap?b:a)[i];minus[j]+=(swap?a:b)[i];});}return {weight:plus.map((v,j)=>v-minus[j]),center:plus.map((v,j)=>v+minus[j]),samples:traces.length};}

function classify(model,g,sites){let score=0;sites.forEach((i,j)=>score+=model.weight[j]*(2*model.samples*g[i]-model.center[j]));return Math.sign(score);}

function readout(traces,t,sites,model){let twiceCorrect=0;for(const p of traces){const a=classify(model,p.A[t],sites),b=classify(model,p.B[t],sites);twiceCorrect+=(a===1?2:a===0?1:0)+(b===-1?2:b===0?1:0);}return {twiceCorrect,twiceTrials:4*traces.length};}

function pattern(g,ids){return ids.reduce((m,i,j)=>m|(g[i]<<j),0);}

function fitPredictor(traces,e){const counts=Array.from({length:16},()=>Array(16).fill(0));for(const q of traces)for(const seq of [q.A,q.B])for(let t=0;t<seq.length-1;t++)for(const ids of blocks(e.size,t%2,e.boundary))counts[pattern(seq[t],ids)][pattern(seq[t+1],ids)]++;return counts.map((c,m)=>{const max=Math.max(...c);if(c.filter(v=>v>0).length>1)throw new Error("inconsistent local rule");return max?c.indexOf(max):null;});}

function prediction(traces,e,table){let correct=0,persistence=0,total=0,seenBlocks=0,totalBlocks=0;for(const q of traces)for(const seq of [q.A,q.B])for(let t=0;t<seq.length-1;t++){const g=seq[t],next=seq[t+1],out=g.slice();for(const ids of blocks(e.size,t%2,e.boundary)){const m=pattern(g,ids),p=table[m];totalBlocks++;if(p!==null){seenBlocks++;ids.forEach((i,j)=>out[i]=(p>>j)&1);}}for(let i=0;i<g.length;i++){correct+=Number(out[i]===next[i]);persistence+=Number(g[i]===next[i]);total++;}}return {correct,persistence,total,seenBlocks,totalBlocks};}

function catalogue(report){const id=Array.from({length:16},(_,i)=>i),diag=id.map(m=>((m&1)<<3)|((m&2)<<1)|((m&4)>>1)|((m&8)>>3)),collision=id.slice();[collision[6],collision[9]]=[collision[9],collision[6]];const out=[{group:"identity",label:"identity",law:id},{group:"transport",label:"diagonal",law:diag},{group:"collision",label:"collision",law:collision}];for(const r of report.runs)for(const mode of ["adaptive","neutral","random"])out.push({group:mode,label:mode+"-"+r.config.seed,law:r.final[mode].law});return out;}

function round(v){return Math.round(v*1e9)/1e9;}

function studyF(report,deps){const trainEnv={name:"base",size:12,occupied:36,boundary:"periodic"},envs=[trainEnv,{name:"larger",size:16,occupied:64,boundary:"periodic"},{name:"denser",size:12,occupied:72,boundary:"periodic"},{name:"closed",size:12,occupied:36,boundary:"closed"}],horizons=[0,1,2,4,8],cohorts=[41,82],trainSeeds=Array.from({length:24},(_,i)=>mix(9001,i)),testSeeds=cohorts.map(c=>Array.from({length:16},(_,i)=>mix(9002,c,i)));if(new Set([...trainSeeds,...testSeeds.flat()]).size!==56)throw new Error("seed collision");const flips=trainSeeds.map(s=>Number(rng(mix(s,733))()<.5)),rows=[];for(const item of catalogue(report)){const train=trainSeeds.map(s=>trace(trainEnv,item.law,s,deps));const models={};for(const t of horizons)for(const window of ["local","remote"]){const sites=windows(trainEnv.size)[window];models[t+"-"+window]=[fitReadout(train,t,sites),fitReadout(train,t,sites,flips)];}const table=fitPredictor(train,trainEnv);for(const e of envs)for(let k=0;k<cohorts.length;k++){const traces=testSeeds[k].map(s=>trace(e,item.law,s,deps)),pred=prediction(traces,e,table);const measures=horizons.map(t=>{const out={t,changed:traces.reduce((a,q)=>a+q.stats[t].changed,0),remoteChanged:traces.reduce((a,q)=>a+q.stats[t].remote,0),cone:traces[0].stats[t].cone};for(const w of ["local","remote"]){const sites=windows(e.size)[w],[real,shuffled]=models[t+"-"+w];out[w]=readout(traces,t,sites,real);out[w+"Shuffled"]=readout(traces,t,sites,shuffled);}return out;});rows.push({group:item.group,label:item.label,environment:e.name,cohort:cohorts[k],pairs:traces.length,knownPatterns:table.filter(v=>v!==null).length,prediction:pred,measures});}}const summary=[];for(const e of envs)for(const group of ["identity","transport","collision","adaptive","neutral","random"]){const z=rows.filter(r=>r.group===group&&r.environment===e.name),m=z.map(r=>r.measures.at(-1)),sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);summary.push({environment:e.name,group,pairs:sum(z,r=>r.pairs),meanChanged:round(sum(m,r=>r.changed)/sum(z,r=>r.pairs)),localAccuracy:round(sum(m,r=>r.local.twiceCorrect)/sum(m,r=>r.local.twiceTrials)),remoteAccuracy:round(sum(m,r=>r.remote.twiceCorrect)/sum(m,r=>r.remote.twiceTrials)),remoteShuffledAccuracy:round(sum(m,r=>r.remoteShuffled.twiceCorrect)/sum(m,r=>r.remoteShuffled.twiceTrials)),predictionAccuracy:round(sum(z,r=>r.prediction.correct)/sum(z,r=>r.prediction.total)),persistenceAccuracy:round(sum(z,r=>r.prediction.persistence)/sum(z,r=>r.prediction.total))});}return {schema:1,protocol:{trainEnv,envs,horizons,cohorts,trainSeeds,testSeeds,flips},summary,rows};}
const production={makeGrid:exactGrid,stepper:physicsStep};
export {blocks,windows,pair,expand,same,trace,fitReadout,readout,fitPredictor,prediction,catalogue,studyF,production};
