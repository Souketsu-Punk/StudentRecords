import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyA5xapQ3dUER9LJl0rlE8KWsUegXsnbv5k",
  authDomain: "studentrecords-334ca.firebaseapp.com",
  projectId: "studentrecords-334ca",
  storageBucket: "studentrecords-334ca.firebasestorage.app",
  messagingSenderId: "119285026136",
  appId: "1:119285026136:web:3994270b8c216797e4292d"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);// Auto-detecting long polling avoids connection hangs that can happen on React Native.

export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
});
