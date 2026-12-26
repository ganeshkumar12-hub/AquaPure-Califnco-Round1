import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {InferenceClient} from '@huggingface/inference';
const catalog=JSON.parse(await fs.readFile(new URL('./catalog.json',import.meta.url),'utf8'));
const dataDir=process.env.DATA_DIR||path.resolve('data');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const dateInIndia=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const must=name=>{const v=process.env[name];if(!v)throw Error('Missing '+name);return v;};
async function json(url,opts={},provider='API'){
  const response=await fetch(url,opts);
  if(!response.ok){throw Error(provider+' returned HTTP '+response.status);}
  const result=await response.json();
  if(result.error)throw Error(provider+' returned an error');
  return result;
}
async function generateCaption(p){
  const model=must('GEMINI_MODEL');
  const prompt='Write an Instagram caption (maximum 100 words) with 5–8 relevant hashtags for this mock AquaPure water-treatment product. Product: '+p.name+'. Description: '+p.description+'. Retail price INR '+(p.pricePaisa/100)+'. Use friendly concise marketing copy, one call to action, no invented certifications, efficacy or health guarantees, no fake discounts. Return caption only.';
  const result=await json('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':must('GEMINI_API_KEY')},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})},'Gemini');
  const caption=result.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();
  if(!caption||!caption.includes('#'))throw Error('AI caption missing hashtags');
  return caption.slice(0,2100);
}
async function generateImage(p){
  const prompt='Photorealistic premium water-treatment e-commerce product photography. Exact subject: '+p.name+'. '+p.description+' A single unbranded product centered in a polished modern studio, soft pale aqua backdrop, subtle natural shadows, crisp materials, square composition, no people, no logos, no written text, no extra products.';
  if((process.env.IMAGE_PROVIDER||'hf')==='local'){
    const r=await fetch(must('LOCAL_IMAGE_URL'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});
    if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error('Local image generation failed');
    return {blob:await r.blob(),prompt};
  }
  const client=new InferenceClient(must('HF_TOKEN'));
  const blob=await client.textToImage({provider:process.env.HF_PROVIDER||'auto',model:must('HF_MODEL'),inputs:prompt,parameters:{width:768,height:768}});
  if(!blob||typeof blob.arrayBuffer!=='function'||!blob.type.startsWith('image/'))throw Error('AI image provider did not return an image');
  return {blob,prompt};
}
async function hostImage(blob,date,p){
  const timestamp=Math.floor(Date.now()/1000),public_id='aquapure/daily-'+date+'-'+p.id,format='jpg';
  const signature=createHash('sha1').update('format='+format+'&public_id='+public_id+'&timestamp='+timestamp+must('CLOUDINARY_API_SECRET')).digest('hex');
  const form=new FormData();form.append('file',blob,'generated-product.png');
  for(const [k,v] of Object.entries({api_key:must('CLOUDINARY_API_KEY'),timestamp,public_id,format,signature}))form.append(k,String(v));
  const response=await json('https://api.cloudinary.com/v1_1/'+encodeURIComponent(must('CLOUDINARY_CLOUD_NAME'))+'/image/upload',{method:'POST',body:form},'Cloudinary');
  if(!response.secure_url?.startsWith('https://'))throw Error('Public HTTPS image URL is missing');
  return response.secure_url;
}
function graphRoot(){return must('META_GRAPH_BASE').replace(/\/$/,'')+'/'+must('META_GRAPH_VERSION').replace(/^\//,'');}
async function graphPost(id,edge,args){
  return json(graphRoot()+'/'+encodeURIComponent(id)+'/'+edge,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:'Bearer '+must('IG_ACCESS_TOKEN')},body:new URLSearchParams(args)},'Instagram');
}
async function graphGet(id,fields){
  return json(graphRoot()+'/'+encodeURIComponent(id)+'?'+new URLSearchParams({fields}),{headers:{Authorization:'Bearer '+must('IG_ACCESS_TOKEN')}},'Instagram');
}
async function readState(file){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function writeState(file,state){await fs.writeFile(file+'.tmp',JSON.stringify(state,null,2));await fs.rename(file+'.tmp',file);}
export async function runDaily(){
  await fs.mkdir(dataDir,{recursive:true});
  const date=dateInIndia(),stateFile=path.join(dataDir,date+'.json');
  const publish=process.env.PUBLISH_ENABLED==='true';
  let state=await readState(stateFile);
  const previous=state;
  if(state?.status==='published')return {...state,skipped:true};
  const epoch=Date.parse(date+'T00:00:00Z')/86400000;
  const product=catalog.find(p=>p.id===state?.productId)||catalog[Math.floor(epoch)%catalog.length];
  state=state||{date,productId:product.id,productName:product.name,status:'started',createdAt:new Date().toISOString()};
  await writeState(stateFile,state);
  try{
    if(!state.caption){state.caption=await generateCaption(product);await writeState(stateFile,state);}
    if(!state.imageUrl){const {blob,prompt}=await generateImage(product);state.imageUrl=await hostImage(blob,date,product);state.imagePrompt=prompt;await writeState(stateFile,state);}
    if(!publish){state.status='preview';await writeState(stateFile,state);return state;}
    if(!state.containerId){const container=await graphPost(must('IG_USER_ID'),'media',{image_url:state.imageUrl,caption:state.caption});if(!container.id)throw Error('Container ID missing');state.containerId=container.id;state.status='container_created';await writeState(stateFile,state);}
    // If an earlier publish request had an unknown outcome, inspect its container rather than creating another one.
    let processing=await graphGet(state.containerId,'status_code');
    if(processing.status_code==='PUBLISHED'){state.status='published';state.publishedAt=new Date().toISOString();await writeState(stateFile,state);return state;}
    for(let i=0;i<10&&processing.status_code==='IN_PROGRESS';i++){await sleep(3000);processing=await graphGet(state.containerId,'status_code');}
    if(processing.status_code!=='FINISHED')throw Error('Instagram container state: '+(processing.status_code||'unknown'));
    const media=await graphPost(must('IG_USER_ID'),'media_publish',{creation_id:state.containerId});
    if(!media.id)throw Error('Published media ID missing');
    state.status='published';state.mediaId=media.id;state.publishedAt=new Date().toISOString();
    try{state.permalink=(await graphGet(media.id,'permalink')).permalink;}catch{}
    await writeState(stateFile,state);
    return state;
  }catch(e){
    state.status='failed';state.error=e.message;await writeState(stateFile,state);throw e;
  }
}
