import {studyD,lineage,start,advance,normalize} from "./inheritance.mjs";
import {saveCheckpoint,loadCheckpoint} from "./checkpoint.mjs";
import {physicsStep} from "./physics.mjs";
import {makeRule} from "./core.mjs";
try{
 const [mode,...args]=process.argv.slice(2);
 if(mode===undefined||mode==="study"&&args.length===0)console.log(JSON.stringify(studyD(physicsStep,makeRule),null,2));
 else if(mode==="start"&&args.length===2){const state=start(JSON.parse(args[1]));saveCheckpoint(args[0],state);console.log(JSON.stringify(state));}
 else if(mode==="advance"&&args.length===1){const next=advance(loadCheckpoint(args[0]),physicsStep,makeRule);saveCheckpoint(args[0],next.state);console.log(JSON.stringify(next));}
 else if(mode==="finish"&&args.length===1){const result=lineage(null,physicsStep,makeRule,loadCheckpoint(args[0]));saveCheckpoint(args[0],result.state);console.log(JSON.stringify(result));}
 else throw new Error("usage: study | start PATH JSON | advance PATH | finish PATH");
}catch(e){console.error(e.message);process.exitCode=1;}
