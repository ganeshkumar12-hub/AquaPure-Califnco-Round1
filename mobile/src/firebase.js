import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApps, initializeApp } from "firebase/app";
import {
    getAuth,
    getReactNativePersistence,
    initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
const config = {
  apiKey: "AIzaSyB-mAq5O4Xjn9kO8pSOuvxLKmkYoKAxsm4",
  authDomain: "aquapure-a2d6a.firebaseapp.com",
  projectId: "aquapure-a2d6a",
  appId: "1:5494869388:web:3c3a4a55e8151624521aa9",
  messagingSenderId: "5494869388",
};
export const configured = !!(config.apiKey && config.projectId && config.appId);
const app = configured ? getApps()[0] || initializeApp(config) : null;
let authInstance = null;
if (app) {
  try {
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (e) {
    if (e.code === "auth/already-initialized") authInstance = getAuth(app);
    else throw e;
  }
}
export const auth = authInstance;
export const db = app ? getFirestore(app) : null;
export const apiBase = "https://aquapure-admin-nu.vercel.app";
