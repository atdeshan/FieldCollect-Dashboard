import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

export const firebaseConfig = {
  // ⚠️ REPLACE WITH YOUR FIREBASE CONFIG (same as mobile app)
  apiKey: "AIzaSyCWA3SFvl8BBeJwe9V-JlFAeu8mBuV2x6s",
  authDomain: "fieldcollect-dc98b.firebaseapp.com",
  projectId: "fieldcollect-dc98b",
  storageBucket: "fieldcollect-dc98b.firebasestorage.app",
  messagingSenderId: "40892131368",
  appId: "1:40892131368:web:86c9afc2dc76eb09b46d1d",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
