// firebase.js
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// ✅ Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyCBuFI-Xmzd8v6T4Icc6vJ_BFewitr_PB0",
  authDomain: "my-digital-menu-133aa.firebaseapp.com",
  projectId: "my-digital-menu-133aa",
  storageBucket: "my-digital-menu-133aa.appspot.com", // ✅ storageBucket fix
  messagingSenderId: "575179595967",
  appId: "1:575179595967:web:9f60a05a8f874601c7660a",
  measurementId: "G-JKQ8CCH7BG"
};

// ✅ Prevent re-initialization
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// ✅ Auth with persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

// ✅ Optional: getAuth instance (if needed in hooks)
export const authInstance = getAuth(app);

// ✅ Firestore
export const db = getFirestore(app);

// ✅ Storage
export const storage = getStorage(app);

export default app;
