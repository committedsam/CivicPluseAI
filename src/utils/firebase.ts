import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyApmJLRAi6QZPaQ7dvdvWqae9jDQkaudS0",
  authDomain: "yogic-river-psc93.firebaseapp.com",
  projectId: "yogic-river-psc93",
  storageBucket: "yogic-river-psc93.firebasestorage.app",
  messagingSenderId: "876390790748",
  appId: "1:876390790748:web:e9dc42ac0819216fa11899"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-civicpulseai-c958ebb6-5804-4d09-8889-a83d154287b2");
