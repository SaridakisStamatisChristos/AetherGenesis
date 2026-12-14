function permutations(xs){if(!xs.length)return [[]];return xs.flatMap((v,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[v,...p]));}

function weight(x){return (x&1)+((x>>1)&1)+((x>>2)&1)+((x>>3)&1);}

function ruleCount(){return 24*720*24;}

function* laws(){const groups=[1,2,3].map(k=>Array.from({length:16},(_,i)=>i).filter(i=>weight(i)===k));const ps=groups.map(permutations);for(const a of ps[0])for(const b of ps[1])for(const c of ps[2]){const r=Array.from({length:16},(_,i)=>i);[a,b,c].forEach((p,k)=>p.forEach((v,i)=>r[groups[k][i]]=v));yield r;}}

function valid(r){if(!Array.isArray(r)||r.length!==16||new Set(r).size!==16||r.some((v,i)=>!Number.isInteger(v)||v<0||v>15||weight(v)!==weight(i)))throw new RangeError("invalid conservative law");return r;}

function invert(r){valid(r);const out=Array(16);r.forEach((v,i)=>out[v]=i);return out;}

function transform(mask,p){let out=0;for(let i=0;i<4;i++)if(mask&(1<<i))out|=1<<p[i];return out;}

function symmetries(){const rot=[1,3,0,2],flip=[1,0,3,2],maps=[];let p=[0,1,2,3];for(let i=0;i<4;i++){maps.push(p,p.map(v=>flip[v]));p=p.map(v=>rot[v]);}return maps.map(p=>Array.from({length:16},(_,m)=>transform(m,p)));}

function characterize(){const maps=symmetries();let count=0,involutions=0,isotropic=0,stationarySingles=0,identity=0;const singles=[1,2,4,8];for(const r of laws()){count++;if(r.every((v,i)=>r[v]===i))involutions++;if(singles.every(i=>r[i]===i))stationarySingles++;if(r.every((v,i)=>v===i))identity++;if(maps.every(m=>r.every((v,i)=>r[m[i]]===m[v])))isotropic++;}return {count,involutions,isotropic,stationarySingles,identity};}

function checkGrid(g,n){if(!Number.isInteger(n)||n<2||n>512||n%2||!(g instanceof Uint8Array)||g.length!==n*n||g.some(v=>v>1))throw new RangeError("even binary square grid required");}

function physicsStep(g,n,r,phase,boundary="periodic"){checkGrid(g,n);valid(r);if(phase!==0&&phase!==1)throw new RangeError("phase");if(!["periodic","closed"].includes(boundary))throw new RangeError("boundary");const out=g.slice(),end=boundary==="periodic"?n+phase:n-1;for(let y=phase;y<end;y+=2)for(let x=phase;x<end;x+=2){const ids=[(y%n)*n+x%n,(y%n)*n+(x+1)%n,((y+1)%n)*n+x%n,((y+1)%n)*n+(x+1)%n];let m=0;ids.forEach((j,i)=>m|=g[j]<<i);ids.forEach((j,i)=>out[j]=(r[m]>>i)&1);}return out;}

function run(g,n,r,steps,boundary="periodic"){checkGrid(g,n);valid(r);if(!["periodic","closed"].includes(boundary)||!Number.isInteger(steps)||steps<0||steps*n*n>10000000)throw new RangeError("run bounds");let out=g.slice();for(let t=0;t<steps;t++)out=physicsStep(out,n,r,t%2,boundary);return out;}

function count(g){return g.reduce((a,b)=>a+b,0);}

function singleTransport(n,r,steps,boundary="periodic",origin=0){if(!Number.isInteger(n)||n<4||n>512||n%2||!Number.isInteger(origin)||origin<0||origin>=n*n||!Number.isInteger(steps)||steps<0||steps*n*n>10000000)throw new RangeError("transport bounds");valid(r);if(!["periodic","closed"].includes(boundary))throw new RangeError("boundary");let g=new Uint8Array(n*n);g[origin]=1;let last=origin,dx=0,dy=0,moves=0;const displacement=(a,b)=>{let d=b-a;if(boundary==="periodic"){if(d>n/2)d-=n;if(d< -n/2)d+=n;}return d;};for(let t=0;t<steps;t++){g=physicsStep(g,n,r,t%2,boundary);const now=g.indexOf(1);const x=displacement(last%n,now%n),y=displacement(Math.floor(last/n),Math.floor(now/n));dx+=x;dy+=y;moves+=Number(x!==0||y!==0);last=now;}return {origin,final:last,dx,dy,moves,squaredDisplacement:dx*dx+dy*dy};}

function correlation(g,n,dx,dy,boundary="periodic"){checkGrid(g,n);if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)>=n||Math.abs(dy)>=n||!["periodic","closed"].includes(boundary))throw new RangeError("lag/boundary");let a=0,b=0,ab=0,pairs=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){let xx=x+dx,yy=y+dy;if(boundary==="closed"&&(xx<0||xx>=n||yy<0||yy>=n))continue;xx=(xx+n)%n;yy=(yy+n)%n;const u=g[y*n+x],v=g[yy*n+xx];a+=u;b+=v;ab+=u*v;pairs++;}const p=a/pairs,q=b/pairs;return {pairs,covariance:ab/pairs-p*q,pearson:p===0||p===1||q===0||q===1?null:(ab/pairs-p*q)/Math.sqrt(p*(1-p)*q*(1-q))};}

function seededGrid(n,seed){let x=seed>>>0;return Uint8Array.from({length:n*n},()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x>>>31;});}

function sampleLaws(){const identity=Array.from({length:16},(_,i)=>i),diagonal=identity.map(i=>transform(i,[3,2,1,0])),rotate=identity.map(i=>transform(i,[1,3,0,2])),collision=identity.slice();[collision[6],collision[9]]=[collision[9],collision[6]];const mixed=rotate.slice();[mixed[6],mixed[9]]=[mixed[9],mixed[6]];return {identity,diagonal,rotate,collision,mixed};}

function experiment(){const census=characterize(),rows=[];for(const [law,r] of Object.entries(sampleLaws()))for(const boundary of ["periodic","closed"]){const transports=[0,1,16,17].map(o=>singleTransport(16,r,32,boundary,o));let cov=0,initialCov=0;for(let seed=1;seed<=8;seed++){const g=seededGrid(16,seed),end=run(g,16,r,32,boundary);initialCov+=correlation(g,16,1,0,boundary).covariance;cov+=correlation(end,16,1,0,boundary).covariance;}rows.push({law,boundary,meanSquaredDisplacement:transports.reduce((a,b)=>a+b.squaredDisplacement,0)/transports.length,meanMoves:transports.reduce((a,b)=>a+b.moves,0)/transports.length,meanInitialCovariance:initialCov/8,meanFinalCovariance:cov/8});}return {schema:1,config:{size:16,steps:32,gridSeeds:[1,2,3,4,5,6,7,8],origins:[0,1,16,17]},census,rows};}
export {ruleCount,laws,valid,invert,characterize,physicsStep,run,singleTransport,correlation,seededGrid,sampleLaws,experiment,count};
