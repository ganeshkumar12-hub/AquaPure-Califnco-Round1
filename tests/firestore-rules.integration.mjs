import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,setDoc,getDoc,updateDoc,serverTimestamp,onSnapshot,query,where} from 'firebase/firestore';
const env=await initializeTestEnvironment({projectId:'demo-aquapure',firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
const user=(uid,email)=>env.authenticatedContext(uid,{email}).firestore();
const c=user('customer','customer@example.com'),d=user('dealer','dealer@example.com'),a=user('admin','admin@example.com'),other=user('other','other@example.com');
const profile=(uid,email,role,dealerStatus)=>({uid,email,name:uid,phone:'9876543210',company:'',role,dealerStatus,createdAt:serverTimestamp()});
try{
 await env.clearFirestore();
 await assertSucceeds(setDoc(doc(c,'users','customer'),profile('customer','customer@example.com','Customer','not_applicable')));
 await assertSucceeds(setDoc(doc(d,'users','dealer'),profile('dealer','dealer@example.com','Dealer','pending')));
 await assertFails(setDoc(doc(other,'users','other'),profile('other','other@example.com','Admin','not_applicable')));
 await assertFails(updateDoc(doc(d,'users','dealer'),{dealerStatus:'approved'}));
 await assertFails(updateDoc(doc(c,'users','customer'),{role:'Admin'}));
 await env.withSecurityRulesDisabled(async context=>{
   const admin=context.firestore();
   await setDoc(doc(admin,'users','admin'),profile('admin','admin@example.com','Admin','not_applicable'));
   await setDoc(doc(admin,'products','AP-01-01'),{name:'Wall RO',pricePaisa:10000,wholesalePricePaisa:7800,active:true});
 });
 await assertSucceeds(updateDoc(doc(a,'users','dealer'),{dealerStatus:'approved',reviewedAt:serverTimestamp()}));
 assert.equal((await getDoc(doc(d,'users','dealer'))).data().dealerStatus,'approved');
 await assertFails(getDoc(doc(c,'users','dealer')));
 await assertFails(setDoc(doc(c,'orders','AQP-TEST'),{userId:'customer',status:'Placed'}));
 await assertFails(setDoc(doc(c,'products','AP-01-01'),{name:'tampered'}));
 // Firestore emulator live listener: admin sees the same trusted write without refresh.
 let unsub;
 const received=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{unsub?.();reject(new Error('Listener timed out'));},10000);
   unsub=onSnapshot(collection(a,'orders'),snapshot=>{
     if(snapshot.docs.some(o=>o.id==='AQP-TEST')){clearTimeout(timer);unsub?.();resolve(snapshot.docs.find(o=>o.id==='AQP-TEST').data());}
   },reject);
 });
 await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'orders','AQP-TEST'),{userId:'customer',status:'Placed',totalPaisa:10000}));
 assert.equal((await received).status,'Placed');
 await assertSucceeds(getDoc(doc(c,'orders','AQP-TEST')));
 await assertFails(getDoc(doc(other,'orders','AQP-TEST')));
 await assertFails(updateDoc(doc(a,'orders','AQP-TEST'),{status:'Delivered'}));
 await assertSucceeds(setDoc(doc(c,'serviceRequests','service-1'),{userId:'customer',customerName:'customer',email:'customer@example.com',phone:'9876543210',type:'Repair',address:'Example address',date:'2027-01-15',notes:'',status:'Open',createdAt:serverTimestamp()}));
 await assertFails(updateDoc(doc(c,'serviceRequests','service-1'),{status:'Completed'}));
 await assertSucceeds(updateDoc(doc(a,'serviceRequests','service-1'),{status:'Scheduled',updatedAt:serverTimestamp()}));
 console.log('Firestore rules, dealer approvals, order listener sync and service updates passed.');
}finally{await env.cleanup();}
