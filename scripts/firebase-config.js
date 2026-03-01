// Firebase Configuration - Thay thế bằng thông tin từ Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyDhHUAaMcDbvBgjinKKYkl84llTDqMReJM",
  authDomain: "coffee-management-378c3.firebaseapp.com",
  projectId: "coffee-management-378c3",
  storageBucket: "coffee-management-378c3.firebasestorage.app",
  messagingSenderId: "593517899390",
  appId: "1:593517899390:web:8c8fb494051975c96f322f",
  measurementId: "G-7VFE6SDBMK",
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
