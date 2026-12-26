import {runDaily} from './pipeline.mjs';
try{console.log(JSON.stringify(await runDaily(),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
