function integer(n,min,max,name){if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(name);return n;}

function rng(seed){let s=integer(seed,0,4294967295,"seed")>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function pop(n){let c=0;while(n){c+=n&1;n>>>=1;}return c;}

function validateRule(rule){if(!Array.isArray(rule)||rule.length!==16||new Set(rule).size!==16||rule.some((v,i)=>!Number.isInteger(v)||v<0||v>15||pop(v)!==pop(i)))throw new RangeError("rule must be a population-conserving permutation");return rule;}

function makeRule(seed){const rand=rng(seed), rule=Array.from({length:16},(_,i)=>i);for(let k=0;k<=4;k++){const a=rule.filter(i=>pop(i)===k),b=[...a];for(let j=b.length-1;j>0;j--){const t=Math.floor(rand()*(j+1));[b[j],b[t]]=[b[t],b[j]];}a.forEach((v,i)=>rule[v]=b[i]);}return validateRule(rule);}

function gridSize(n){integer(n,2,512,"size");if(n%2)throw new RangeError("size must be even");return n;}

function randomGrid(n,seed,density=0.5){gridSize(n);if(!Number.isFinite(density)||density<0||density>1)throw new RangeError("density");const rand=rng(seed);return Uint8Array.from({length:n*n},()=>Number(rand()<density));}

function validateGrid(g,n){gridSize(n);if(!(g instanceof Uint8Array)||g.length!==n*n||g.some(v=>v>1))throw new RangeError("binary grid");}

function step(g,n,rule,phase=0){validateGrid(g,n);validateRule(rule);integer(phase,0,1,"phase");const out=new Uint8Array(g.length);for(let y=phase;y<n+phase;y+=2)for(let x=phase;x<n+phase;x+=2){const a=(y%n)*n+x%n,b=(y%n)*n+(x+1)%n,c=((y+1)%n)*n+x%n,d=((y+1)%n)*n+(x+1)%n;const r=rule[g[a]|(g[b]<<1)|(g[c]<<2)|(g[d]<<3)];out[a]=r&1;out[b]=(r>>1)&1;out[c]=(r>>2)&1;out[d]=(r>>3)&1;}return out;}

function inverseRule(rule){validateRule(rule);const inv=Array(16);rule.forEach((v,i)=>inv[v]=i);return inv;}

function evolve(g,n,rule,steps,start=0){integer(steps,0,100000,"steps");integer(start,0,Number.MAX_SAFE_INTEGER-100000,"start");validateGrid(g,n);validateRule(rule);let current=g.slice();for(let i=0;i<steps;i++)current=step(current,n,rule,(start+i)%2);return current;}

function measure(g,n){validateGrid(g,n);let occupied=0, edges=0;const patterns=Array(16).fill(0);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=g[y*n+x],b=g[y*n+(x+1)%n],c=g[((y+1)%n)*n+x],d=g[((y+1)%n)*n+(x+1)%n];occupied+=a;edges+=Number(a!==b)+Number(a!==c);patterns[a|(b<<1)|(c<<2)|(d<<3)]++;}let entropy=0;for(const c of patterns)if(c){const p=c/g.length;entropy-=p*Math.log2(p);}return {occupied,density:occupied/g.length,interfaceFraction:edges/(2*g.length),blockEntropy:entropy,patterns};}

function shuffle(g,seed){const rand=rng(seed),out=g.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}

function inherit(parent,n,seed,fraction,mode,density=0.5){validateGrid(parent,n);if(!Number.isFinite(fraction)||fraction<0||fraction>1)throw new RangeError("fraction");if(!["spatial","shuffled","reset"].includes(mode))throw new RangeError("mode");const fresh=randomGrid(n,seed,density),rand=rng((seed^0x9E3779B9)>>>0);const donor=mode==="shuffled"?shuffle(parent,(seed^0x85EBCA6B)>>>0):parent;for(let i=0;i<fresh.length;i++){const take=rand()<fraction;if(take&&mode!=="reset")fresh[i]=donor[i];}return fresh;}

function runExperiment(config={}){const {size=32,steps=64,cycles=8,seed=1,ruleSeed=7,fraction=0.25,density=0.5}=config;gridSize(size);integer(steps,1,100000,"steps");integer(cycles,1,10000,"cycles");if(size*size*steps*cycles*3>1e8)throw new RangeError("experiment exceeds work budget");if(!Number.isFinite(fraction)||fraction<0||fraction>1)throw new RangeError("fraction");const rand=rng(seed),rule=makeRule(ruleSeed);const first=randomGrid(size,Math.floor(rand()*4294967296),density);const arms={spatial:first,shuffled:first,reset:first};const rows=[];for(let cycle=0;cycle<cycles;cycle++){const nextSeed=Math.floor(rand()*4294967296);for(const mode of Object.keys(arms)){const initial=cycle===0?first:inherit(arms[mode],size,nextSeed,fraction,mode,density);const final=evolve(initial,size,rule,steps);const before=measure(initial,size),after=measure(final,size);if(before.occupied!==after.occupied)throw new Error("conservation violated");let changed=0;for(let i=0;i<initial.length;i++)changed+=Number(initial[i]!==final[i]);rows.push({cycle,mode,seed:nextSeed,before,after,changedFraction:changed/initial.length});arms[mode]=final;}}return {schema:1,config:{size,steps,cycles,seed,ruleSeed,fraction,density},rule,rows};}

export {rng,makeRule,randomGrid,step,inverseRule,evolve,measure,shuffle,inherit,runExperiment};
