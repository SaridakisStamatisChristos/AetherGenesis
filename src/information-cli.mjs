import {readFileSync} from "node:fs";
import {studyF,production} from "./information.mjs";
const report=JSON.parse(readFileSync(new URL("../evidence/evolution.json",import.meta.url),"utf8")).report;
console.log(JSON.stringify(studyF(report,production),null,2));
