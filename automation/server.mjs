import http from 'node:http';
import {timingSafeEqual} from 'node:crypto';
import {runDaily} from './pipeline.mjs';
let running=false;
function secureEqual(a,b){const left=Buffer.from(a||'');const right=Buffer.from(b||'');return left.length===right.length&&left.length>0&&timingSafeEqual(left,right);}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 const send=(status,payload)=>{res.writeHead(status);res.end(JSON.stringify(payload));};
 if(req.url==='/health'&&req.method==='GET')return send(200,{ready:!!process.env.AUTOMATION_KEY,running});
 if(req.url!=='/run'||req.method!=='POST')return send(404,{error:'Not found'});
 if(!secureEqual(req.headers['x-automation-key'],process.env.AUTOMATION_KEY))return send(401,{error:'Unauthorized'});
 if(running)return send(409,{error:'A run is already active'});
 running=true;
 try{const result=await runDaily();send(200,result);}catch(e){console.error(e.message);send(500,{error:e.message});}finally{running=false;}
});
server.listen(8787,'0.0.0.0',()=>console.log('AquaPure automation worker listening on 8787'));
