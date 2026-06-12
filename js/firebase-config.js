// ============================================
// SIGMA HUB - Firebase Configuration
// ============================================

const firebaseConfig = {
  apiKey: "AIzaSyBnVAjNmBOXx7LpeQbWGsYDsLyOMLu8H3E",
  authDomain: "sigma-hub-272cb.firebaseapp.com",
  projectId: "sigma-hub-272cb",
  storageBucket: "sigma-hub-272cb.firebasestorage.app",
  messagingSenderId: "893282385362",
  appId: "1:893282385362:web:e5a0ab2c230903adb99c0b",
  measurementId: "G-N97G0Q879E"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const db = firebase.firestore();
const auth = firebase.auth();

// Enable persistence for better offline/loading experience
db.enablePersistence({ synchronizeTabs: true }).catch(err => {
  if (err.code == 'failed-precondition') {
    // Multiple tabs open, persistence can only be enabled in one tab at a a time.
  } else if (err.code == 'unimplemented') {
    // The current browser does not support all of the features required to enable persistence
  }
});
