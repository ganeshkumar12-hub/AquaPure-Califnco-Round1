import {apiBase,auth} from './firebase';
export async function orderApi(body){
  if(!apiBase)throw Error('Configure EXPO_PUBLIC_API_BASE_URL with your Vercel admin URL.');
  const token=await auth.currentUser?.getIdToken();
  if(!token)throw Error('Sign in to continue.');
  const res=await fetch(apiBase+'/api/orders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
  let result;try{result=await res.json();}catch{throw Error('Server did not return JSON. Check Vercel deployment.');}
  if(!res.ok)throw Error(result.error||'Order request failed.');
  return result;
}
export const razorHtml=(session,profile)=>{
  const options=JSON.stringify({key:session.key,amount:session.amount,currency:'INR',name:'AquaPure',description:'Water essentials • Test payment',order_id:session.razorpayOrderId,prefill:{name:profile.name,email:profile.email,contact:profile.phone},theme:{color:'#087D89'}}).replace(/</g,'\\u003c');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><script src="https://checkout.razorpay.com/v1/checkout.js"></script></head><body style="font-family:system-ui;text-align:center;background:#f2f8f9;color:#123b42;padding:32px"><h2>Secure test checkout</h2><p>Use Razorpay test payment details. No real charge.</p><button id="open" style="background:#087d89;color:white;padding:16px;border:0;border-radius:12px;font-size:16px">Open payment</button><script>
  const send=data=>window.ReactNativeWebView.postMessage(JSON.stringify(data));
  function pay(){try{let options=${options};options.handler=r=>send({type:'success',...r});options.modal={ondismiss:()=>send({type:'dismiss'})};let rzp=new Razorpay(options);rzp.on('payment.failed',r=>send({type:'failure',message:r.error.description}));rzp.open();}catch(e){send({type:'failure',message:e.message});}}
  document.getElementById('open').onclick=pay;setTimeout(pay,400);
  </script></body></html>`;
};
