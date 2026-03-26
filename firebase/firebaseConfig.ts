import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBtd6O3pmZCoA6TL5P85NXY0P4he-bLC0E",
  authDomain: "timequest-ab212.firebaseapp.com",
  databaseURL:
    "https://timequest-ab212-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "timequest-ab212",
  storageBucket: "timequest-ab212.appspot.com",
  messagingSenderId: "136361208021",
  appId: "1:136361208021:web:719360119462784920da5c",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app); // ❌ KHÔNG render trong JSX
export const db = getDatabase(app);
export const storage = getStorage(app);

export { app };
