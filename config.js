
const firebaseConfig = {
  apiKey: "AIzaSyARBU-JKza6v-EjQvRSj3ZZ5nCpY8guBt0",
  authDomain: "final-project-jsi-11.firebaseapp.com",
  projectId: "final-project-jsi-11",
  storageBucket: "final-project-jsi-11.firebasestorage.app",
  messagingSenderId: "883122406185",
  appId: "1:883122406185:web:32278b05edfabda842ed38",
  measurementId: "G-SGX4PB55E0"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();