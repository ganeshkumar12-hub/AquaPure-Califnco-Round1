import {initializeApp, getApps, cert} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {getMessaging} from 'firebase-admin/messaging';
export function services(){
  if(!getApps().length){
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) throw Error('Missing Firebase Admin service-account configuration');
    const key=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    initializeApp({credential:cert(key)});
  }
  return {auth:getAuth(),db:getFirestore(),messaging:getMessaging()};
}
export async function authenticate(req){
  const token=req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if(!token) throw Object.assign(new Error('Sign in first'),{status:401});
  try{
    const {auth,db}=services();
    const identity=await auth.verifyIdToken(token);
    const profile=(await db.doc('users/'+identity.uid).get()).data();
    if(!profile) throw Error('No profile');
    return {uid:identity.uid,email:identity.email,profile};
  }catch{
    throw Object.assign(new Error('Invalid session or missing profile'),{status:401});
  }
}
