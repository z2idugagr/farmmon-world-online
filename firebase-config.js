// FREE SETUP:
// 1. Create a Firebase project: https://console.firebase.google.com
// 2. Add a Web App and paste your config below.
// 3. Enable Authentication: Anonymous and Google.
// 4. Enable Firestore Database.
// 5. For early private testing only, use simple Firestore test rules.
//    For public launch, tighten rules before sharing widely.

export const firebaseConfig = {
  apiKey: "PASTE_FIREBASE_API_KEY",
  authDomain: "PASTE_PROJECT.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_PROJECT.appspot.com",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};

export const USE_FIREBASE = false; 
// Change to true after you paste the real config.
