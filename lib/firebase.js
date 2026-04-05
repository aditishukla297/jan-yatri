import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBc_-g_yB0ewu0s5dX16hWnnCj1sm6cDRI",
  authDomain: "jan-yatri.firebaseapp.com",
  databaseURL: "https://jan-yatri-default-rtdb.firebaseio.com/",
  projectId: "jan-yatri",
  storageBucket: "jan-yatri.firebasestorage.app",
  messagingSenderId: "141537395219",
  appId: "1:141537395219:web:629da5c08f4b253d4bb5e6",
  measurementId: "G-YYN2T3VSEE"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
