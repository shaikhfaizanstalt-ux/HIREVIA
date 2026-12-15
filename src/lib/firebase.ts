import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.AIzaSyDktJ4sj2wZtF4yzeT3t0PiYlxynMBF_jQ,
  authDomain: import.meta.env.hirevia-3c9a6.firebaseapp.com,
  projectId: import.meta.env.hirevia-3c9a6,
  storageBucket: import.meta.env.http://hirevia-3c9a6.firebasestorage.app/,
  messagingSenderId: import.meta.env.470338454048,     
  appId: import.meta.env.1:470338454048:web:23321f02c64e3758e63245,
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;