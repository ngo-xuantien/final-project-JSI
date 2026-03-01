// ================= REGISTER =================
async function registerUser(email, password, name) {
  const userCredential = await auth.createUserWithEmailAndPassword(email, password);

  await db.collection("users").doc(userCredential.user.uid).set({
    name: name,
    email: email,
    wallet: 0,
    rewardPoints: 0,
    role: "user",
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  alert("Đăng ký thành công!");
  window.location.href = "index.html";
}

// ================= LOGIN =================
async function loginUser(email, password) {
  await auth.signInWithEmailAndPassword(email, password);
  window.location.href = "index.html";
}

// ================= LOGOUT =================
function logoutUser() {
  auth.signOut().then(() => {
    window.location.href = "index.html";
  });
}

// ================= REQUIRE AUTH =================
function requireAuth() {
  auth.onAuthStateChanged(user => {
    if (!user) {
      window.location.href = "login.html";
    }
  });
}