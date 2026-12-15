import {createHash,randomUUID} from "node:crypto";
import {openSync,writeFileSync,fsyncSync,closeSync,renameSync,unlinkSync,readFileSync,statSync} from "node:fs";
import {dirname,basename,join} from "node:path";
import {validateState} from "./inheritance.mjs";
const hash = s => createHash("sha256").update(s,"utf8").digest("hex");
export function encodeCheckpoint(state){
 const payload=JSON.stringify(validateState(state));return JSON.stringify({format:"aethergenesis-checkpoint-v1",sha256:hash(payload),payload})+"\n";
}
export function decodeCheckpoint(text){
 if(typeof text!=="string"||text.length>262144)throw new RangeError("checkpoint size");
 const e=JSON.parse(text);
 if(!e||Object.keys(e).sort().join(",")!=="format,payload,sha256"||e.format!=="aethergenesis-checkpoint-v1"||typeof e.payload!=="string"||hash(e.payload)!==e.sha256)throw new Error("checkpoint checksum or format mismatch");
 return validateState(JSON.parse(e.payload));
}
export function saveCheckpoint(path,state){
 const data=encodeCheckpoint(state),tmp=join(dirname(path),"."+basename(path)+"."+randomUUID()+".tmp");let fd;
 try{fd=openSync(tmp,"wx",0o600);writeFileSync(fd,data,"utf8");fsyncSync(fd);closeSync(fd);fd=undefined;renameSync(tmp,path);}
 finally{if(fd!==undefined)closeSync(fd);try{unlinkSync(tmp);}catch(e){if(e.code!=="ENOENT")throw e;}}
}
export function loadCheckpoint(path){if(statSync(path).size>262144)throw new RangeError("checkpoint size");return decodeCheckpoint(readFileSync(path,"utf8"));}
