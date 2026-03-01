// ===== ĐĂNG KÝ =====
async function registerUser(email, password, name) {
  try {
    const userCredential = await auth.createUserWithEmailAndPassword(
      email,
      password,
    );
    const user = userCredential.user;

    // Cập nhật tên người dùng
    await user.updateProfile({ displayName: name });

    // Lưu thông tin user vào Firestore với role mặc định là "user"
    await db.collection("users").doc(user.uid).set({
      email: email,
      displayName: name,
      role: "user",
      wallet: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    alert("Đăng ký thành công!");
    window.location.href = "index.html";
  } catch (error) {
    alert("Lỗi: " + error.message);
  }
}

// ===== ĐĂNG NHẬP =====
async function loginUser(email, password) {
  try {
    await auth.signInWithEmailAndPassword(email, password);
    alert("Đăng nhập thành công!");
    window.location.href = "index.html";
  } catch (error) {
    alert("Lỗi: " + error.message);
  }
}

// ===== ĐĂNG XUẤT =====
function logoutUser() {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  });
}

// ===== LẤY THÔNG TIN USER TỪ FIRESTORE =====
async function getUserData(userId) {
  try {
    const doc = await db.collection("users").doc(userId).get();
    if (doc.exists) {
      return doc.data();
    }
    return null;
  } catch (error) {
    console.error("Lỗi lấy thông tin user:", error);
    return null;
  }
}

// ===== KIỂM TRA ROLE =====
async function checkUserRole(userId) {
  const userData = await getUserData(userId);
  return userData ? userData.role : null;
}

// ===== KIỂM TRA QUYỀN ADMIN =====
async function isAdmin(userId) {
  const role = await checkUserRole(userId);
  return role === "admin";
}

// ===== BẢO VỆ TRANG (CHỈ CHO USER ĐÃ ĐĂNG NHẬP) =====
function requireAuth() {
  auth.onAuthStateChanged((user) => {
    if (!user) {
      alert("Vui lòng đăng nhập để tiếp tục!");
      window.location.href = "login.html";
    }
  });
}

// ===== BẢO VỆ TRANG ADMIN =====
function requireAdmin() {
  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      alert("Vui lòng đăng nhập để tiếp tục!");
      window.location.href = "login.html";
      return;
    }

    const admin = await isAdmin(user.uid);
    if (!admin) {
      alert("Bạn không có quyền truy cập trang này!");
      window.location.href = "index.html";
    }
  });
}

// ===== KIỂM TRA TRẠNG THÁI ĐĂNG NHẬP =====
auth.onAuthStateChanged((user) => {
  if (user) {
    console.log("Đã đăng nhập:", user.email);
  } else {
    console.log("Chưa đăng nhập");
  }
});
