import {services} from './firebase.mjs';
async function postJson(url, body, headers={}){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  if(!r.ok)throw Error('Notification provider HTTP '+r.status);
}
export async function notifyOrder(uid,order,message){
  const {db,messaging}=services();
  const profile=(await db.doc('users/'+uid).get()).data()||{};
  const tasks=[];
  if(profile.fcmToken)tasks.push(['push',()=>messaging.send({token:profile.fcmToken,notification:{title:'AquaPure order',body:message},android:{notification:{channelId:'orders'}},data:{orderId:order.id}})]);
  if(process.env.EMAILJS_SERVICE_ID&&process.env.EMAILJS_TEMPLATE_ID&&process.env.EMAILJS_PUBLIC_KEY&&profile.email)
    tasks.push(['email',()=>postJson('https://api.emailjs.com/api/v1.0/email/send',{service_id:process.env.EMAILJS_SERVICE_ID,template_id:process.env.EMAILJS_TEMPLATE_ID,user_id:process.env.EMAILJS_PUBLIC_KEY,...(process.env.EMAILJS_PRIVATE_KEY?{accessToken:process.env.EMAILJS_PRIVATE_KEY}:{}),template_params:{to_email:profile.email,to_name:profile.name,order_id:order.id,message}})]);
  const phone=order.address?.phone||profile.phone;
  if(process.env.TEXTBEE_API_KEY&&process.env.TEXTBEE_DEVICE_ID&&phone)
    tasks.push(['sms',()=>postJson('https://api.textbee.dev/api/v1/gateway/devices/'+encodeURIComponent(process.env.TEXTBEE_DEVICE_ID)+'/send-sms',{recipients:[phone.startsWith('+')?phone.replaceAll(' ',''):'+91'+phone.replaceAll(' ','')],message}, {'x-api-key':process.env.TEXTBEE_API_KEY})]);
  const result={push:'not configured',email:'not configured',sms:'not configured'};
  await Promise.all(tasks.map(async ([name,send])=>{try{await send();result[name]='sent';}catch(e){console.error(name,e.message);result[name]='failed';}}));
  return result;
}
