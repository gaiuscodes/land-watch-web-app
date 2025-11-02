import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyAselFOyW9cFFrIFlpQI38l3Orm5-XSwjM",
  authDomain: "land-watch-15dc0.firebaseapp.com",
  projectId: "land-watch-15dc0",
  storageBucket: "land-watch-15dc0.appspot.com",
  messagingSenderId: "852390631379",
  appId: "1:852390631379:web:628bc557540778e128c126",
  measurementId: "G-07SMQQF1JF"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);
