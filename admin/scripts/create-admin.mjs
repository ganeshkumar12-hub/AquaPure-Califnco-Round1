import {services} from '../server/firebase.mjs';
import {FieldValue} from 'firebase-admin/firestore';
const {auth,db}=services();
const email=process.env.ADMIN_EMAIL,password=process.env.ADMIN_PASSWORD;
if(!email||!password||password.length<8)throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8 or more characters)');
let user;
try{user=await auth.getUserByEmail(email);}catch(e){if(e.code!=='auth/user-not-found')throw e;user=await auth.createUser({email,password,displayName:'AquaPure Admin'});}
await db.doc('users/'+user.uid).set({uid:user.uid,email,name:'AquaPure Admin',phone:'',company:'AquaPure',role:'Admin',dealerStatus:'not_applicable',createdAt:FieldValue.serverTimestamp()},{merge:true});
console.log('Admin profile ready for:',email);
