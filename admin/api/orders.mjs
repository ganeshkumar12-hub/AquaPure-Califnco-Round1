import crypto from 'node:crypto';
import {FieldValue} from 'firebase-admin/firestore';
import {services,authenticate} from '../server/firebase.mjs';
import {buildOrderItems,normalizeAddress,totalFor,ORDER_STATUSES,safeError} from '../server/order-logic.mjs';
import {notifyOrder} from '../server/notifications.mjs';
function keys(){
  const key=process.env.RAZORPAY_KEY_ID,secret=process.env.RAZORPAY_KEY_SECRET;
  if(!key?.startsWith('rzp_test_')||!secret)throw safeError('Razorpay test credentials are not configured',503);
  return {key,secret};
}
async function razor(path,method='GET',payload){
  const {key,secret}=keys();
  const r=await fetch('https://api.razorpay.com/v1/'+path,{method,headers:{Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'},...(payload?{body:JSON.stringify(payload)}:{})});
  if(!r.ok){console.error('Razorpay error',r.status);throw safeError('Razorpay request failed',502);}
  return r.json();
}
async function prepare(db,session,body){
  const address=normalizeAddress(body.address);
  const lines=body.items;
  if(!Array.isArray(lines)||lines.length<1||lines.length>60||lines.some(x=>!x||typeof x.productId!=='string'||!/^AP-\d{2}-\d{2}$/.test(x.productId)))throw safeError('Invalid cart');
  const products=await db.getAll(...lines.map(x=>db.doc('products/'+x.productId)));
  const items=buildOrderItems(lines,products.filter(p=>p.exists).map(p=>({id:p.id,...p.data()})),session.profile.role,session.profile.dealerStatus);
  const totalPaisa=totalFor(items);
  const id='AQP-'+crypto.randomUUID().replaceAll('-','').slice(0,17).toUpperCase();
  const draft={id,userId:session.uid,email:session.email,customerName:session.profile.name,role:session.profile.role,items,totalPaisa,address,createdAt:FieldValue.serverTimestamp()};
  if(body.method==='cod'){
    const order={...draft,paymentMethod:'COD',paymentStatus:'Pending',status:'Placed',updatedAt:FieldValue.serverTimestamp()};
    await db.doc('orders/'+id).create(order);
    const notification=await notifyOrder(session.uid,order,'Order '+id+' placed successfully.');
    await db.doc('orders/'+id).update({notification});
    return {orderId:id,status:'Placed',notification};
  }
  if(body.method!=='razorpay')throw safeError('Select a valid payment method');
  const {key}=keys();
  const rz=await razor('orders','POST',{amount:totalPaisa,currency:'INR',receipt:id,notes:{app_order_id:id}});
  await db.doc('orderDrafts/'+id).create({...draft,razorpayOrderId:rz.id});
  return {orderId:id,razorpayOrderId:rz.id,amount:totalPaisa,key,currency:'INR'};
}
async function verify(db,session,body){
  const {orderId,razorpayOrderId,razorpayPaymentId,razorpaySignature}=body;
  if(!/^AQP-[A-F0-9]{17}$/.test(orderId||'')||!/^order_[A-Za-z0-9]+$/.test(razorpayOrderId||'')||!/^pay_[A-Za-z0-9]+$/.test(razorpayPaymentId||'')||!/^([a-f0-9]{64})$/i.test(razorpaySignature||''))throw safeError('Invalid payment details');
  const {secret}=keys();
  const expected=crypto.createHmac('sha256',secret).update(razorpayOrderId+'|'+razorpayPaymentId).digest();
  if(!crypto.timingSafeEqual(expected,Buffer.from(razorpaySignature,'hex')))throw safeError('Payment signature verification failed',403);
  const draftRef=db.doc('orderDrafts/'+orderId),orderRef=db.doc('orders/'+orderId);
  const previous=await orderRef.get();
  if(previous.exists){
    const order=previous.data();
    if(order.userId!==session.uid||order.razorpayPaymentId!==razorpayPaymentId)throw safeError('Order mismatch',403);
    return {orderId,status:order.status,notification:order.notification};
  }
  const draft=(await draftRef.get()).data();
  if(!draft||draft.userId!==session.uid||draft.razorpayOrderId!==razorpayOrderId)throw safeError('Order mismatch',403);
  const p=await razor('payments/'+razorpayPaymentId);
  if(p.order_id!==razorpayOrderId||p.amount!==draft.totalPaisa||p.currency!=='INR'||p.status!=='captured')throw safeError('Payment not captured. Confirm Razorpay test auto-capture, then retry verification.',409);
  const order={...draft,paymentMethod:'Razorpay Test',paymentStatus:'Paid',status:'Placed',razorpayPaymentId,updatedAt:FieldValue.serverTimestamp()};
  const created=await db.runTransaction(async tx=>{
    const existing=await tx.get(orderRef);
    if(existing.exists)return false;
    tx.create(orderRef,order);tx.delete(draftRef);return true;
  });
  if(!created)return {orderId,status:'Placed'};
  const notification=await notifyOrder(session.uid,order,'Payment received. Order '+orderId+' placed successfully.');
  await orderRef.update({notification});
  return {orderId,status:'Placed',notification};
}
async function updateStatus(db,session,body){
  if(session.profile.role!=='Admin')throw safeError('Admin permission required',403);
  if(!/^AQP-[A-F0-9]{17}$/.test(body.orderId||'')||!ORDER_STATUSES.includes(body.status))throw safeError('Invalid order status');
  const ref=db.doc('orders/'+body.orderId);
  const order=(await ref.get()).data();if(!order)throw safeError('Order not found',404);
  await ref.update({status:body.status,updatedAt:FieldValue.serverTimestamp()});
  const notification=await notifyOrder(order.userId,order,'Order '+order.id+' is now '+body.status+'.');
  await ref.update({notification});
  return {orderId:order.id,status:body.status,notification};
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  try{
    const session=await authenticate(req);
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
    const {db}=services();
    let out;
    if(body.action==='create')out=await prepare(db,session,body);
    else if(body.action==='verify')out=await verify(db,session,body);
    else if(body.action==='status')out=await updateStatus(db,session,body);
    else throw safeError('Invalid action');
    return res.status(200).json(out);
  }catch(e){
    console.error(e.message);
    return res.status(e.status||500).json({error:e.status?e.message:'Server error. Check environment configuration and logs.'});
  }
}
