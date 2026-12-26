import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import {Platform} from 'react-native';
import {doc,updateDoc} from 'firebase/firestore';
import {db} from './firebase';
export async function enablePush(uid){
  if(!Device.isDevice||Platform.OS!=='android')return {message:'Use a physical Android development/preview build for FCM.'};
  await Notifications.setNotificationChannelAsync('orders',{name:'Order updates',importance:Notifications.AndroidImportance.HIGH});
  const previous=await Notifications.getPermissionsAsync();
  const result=previous.granted?previous:await Notifications.requestPermissionsAsync();
  if(!result.granted)return {message:'Notification permission was not granted.'};
  const token=await Notifications.getDevicePushTokenAsync();
  await updateDoc(doc(db,'users',uid),{fcmToken:String(token.data)});
  return {message:'Push enabled for this device.'};
}
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
