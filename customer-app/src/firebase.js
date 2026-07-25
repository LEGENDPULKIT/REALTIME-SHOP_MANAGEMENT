import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "shop-management-34418.firebaseapp.com",
  projectId: "shop-management-34418",
  storageBucket: "shop-management-34418.firebasestorage.app",
  messagingSenderId: "888129385511",
  appId: "1:888129385511:web:a635cc574019d67e9c8a02"
};

// Prevent duplicate app initialization during HMR
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code == 'failed-precondition') {
    console.warn("Multiple tabs open, offline mode enabled in first tab only.");
  } else if (err.code == 'unimplemented') {
    console.warn("Current browser does not support offline mode.");
  }
});

export default app;
