import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: "AIzaSyAaHMSEWtlr12aCWSbJh_QcTcY4tpsh4m4",
  authDomain: "janvanni-bbe1b.firebaseapp.com",
  projectId: "janvanni-bbe1b",
  storageBucket: "janvanni-bbe1b.firebasestorage.app",
  messagingSenderId: "851523221841",
  appId: "1:851523221841:web:9056af2c087e3831983b70"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, "ai-studio-9364580e-46b5-4bb8-bc07-ed23d83a38ac");
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export default app;
