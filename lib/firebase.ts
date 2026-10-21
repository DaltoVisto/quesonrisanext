import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyC2lhun7fPQmAdsY8FoSegi89D8jy83Oeg",
  authDomain: "quesonrisa-2de8f.firebaseapp.com",
  projectId: "quesonrisa-2de8f",
  storageBucket: "quesonrisa-2de8f.firebasestorage.app",
  messagingSenderId: "944850520581",
  appId: "1:944850520581:web:7b0f8da836f83b8b2bea6c",
  measurementId: "G-CD6VP2L9E8",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();