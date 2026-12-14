function check(g,n){if(!Number.isInteger(n)||n<2||n>128||n%2||!(g instanceof Uint8Array)||g.length!==n*n||g.some(v=>v>1))throw new RangeError("even binary grid, size 2..128");}

function mod(x,n){return (x%n+n)%n;}

function neighbors(i,n){const x=i%n,y=Math.floor(i/n);return [y*n+mod(x-1,n),y*n+mod(x+1,n),mod(y-1,n)*n+x,mod(y+1,n)*n+x];}

function components(g,n){check(g,n);const seen=new Uint8Array(g.length),out=[];for(let i=0;i<g.length;i++){if(!g[i]||seen[i])continue;const cells=[i];seen[i]=1;for(let k=0;k<cells.length;k++)for(const j of neighbors(cells[k],n))if(g[j]&&!seen[j]){seen[j]=1;cells.push(j);}cells.sort((a,b)=>a-b);out.push(cells);}return out;}

function shiftCell(i,n,dx,dy){return mod(Math.floor(i/n)+dy,n)*n+mod(i%n+dx,n);}

function motif(cells,n){if(!cells.length||cells.length>16)return null;let key=null;for(const a of cells){const signature=cells.map(i=>shiftCell(i,n,-(a%n),-Math.floor(a/n))).sort((a,b)=>a-b).join(",");if(key===null||signature<key)key=signature;}return key;}

function describe(g,n){return components(g,n).map(cells=>({cells,key:motif(cells,n),size:cells.length}));}

function translations(a,b,n,maxShift=1){if(a.key===null||a.key!==b.key)return [];const dest=new Set(b.cells),out=[],seen=new Set();for(let dy=-maxShift;dy<=maxShift;dy++)for(let dx=-maxShift;dx<=maxShift;dx++){const k=mod(dx,n)+","+mod(dy,n);if(seen.has(k))continue;seen.add(k);if(a.cells.every(i=>dest.has(shiftCell(i,n,dx,dy))))out.push({dx,dy});}return out;}

function linkFrames(a,b,n){const byKey=new Map();b.forEach((v,j)=>{if(v.key!==null){if(!byKey.has(v.key))byKey.set(v.key,[]);byKey.get(v.key).push(j);}});const left=a.map(()=>[]),right=b.map(()=>[]);for(let i=0;i<a.length;i++){if(a[i].key===null)continue;for(const j of byKey.get(a[i].key)||[]){const d=translations(a[i],b[j],n);if(d.length){const match={i,j,displacement:d.length===1?d[0]:null};left[i].push(match);right[j].push(match);}}}const links=left.flatMap(l=>l.length===1&&right[l[0].j].length===1?l:[]);return {links,ambiguousSources:left.filter(l=>l.length>1).length,ambiguousTargets:right.filter(l=>l.length>1).length};}

function copyCandidates(a,b,links){const countA=new Map(),countB=new Map();for(const v of a)if(v.key!==null)countA.set(v.key,(countA.get(v.key)||0)+1);for(const v of b)if(v.key!==null)countB.set(v.key,(countB.get(v.key)||0)+1);const matched=new Set(links.map(l=>l.j));const out=[];for(const l of links){const v=a[l.i];if(v.size<2||countA.get(v.key)!==1||(countB.get(v.key)||0)<2)continue;const newTargets=[];b.forEach((w,j)=>{if(w.key===v.key&&!matched.has(j))newTargets.push(j);});if(newTargets.length)out.push({source:l.i,persistentTarget:l.j,newTargets,motif:v.key,size:v.size});}return out;}

function compression(g,n){check(g,n);let runs=1;for(let i=1;i<g.length;i++)runs+=Number(g[i]!==g[i-1]);const lengthBits=Math.ceil(Math.log2(g.length+1));const rleBits=1+runs*lengthBits;const levels=[];for(let s=2;s<=n;s*=2){if(n%s!==0)break;const bins=[];for(let y=0;y<n;y+=s)for(let x=0;x<n;x+=s){let c=0;for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++)c+=g[(y+dy)*n+x+dx];bins.push(c/(s*s));}const mean=bins.reduce((a,b)=>a+b,0)/bins.length;levels.push({scale:s,variance:bins.reduce((a,b)=>a+(b-mean)**2,0)/bins.length});}return {runs,rleBits,rleRatio:rleBits/g.length,levels};}

function snapshot(g,n){const c=describe(g,n),sizeHistogram={};for(const v of c)sizeHistogram[v.size]=(sizeHistogram[v.size]||0)+1;return {components:c.length,largest:c.reduce((m,v)=>Math.max(m,v.size),0),eligible:c.filter(v=>v.key!==null&&v.size>=2).length,uniqueMotifs:new Set(c.filter(v=>v.key!==null).map(v=>v.key)).size,sizeHistogram,...compression(g,n)};}

function trajectory(frames,n){if(!Array.isArray(frames)||frames.length<1||frames.length>257||frames.length*n*n>1000000)throw new RangeError("trajectory budget");let prev=describe(frames[0],n),ages=prev.map(()=>1),longest=ages.length?1:0,stationaryLinks=0,movingLinks=0,ambiguousMotionLinks=0,candidateEvents=0,candidateCopies=0,ambiguousSources=0,ambiguousTargets=0;const rows=[];for(let t=1;t<frames.length;t++){const next=describe(frames[t],n),match=linkFrames(prev,next,n),newAges=next.map(()=>1),events=copyCandidates(prev,next,match.links);for(const l of match.links){newAges[l.j]=ages[l.i]+1;if(l.displacement===null)ambiguousMotionLinks++;else if(l.displacement.dx||l.displacement.dy)movingLinks++;else stationaryLinks++;}for(const v of newAges)longest=Math.max(longest,v);candidateEvents+=events.length;candidateCopies+=events.reduce((a,v)=>a+v.newTargets.length,0);ambiguousSources+=match.ambiguousSources;ambiguousTargets+=match.ambiguousTargets;rows.push({t,links:match.links.length,events});prev=next;ages=newAges;}return {longest,stationaryLinks,movingLinks,ambiguousMotionLinks,candidateEvents,candidateCopies,ambiguousSources,ambiguousTargets,rows,final:snapshot(frames.at(-1),n)};}

function grid(n,cells){const a=new Uint8Array(n*n);for(const i of cells)a[i]=1;return a;}

function rngC(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function shuffleC(g,seed){const r=rngC(seed),a=g.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

function ruleC(seed){const rng=rngC(seed),r=Array.from({length:16},(_,i)=>i),w=x=>(x&1)+((x>>1)&1)+((x>>2)&1)+((x>>3)&1);for(let k=0;k<=4;k++){const a=r.filter(i=>w(i)===k),b=[...a];for(let j=b.length-1;j>0;j--){const t=Math.floor(rng()*(j+1));[b[j],b[t]]=[b[t],b[j]];}a.forEach((v,i)=>r[v]=b[i]);}return r;}

function framesFor(g,n,rule,steps,stepper){const a=[g];for(let t=0;t<steps;t++)a.push(stepper(a.at(-1),n,rule,t%2));return a;}

function study(stepper){const n=16,steps=24,rows=[];const identity=Array.from({length:16},(_,i)=>i),laws=[["identity",identity],...Array.from({length:8},(_,i)=>["seed-"+(i+1),ruleC(i+1)])];for(const [law,r] of laws)for(let seed=1;seed<=6;seed++){const rand=rngC(seed),g=Uint8Array.from({length:n*n},()=>Number(rand()<0.22));const frames=framesFor(g,n,r,steps,stepper);const arms={dynamic:frames,shuffledFrames:frames.map((f,t)=>shuffleC(f,((seed*1009+t)*7919)>>>0)),shuffledInitial:framesFor(shuffleC(g,seed^12345),n,r,steps,stepper)};for(const [arm,seq] of Object.entries(arms)){const q=trajectory(seq,n);rows.push({law,seed,arm,occupied:g.reduce((a,b)=>a+b,0),longest:q.longest,movingLinks:q.movingLinks,stationaryLinks:q.stationaryLinks,candidateEvents:q.candidateEvents,candidateCopies:q.candidateCopies,ambiguousSources:q.ambiguousSources,ambiguousTargets:q.ambiguousTargets,final:q.final});}}const summary={};for(const arm of ["dynamic","shuffledFrames","shuffledInitial"]){const r=rows.filter(v=>v.arm===arm&&v.law!=="identity");summary[arm]={runs:r.length,meanLongest:r.reduce((a,v)=>a+v.longest,0)/r.length,candidateEvents:r.reduce((a,v)=>a+v.candidateEvents,0),candidateCopies:r.reduce((a,v)=>a+v.candidateCopies,0),meanRleRatio:r.reduce((a,v)=>a+v.final.rleRatio,0)/r.length};}return {schema:1,config:{size:n,steps,gridSeeds:[1,2,3,4,5,6],ruleSeeds:[1,2,3,4,5,6,7,8],density:0.22},summary,rows};}
export {components,describe,motif,translations,linkFrames,copyCandidates,compression,snapshot,trajectory,grid,shuffleC,ruleC,study,neighbors};
