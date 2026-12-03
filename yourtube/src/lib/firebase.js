
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCIKDtPuYMzZ39aWxS09a_BJUhihsCz5o4",
  authDomain: "yourtube-8cda9-c00f5.firebaseapp.com",
  projectId: "yourtube-8cda9-c00f5",
  storageBucket: "yourtube-8cda9-c00f5.firebasestorage.app",
  messagingSenderId: "967887530030",
  appId: "1:967887530030:web:a2c37037e83b8bbc6017bf",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { auth, provider };
